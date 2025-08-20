import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import FileUtils from '../../src/utils/file.js';

const tmp = path.join(process.cwd(), '.vitest-tmp-file');

describe('FileUtils more branches', () => {
  it('prepareOutputFile ensures dir and overwrites existing file', () => {
    const out = path.join(tmp, 'a', 'b', 'c.txt');
    FileUtils.prepareOutputFile(out, { overwrite: true, ensureDir: true });
    fs.writeFileSync(out, '1');
    FileUtils.prepareOutputFile(out, { overwrite: true, ensureDir: true });
    expect(fs.existsSync(out)).toBe(false);
  });

  it('validateFile fails on unsupported extension', () => {
    const f = path.join(tmp, 'x.unknown');
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, 'x');
    expect(() => FileUtils.validateFile(f, ['.png'])).toThrow(/不支持的文件格式/);
  });

  it('getFileInfo returns null for non-exist and throws for non-file dir', () => {
    const no = path.join(tmp, 'nope');
    expect(FileUtils.getFileInfo(no)).toBe(null);
    const dir = path.join(tmp, 'dir');
    fs.mkdirSync(dir, { recursive: true });
    expect(() => FileUtils.validateFile(dir)).toThrow(/路径不是文件/);
  });

  it('createTempDir uses prefix and returns a folder', () => {
    const base = path.join(tmp, 'base');
    const d = FileUtils.createTempDir(base, 'pref');
    expect(d.includes('pref-')).toBe(true);
    expect(fs.existsSync(d)).toBe(true);
  });
});
