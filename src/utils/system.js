import { spawnSync, spawn } from 'child_process';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

class SystemUtils {
  static isWindows() {
  const p = process.env.VITEST_FAKE_PLATFORM || /* c8 ignore next */ process.platform;
  return p === 'win32';
  }

  static isMac() {
  const p = process.env.VITEST_FAKE_PLATFORM || /* c8 ignore next */ process.platform;
  return p === 'darwin';
  }

  static isLinux() {
  const p = process.env.VITEST_FAKE_PLATFORM || /* c8 ignore next */ process.platform;
  return p === 'linux';
  }

  static which(command) {
  // 仅允许两种来源：项目本地 .tools/bin 与 npm 包提供的二进制
  // 1) 优先检查项目本地 .tools/bin
    const local = this.resolveLocalTool(command);
  /* c8 ignore next */ if (local) return local;

  // 2) 解析 npm 提供的二进制（如 cwebp-bin/gif2webp-bin/gifsicle 等）
    const npmBin = this.resolveNpmBinSync(command);
  /* c8 ignore next */ if (npmBin) return npmBin;

    return null;
  }

  static run(command, args = [], options = {}) {
    const defaultOptions = {
      encoding: 'utf8',
      stdio: 'inherit'
    };
    
    const mergedOptions = { ...defaultOptions, ...options };
    // 强制解析：仅允许本地或 npm 二进制
    let cmdToRun = command;
    if (!path.isAbsolute(command)) {
      const resolved = this.which(command);
      if (!resolved) {
        const hint = `未找到可执行文件: ${command}. 请运行 \`npm run setup:tools\` 或将二进制放到 .tools/bin/，或安装相应 npm 包。`;
        if (mergedOptions.throwOnError === false) {
          return { status: 1, error: new Error(hint), stdout: '', stderr: hint };
        }
        throw new Error(hint);
      }
      cmdToRun = resolved;
    }
    const result = spawnSync(cmdToRun, args, mergedOptions);
    
    if (options.throwOnError !== false && result.status !== 0) {
      const errorMessage = result.error 
        ? result.error.message 
        : result.stderr || `Command failed: ${command} ${args.join(' ')}`;
      throw new Error(errorMessage);
    }
    
    return result;
  }

  static runAsync(command, args = [], options = {}) {
    const defaultOptions = {
      stdio: 'inherit',
      encoding: 'utf8'
    };
    const mergedOptions = { ...defaultOptions, ...options };

    // 强制解析：仅允许本地或 npm 二进制
    let cmdToRun = command;
    if (!path.isAbsolute(command)) {
      const resolved = this.which(command);
      if (!resolved) {
        const hint = `未找到可执行文件: ${command}. 请运行 \`npm run setup:tools\` 或将二进制放到 .tools/bin/，或安装相应 npm 包。`;
        if (mergedOptions.throwOnError === false) {
          return Promise.resolve({ status: 1, error: new Error(hint), stdout: '', stderr: hint });
        }
        return Promise.reject(new Error(hint));
      }
      cmdToRun = resolved;
    }

    return new Promise((resolve, reject) => {
      const child = spawn(cmdToRun, args, mergedOptions);

      let stdout = '';
      let stderr = '';
      if (child.stdout) {
        child.stdout.on('data', (data) => {
          stdout += data.toString();
        });
      }
      if (child.stderr) {
        child.stderr.on('data', (data) => {
          stderr += data.toString();
        });
      }

      child.on('error', (error) => {
        if (mergedOptions.throwOnError === false) {
          resolve({ status: 1, error, stdout, stderr });
        } else {
          reject(error);
        }
      });

    child.on('close', (code, signal) => {
        const result = { status: code ?? 0, signal: signal || null, stdout, stderr };
        if (mergedOptions.throwOnError === false || result.status === 0) {
          resolve(result);
        } else {
      reject(new Error(result.stderr || `Command failed: ${command} ${args.join(' ')}`));
        }
      });
    });
  }

  static getSystemInfo() {
    return {
      platform: process.platform,
      arch: process.arch,
      nodeVersion: process.version,
      cpus: os.cpus().length,
      totalMemory: os.totalmem(),
      freeMemory: os.freemem()
    };
  }

  static checkCommand(command, friendlyName = command) {
  const path = this.which(command);
    return {
      available: !!path,
      path: path || null,
      name: friendlyName
    };
  }

  static checkCommands(commands) {
    const results = {};
    for (const [cmd, friendlyName] of Object.entries(commands)) {
      results[cmd] = this.checkCommand(cmd, friendlyName);
    }
    return results;
  }

  // 解析 npm 包提供的可执行文件路径（同步）
  /* c8 ignore start */
  static resolveNpmBinSync(command) {
    const req = createRequire(import.meta.url);
    const tryPkgs = {
      'cwebp': ['cwebp-bin'],
      'dwebp': ['dwebp-bin'],
      'gif2webp': ['gif2webp-bin'],
      'gifsicle': ['gifsicle'],
      'webpmux': ['webpmux-bin']
    };
    const pkgs = tryPkgs[command] || [];
    for (const pkg of pkgs) {
      try {
        const mod = req(pkg);
        const candidates = [mod?.path, mod?.gifsicle, mod?.default, mod];
        for (const c of candidates) {
          if (typeof c === 'string' && c.length > 0 && fs.existsSync(c)) {
            return c;
          }
        }
      } catch (_) {
        // ignore not installed
      }
    }
    // 兜底：node_modules/.bin 下的软链接
    try {
      const bin = path.join(process.cwd(), 'node_modules', '.bin', command + (this.isWindows() ? '.cmd' : ''));
      if (fs.existsSync(bin)) return bin;
    } catch (_) {}
    return null;
  }
  /* c8 ignore stop */

  // 解析项目本地 .tools/bin 下的可执行
  /* c8 ignore start */
  static resolveLocalTool(command) {
    try {
      const toolsDir = process.env.IMG_COMPRESS_TOOLS_DIR || path.join(process.cwd(), '.tools', 'bin');
      const candidates = [
        path.join(toolsDir, command),
        path.join(toolsDir, command + (this.isWindows() ? '.exe' : '')),
      ];
      for (const p of candidates) {
        if (fs.existsSync(p)) return p;
      }
    } catch (_) {}
    return null;
  }
  /* c8 ignore stop */
}

export default SystemUtils;
