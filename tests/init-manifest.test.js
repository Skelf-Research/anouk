const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

test('init loads the built content script in Chrome', (t) => {
    const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'anouk-init-'));
    t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
    execFileSync(process.execPath, [path.resolve(__dirname, '../bin/anouk-cli.js'), 'init', 'demo'], { cwd });

    const read = name => JSON.parse(fs.readFileSync(path.join(cwd, 'demo', name), 'utf8'));
    const { bundle } = read('package.json').scripts;
    const [, entry] = bundle.match(/^esbuild (\S+)/);
    const [, outdir] = bundle.match(/--outdir=(\S+)/);
    const scripts = read('manifest.json').content_scripts.flatMap(script => script.js);
    assert.ok(scripts.length > 0);
    for (const script of scripts) {
        assert.match(script, /^dist\//);
        assert.equal(script, path.posix.join(outdir, path.posix.basename(entry)));
    }
});
