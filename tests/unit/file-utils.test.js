import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import FileUtils from '../../src/utils/file.js';

const tmpRoot = path.join(process.cwd(), '.vitest-tmp');

describe('FileUtils', () => {
  beforeEach(() => {
    fs.rmSync(tmpRoot, { force: true, recursive: true });
    fs.mkdirSync(tmpRoot, { recursive: true });
  });
  afterEach(() => {
    fs.rmSync(tmpRoot, { force: true, recursive: true });
  });

  it('ensureDir creates directory', () => {
    const p = path.join(tmpRoot, 'a/b/c');
    expect(fs.existsSync(p)).toBe(false);
    FileUtils.ensureDir(p);
    expect(fs.existsSync(p)).toBe(true);
  });

  it('prepareOutputFile ensures dir and overwrites', () => {
    const out = path.join(tmpRoot, 'out', 'x.txt');
    FileUtils.prepareOutputFile(out);
    fs.writeFileSync(out, 'hello');
    expect(fs.existsSync(out)).toBe(true);
    // call again, should remove before write
    FileUtils.prepareOutputFile(out);
    fs.writeFileSync(out, 'world');
    const content = fs.readFileSync(out, 'utf8');
    expect(content).toBe('world');
  });

  it('validateFile checks extension list', () => {
    const p = path.join(tmpRoot, 'img.webp');
    fs.writeFileSync(p, 'data');
    const info = FileUtils.validateFile(p, ['.webp']);
    expect(info.ext.toLowerCase()).toBe('.webp');
    expect(() => FileUtils.validateFile(p, ['.jpg'])).toThrowError();
  });
});
