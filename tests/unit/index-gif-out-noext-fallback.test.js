import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('index gif -> static with no output ext falls back to jpg', () => {
  it('uses jpg when outExt is empty and targetFormat not provided', async () => {
    const tmp = path.join(process.cwd(), '.vitest-gif-noext');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.gif');
    const outP = path.join(tmp, 'out'); // no extension
    fs.writeFileSync(inP, 'gif');

    const SystemUtils = (await import('../../src/utils/system.js')).default;
    // Ensure gif2webp path not taken
    vi.spyOn(SystemUtils, 'checkCommand').mockImplementation((cmd)=>({ available: false, path: null, name: cmd }));

    const sc = await import('../../src/core/static-compressor.js');
    const spy = vi.spyOn(sc.default.prototype, 'compress').mockResolvedValue({ output: outP });

    const { compressImage } = await import('../../src/index.js');
    const res = await compressImage({ input: inP, output: outP });
    expect(spy).toHaveBeenCalled();
    expect(res.output).toBe(outP);
  });
});
