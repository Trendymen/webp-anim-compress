import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';
import { compressImage } from '../../src/index.js';
import SystemUtils from '../../src/utils/system.js';

describe('index gif handling', () => {
  it('gif -> webp uses gif2webp when available', async () => {
    const tmp = path.join(process.cwd(), '.vitest-gif3');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.gif');
    const outP = path.join(tmp, 'a.webp');
    fs.writeFileSync(inP, 'gif');
    vi.spyOn(SystemUtils, 'checkCommand').mockImplementation((cmd) => ({ available: cmd === 'gif2webp', path: '/usr/bin/'+cmd, name: cmd }));
    vi.spyOn(SystemUtils, 'run').mockImplementation((cmd, args) => { fs.writeFileSync(outP, 'out'); return { status: 0 }; });
    const res = await compressImage({ input: inP, output: outP, quality: 75 });
    expect(res.output).toBe(outP);
    expect(fs.existsSync(outP)).toBe(true);
  });
});
