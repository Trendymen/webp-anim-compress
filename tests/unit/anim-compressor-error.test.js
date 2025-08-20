import { describe, it, expect, vi } from 'vitest';
import AnimCompressor from '../../src/core/anim-compressor.js';
import SystemUtils from '../../src/utils/system.js';
import Logger from '../../src/utils/logger.js';
import fs from 'fs';
import path from 'path';

const logger = new Logger({ silent: true, level: 'error' });

describe('AnimCompressor error branch', () => {
  it('throws when cwebp does not produce output', async () => {
    const tmp = path.join(process.cwd(), '.vitest-anim-err');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const frame = path.join(tmp, 'f1.webp');
    fs.writeFileSync(frame, 'x');

    // Do not create output file in runAsync mock
    vi.spyOn(SystemUtils, 'runAsync').mockResolvedValue({ status: 0, stdout: '', stderr: '' });

    const ac = new AnimCompressor(logger);
    await expect(ac.compressFrames([frame], path.join(tmp, 'out'), { quality: 80 }))
      .rejects.toThrow(/压缩第 1 帧失败/);
  });
});
