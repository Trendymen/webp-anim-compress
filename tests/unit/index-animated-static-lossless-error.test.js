import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('index static webp branches (lossless and missing output error)', () => {
  it('static webp with lossless encodes via cwebp', async () => {
    const tmp = path.join(process.cwd(), '.vitest-webp-static');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'in.webp');
    const outP = path.join(tmp, 'out.webp');
    fs.writeFileSync(inP, 'x');

    const SystemUtils = (await import('../../src/utils/system.js')).default;
    vi.spyOn(SystemUtils, 'run').mockImplementation((_cmd, args) => {
      const idx = args.indexOf('-o');
      if (idx >= 0 && args[idx+1]) fs.writeFileSync(args[idx+1], 'o');
      return { status: 0 };
    });

  // 跳过依赖安装检查（与本地/npm-only 策略对齐）
  const DM = await import('../../src/core/dependency-manager.js');
  vi.spyOn(DM.default.prototype, 'ensureToolsInstalled').mockReturnValue(true);
  const { compressAnimatedWebP } = await import('../../src/index.js');
    const res = await compressAnimatedWebP({ input: inP, output: outP, lossless: true });
    expect(res.output).toBe(outP);
  });

  it('throws when static webp output not written', async () => {
    const tmp = path.join(process.cwd(), '.vitest-webp-static2');
    fs.rmSync(tmp, { recursive: true, force: true });
    fs.mkdirSync(tmp, { recursive: true });
    const inP = path.join(tmp, 'in.webp');
    const outP = path.join(tmp, 'out.webp');
    fs.writeFileSync(inP, 'x');

    const SystemUtils = (await import('../../src/utils/system.js')).default;
    vi.spyOn(SystemUtils, 'run').mockReturnValue({ status: 0 });

  // 跳过依赖安装检查
  const DM = await import('../../src/core/dependency-manager.js');
  vi.spyOn(DM.default.prototype, 'ensureToolsInstalled').mockReturnValue(true);
  const { compressAnimatedWebP } = await import('../../src/index.js');
    await expect(compressAnimatedWebP({ input: inP, output: outP, lossless: false })).rejects.toThrow(/输出文件不存在/);
  });
});
