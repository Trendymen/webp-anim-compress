import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import FileUtils from '../../src/utils/file.js';

describe('FileUtils exception branches', () => {
  it('exists catches fs.existsSync error', () => {
    const spy = vi.spyOn(fs, 'existsSync').mockImplementation(() => { throw new Error('fail'); });
    expect(FileUtils.exists('x')).toBe(false);
    spy.mockRestore();
  });

  it('getFileSize returns 0 on stat error', () => {
    const spy = vi.spyOn(fs, 'statSync').mockImplementation(() => { throw new Error('stat fail'); });
    expect(FileUtils.getFileSize('x')).toBe(0);
    spy.mockRestore();
  });
});
