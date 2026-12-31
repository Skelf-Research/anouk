// extensionStorage.js - Async key/value storage backed by the extension's own
// storage (chrome.storage.local) instead of the host page's localStorage.
//
// Scripts running inside the extension (content scripts, popups, service
// workers) use chrome.storage.local directly. Scripts injected into the page
// (like the Gmail example) reach it through the bridge in extensionInjector.js.

export const KEY_PREFIX = 'anouk:';
export const PAGE_SOURCE = 'anouk-page';
export const EXTENSION_SOURCE = 'anouk-extension';

function getChromeStorage() {
    try {
        if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
            return chrome.storage.local;
        }
    } catch (error) {
        // not running in an extension context
    }
    return null;
}

function prefixed(key) {
    return key.startsWith(KEY_PREFIX) ? key : `${KEY_PREFIX}${key}`;
}

export function createExtensionStorage({ chromeStorage, win = typeof window !== 'undefined' ? window : null, timeoutMs = 2000 } = {}) {
    // Looked up on each call unless given, so the default instance works however early it is imported.
    const store = () => (chromeStorage !== undefined ? chromeStorage : getChromeStorage());
    const memory = new Map();
    let nextId = 0;
    const pending = new Map();

    if (win) {
        win.addEventListener('message', (event) => {
            if (event.source !== win) return;
            const data = event.data;
            if (!data || data.source !== EXTENSION_SOURCE || !pending.has(data.id)) return;
            const { resolve } = pending.get(data.id);
            pending.delete(data.id);
            resolve(data);
        });
    }

    function viaBridge(op, key, value) {
        return new Promise((resolve) => {
            const id = `${Date.now()}-${nextId++}`;
            const timer = setTimeout(() => {
                pending.delete(id);
                resolve({ ok: false, timeout: true });
            }, timeoutMs);
            pending.set(id, {
                resolve: (data) => {
                    clearTimeout(timer);
                    resolve(data);
                },
            });
            win.postMessage({ source: PAGE_SOURCE, id, op, key, value }, win.location ? win.location.origin : '*');
        });
    }

    async function run(op, key, value) {
        const k = prefixed(key);
        const chromeStorage = store();
        if (chromeStorage) {
            if (op === 'get') {
                const result = await chromeStorage.get(k);
                return result ? result[k] : undefined;
            }
            if (op === 'set') return chromeStorage.set({ [k]: value });
            return chromeStorage.remove(k);
        }
        if (win) {
            const reply = await viaBridge(op, k, value);
            if (reply.ok) return reply.value;
        }
        // No extension storage reachable: keep values in memory for this page only.
        if (op === 'get') return memory.get(k);
        if (op === 'set') memory.set(k, value);
        else memory.delete(k);
        return undefined;
    }

    return {
        get: (key) => run('get', key),
        set: (key, value) => run('set', key, value),
        remove: (key) => run('remove', key),
    };
}

/**
 * Content-script side of the bridge. Call from a script running in the
 * extension's isolated world (see extensionInjector.js).
 */
export function installStorageBridge({ chromeStorage = getChromeStorage(), win = window } = {}) {
    win.addEventListener('message', async (event) => {
        if (event.source !== win) return;
        const data = event.data;
        if (!data || data.source !== PAGE_SOURCE || typeof data.key !== 'string') return;
        if (!data.key.startsWith(KEY_PREFIX)) return;
        const reply = { source: EXTENSION_SOURCE, id: data.id, ok: true };
        try {
            if (data.op === 'get') {
                const result = await chromeStorage.get(data.key);
                reply.value = result ? result[data.key] : undefined;
            } else if (data.op === 'set') {
                await chromeStorage.set({ [data.key]: data.value });
            } else if (data.op === 'remove') {
                await chromeStorage.remove(data.key);
            } else {
                return;
            }
        } catch (error) {
            reply.ok = false;
        }
        win.postMessage(reply, win.location ? win.location.origin : '*');
    });
}

const extensionStorage = createExtensionStorage();
export default extensionStorage;
