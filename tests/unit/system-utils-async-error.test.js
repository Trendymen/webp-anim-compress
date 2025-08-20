import { describe, it, expect } from 'vitest';
import SystemUtils from '../../src/utils/system.js';

describe('SystemUtils runAsync error branch', () => {
  it('rejects when command not found and throwOnError default', async () => {
    await expect(SystemUtils.runAsync('definitely-not-a-real-cmd-xyz', [])).rejects.toBeTruthy();
  });
});
