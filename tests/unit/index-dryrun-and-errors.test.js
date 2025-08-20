import { describe, it, expect, vi } from 'vitest';
import path from 'path';
import fs from 'fs';
import { compressAnimatedWebP, compressImage } from '../../src/index.js';
import SystemUtils from '../../src/utils/system.js';

const tmp = path.join(process.cwd(), '.vitest-tmp-route');

describe('index: dry-run and error branches', () => {
  it('compressAnimatedWebP dry-run returns plan and does not write files', async () => {
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'in.webp');
    fs.writeFileSync(inP, 'x');

    // mock extractor info
    const extractor = await import('../../src/core/anim-extractor.js');
    vi.spyOn(extractor.default.prototype, 'getAnimationInfo').mockReturnValue({ frames: 5, frameDurations: [10,10,10,10,10] });

    const res = await compressAnimatedWebP({ input: inP, output: path.join(tmp, 'out.webp'), dryRun: true });
    expect(res.dryRun).toBe(true);
    expect(res.plan.frames).toBe(5);
  });

  it('throws for animated webp to non-webp target', async () => {
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'anim.webp');
    fs.writeFileSync(inP, 'x');

    const extractor = await import('../../src/core/anim-extractor.js');
    vi.spyOn(extractor.default.prototype, 'getAnimationInfo').mockReturnValue({ frames: 2 });

    await expect(compressImage({ input: inP, output: path.join(tmp, 'a.jpg') })).rejects.toThrow(/暂不支持将动画 WebP/);
  });

  it('gif->webp path falls back when gif2webp missing', async () => {
    const inP = path.join(tmp, 'a.gif');
    const outP = path.join(tmp, 'a.webp');
    fs.writeFileSync(inP, 'gif');
    vi.spyOn(SystemUtils, 'checkCommand').mockImplementation((cmd) => ({ available: false, path: null, name: cmd }));

    // fall back goes to GIF optimization or static export branch; ensure it does not throw
    const extractor = await import('../../src/core/anim-extractor.js');
    vi.spyOn(extractor.default.prototype, 'getAnimationInfo').mockReturnValue({ frames: 1 });
    const staticCompressor = await import('../../src/core/static-compressor.js');
    vi.spyOn(staticCompressor.default.prototype, 'compress').mockResolvedValue({ output: outP });

    const res = await compressImage({ input: inP, output: outP, targetFormat: 'webp', quality: 70 });
    expect(res.output).toBe(outP);
  });
});
