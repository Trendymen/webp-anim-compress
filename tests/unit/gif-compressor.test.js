import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import GifCompressor from '../../src/core/gif-compressor.js';
import SystemUtils from '../../src/utils/system.js';
import FileUtils from '../../src/utils/file.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'info' });

describe('GifCompressor', () => {
  it('builds args and succeeds', () => {
    const tmp = path.join(process.cwd(), '.vitest-gif');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.gif');
    const outP = path.join(tmp, 'b.gif');
    fs.writeFileSync(inP, 'gif');
    const runSpy = vi.spyOn(SystemUtils, 'run').mockImplementation((cmd, args) => {
      // args should include lossy/colors/loop handling
      expect(args.join(' ')).toContain('-O3');
      expect(args.join(' ')).toContain('-o');
      return { status: 0 };
    });
    vi.spyOn(FileUtils, 'getFileSize').mockImplementation((p) => p === inP ? 100 : 60);
    const gc = new GifCompressor(logger);
    const res = gc.compress(inP, outP, { lossy: 30, colors: 128, loop: 0, keepMetadata: false });
    expect(res.output).toBe(outP);
    expect(runSpy).toHaveBeenCalled();
  });

  it('throws when gifsicle fails', () => {
    const tmp = path.join(process.cwd(), '.vitest-gif2');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.gif');
    const outP = path.join(tmp, 'b.gif');
    fs.writeFileSync(inP, 'gif');
    vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 1 });
    const gc = new GifCompressor(logger);
    expect(() => gc.compress(inP, outP, {})).toThrow(/gifsicle/);
  });
});
