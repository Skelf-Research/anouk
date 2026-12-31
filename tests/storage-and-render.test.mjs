import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createExtensionStorage, installStorageBridge } from '../src/extensionStorage.js';
import { renderTextSection } from '../src/render.js';

function fakeChromeStorage() {
    const data = {};
    return {
        data,
        async get(key) { return key in data ? { [key]: data[key] } : {}; },
        async set(obj) { Object.assign(data, obj); },
        async remove(key) { delete data[key]; },
    };
}

// Minimal window with postMessage/addEventListener, enough for the bridge.
function fakeWindow() {
    const listeners = [];
    const win = {
        location: { origin: 'https://mail.google.com' },
        addEventListener(type, fn) { if (type === 'message') listeners.push(fn); },
        postMessage(data) {
            setTimeout(() => listeners.forEach((fn) => fn({ source: win, data: structuredClone(data) })), 0);
        },
    };
    return win;
}

test('values go to chrome.storage.local with a prefix', async () => {
    const chromeStorage = fakeChromeStorage();
    const storage = createExtensionStorage({ chromeStorage, win: null });
    await storage.set('config', { apiKey: 'k' });
    assert.deepEqual(chromeStorage.data['anouk:config'], { apiKey: 'k' });
    assert.deepEqual(await storage.get('config'), { apiKey: 'k' });
    await storage.remove('config');
    assert.equal(await storage.get('config'), undefined);
});

test('page scripts reach extension storage through the bridge', async () => {
    const chromeStorage = fakeChromeStorage();
    const win = fakeWindow();
    installStorageBridge({ chromeStorage, win });
    const pageStorage = createExtensionStorage({ chromeStorage: null, win });
    await pageStorage.set('cache:abc_summary', 'hello');
    assert.equal(chromeStorage.data['anouk:cache:abc_summary'], 'hello');
    assert.equal(await pageStorage.get('cache:abc_summary'), 'hello');
});

test('the bridge ignores keys outside the anouk: prefix', async () => {
    const chromeStorage = fakeChromeStorage();
    chromeStorage.data.other = 'x';
    const win = fakeWindow();
    installStorageBridge({ chromeStorage, win });
    let replied = false;
    win.addEventListener('message', (e) => { if (e.data.source === 'anouk-extension') replied = true; });
    win.postMessage({ source: 'anouk-page', id: '1', op: 'get', key: 'other' });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(replied, false);
});

test('ConfigManager and AIService keep nothing in localStorage', async () => {
    const local = new Map([
        ['ai-extension-config', JSON.stringify({ apiKey: 'old-key', model: 'm' })],
        ['123_summary', '"cached"'],
        ['unrelated', 'keep'],
    ]);
    globalThis.localStorage = {
        get length() { return local.size; },
        key: (i) => [...local.keys()][i] ?? null,
        getItem: (k) => (local.has(k) ? local.get(k) : null),
        setItem: (k, v) => local.set(k, String(v)),
        removeItem: (k) => local.delete(k),
    };
    const chromeStorage = fakeChromeStorage();
    globalThis.chrome = { storage: { local: chromeStorage } };
    try {
        const { default: cm } = await import('../src/configManager.js');
        await cm.ready;
        assert.equal(cm.getConfig().apiKey, 'old-key');
        assert.equal(chromeStorage.data['anouk:config'].apiKey, 'old-key');
        await cm.saveConfig({ apiKey: 'new-key' });
        assert.equal(chromeStorage.data['anouk:config'].apiKey, 'new-key');
        assert.deepEqual([...local.keys()], ['unrelated']);

        const { default: AIService } = await import('../src/aiService.js');
        const svc = new AIService({}, createExtensionStorage({ chromeStorage, win: null }));
        await svc.setCachedResponse('e1_summary', 'text');
        assert.equal(await svc.getCachedResponse('e1_summary'), 'text');
        assert.equal(chromeStorage.data['anouk:cache:e1_summary'], 'text');
        assert.deepEqual([...local.keys()], ['unrelated']);
    } finally {
        delete globalThis.localStorage;
        delete globalThis.chrome;
    }
});

function fakeElement(tag, doc) {
    return {
        tagName: tag,
        ownerDocument: doc,
        children: [],
        style: {},
        textContent: '',
        get firstChild() { return this.children[0] || null; },
        removeChild(c) { this.children.splice(this.children.indexOf(c), 1); },
        appendChild(c) { this.children.push(c); },
        set innerHTML(v) { throw new Error('innerHTML must not be used'); },
    };
}

test('model output is rendered as text, not HTML', () => {
    const doc = { createElement: (tag) => fakeElement(tag, doc) };
    const container = fakeElement('div', doc);
    container.appendChild(fakeElement('span', doc));
    const output = '<img src=x onerror="alert(1)">';
    renderTextSection(container, 'Email Summary', output);
    assert.equal(container.children.length, 2);
    assert.equal(container.children[0].textContent, 'Email Summary');
    assert.equal(container.children[1].tagName, 'p');
    assert.equal(container.children[1].textContent, output);
});
