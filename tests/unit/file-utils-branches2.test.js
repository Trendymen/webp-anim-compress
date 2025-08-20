import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

let FileUtils;

describe('FileUtils additional branches', () => {
  const tmp = path.join(process.cwd(), 'tests', '.tmp', 'file-utils');

  beforeEach(async () => {
    FileUtils = (await import('../../src/utils/file.js')).default;
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
  });

  it('prepareOutputFile returns false on invalid path (non-string)', () => {
    expect(FileUtils.prepareOutputFile(null)).toBe(false);
  });

  it('remove catches errors silently', () => {
    const target = path.join(tmp, 'dir');
    fs.mkdirSync(target);
    // make rmSync throw by spying and throwing
    const spy = vi.spyOn(fs, 'rmSync').mockImplementation(() => { throw new Error('denied'); });
    FileUtils.remove(target);
    spy.mockRestore();
  });

  it('validateFile throws when file not exists', () => {
    expect(() => FileUtils.validateFile(path.join(tmp, 'nope.png'), ['.png'])).toThrow(/文件不存在/);
  });

  it('copyFile and moveFile throw paths', () => {
    const src = path.join(tmp, 'a.txt');
    const dst = path.join(tmp, 'b.txt');
    fs.writeFileSync(src, 'hello');
    const spyCopy = vi.spyOn(fs, 'copyFileSync').mockImplementation(() => { throw new Error('copy err'); });
    expect(() => FileUtils.copyFile(src, dst)).toThrow(/文件复制失败/);
    spyCopy.mockRestore();

    const spyRename = vi.spyOn(fs, 'renameSync').mockImplementation(() => { throw new Error('rename err'); });
    const spyCopy2 = vi.spyOn(FileUtils, 'copyFile').mockImplementation(() => { throw new Error('copy2 err'); });
    expect(() => FileUtils.moveFile(src, dst)).toThrow(/文件移动失败/);
    spyRename.mockRestore();
    spyCopy2.mockRestore();
  });
});
