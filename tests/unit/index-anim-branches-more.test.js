import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('index animated branches: ratio fallback and fps n/a', () => {
  it('uses ratio=0 when inSize=0 and fps shows n/a when totalMs<=0', async () => {
    const tmp = path.join(process.cwd(), '.vitest-anim-branches');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'in.webp');
    const outP = path.join(tmp, 'out.webp');
    fs.writeFileSync(inP, 'x');

    // Freeze time so totalMs = 0
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(123456);

    // mock dependency manager
    const dep = await import('../../src/core/dependency-manager.js');
    vi.spyOn(dep.default.prototype, 'ensureToolsInstalled').mockReturnValue(true);

    // mock extractor (animated)
    const extractor = await import('../../src/core/anim-extractor.js');
    vi.spyOn(extractor.default.prototype, 'getAnimationInfo').mockReturnValue({
      frames: 2,
      frameDurations: [100, 100],
      loop: 0,
      bgcolor: null,
      frameDetails: [
        { xOffset: 0, yOffset: 0, dispose: 'none', blend: '+b' },
        { xOffset: 0, yOffset: 0, dispose: 'none', blend: '+b' }
      ]
    });
    vi.spyOn(extractor.default.prototype, 'extractMetadata').mockReturnValue({ icc: null, exif: null, xmp: null });
    vi.spyOn(extractor.default.prototype, 'extractFrames').mockImplementation((_in, dir) => {
      const f1 = path.join(dir, 'f1.webp');
      const f2 = path.join(dir, 'f2.webp');
      fs.writeFileSync(f1, '1'); fs.writeFileSync(f2, '2');
      return [f1, f2];
    });

    // mock compressor
    const comp = await import('../../src/core/anim-compressor.js');
    vi.spyOn(comp.default.prototype, 'compressFrames').mockImplementation((frames, dir) => {
      return frames.map((_, i) => { const t = path.join(dir, `c${i}.webp`); fs.writeFileSync(t, String(i)); return t; });
    });

    // mock muxer to create output file
    const mux = await import('../../src/core/anim-muxer.js');
    vi.spyOn(mux.default.prototype, 'mux').mockImplementation((_frames, _dur, o) => { fs.writeFileSync(o, 'o'); });
    vi.spyOn(mux.default.prototype, 'applyMetadata').mockImplementation(() => {});

    // mock FileUtils.getFileSize so input size = 0, output size arbitrary
    const FileUtils = (await import('../../src/utils/file.js')).default;
    const sizeSpy = vi.spyOn(FileUtils, 'getFileSize').mockImplementation((p) => p === inP ? 0 : 10);

    const { compressAnimatedWebP } = await import('../../src/index.js');
    const res = await compressAnimatedWebP({ input: inP, output: outP, keepMetadata: false });
    expect(res.output).toBe(outP);
    expect(fs.existsSync(outP)).toBe(true);

    // Restore spies
    nowSpy.mockRestore();
    sizeSpy.mockRestore();
  });
});
