import fs from 'fs';
import path from 'path';

// 统一的测试临时目录
const TMP_DIR = path.join(process.cwd(), 'tests', '.tmp');

function safeRm(target) {
  try {
    fs.rmSync(target, { recursive: true, force: true });
  } catch {}
}

function ensureDir(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {}
}

export default async function () {
  // 测试启动前：确保统一临时目录存在
  ensureDir(TMP_DIR);

  // 返回 teardown 钩子：测试结束后统一清理
  return async () => {
    const root = process.cwd();
    // 清理以 .vitest* 开头的所有临时目录/文件
    try {
      const entries = fs.readdirSync(root);
      for (const name of entries) {
        if (name.startsWith('.vitest') || name.startsWith('.tmp')) {
          safeRm(path.join(root, name));
        }
      }
    } catch {}

    // 清理常见的临时输出文件
    for (const f of ['.x.webp', 'out.webp', 'compressed.webp']) {
      safeRm(path.join(root, f));
    }

    // 清理统一临时目录
    safeRm(TMP_DIR);
  };
}
