import { describe, it, expect, vi } from 'vitest';
import { compressImage, compressAnimatedWebP } from '../../src/index.js';
import Logger from '../../src/utils/logger.js';
import fs from 'fs';
import path from 'path';
import SystemUtils from '../../src/utils/system.js';

// Note: we won't import sharp or run real encoders here, just hit branches via mocks.

describe('index router compressImage', () => {
  it('routes static webp to other format via sharp path', async () => {
    // Create a fake static webp file
    const tmp = path.join(process.cwd(), '.vitest-tmp-router');
    fs.rmSync(tmp, { force: true, recursive: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.webp');
    fs.writeFileSync(inP, 'x');
    const outP = path.join(tmp, 'a.jpg');

    // Mock extractor to say frames=1
    const extractor = await import('../../src/core/anim-extractor.js');
    vi.spyOn(extractor.default.prototype, 'getAnimationInfo').mockReturnValue({ frames: 1 });
    // Mock StaticCompressor.compress to write file
    const sc = await import('../../src/core/static-compressor.js');
    vi.spyOn(sc.default.prototype, 'compress').mockImplementation(async (_, o) => { fs.writeFileSync(o, 'o'); return { output: o }; });

    const res = await compressImage({ input: inP, output: outP, targetFormat: 'jpg' });
    expect(fs.existsSync(outP)).toBe(true);
    expect(res.output).toBe(outP);
  });

  it('static webp -> webp direct cwebp path', async () => {
    const tmp = path.join(process.cwd(), '.vitest-tmp-router2');
    fs.rmSync(tmp, { force: true, recursive: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 's.webp');
    fs.writeFileSync(inP, 'x');
    const outP = path.join(tmp, 'o.webp');
    const extractor = await import('../../src/core/anim-extractor.js');
    vi.spyOn(extractor.default.prototype, 'getAnimationInfo').mockReturnValue({ frames: 1 });
  // 绕过 which 检查
  vi.spyOn(SystemUtils, 'which').mockReturnValue('/bin/echo');
  vi.spyOn(SystemUtils, 'run').mockImplementation((cmd, args) => { fs.writeFileSync(outP, 'o'); return { status: 0 }; });
    const res = await compressAnimatedWebP({ input: inP, output: outP });
    expect(fs.existsSync(outP)).toBe(true);
    expect(res.output).toBe(outP);
  });
});
