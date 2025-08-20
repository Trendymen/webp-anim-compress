import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('index additional uncovered branches', () => {
  it('compressImage throws when options missing (covers options||{} and throw)', async () => {
    const { compressImage } = await import('../../src/index.js');
    await expect(compressImage()).rejects.toThrow(/必须提供 input 与 output/);
  });

  it('compressAnimatedWebP throws when options missing (covers options||{})', async () => {
    const { compressAnimatedWebP } = await import('../../src/index.js');
    await expect(compressAnimatedWebP()).rejects.toThrow(/必须提供 input 和 output/);
  });

  it('static webp ratio fallback when inSize is 0 (covers compressionRatio else branch)', async () => {
    const tmp = path.join(process.cwd(), '.vitest-index-static-zero');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'in.webp');
    const outP = path.join(tmp, 'out.webp');
    fs.writeFileSync(inP, 'x');

    const dep = await import('../../src/core/dependency-manager.js');
    vi.spyOn(dep.default.prototype, 'ensureToolsInstalled').mockReturnValue(true);

    const extractor = await import('../../src/core/anim-extractor.js');
    vi.spyOn(extractor.default.prototype, 'getAnimationInfo').mockReturnValue({ frames: 1 });

    const SystemUtils = (await import('../../src/utils/system.js')).default;
    vi.spyOn(SystemUtils, 'run').mockImplementation((_c, _a) => { fs.writeFileSync(outP, 'o'); return { status: 0 }; });

    const FileUtils = (await import('../../src/utils/file.js')).default;
    const sizeSpy = vi.spyOn(FileUtils, 'getFileSize').mockReturnValue(0);

    const { compressAnimatedWebP } = await import('../../src/index.js');
    const res = await compressAnimatedWebP({ input: inP, output: outP });
    expect(res.output).toBe(outP);
    sizeSpy.mockRestore();
  });

  it('animated path covers canvasInfo truthy and finalLoop override', async () => {
    const tmp = path.join(process.cwd(), '.vitest-index-anim-canvas');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'in.webp');
    const outP = path.join(tmp, 'out.webp');
    fs.writeFileSync(inP, 'x');

    const dep = await import('../../src/core/dependency-manager.js');
    vi.spyOn(dep.default.prototype, 'ensureToolsInstalled').mockReturnValue(true);

    const framesDir = path.join(tmp, 'frames');
    fs.mkdirSync(framesDir, { recursive: true });
    const extracted = [path.join(framesDir, 'f1.webp'), path.join(framesDir, 'f2.webp')];
    extracted.forEach(f => fs.writeFileSync(f, 'x'));

    const extractorModule = await import('../../src/core/anim-extractor.js');
    vi.spyOn(extractorModule.default.prototype, 'getAnimationInfo').mockReturnValue({
      frames: 2,
      loop: 3,
      bgcolor: null,
      canvasSize: { width: 320, height: 240 },
      frameDurations: [80, 120],
      frameDetails: [
        { xOffset: 0, yOffset: 0, duration: 80, dispose: 'none', blend: '+b' },
        { xOffset: 0, yOffset: 0, duration: 120, dispose: 'none', blend: '+b' },
      ],
    });
    vi.spyOn(extractorModule.default.prototype, 'extractFrames').mockReturnValue(extracted);

    const compressorModule = await import('../../src/core/anim-compressor.js');
    vi.spyOn(compressorModule.default.prototype, 'compressFrames').mockResolvedValue(extracted);

    const muxerModule = await import('../../src/core/anim-muxer.js');
    vi.spyOn(muxerModule.default.prototype, 'mux').mockImplementation((_f, _d, o) => { fs.writeFileSync(o, 'o'); });

    const { compressAnimatedWebP } = await import('../../src/index.js');
    const res = await compressAnimatedWebP({ input: inP, output: outP, loop: 0, keepMetadata: false });
    expect(res.output).toBe(outP);
  });

  it('gif -> static image uses outExt to determine targetFormat (jpg)', async () => {
    const tmp = path.join(process.cwd(), '.vitest-index-gif-static-default');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.gif');
    const outP = path.join(tmp, 'out.jpg');
    fs.writeFileSync(inP, 'gif');

    const SystemUtils = (await import('../../src/utils/system.js')).default;
    vi.spyOn(SystemUtils, 'checkCommand').mockImplementation((cmd)=>({ available: cmd === 'gifsicle', path: '/usr/bin/'+cmd, name: cmd }));

    const sc = await import('../../src/core/static-compressor.js');
    const compressSpy = vi.spyOn(sc.default.prototype, 'compress').mockResolvedValue({ output: outP });

    const { compressImage } = await import('../../src/index.js');
    const r = await compressImage({ input: inP, output: outP, quality: 80 });
    expect(r.output).toBe(outP);
    const opts = compressSpy.mock.calls[0][2];
    expect(opts.targetFormat).toBe('jpg');
  });
});
