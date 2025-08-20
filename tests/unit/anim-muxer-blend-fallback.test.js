import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';

vi.mock('../../src/utils/system.js', () => ({
  default: {
    run: vi.fn((cmd, args) => {
      const idx = Array.isArray(args) ? args.indexOf('-o') : -1;
      if (idx >= 0 && args[idx + 1]) {
        try { fs.writeFileSync(args[idx + 1], 'x'); } catch {}
      }
      return { status: 0 };
    })
  }
}));

const logger = { info: () => {}, success: () => {}, progress: () => {} };

describe('AnimMuxer blend fallback to +b', () => {
  it('applies +b when frameDetails.blend is falsy', async () => {
    const AnimMuxer = (await import('../../src/core/anim-muxer.js')).default;
    const SystemUtils = (await import('../../src/utils/system.js')).default;
    const muxer = new AnimMuxer(logger);
    const frames = ['a.webp'];
    const details = [{ xOffset: 0, yOffset: 0, dispose: 'none', blend: '' }];
    muxer.mux(frames, [undefined], 'out.webp', { defaultDuration: 80, frameDetails: details });
    const args = SystemUtils.run.mock.calls[0][1].join(' ');
    expect(args).toContain('+b');
  });
});
