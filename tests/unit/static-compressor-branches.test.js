import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import StaticCompressor from '../../src/core/static-compressor.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'error' });

describe('StaticCompressor remaining branches', () => {
  it('default branch in toFmt when unknown fmt falls back to webp', async () => {
    const tmp = path.join(process.cwd(), '.vitest-static-fallback');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'in.png');
    await sharp({ create: { width: 2, height: 2, channels: 4, background: { r: 0, g: 0, b: 255, alpha: 1 } } }).png().toFile(inP);
    const outP = path.join(tmp, 'out.webp');
    const sc = new StaticCompressor(logger);
    const r = await sc.compress(inP, outP, { targetFormat: 'unknown', quality: 50 });
    expect(r.output).toBe(outP);
    expect(fs.existsSync(outP)).toBe(true);
  });
});
