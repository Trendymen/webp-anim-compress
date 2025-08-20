import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('index webp static -> jpg via sharp', () => {
  it('routes to StaticCompressor when input webp and output jpg', async () => {
    const tmp = path.join(process.cwd(), '.vitest-webp-to-jpg');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.webp');
    const outP = path.join(tmp, 'a.jpg');
    fs.writeFileSync(inP, 'x');
    const extractor = await import('../../src/core/anim-extractor.js');
    vi.spyOn(extractor.default.prototype, 'getAnimationInfo').mockReturnValue({ frames: 1 });
    const sc = await import('../../src/core/static-compressor.js');
    vi.spyOn(sc.default.prototype, 'compress').mockResolvedValue({ output: outP });
    const { compressImage } = await import('../../src/index.js');
    const res = await compressImage({ input: inP, output: outP, targetFormat: 'jpg' });
    expect(res.output).toBe(outP);
  });
});
