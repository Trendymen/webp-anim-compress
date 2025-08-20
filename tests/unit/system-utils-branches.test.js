import { describe, it, expect, vi } from 'vitest';

// 必须在导入被测模块之前 mock child_process
vi.mock('child_process', async (orig) => {
  const mod = await orig();
  return {
    ...mod,
    spawnSync: (...args) => ({ status: 1, error: null, stderr: '' }),
  };
});

import SystemUtils from '../../src/utils/system.js';

describe('SystemUtils extra branches', () => {
  it('run throws not-found hint when command cannot be resolved', () => {
    expect(() => SystemUtils.run('nope', ['x'])).toThrow(/未找到可执行文件: nope/);
  });
});
