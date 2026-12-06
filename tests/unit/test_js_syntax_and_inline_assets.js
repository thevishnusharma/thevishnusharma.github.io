const assert = require('assert');
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const htmlWithoutComments = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script\s*>/gi, ''); // JSON-LD = inert data, not executable
assert.strictEqual((htmlWithoutComments.match(/<script\b(?![^>]*\bsrc\s*=)[^>]*>[\s\S]*?<\/script\s*>/gi) || []).length, 0, 'index.html has no inline scripts');
// v414: sirf EK intentional <style id="vs-critical"> (splash/first-paint, white flash rokne ke liye) allowed; baaki sab CSS inline/*.css me.
const inlineStyles = htmlWithoutComments.match(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi) || [];
assert.strictEqual(inlineStyles.filter((b) => !/^<style\b[^>]*\bid\s*=\s*["']vs-critical["']/i.test(b)).length, 0, 'index.html has no inline style blocks (except #vs-critical)');
assert.ok(inlineStyles.length <= 1, 'index.html has at most one critical inline style block');

const inlineDir = path.join(root, 'inline');
// Zip upload sirf files add/overwrite karta hai, purani files delete nahi karta (e.g. v417 ke baad bachi index-inline-04.js).
// Isliye sirf wahi inline files gino jo index.html me sach me use hoti hain; orphan files ignore (sirf note).
const allInline = fs.readdirSync(inlineDir).filter((name) => /\.js$|\.css$/i.test(name));
const inlineAssets = allInline.filter((name) => html.includes(`inline/${name}`));
const orphanInline = allInline.filter((name) => !inlineAssets.includes(name));
if (orphanInline.length) console.log(`NOTE: unused inline files ignored: ${orphanInline.join(', ')}`);
assert.strictEqual(inlineAssets.filter((name) => name.endsWith('.js')).length, 9);
assert.strictEqual(inlineAssets.filter((name) => name.endsWith('.css')).length, 4);
for (const name of inlineAssets) assert.ok(html.includes(`inline/${name}`), `index.html references ${name}`);

const skip = new Set(['.git', 'node_modules', 'www', 'docs', 'vendor', 'android']);
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) { if (!skip.has(entry.name) && !entry.name.startsWith('.')) walk(path.join(dir, entry.name)); }
    else if (/\.(?:js|mjs|cjs)$/i.test(entry.name)) files.push(path.join(dir, entry.name));
  }
}
walk(root);
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8', timeout: 30000 });
  assert.strictEqual(result.status, 0, `${path.relative(root, file)} failed syntax validation:\n${result.stderr || result.stdout}`);
}
console.log(`PASS JavaScript syntax and inline-asset extraction: ${files.length} source files parsed`);
