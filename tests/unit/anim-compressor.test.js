import { describe, it, expect, vi } from 'vitest';
import AnimCompressor from '../../src/core/anim-compressor.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';
import fs from 'fs';
import path from 'path';

const logger = new Logger({ silent: true, level: 'error' });

describe('AnimCompressor', () => {
  it('compressFrames runs cwebp per frame (mocked)', async () => {
    const tmp = path.join(process.cwd(), '.vitest-tmp-anim');
    fs.rmSync(tmp, { force: true, recursive: true });
    fs.mkdirSync(tmp, { recursive: true });

    const frames = [path.join(tmp, 'f1.webp'), path.join(tmp, 'f2.webp')];
    frames.forEach((p)=>fs.writeFileSync(p, 'data'));

    // Create fake outputs when runAsync is called
    vi.spyOn(SystemUtils, 'runAsync').mockImplementation(async (cmd, args) => {
      const outIndex = args.indexOf('-o');
      if (outIndex >= 0 && args[outIndex+1]) {
        fs.writeFileSync(args[outIndex+1], 'out');
      }
      return { status: 0 };
    });

    const ac = new AnimCompressor(logger);
    const out = await ac.compressFrames(frames, path.join(tmp, 'out'), { quality: 80, concurrency: 2 });
    expect(out.length).toBe(2);
    out.forEach((p)=> expect(fs.existsSync(p)).toBe(true));
  });
});
