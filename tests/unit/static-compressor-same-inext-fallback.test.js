import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import StaticCompressor from '../../src/core/static-compressor.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'error' });

describe('StaticCompressor same -> inExt fallback', () => {
  it('uses input extension when output has no extension', async () => {
    const tmp = path.join(process.cwd(), '.vitest-static-same-inext');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'in.jpg');
    const outP = path.join(tmp, 'out'); // no ext to trigger fallback to inExt
    // create small jpg
    await sharp({ create: { width: 2, height: 2, channels: 3, background: { r: 255, g: 0, b: 0 } } }).jpeg().toFile(inP);

    const sc = new StaticCompressor(logger);
    const r = await sc.compress(inP, outP, { targetFormat: 'same', quality: 60 });
    expect(r.output).toBe(outP);
    expect(fs.existsSync(outP)).toBe(true);
  });
});
