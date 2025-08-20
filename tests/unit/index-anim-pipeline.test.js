import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { compressAnimatedWebP } from '../../src/index.js';

describe('index animated pipeline', () => {
  it('runs full pipeline and applies metadata', async () => {
    const tmp = path.join(process.cwd(), '.vitest-anim');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'in.webp');
    const outP = path.join(tmp, 'out.webp');
    fs.writeFileSync(inP, 'x');

    // mock dependency manager
    const dep = await import('../../src/core/dependency-manager.js');
    vi.spyOn(dep.default.prototype, 'ensureToolsInstalled').mockReturnValue(true);

    // mock extractor
    const extractor = await import('../../src/core/anim-extractor.js');
    vi.spyOn(extractor.default.prototype, 'getAnimationInfo').mockReturnValue({
      frames: 3,
      frameDurations: [100, 120, 80],
      loop: 0,
      bgcolor: '255,255,255,255',
      frameDetails: [
        { xOffset: 0, yOffset: 0, dispose: 'none', blend: '+b' },
        { xOffset: 0, yOffset: 0, dispose: 'background', blend: '+b' },
        { xOffset: 0, yOffset: 0, dispose: 'none', blend: '+b' }
      ]
    });
    vi.spyOn(extractor.default.prototype, 'extractMetadata').mockReturnValue({ icc: null, exif: null, xmp: null });
    vi.spyOn(extractor.default.prototype, 'extractFrames').mockImplementation((_in, dir) => {
      const f1 = path.join(dir, 'f1.webp');
      const f2 = path.join(dir, 'f2.webp');
      const f3 = path.join(dir, 'f3.webp');
      fs.writeFileSync(f1, '1'); fs.writeFileSync(f2, '2'); fs.writeFileSync(f3, '3');
      return [f1, f2, f3];
    });

    // mock compressor
    const comp = await import('../../src/core/anim-compressor.js');
    vi.spyOn(comp.default.prototype, 'compressFrames').mockImplementation((frames, dir) => {
      return frames.map((f, i) => {
        const t = path.join(dir, `c${i}.webp`);
        fs.writeFileSync(t, String(i));
        return t;
      });
    });

    // mock muxer
    const mux = await import('../../src/core/anim-muxer.js');
    vi.spyOn(mux.default.prototype, 'mux').mockImplementation((_frames, _durations, o) => {
      fs.writeFileSync(o, 'out');
    });
    vi.spyOn(mux.default.prototype, 'applyMetadata').mockImplementation(() => {});

    const res = await compressAnimatedWebP({ input: inP, output: outP, keepMetadata: true });
    expect(res.output).toBe(outP);
    expect(fs.existsSync(outP)).toBe(true);
  });
});
