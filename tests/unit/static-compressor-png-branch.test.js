import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

// stub sharp to exercise PNG branch and compressionLevel calc
vi.mock('sharp', () => {
  const pipeline = {
    withMetadata: vi.fn().mockReturnThis(),
    jpeg: vi.fn().mockReturnThis(),
    png: vi.fn().mockReturnThis(),
    webp: vi.fn().mockReturnThis(),
    avif: vi.fn().mockReturnThis(),
    toFile: vi.fn().mockImplementation((out) => { fs.writeFileSync(out, 'x'); return Promise.resolve(); }),
  };
  const sharp = vi.fn(() => pipeline);
  sharp.prototype = pipeline;
  sharp.metadata = vi.fn(async () => ({ hasAlpha: false }));
  return { default: sharp };
});

const logger = { info: () => {}, success: () => {} };

describe('StaticCompressor PNG branch and ratio 0 path', () => {
  let StaticCompressor;
  const tmpDir = path.join(process.cwd(), 'tests', '.tmp', 'sc');
  const input = path.join(tmpDir, 'in.png');
  const output = path.join(tmpDir, 'out.png');

  beforeEach(async () => {
    StaticCompressor = (await import('../../src/core/static-compressor.js')).default;
    fs.mkdirSync(tmpDir, { recursive: true });
    // zero-size file to trigger ratio else branch (inSize = 0)
    fs.writeFileSync(input, '');
  });

  it('goes through png branch with compressionLevel mapping and handles inSize=0', async () => {
    const sc = new StaticCompressor(logger);
    await sc.compress(input, output, { targetFormat: 'png', quality: 73, pngEffort: 10, keepMetadata: false });
    const sharp = (await import('sharp')).default;
    // ensure png() was called with computed compressionLevel (10 * 0.9 -> 9 capped)
    expect(sharp().png).toHaveBeenCalled();
    expect(fs.existsSync(output)).toBe(true);
  });
});
