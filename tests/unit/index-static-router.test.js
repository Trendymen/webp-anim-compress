import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('index static router: non-webp/gif uses StaticCompressor', () => {
  it('jpg -> jpg path delegates to StaticCompressor', async () => {
    const tmp = path.join(process.cwd(), '.vitest-static-router');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.jpg');
    const outP = path.join(tmp, 'a.jpg');
    fs.writeFileSync(inP, 'x');

    const sc = await import('../../src/core/static-compressor.js');
    vi.spyOn(sc.default.prototype, 'compress').mockImplementation(async (_i, o) => { fs.writeFileSync(o, 'o'); return { output: o }; });
    const { compressImage } = await import('../../src/index.js');
    const res = await compressImage({ input: inP, output: outP });
    expect(res.output).toBe(outP);
    expect(fs.existsSync(outP)).toBe(true);
  });
});
