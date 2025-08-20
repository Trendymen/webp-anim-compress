import { describe, it, expect, vi } from 'vitest';
import SystemUtils from '../../src/utils/system.js';

describe('SystemUtils platform and error branches', () => {
  it('run throws on non-zero unless throwOnError=false', () => {
    // Call a likely-nonexistent command to trigger failure
    expect(() => SystemUtils.run('definitely-not-a-real-cmd', [])).toThrow();
    const r = SystemUtils.run('definitely-not-a-real-cmd', [], { throwOnError: false });
    expect(r.status).not.toBe(0);
  });

  it('checkCommand returns unavailable when which returns null', () => {
    vi.spyOn(SystemUtils, 'which').mockReturnValue(null);
    const r = SystemUtils.checkCommand('foo');
    expect(r.available).toBe(false);
  });
});
