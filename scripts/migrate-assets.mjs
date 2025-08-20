import fs from 'fs';
import path from 'path';

const root = process.cwd();
const assetsDir = path.join(root, 'tests', 'assets');
fs.mkdirSync(assetsDir, { recursive: true });

const exts = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.bmp', '.avif']);
const excludeNames = new Set(['out.webp', 'compressed.webp', '.x.webp']);
const excludeDirs = new Set(['node_modules', 'bin', 'src', 'tests', 'coverage', '.git']);

function isImageFile(name) {
  const ext = path.extname(name).toLowerCase();
  return exts.has(ext);
}

const moved = [];
for (const name of fs.readdirSync(root)) {
  const p = path.join(root, name);
  const stat = fs.statSync(p);
  if (stat.isDirectory()) {
    if (excludeDirs.has(name)) continue;
    // 跳过其它目录
    continue;
  }
  if (!isImageFile(name)) continue;
  if (excludeNames.has(name)) continue;

  const dest = path.join(assetsDir, name);
  if (fs.existsSync(dest)) {
    console.log(`[skip] ${name} 已存在于 tests/assets/`);
    continue;
  }
  fs.renameSync(p, dest);
  moved.push(name);
  console.log(`[moved] ${name} -> tests/assets/${name}`);
}

if (!moved.length) {
  console.log('没有可迁移的素材文件。');
}
