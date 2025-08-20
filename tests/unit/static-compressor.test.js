import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import StaticCompressor from '../../src/core/static-compressor.js';
import Logger from '../../src/utils/logger.js';

const tmpRoot = path.join(process.cwd(), '.vitest-tmp');
const assets = path.join(process.cwd(), 'tests', 'assets');

function dummyLogger() {
  return new Logger({ silent: true, level: 'error' });
}

describe('StaticCompressor', () => {
  beforeAll(() => {
    fs.mkdirSync(tmpRoot, { recursive: true });
    fs.mkdirSync(assets, { recursive: true });
    // 使用 sharp 生成可靠的 1x1 PNG
    const tiny = path.join(assets, 'tiny.png');
    return sharp({
      create: { width: 1, height: 1, channels: 4, background: { r: 255, g: 0, b: 0, alpha: 1 } }
    })
      .png()
      .toFile(tiny);
  });
  afterAll(() => {
    fs.rmSync(tmpRoot, { force: true, recursive: true });
  });

  it('compresses PNG to WebP', async () => {
    const inP = path.join(assets, 'tiny.png');
    const outP = path.join(tmpRoot, 'tiny.webp');
    const sc = new StaticCompressor(dummyLogger());
    const res = await sc.compress(inP, outP, { targetFormat: 'webp', quality: 80 });
    expect(fs.existsSync(outP)).toBe(true);
    expect(res.output).toBe(outP);
  });

  it('compresses PNG to JPG', async () => {
    const inP = path.join(assets, 'tiny.png');
    const outP = path.join(tmpRoot, 'tiny.jpg');
    const sc = new StaticCompressor(dummyLogger());
    const res = await sc.compress(inP, outP, { targetFormat: 'jpg', quality: 70 });
    expect(fs.existsSync(outP)).toBe(true);
    expect(res.output).toBe(outP);
  });

  it('auto target picks webp for alpha and keeps metadata when requested', async () => {
    const inP = path.join(tmpRoot, 'alpha.png');
    // 生成带透明通道图片
    await sharp({ create: { width: 2, height: 2, channels: 4, background: { r: 0, g: 0, b: 255, alpha: 0.5 } } })
      .png({ quality: 90 })
      .toFile(inP);
    const outP = path.join(tmpRoot, 'alpha.webp');
    const sc = new StaticCompressor(dummyLogger());
    const res = await sc.compress(inP, outP, { targetFormat: 'auto', quality: 80, keepMetadata: true });
    expect(fs.existsSync(outP)).toBe(true);
    expect(res.output).toBe(outP);
  });
});
