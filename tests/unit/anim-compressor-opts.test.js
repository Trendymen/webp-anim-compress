import { describe, it, expect, vi } from 'vitest';
import AnimCompressor from '../../src/core/anim-compressor.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';
import fs from 'fs';
import path from 'path';

const logger = new Logger({ silent: true, level: 'error' });

describe('AnimCompressor options default branch', () => {
  it('handles undefined options (options || {})', async () => {
    const tmp = path.join(process.cwd(), '.vitest-anim-opts');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const frames = [path.join(tmp, 'f1.webp')];
    fs.writeFileSync(frames[0], 'x');

    vi.spyOn(SystemUtils, 'runAsync').mockImplementation(async (_c, args) => {
      const outIdx = args.indexOf('-o');
      if (outIdx >= 0) fs.writeFileSync(args[outIdx + 1], 'o');
      return { status: 0 };
    });

    const ac = new AnimCompressor(logger);
    const outs = await ac.compressFrames(frames, path.join(tmp, 'out'));
    expect(outs.length).toBe(1);
  });
});
