const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { existsSync, mkdtempSync, readdirSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const test = require('node:test');

const cli = path.resolve(__dirname, '../bin/anouk-cli.js');

function emptyDir(t) {
    const dir = mkdtempSync(path.join(tmpdir(), 'anouk-generate-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    return dir;
}

const generate = (name, cwd) =>
    spawnSync(process.execPath, [cli, 'generate', 'service', name], { cwd, encoding: 'utf8' });

test('generate creates src/ when it is missing', (t) => {
    const dir = emptyDir(t);
    const result = generate('foo', dir);
    assert.equal(result.status, 0, result.stderr);
    assert.ok(existsSync(path.join(dir, 'src', 'foo.js')));
});

test('generate rejects names that would leave src/', (t) => {
    const dir = emptyDir(t);
    for (const name of ['../foo', 'a/b', 'a\\b', '..']) {
        const result = generate(name, dir);
        assert.equal(result.status, 1, name);
        assert.match(result.stderr, /must not contain/);
    }
    assert.deepEqual(readdirSync(dir), []);
});
