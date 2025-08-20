import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import StaticCompressor from '../../src/core/static-compressor.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'error' });

describe('StaticCompressor uncommon branches', () => {
  it('covers same with bmp outExt remapped to jpg, and auto without alpha picks jpg', async () => {
    const tmp = path.join(process.cwd(), '.vitest-static-more');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });

    // 生成无透明通道 PNG 输入
    const inPng = path.join(tmp, 'noalpha.png');
    await sharp({ create: { width: 2, height: 2, channels: 3, background: { r: 0, g: 255, b: 0 } } })
      .png()
      .toFile(inPng);

    // targetFormat=same + 输出扩展为 .bmp -> 应映射为 jpg 编码
    const outSameBmp = path.join(tmp, 'out.bmp');
    const sc = new StaticCompressor(logger);
    const r1 = await sc.compress(inPng, outSameBmp, { targetFormat: 'same', quality: 80 });
    expect(fs.existsSync(outSameBmp)).toBe(true);
    expect(r1.output).toBe(outSameBmp);

    // targetFormat=auto 且无 alpha -> 选择 jpg
    const outAuto = path.join(tmp, 'auto.jpg');
    const r2 = await sc.compress(inPng, outAuto, { targetFormat: 'auto', quality: 70 });
    expect(fs.existsSync(outAuto)).toBe(true);
    expect(r2.output).toBe(outAuto);
  });

  it('supports PNG -> AVIF', async () => {
    const tmp = path.join(process.cwd(), '.vitest-static-more2');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inPng = path.join(tmp, 'in.png');
    await sharp({ create: { width: 3, height: 3, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 1 } } }).png().toFile(inPng);
    const outAvif = path.join(tmp, 'out.avif');
    const sc = new StaticCompressor(logger);
    const r = await sc.compress(inPng, outAvif, { targetFormat: 'avif', quality: 60 });
    expect(r.output).toBe(outAvif);
    expect(fs.existsSync(outAvif)).toBe(true);
  });
});
