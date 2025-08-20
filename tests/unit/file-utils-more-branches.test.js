import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import FileUtils from '../../src/utils/file.js';

describe('FileUtils additional branches', () => {
  it('formatFileSize boundaries', () => {
    expect(FileUtils.formatFileSize(1024)).toMatch(/1 (KB|kB)/);
    expect(FileUtils.formatFileSize(1024*1024)).toMatch(/1 (MB|mB)/);
    expect(FileUtils.formatFileSize(1024*1024*1024)).toMatch(/1 (GB|gB)/);
  });

  it('getFileInfo error path', () => {
    const tmp = path.join(process.cwd(), '.vitest-fileinfo-err');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const file = path.join(tmp, 'f.txt');
    fs.writeFileSync(file, 'x');
    // Monkey-patch fs.statSync to throw once
    const orig = fs.statSync;
    fs.statSync = () => { throw new Error('boom'); };
    try {
      expect(() => FileUtils.getFileInfo(file)).toThrow(/无法获取文件信息/);
    } finally {
      fs.statSync = orig;
    }
  });
});
