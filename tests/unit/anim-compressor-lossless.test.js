import { describe, it, expect, vi } from 'vitest';
import AnimCompressor from '../../src/core/anim-compressor.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';
import fs from 'fs';
import path from 'path';

const logger = new Logger({ silent: true, level: 'error' });

describe('AnimCompressor lossless branch', () => {
  it('passes -lossless to cwebp and writes outputs', async () => {
    const tmp = path.join(process.cwd(), '.vitest-anim-lossless');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const frames = [path.join(tmp, 'f1.png')];
    fs.writeFileSync(frames[0], 'x');

    const captured = { args: [] };
    vi.spyOn(SystemUtils, 'runAsync').mockImplementation(async (_cmd, args) => {
      captured.args = args;
      const outIdx = args.indexOf('-o');
      if (outIdx >= 0) fs.writeFileSync(args[outIdx + 1], 'o');
      return { status: 0 };
    });

    const ac = new AnimCompressor(logger);
    const outs = await ac.compressFrames(frames, path.join(tmp, 'o'), { lossless: true });
    expect(outs.length).toBe(1);
    expect(captured.args.includes('-lossless')).toBe(true);
  });
});
