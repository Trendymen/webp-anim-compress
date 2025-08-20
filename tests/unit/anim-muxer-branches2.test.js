import { describe, it, expect, vi, beforeEach } from 'vitest';

import fs from 'fs';
vi.mock('../../src/utils/system.js', () => ({
  default: {
    run: vi.fn((cmd, args) => {
      // find output path after '-o'
      const idx = Array.isArray(args) ? args.indexOf('-o') : -1;
      if (idx >= 0 && args[idx + 1]) {
        const out = args[idx + 1];
        // write a tiny file so existsSync passes
        try { fs.writeFileSync(out, 'x'); } catch {}
      }
      return { status: 0, stdout: '', stderr: '' };
    })
  }
}));

const logger = { info: () => {}, success: () => {}, progress: () => {} };

describe('AnimMuxer default branches', () => {
  let AnimMuxer;
  let SystemUtils;
  beforeEach(async () => {
    AnimMuxer = (await import('../../src/core/anim-muxer.js')).default;
    SystemUtils = (await import('../../src/utils/system.js')).default;
  });

  it('uses default options when options is undefined', () => {
    const muxer = new AnimMuxer(logger);
    const frames = ['a.webp', 'b.webp'];
    const durations = [50, undefined];
    const out = 'out.webp';
    // options undefined to hit options || {} and defaultDuration fallback for frame 2
    muxer.mux(frames, durations, out, undefined);
  expect(SystemUtils.run).toHaveBeenCalled();
  });
});
