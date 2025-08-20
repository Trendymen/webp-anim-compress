import { describe, it, expect, vi } from 'vitest';
import path from 'path';

describe('index animated error and dry-run warn branches', () => {
  it('throws when input/output missing', async () => {
    const { compressAnimatedWebP } = await import('../../src/index.js');
    await expect(compressAnimatedWebP({})).rejects.toThrow(/必须提供 input 和 output 参数/);
  });

  it('dry-run warns when input not exists', async () => {
    const { compressAnimatedWebP } = await import('../../src/index.js');
    const Logger = (await import('../../src/utils/logger.js')).default;
    const spy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(()=>{});
    const res = await compressAnimatedWebP({ input: path.join(process.cwd(), '.no-such-file.webp'), output: '.x.webp', dryRun: true });
    expect(res.dryRun).toBe(true);
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
