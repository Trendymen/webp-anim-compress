import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import GifCompressor from '../../src/core/gif-compressor.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'info' });

describe('GifCompressor more branches', () => {
  it('handles keepMetadata=true and no lossy/colors/loop and ratio=0 path', () => {
    const tmp = path.join(process.cwd(), '.vitest-gif-branches');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.gif');
    const outP = path.join(tmp, 'b.gif');
    fs.writeFileSync(inP, 'gif');

    const runSpy = vi.spyOn(SystemUtils, 'run').mockImplementation(() => {
      // write output to make size reading non-zero
      try { fs.writeFileSync(outP, 'x'); } catch {}
      return { status: 0 };
    });
    const gc = new GifCompressor(logger);
    const res = gc.compress(inP, outP, { keepMetadata: true, lossy: 0, colors: undefined, loop: null });
    expect(res.output).toBe(outP);
    // args should not include --lossy or --colors or --loopcount when not provided
    const lastArgs = runSpy.mock.calls[0][1].join(' ');
    expect(lastArgs).not.toContain('--lossy');
    expect(lastArgs).not.toContain('--colors');
    expect(lastArgs).not.toContain('--loopcount');
  });
});
