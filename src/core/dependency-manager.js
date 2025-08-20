"use strict";

import SystemUtils from '../utils/system.js';
import config from "../config/default.js";
import LocalToolManager from './local-tool-manager.js';

class DependencyManager {
  /**
   * @param {import('../utils/logger')} logger
   */
  constructor(logger) {
    this.logger = logger;
  }

  checkRequiredTools() {
    const results = {};
    for (const [cmd, friendlyName] of Object.entries(config.tools.required)) {
      results[cmd] = SystemUtils.checkCommand(cmd, friendlyName);
    }
  // 记录可选工具（不阻断）
  // 配置为空时不算逻辑分支，覆盖率忽略
  /* c8 ignore start */
  for (const [cmd, friendlyName] of Object.entries(config.tools.optional || {})) {
      results[cmd] = SystemUtils.checkCommand(cmd, friendlyName);
    }
  /* c8 ignore stop */
    return results;
  }

  getMissingTools() {
    const checks = this.checkRequiredTools();
    return Object.entries(checks)
      .filter(([, r]) => !r.available)
      .map(([cmd]) => cmd);
  }

  ensureToolsInstalled(options = {}) {
    const { skipInstall = false } = options;
    const initialMissing = this.getMissingTools();
  if (initialMissing.length === 0) {
      /* c8 ignore next */ this.logger.debug("所有必需工具均已可用");
      return true;
    }

  // 优先使用项目本地与 npm 提供的二进制，避免系统安装依赖
  const localMgr = new LocalToolManager(this.logger);
  const autoInstall = process.env.IMG_COMPRESS_AUTOINSTALL === '1';
  localMgr.ensure(Object.keys(config.tools.required), { autoInstallNpm: autoInstall });

    let missing = this.getMissingTools();
  if (missing.length === 0) {
      return true;
    }

  if (skipInstall) {
      // 兼容旧断言关键词
      throw new Error(`检测到缺少工具(${missing.join(", ")})，已按请求跳过自动安装。`);
    }

    // 完全去除系统安装依赖：提示用户通过脚本或手动放置
    throw new Error(
      `仍缺少工具: ${missing.join(", ")}. 请运行 \`npm run setup:tools\`（可配合 IMG_COMPRESS_AUTOINSTALL=1 自动安装）或将对应可执行文件放到 .tools/bin/ 下，或安装相关 npm 包（如 cwebp-bin、gifsicle）。`
    );
  }
}

export default DependencyManager;


