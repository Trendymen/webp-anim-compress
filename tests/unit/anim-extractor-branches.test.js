import { describe, it, expect, vi } from 'vitest';
import AnimExtractor from '../../src/core/anim-extractor.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'error' });

describe('AnimExtractor branch coverage for defaults', () => {
  it('falls back when missing numeric fields in frame details', () => {
    const sample = `Canvas size: 5 x 7\nNumber of frames: 2\nLoop count: 0\nBackground color: 0x01020304\n  1:   x   y   yes        a       b       50 background    yes      10    lossless\n  2:   1   2   yes        -       -       - none    no      10    lossless\n`;
    vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 0, stdout: sample, stderr: '' });
    const ex = new AnimExtractor(logger);
    const info = ex.getAnimationInfo('foo.webp');
    expect(info.frameDurations.length).toBe(2);
    expect(info.frameDetails[0].xOffset).toBe(0);
    expect(info.frameDetails[0].yOffset).toBe(0);
    expect(info.frameDetails[0].width).toBe(0);
    expect(info.frameDetails[0].height).toBe(0);
    expect(info.frameDetails[0].dispose).toBe('background');
    expect(info.frameDetails[0].blend).toBe('+b');
    expect(info.frameDetails[1].duration).toBe(100);
    expect(info.frameDetails[1].blend).toBe('-b');
  });

  it('extractMetadata null branches for zero-sized artifacts', () => {
    const fs = require('fs');
    const path = require('path');
    const tmp = `${process.cwd()}/.vitest-ex-meta-branches`;
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const input = `${tmp}/in.webp`;
    fs.writeFileSync(input, 'x');
    vi.spyOn(SystemUtils, 'run').mockImplementation((_c, args) => {
      const outIdx = args.indexOf('-o');
      if (outIdx >= 0) fs.writeFileSync(args[outIdx + 1], ''); // write empty files
      return { status: 0 };
    });
    const ex = new AnimExtractor(logger);
    const m = ex.extractMetadata(input, tmp);
    expect(m.icc).toBe(null);
    expect(m.exif).toBe(null);
    expect(m.xmp).toBe(null);
  });
});
