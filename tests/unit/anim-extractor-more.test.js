import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import AnimExtractor from '../../src/core/anim-extractor.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'error' });

describe('AnimExtractor more', () => {
  it('returns default info when webpmux -info fails', () => {
    vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 1, stdout: '', stderr: 'err' });
    const ex = new AnimExtractor(logger);
    const info = ex.getAnimationInfo('x.webp');
    expect(info.frames).toBe(0);
  });

  it('parses background in r,g,b,a form', () => {
    const sample = `Canvas size: 10 x 20\nNumber of frames: 1\nLoop count: 0\nBackground color: 1,2,3,4\n`;
    vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 0, stdout: sample, stderr: '' });
    const ex = new AnimExtractor(logger);
    const info = ex.getAnimationInfo('y.webp');
    expect(info.bgcolor).toBe('1,2,3,4');
  });

  it('extractFrames writes expected files (mocked)', () => {
    const tmp = path.join(process.cwd(), '.vitest-tmp-extract');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const ex = new AnimExtractor(logger);
    const input = path.join(tmp, 'in.webp');
    fs.writeFileSync(input, 'x');
    const framesDir = path.join(tmp, 'frames');
    vi.spyOn(SystemUtils, 'run').mockImplementation((_cmd, args) => {
      const outIdx = args.indexOf('-o');
      if (outIdx >= 0) {
        const out = args[outIdx + 1];
        fs.writeFileSync(out, 'f');
      }
      return { status: 0 };
    });
    const frames = ex.extractFrames(input, framesDir, 3);
    expect(frames.length).toBe(3);
    expect(fs.existsSync(frames[0])).toBe(true);
  });

  it('extractMetadata returns only existing artifacts', () => {
    const tmp = path.join(process.cwd(), '.vitest-tmp-meta');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const ex = new AnimExtractor(logger);
    const input = path.join(tmp, 'in.webp');
    fs.writeFileSync(input, 'x');
    vi.spyOn(SystemUtils, 'run').mockImplementation((_cmd, args) => {
      const outIdx = args.indexOf('-o');
      if (outIdx >= 0) {
        const out = args[outIdx + 1];
        if (String(out).endsWith('.icc') || String(out).endsWith('.exif')) {
          fs.writeFileSync(out, '1');
        }
      }
      return { status: 0 };
    });
    const meta = ex.extractMetadata(input, tmp);
    expect(!!meta.icc).toBe(true);
    expect(!!meta.exif).toBe(true);
    expect(meta.xmp).toBe(null);
  });
});
