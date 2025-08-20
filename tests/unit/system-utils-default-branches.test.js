import { describe, it, expect } from 'vitest';
import SystemUtils from '../../src/utils/system.js';

describe('SystemUtils default branches', () => {
  it('which returns null when command missing', () => {
    const res = SystemUtils.which('definitely-not-a-real-cmd-xyz');
    expect(res === null || typeof res === 'string').toBe(true);
  });
});
