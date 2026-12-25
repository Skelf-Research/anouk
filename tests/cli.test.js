const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const test = require('node:test');

const cli = path.resolve(__dirname, '../bin/anouk-cli.js');
const run = (args, cwd) => spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf8' });

test('help succeeds on stdout, but unknown commands print help on stderr', () => {
    const help = run(['help']);
    assert.equal(help.status, 0);
    assert.match(help.stdout, /Usage:/);
    assert.equal(help.stderr, '');
    for (const args of [[], ['--help']]) {
        const result = run(args);
        assert.equal(result.status, 0);
        assert.equal(result.stdout, help.stdout);
    }
    const unknown = run(['frobnicate']);
    assert.equal(unknown.status, 1);
    assert.equal(unknown.stdout, '');
    assert.match(unknown.stderr, /Unknown command: frobnicate/);
    assert.ok(unknown.stderr.includes(help.stdout));
});

test('init and generate distinguish success from invalid input and existing paths', (t) => {
    const dir = mkdtempSync(path.join(tmpdir(), 'anouk-cli-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    assert.equal(run(['init', 'demo'], dir).status, 0);
    const project = path.join(dir, 'demo');
    assert.equal(run(['generate', 'service', 'sample'], project).status, 0);
    for (const args of [['init'], ['init', 'demo'], ['generate'], ['generate', 'widget', 'foo'],
        ['generate', 'service', 'sample']]) {
        const result = run(args, args[0] === 'init' ? dir : project);
        assert.equal(result.status, 1, args.join(' '));
        assert.match(result.stderr, /Error:/);
        assert.equal(result.stdout, '');
    }
});
