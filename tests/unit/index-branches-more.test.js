import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

// Cover remaining branches in src/index.js

describe('index.js uncovered branches', () => {
  it('gif->webp path uses default quality when invalid provided', async () => {
    const tmp = path.join(process.cwd(), '.vitest-index-branches');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.gif');
    const outP = path.join(tmp, 'a.webp');
    fs.writeFileSync(inP, 'gif');

    const SystemUtils = (await import('../../src/utils/system.js')).default;
    // make gif2webp available
    vi.spyOn(SystemUtils, 'checkCommand').mockImplementation((cmd)=>({ available: cmd === 'gif2webp', path: '/usr/bin/'+cmd, name: cmd }));
    const runSpy = vi.spyOn(SystemUtils, 'run').mockImplementation((cmd, args) => { fs.writeFileSync(outP, 'o'); return { status: 0 }; });

    const { compressImage } = await import('../../src/index.js');
    const res = await compressImage({ input: inP, output: outP, quality: NaN });
    expect(res.output).toBe(outP);
    // ensure we indeed called gif2webp with -q default
    const argsJoined = runSpy.mock.calls[0][1].join(' ');
    expect(argsJoined).toContain('-q');
  });

  it('static webp compression branch hits preset/multithread/metadata options', async () => {
    const tmp = path.join(process.cwd(), '.vitest-index-webp-static');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 's.webp');
    const outP = path.join(tmp, 'o.webp');
    fs.writeFileSync(inP, 'x');

    // mock dependency manager to skip real checks
    const dep = await import('../../src/core/dependency-manager.js');
    vi.spyOn(dep.default.prototype, 'ensureToolsInstalled').mockReturnValue(true);

    const extractor = await import('../../src/core/anim-extractor.js');
    vi.spyOn(extractor.default.prototype, 'getAnimationInfo').mockReturnValue({ frames: 1 });

    const SystemUtils = (await import('../../src/utils/system.js')).default;
    const runSpy = vi.spyOn(SystemUtils, 'run').mockImplementation((_c, _a) => { fs.writeFileSync(outP, 'o'); return { status: 0 }; });

    const { compressAnimatedWebP } = await import('../../src/index.js');
    const res = await compressAnimatedWebP({
      input: inP,
      output: outP,
      preset: 'photo',
      multithread: true,
      keepMetadata: false,
    });
    expect(res.output).toBe(outP);
    // ensure we passed metadata none
    const args = runSpy.mock.calls[0][1];
    expect(args.includes('-metadata')).toBe(true);
  });
});
