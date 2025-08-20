import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';

// mock SystemUtils before importing AnimExtractor
vi.mock('../../src/utils/system.js', () => ({
  default: {
    run: vi.fn((cmd, args, options) => {
      // Return crafted stdout for webpmux -info to simulate missing dispose and blend fields
      const out = [
        'Canvas size: 10 x 10',
        'Number of frames: 1',
        'Background color: 0x11223344',
        // columns: idx: width height alpha x y duration (missing dispose/blend)
        '  1:   10   10   yes        0        0       33',
      ].join('\n');
      return { status: 0, stdout: out, stderr: '' };
    })
  }
}));

// lightweight fake logger
const logger = { info: () => {}, success: () => {}, progress: () => {} };

describe('AnimExtractor branches 2', () => {
  let AnimExtractor;
  beforeEach(async () => {
    AnimExtractor = (await import('../../src/core/anim-extractor.js')).default;
  });

  it('getAnimationInfo sets dispose fallback to "none" when missing', () => {
    const extractor = new AnimExtractor(logger);
    const info = extractor.getAnimationInfo('dummy.webp');
    expect(info.frames).toBe(1);
    expect(info.frameDetails).toHaveLength(1);
    expect(info.frameDetails[0].dispose).toBe('none');
  });
});

describe('AnimExtractor extractMetadata xmp present path', () => {
  let AnimExtractor;
  const tmp = path.join(process.cwd(), '.tmp-test-extractor');
  beforeEach(async () => {
    AnimExtractor = (await import('../../src/core/anim-extractor.js')).default;
    fs.mkdirSync(tmp, { recursive: true });
    // pre-create meta files to simulate presence
    fs.writeFileSync(path.join(tmp, 'meta.icc'), 'a');
    fs.writeFileSync(path.join(tmp, 'meta.exif'), 'b');
    fs.writeFileSync(path.join(tmp, 'meta.xmp'), 'c');
  });
  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('returns xmp path when file exists and has size', async () => {
    const extractor = new AnimExtractor(logger);
    // mock run to do nothing (we already created files)
    const SystemUtils = (await import('../../src/utils/system.js')).default;
    vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 0, stdout: '', stderr: '' });
    const meta = extractor.extractMetadata('dummy.webp', tmp);
    expect(meta.icc).toMatch(/meta\.icc$/);
    expect(meta.exif).toMatch(/meta\.exif$/);
    expect(meta.xmp).toMatch(/meta\.xmp$/);
  });
});
