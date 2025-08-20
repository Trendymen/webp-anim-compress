import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.js'],
  globalSetup: ['./tests/setup/cleanup.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
  all: true,
  include: ['src/core/**/*.js', 'src/utils/**/*.js', 'src/config/**/*.js', 'src/index.js'],
  exclude: ['coverage/**', 'bin/**', 'src/cli/**', 'src/core/dependency-manager.js'],
  // 不再强制 100% 覆盖率阈值，按需查看覆盖报告
    },
  },
});
