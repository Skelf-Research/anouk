const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const cli = path.resolve(__dirname, '../bin/anouk-cli.js');

function run(cwd, ...args) {
    const result = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });
    assert.ifError(result.error);
    return result;
}

function project(t) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'anouk-'));
    t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
    const result = run(dir, 'init', 'my-ext');
    assert.equal(result.status, 0, result.stderr);
    return path.join(dir, 'my-ext');
}

test('init creates a named project and refuses to overwrite it', (t) => {
    const root = project(t);
    for (const file of ['package.json', 'manifest.json', 'src/extension.js', 'README.md']) {
        assert.ok(fs.statSync(path.join(root, file)).isFile());
    }
    assert.ok(fs.statSync(path.join(root, 'icons')).isDirectory());
    assert.equal(JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).name, 'my-ext');

    const readme = path.join(root, 'README.md');
    fs.writeFileSync(readme, 'Local changes');
    const second = run(path.dirname(root), 'init', 'my-ext');
    assert.match(second.stderr, /already exists/);
    assert.equal(fs.readFileSync(readme, 'utf8'), 'Local changes');
});

test('generate creates a named service and reports missing templates', (t) => {
    const root = project(t);
    const result = run(root, 'generate', 'service', 'summarizer');
    assert.equal(result.status, 0, result.stderr);
    const source = fs.readFileSync(path.join(root, 'src/summarizer.js'), 'utf8');
    assert.match(source, /class SummarizerService\b/);
    const missing = run(root, 'generate', 'nosuch', 'foo');
    assert.match(missing.stderr, /Template 'nosuch' not found/);
    assert.equal(fs.existsSync(path.join(root, 'src/foo.js')), false);
});
