"use strict";

/* c8 ignore start */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import SystemUtils from '../utils/system.js';
import { spawnSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class LocalToolManager {
  constructor(logger) {
    this.logger = logger;
    this.toolsDir = process.env.IMG_COMPRESS_TOOLS_DIR || path.join(process.cwd(), '.tools');
    this.binDir = path.join(this.toolsDir, 'bin');
  this.pkgManager = process.env.IMG_COMPRESS_PKG_MGR || 'npm'; // npm|pnpm|yarn（默认 npm）
  }

  ensureDirs() {
    fs.mkdirSync(this.binDir, { recursive: true });
  }

  copyIfExists(src, dest) {
    try {
      if (!src || !fs.existsSync(src)) return false;
      fs.copyFileSync(src, dest);
      try { fs.chmodSync(dest, 0o755); } catch (_) {}
      return true;
    } catch (e) {
      this.logger?.warn?.(`复制本地工具失败: ${src} -> ${dest}: ${e?.message || e}`);
      return false;
    }
  }

  // 从 npm 包解析并复制到 .tools/bin
  installFromNpm(command) {
    const src = (typeof SystemUtils.resolveNpmBinSync === 'function')
      ? SystemUtils.resolveNpmBinSync(command)
      : null;
    if (!src) return false;
    const exe = SystemUtils.isWindows() ? `${command}.exe` : command;
    const dest = path.join(this.binDir, exe);
    const ok = this.copyIfExists(src, dest);
    if (ok) this.logger?.info?.(`已从 npm 安装本地工具: ${command} -> ${dest}`);
    return ok;
  }

  getNpmCandidates(command) {
    // 与 SystemUtils.resolveNpmBinSync 的内部映射保持一致
    const map = {
      cwebp: ['cwebp-bin'],
      dwebp: ['dwebp-bin'],
      gif2webp: ['gif2webp-bin'],
      gifsicle: ['gifsicle'],
      webpmux: ['webpmux-bin']
    };
    return map[command] || [];
  }

  tryInstallNpmPackage(pkg) {
    const mgr = (this.pkgManager || 'npm').toLowerCase();
    let args;
    if (mgr === 'pnpm') args = ['add', '-D', pkg];
    else if (mgr === 'yarn') args = ['add', '--dev', pkg];
    else args = ['i', '-D', pkg]; // npm 默认
    const result = spawnSync(mgr, args, { stdio: 'inherit', encoding: 'utf8', shell: process.platform === 'win32' });
    if (result.status === 0) {
      this.logger?.success?.(`已安装 npm 包: ${mgr} ${args.join(' ')}`);
      return true;
    }
    this.logger?.warn?.(`安装 npm 包失败: ${mgr} ${args.join(' ')} （可手动安装）`);
    return false;
  }

  // 当未解析到 npm 二进制时，尝试安装对应 npm 包后再复制
  maybeAutoInstallAndCopy(command) {
    const candidates = this.getNpmCandidates(command);
    for (const pkg of candidates) {
      if (this.tryInstallNpmPackage(pkg)) {
        // 重新解析并复制
        if (this.installFromNpm(command)) return true;
      }
    }
    return false;
  }

  async ensure(commands = [], options = {}) {
    const { autoInstallNpm = false } = options;
    this.ensureDirs();
    let changed = false;
    for (const cmd of commands) {
      const resolved = SystemUtils.which(cmd);
      if (resolved) continue; // already available (local/system/npm)
      if (this.installFromNpm(cmd)) {
        changed = true;
        continue;
      }
      if (autoInstallNpm) {
        // 尝试自动安装对应 npm 包
        if (this.maybeAutoInstallAndCopy(cmd)) {
          changed = true;
          continue;
        }
      }
      // TODO: 可扩展为远程下载官方预编译包
      this.logger?.warn?.(`未能通过 npm 提供 ${cmd}，请手动安装或启用 npm fallback（IMG_COMPRESS_PREFER_NPM=1）`);
    }
    return changed;
  }
}

export default LocalToolManager;
/* c8 ignore stop */
