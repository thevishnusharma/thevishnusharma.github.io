// v479: Build Institute APK ka dropdown
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const { render } = require(path.join(root, 'scripts', 'update-institute-options.js'));
const yml = fs.readFileSync(path.join(root, '.github', 'workflows', 'build-institute-apk.yml'), 'utf8');
const out = render(yml, [{ id: 'b2', name: 'Zed "Classes" ${{ x }} | y' }, { id: 'a1', name: 'Alpha', active: false }, { id: 'bad id', name: 'No' }]);
const block = out.split('# INSTITUTES-START\n')[1].split('# INSTITUTES-END')[0].trim().split('\n').map((l) => JSON.parse(l.trim().slice(2)));
assert.strictEqual(block[0], '-- institute chunein --'); assert.strictEqual(block[1], 'Alpha (band) | a1');
assert.ok(block.length === 3 && block[2].endsWith(' | b2') && !block[2].includes('${') && block[2].split('|').length === 2);
assert.strictEqual(render(out, []), out, 'khaali list purani list na mitaye');
assert.strictEqual(render(out, [{ id: 'c3', name: 'C' }]).includes('Alpha'), false);
assert.ok(yml.includes('echo "INSTITUTE_ID=$ID" >> "$GITHUB_ENV"'));
console.log('v479 institute dropdown checks passed.');
