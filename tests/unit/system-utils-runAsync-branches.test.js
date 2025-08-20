import { describe, it, expect, vi } from 'vitest';

// Mock child_process module to safely control spawn behavior
vi.mock('child_process', () => {
  return {
    spawn: (...args) => {
      const handlers = {};
      const stdout = { on: (ev, cb) => { handlers[`stdout:${ev}`] = cb; } };
      const stderr = { on: (ev, cb) => { handlers[`stderr:${ev}`] = cb; } };
      const emitter = {
        stdout,
        stderr,
        on: (ev, cb) => { handlers[ev] = cb; },
      };
      // emit events asynchronously
      setTimeout(() => {
        if (handlers['stderr:data']) handlers['stderr:data'](Buffer.from('ERR!'));
        if (handlers['close']) handlers['close'](undefined, null); // undefined code branch
      }, 0);
      return emitter;
    },
    spawnSync: vi.fn(() => ({ status: 0, stdout: '', stderr: '' })),
  };
});

describe('SystemUtils.runAsync stderr accumulation and undefined close code', () => {
  it('resolves with status 0 when throwOnError=false even if stderr present', async () => {
    const SystemUtils = (await import('../../src/utils/system.js')).default;
    // 使 which 返回一个可执行文件路径，从而进入 spawn 分支并积累 stderr
    vi.spyOn(SystemUtils, 'which').mockReturnValue('/bin/echo');
    const res = await SystemUtils.runAsync('echo', ['hi'], { throwOnError: false, stdio: 'pipe' });
    expect(res.status).toBe(0);
    expect(res.stderr).toContain('ERR!');
  });
});
