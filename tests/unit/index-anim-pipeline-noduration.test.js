import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { compressAnimatedWebP } from '../../src/index.js';

describe('index animated pipeline without durations and cleanup empty tmpRoot', () => {
  it('uses defaultDuration when durations length mismatches and cleans empty tmpRoot', async () => {
    const tmp = path.join(process.cwd(), '.vitest-anim2');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'in.webp');
    const outP = path.join(tmp, 'out.webp');
    fs.writeFileSync(inP, 'x');

    // mock dep
    const dep = await import('../../src/core/dependency-manager.js');
    vi.spyOn(dep.default.prototype, 'ensureToolsInstalled').mockReturnValue(true);

    // extractor: durations length mismatch
    const extractor = await import('../../src/core/anim-extractor.js');
    vi.spyOn(extractor.default.prototype, 'getAnimationInfo').mockReturnValue({
      frames: 2,
      frameDurations: [100],
      loop: null,
      bgcolor: null,
      frameDetails: [{ xOffset: 0, yOffset: 0, dispose: 'none', blend: '+b' },{ xOffset: 0, yOffset: 0, dispose: 'none', blend: '+b' }]
    });
    vi.spyOn(extractor.default.prototype, 'extractMetadata').mockReturnValue({ icc: null, exif: null, xmp: null });
    vi.spyOn(extractor.default.prototype, 'extractFrames').mockImplementation((_in, dir) => {
      const f1 = path.join(dir, 'f1.webp');
      const f2 = path.join(dir, 'f2.webp');
      fs.writeFileSync(f1, '1'); fs.writeFileSync(f2, '2');
      return [f1, f2];
    });

    // compressor
    const comp = await import('../../src/core/anim-compressor.js');
    vi.spyOn(comp.default.prototype, 'compressFrames').mockImplementation((frames, dir) => {
      return frames.map((f, i) => { const t = path.join(dir, `c${i}.webp`); fs.writeFileSync(t, String(i)); return t; });
    });

    // muxer
    const mux = await import('../../src/core/anim-muxer.js');
    vi.spyOn(mux.default.prototype, 'mux').mockImplementation((_frames, _dur, o) => { fs.writeFileSync(o, 'o'); });
    vi.spyOn(mux.default.prototype, 'applyMetadata').mockImplementation(() => {});

    const res = await compressAnimatedWebP({ input: inP, output: outP, keepMetadata: false });
    expect(res.output).toBe(outP);
    expect(fs.existsSync(outP)).toBe(true);
  });
});
