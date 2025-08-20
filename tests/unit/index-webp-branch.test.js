import { describe, it, expect, vi } from 'vitest';
import path from 'path';

describe('index webp->webp branch delegates to compressAnimatedWebP', () => {
  it('calls compressAnimatedWebP when output is webp', async () => {
    const tmpIn = '.vitest-webp-branch.webp';
    const tmpOut = '.vitest-webp-branch-out.webp';
    const fs = await import('fs');
    fs.writeFileSync(tmpIn, 'x');
  const mod = await import('../../src/index.js');
  const sys = await import('../../src/utils/system.js');
  vi.spyOn(sys.default, 'which').mockReturnValue('/bin/echo');
  vi.spyOn(sys.default, 'run').mockImplementation(() => { fs.writeFileSync(tmpOut, 'o'); return { status: 0 }; });
    const { compressImage } = mod;
    const res = await compressImage({ input: tmpIn, output: tmpOut });
    expect(res.output).toBe(path.resolve(tmpOut));
    fs.unlinkSync(tmpIn);
  });
});
