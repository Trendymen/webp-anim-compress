import { describe, it, expect, vi } from 'vitest';
import AnimExtractor from '../../src/core/anim-extractor.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';

const logger = new Logger({ silent: true, level: 'error' });

describe('AnimExtractor error branch in extractFrames', () => {
  it('throws when a frame file is not created by webpmux', () => {
    const ex = new AnimExtractor(logger);
    const tmp = `${process.cwd()}/.vitest-extract-err`;
    const input = `${tmp}/in.webp`;
    const framesDir = `${tmp}/frames`;
    const fs = require('fs');
    const path = require('path');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    fs.writeFileSync(input, 'x');

    // Mock run to NOT write files
    vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 0 });

    expect(() => ex.extractFrames(input, framesDir, 1)).toThrow(/提取第 1 帧失败/);
  });
});
