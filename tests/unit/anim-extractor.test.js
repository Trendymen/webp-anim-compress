import { describe, it, expect, vi } from 'vitest';
import AnimExtractor from '../../src/core/anim-extractor.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'error' });

describe('AnimExtractor', () => {
  it('parses webpmux -info output', () => {
    const sample = `Canvas size: 320 x 240
Number of frames: 3
Loop count: 0
Background color: 0xFFFFFFFF
  1:   268   392   yes        2       10       33 background    no      66794    lossless\n`;
    vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 0, stdout: sample, stderr: '' });
    const ex = new AnimExtractor(logger);
    const info = ex.getAnimationInfo('fake.webp');
    expect(info.frames).toBe(3);
    expect(info.bgcolor).toBe('255,255,255,255');
  });
});
