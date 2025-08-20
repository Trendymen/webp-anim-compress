import { describe, it, expect } from 'vitest';
import SystemUtils from '../../src/utils/system.js';

describe('SystemUtils more', () => {
  it('runAsync resolves on success', async () => {
    const res = await SystemUtils.runAsync(process.execPath, ['-e', 'process.stdout.write("ok"); process.exit(0)'], { stdio: 'pipe' });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('ok');
  });

  it('runAsync resolves with status when throwOnError=false and spawn error', async () => {
    const res = await SystemUtils.runAsync('definitely-not-a-real-command-xyz', [], { throwOnError: false });
    expect(res.status).not.toBe(0);
  });

  it('checkCommands aggregates map and getSystemInfo returns basics', () => {
    const res = SystemUtils.checkCommands({ node: 'Node.js' });
    expect(res).toHaveProperty('node');
    const info = SystemUtils.getSystemInfo();
    expect(info).toHaveProperty('platform');
    expect(info).toHaveProperty('cpus');
  });
});
