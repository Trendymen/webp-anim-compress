import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import FileUtils from '../../src/utils/file.js';

describe('FileUtils uncommon branches', () => {
  it('prepareOutputFile returns false for invalid path', () => {
    // @ts-ignore
    expect(FileUtils.prepareOutputFile(null)).toBe(false);
    // @ts-ignore
    expect(FileUtils.prepareOutputFile(123)).toBe(false);
  });

  it('moveFile falls back to copy+remove when rename fails', () => {
    const tmp = path.join(process.cwd(), '.vitest-file-utils');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const a = path.join(tmp, 'a.txt');
    const b = path.join(tmp, 'b.txt');
    fs.writeFileSync(a, 'x');

  // Stub renameSync to throw
  const fsMod = require('fs');
  const spy = vi.spyOn(fsMod, 'renameSync').mockImplementation(() => { throw new Error('denied'); });
  const dest = path.join(tmp, 'no', 'b.txt');
  // Ensure parent dir for copy fallback exists
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const res = FileUtils.moveFile(a, dest);
    expect(res).toBe(true);
    expect(fs.existsSync(dest)).toBe(true);
  spy.mockRestore();
  });
});
