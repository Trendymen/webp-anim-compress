import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('index gif path on mac auto-install attempt', () => {
  it('does not invoke system installer; proceeds without gifsicle', async () => {
    const tmp = path.join(process.cwd(), '.vitest-gif-mac');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'a.gif');
    const outP = path.join(tmp, 'a.gif');
    fs.writeFileSync(inP, 'gif');

    const SystemUtils = (await import('../../src/utils/system.js')).default;
    vi.spyOn(SystemUtils, 'checkCommand').mockImplementation((cmd)=>({ available: false, path: null, name: cmd }));
  vi.spyOn(SystemUtils, 'isMac').mockReturnValue(true);
  vi.spyOn(SystemUtils, 'which').mockReturnValue(null);
    const runSpy = vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 0 });

    const Logger = (await import('../../src/utils/logger.js')).default;
    vi.spyOn(Logger.prototype, 'info').mockImplementation(()=>{});
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(()=>{});

    const gifCompressor = await import('../../src/core/gif-compressor.js');
    vi.spyOn(gifCompressor.default.prototype, 'compress').mockResolvedValue({ output: outP });

    const { compressImage } = await import('../../src/index.js');
    const res = await compressImage({ input: inP, output: outP });
    expect(res.output).toBe(outP);
  expect(runSpy).not.toHaveBeenCalled();
  });
});
