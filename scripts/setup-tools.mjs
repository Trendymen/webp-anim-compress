#!/usr/bin/env node
"use strict";

import config from '../src/config/default.js';
import Logger from '../src/utils/logger.js';
import LocalToolManager from '../src/core/local-tool-manager.js';
import SystemUtils from '../src/utils/system.js';

const logger = new Logger({ level: 'info', silent: false });

async function main() {
  logger.info('准备在本地 .tools/bin 里就绪所需工具（仅使用 npm 或手动放置）');

  const required = Object.keys(config.tools.required || {});
  const optional = Object.keys(config.tools.optional || {});
  const all = [...new Set([...required, ...optional])];

  const ltm = new LocalToolManager(logger);
  const autoInstall = process.env.IMG_COMPRESS_AUTOINSTALL === '1';
  if (autoInstall) {
    logger.info(`已启用自动安装（IMG_COMPRESS_AUTOINSTALL=1），包管理器: ${process.env.IMG_COMPRESS_PKG_MGR || 'npm'}`);
  }
  await ltm.ensure(all, { autoInstallNpm: autoInstall });

  // 检查结果
  const checkMap = SystemUtils.checkCommands({
    ...Object.fromEntries(required.map(k => [k, config.tools.required[k]])),
    ...Object.fromEntries(optional.map(k => [k, config.tools.optional[k]])),
  });

  let missingRequired = [];
  for (const [cmd, info] of Object.entries(checkMap)) {
    if (info.available) {
      logger.success(`${cmd} 可用: ${info.path}`);
    } else {
      const isReq = required.includes(cmd);
      const tag = isReq ? '必需' : '可选';
      logger.warn(`${cmd} (${tag}) 未就绪；可安装对应 npm 包或将可执行文件放到 .tools/bin/`);
      if (isReq) missingRequired.push(cmd);
    }
  }

  if (missingRequired.length) {
    logger.warn(`仍缺少必需工具: ${missingRequired.join(', ')}。功能可能受限，请按 README 准备工具。`);
  } else {
    logger.success('必需工具已就绪。');
  }
}

main().catch((err) => {
  // 不抛出致命错误，打印日志并以 0 退出，避免阻断安装流程
  logger.error(`setup:tools 发生错误: ${err?.message || err}`);
  process.exit(0);
});
