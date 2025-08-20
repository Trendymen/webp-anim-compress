import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('index gif -> jpg static export path', () => {
  it('delegates to StaticCompressor for non-gif/webp targets', async () => {
    const tmp = path.join(process.cwd(), '.vitest-gif-to-jpg');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.gif');
    const outP = path.join(tmp, 'a.jpg');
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
