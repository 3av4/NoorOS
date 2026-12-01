import { readdir, readFile, writeFile, cp } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import path from 'node:path';
async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map(e => e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]))).flat();
}
const all = await files('dist');
const assets = all.map(f => './' + f.slice(5).replaceAll('\\', '/'));
const hash = createHash('sha256');
for (const file of all.sort()) hash.update(await readFile(file));
const js = all.filter(f => f.endsWith('.js'));
const bytes = (await Promise.all(js.map(async f => gzipSync(await readFile(f)).length))).reduce((a,b) => a+b, 0);
if (bytes > 300 * 1024) throw new Error(`JS budget exceeded: ${bytes} bytes`);
const swSource = await readFile('scripts/sw.js', 'utf8');
hash.update(swSource);
const sw = `const CACHE_VERSION = '${hash.digest('hex').slice(0, 16)}';\nconst ASSETS = ${JSON.stringify(assets)};\n` + swSource;
await writeFile('dist/sw.js', sw);
await writeFile('dist/.nojekyll', '');
await cp('dist/index.html', 'dist/404.html');
execFileSync('npx', ['vite', 'build', '--mode', 'single'], { stdio: 'inherit' });
const single = (await readFile('dist-single/index.html', 'utf8'))
  .replace(/\s*<link rel="manifest"[^>]*>/, '')
  .replace(/\s*<link rel="icon"[^>]*>/, '');
await writeFile('dist-single/nova.html', single);
console.log(`Gzipped JS: ${bytes} bytes`);
