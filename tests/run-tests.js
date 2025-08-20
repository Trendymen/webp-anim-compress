/* eslint-disable no-console */
import fs from 'fs';
import path from 'path';
import https from 'https';
import { spawnSync } from 'child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const assetsDir = path.join(root, 'tests', 'assets');
fs.mkdirSync(assetsDir, { recursive: true });

const samples = [
  { name: 'flower.jpg', url: 'https://upload.wikimedia.org/wikipedia/commons/3/3f/JPEG_example_flower.jpg' },
  { name: 'transparency.png', url: [
      'https://upload.wikimedia.org/wikipedia/commons/4/47/PNG_transparency_demonstration_1.png',
      'https://raw.githubusercontent.com/mdn/learning-area/main/html/canvas/drawing-images-into-canvas/Canvas_drawimage.png'
    ] },
  { name: 'anim.gif', url: [
      'https://upload.wikimedia.org/wikipedia/commons/2/26/Walking_men.gif',
      'https://upload.wikimedia.org/wikipedia/commons/2/2c/Rotating_earth_%28large%29.gif'
    ] }
];

function download(url, dest) {
  return new Promise((resolve) => {
    const file = fs.createWriteStream(dest);
    https.get(url, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        // redirect
        download(res.headers.location, dest).then(resolve);
        return;
      }
      if (res.statusCode !== 200) {
        console.warn(`skip download ${url}: status ${res.statusCode}`);
        try { fs.unlinkSync(dest); } catch {}
        resolve(false);
        return;
      }
      res.pipe(file);
      file.on('finish', () => { file.close(() => resolve(true)); });
    }).on('error', (err) => {
      console.warn(`skip download ${url}: ${err.message}`);
      try { fs.unlinkSync(dest); } catch {}
      resolve(false);
    });
  });
}

async function ensureSamples() {
  for (const s of samples) {
    const p = path.join(assetsDir, s.name);
    if (fs.existsSync(p)) continue;
    console.log(`downloading ${s.name} ...`);
    const urls = Array.isArray(s.url) ? s.url : [s.url];
    let ok = false;
    for (const u of urls) {
      /* eslint-disable no-await-in-loop */
      ok = await download(u, p);
      if (ok) break;
    }
    if (!ok) console.warn(`failed to download ${s.name}, related tests may be skipped.`);
  }
}

function run(cmd, args) {
  console.log(`$ ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, { stdio: 'inherit' });
  if (r.status !== 0) {
    console.warn(`command failed (${cmd}) with code ${r.status}`);
  }
}

async function main() {
  await ensureSamples();
  const inDir = assetsDir;
  const outDir = path.join(root, 'tests', 'out');
  fs.mkdirSync(outDir, { recursive: true });

  // JPG -> WebP / JPG -> JPG
  run('node', ['bin/img-compress.js', path.join(inDir, 'flower.jpg'), '-o', path.join(outDir, 'flower.q75.webp'), '-q', '75', '--target-format', 'webp']);
  run('node', ['bin/img-compress.js', path.join(inDir, 'flower.jpg'), '-o', path.join(outDir, 'flower.q60.jpg'), '-q', '60']);

  // PNG -> WebP / PNG -> JPG
  run('node', ['bin/img-compress.js', path.join(inDir, 'transparency.png'), '-o', path.join(outDir, 'transparency.webp'), '-q', '80', '--target-format', 'webp']);
  run('node', ['bin/img-compress.js', path.join(inDir, 'transparency.png'), '-o', path.join(outDir, 'transparency.jpg'), '-q', '85', '--target-format', 'jpg']);

  // GIF -> GIF (optimize) / GIF -> WebP (if gif2webp exists)
  const gifPath = path.join(inDir, 'anim.gif');
  if (fs.existsSync(gifPath)) {
    run('node', ['bin/img-compress.js', gifPath, '-o', path.join(outDir, 'anim.optim.gif'), '--gif-lossy', '60']);
    run('node', ['bin/img-compress.js', gifPath, '-o', path.join(outDir, 'anim.webp'), '--target-format', 'webp', '-q', '70']);
  }

  // WebP 动图 -> WebP（优先使用 tests/assets 下的示例，其次回退到仓库根）
  const assetAnim = path.join(assetsDir, '老板待机2.webp');
  const repoAnim = fs.existsSync(assetAnim) ? assetAnim : path.join(root, '老板待机2.webp');
  if (fs.existsSync(repoAnim)) {
    run('node', ['bin/webp-anim-compress.js', repoAnim, '-o', path.join(outDir, 'anim.min.webp'), '-q', '80', '--profile', 'small', '--skip-install']);
  }

  console.log('tests finished.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
