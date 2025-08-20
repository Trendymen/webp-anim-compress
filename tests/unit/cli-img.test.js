import { describe, it, expect } from 'vitest';
import { spawnSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import sharp from 'sharp';

const root = process.cwd();

describe('CLI img-compress', () => {
  it('shows help', () => {
    const r = spawnSync('node', ['bin/img-compress.js', '--help'], { encoding: 'utf8' });
    expect(r.status).toBe(0);
    expect(r.stdout + r.stderr).toContain('通用图片压缩');
  });

  it('compresses tiny png to webp', async () => {
    const pngPath = path.join(root, '.vitest-tmp', 'cli-tiny.png');
    // 生成 1x1 PNG，避免对其他测试的顺序依赖
    fs.mkdirSync(path.dirname(pngPath), { recursive: true });
    await sharp({ create: { width: 1, height: 1, channels: 3, background: { r: 0, g: 255, b: 0 } } })
      .png()
      .toFile(pngPath);
    const outPath = path.join(root, '.vitest-tmp', 'cli-tiny.webp');
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const r = spawnSync('node', ['bin/img-compress.js', pngPath, '-o', outPath, '--target-format', 'webp', '-q', '80'], { encoding: 'utf8' });
    expect(r.status).toBe(0);
    expect(fs.existsSync(outPath)).toBe(true);
  });
});
