import { describe, it, expect } from 'vitest';
import FileUtils from '../../src/utils/file.js';
import fs from 'fs';
import path from 'path';

describe('FileUtils edge cases', () => {
  it('prepareOutputFile handles falsy and ensures dir', () => {
    expect(FileUtils.prepareOutputFile(null)).toBe(false);
    const dir = path.join(process.cwd(), '.vitest-file-edge');
    const out = path.join(dir, 'a.txt');
    FileUtils.prepareOutputFile(out, { overwrite: true, ensureDir: true });
    fs.writeFileSync(out, 'x');
    // second call should remove and recreate
    FileUtils.prepareOutputFile(out, { overwrite: true, ensureDir: true });
    fs.writeFileSync(out, 'x');
    expect(fs.existsSync(out)).toBe(true);
  });
});
