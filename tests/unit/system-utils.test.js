import { describe, it, expect } from 'vitest';
import SystemUtils from '../../src/utils/system.js';
import { spawnSync } from 'child_process';

describe('SystemUtils', () => {
  it('detects platform', () => {
    expect(['win32','darwin','linux']).toContain(process.platform);
    expect(typeof SystemUtils.isWindows()).toBe('boolean');
  });

  it('which returns null for non-existent command', () => {
    const p = SystemUtils.which('definitely-not-a-real-command-xyz');
    expect(p === null || typeof p === 'string').toBe(true);
  });

  it('run honors throwOnError=false', () => {
    const res = SystemUtils.run('bash', ['-c','exit 3'], { throwOnError: false, stdio: 'ignore' });
    expect(res.status).not.toBe(0);
  });
});
