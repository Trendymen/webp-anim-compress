import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('index gif -> webp with loop adds -loop arg', () => {
  it('passes -loop to gif2webp when loop provided', async () => {
    const tmp = path.join(process.cwd(), '.vitest-gif-loop');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.gif');
    const outP = path.join(tmp, 'a.webp');
    fs.writeFileSync(inP, 'gif');
    const SystemUtils = (await import('../../src/utils/system.js')).default;
    vi.spyOn(SystemUtils, 'checkCommand').mockImplementation((cmd)=>({ available: cmd==='gif2webp', path: '/usr/bin/'+cmd, name: cmd }));
    const runSpy = vi.spyOn(SystemUtils, 'run').mockImplementation((cmd, args) => { fs.writeFileSync(outP, 'ok'); return { status: 0 }; });
    const { compressImage } = await import('../../src/index.js');
    const res = await compressImage({ input: inP, output: outP, loop: 0, quality: 80 });
    expect(res.output).toBe(outP);
    const call = runSpy.mock.calls[0];
    expect(call[0]).toBe('gif2webp');
    expect(call[1][0]).toBe('-loop');
    expect(call[1][1]).toBe('0');
  });
});
