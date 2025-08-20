import chalk from 'chalk';
import cliProgress from 'cli-progress';

class Logger {
  constructor(options = {}) {
    this.level = options.level || 'info';
    this.silent = options.silent || false;
    this._multiBar = null;
    this._barsByLabel = new Map();
    this._useBars = !this.silent && process.stderr && process.stderr.isTTY;
  }

  _shouldLog(level) {
    if (this.silent) return false;
    const levels = { debug: 0, info: 1, warn: 2, error: 3 };
    return levels[level] >= levels[this.level];
  }

  _formatMessage(level, message, ...args) {
    const timestamp = new Date().toLocaleTimeString();
    const prefix = `[${timestamp}]`;
    
    switch (level) {
      case 'debug':
        return chalk.gray(`${prefix} ${message}`, ...args);
      case 'info':
        return chalk.blue(`${prefix} ${message}`, ...args);
      case 'warn':
        return chalk.yellow(`${prefix} ⚠️  ${message}`, ...args);
      case 'error':
        return chalk.red(`${prefix} ❌ ${message}`, ...args);
      case 'success':
        return chalk.green(`${prefix} ✅ ${message}`, ...args);
      default:
  /* c8 ignore next */
  return `${prefix} ${message}`;
    }
  }

  debug(message, ...args) {
    if (this._shouldLog('debug')) {
      console.log(this._formatMessage('debug', message, ...args));
    }
  }

  info(message, ...args) {
    if (this._shouldLog('info')) {
      console.log(this._formatMessage('info', message, ...args));
    }
  }

  warn(message, ...args) {
    if (this._shouldLog('warn')) {
      console.warn(this._formatMessage('warn', message, ...args));
    }
  }

  error(message, ...args) {
    if (this._shouldLog('error')) {
      console.error(this._formatMessage('error', message, ...args));
    }
  }

  success(message, ...args) {
    if (this._shouldLog('info')) {
      console.log(this._formatMessage('success', message, ...args));
    }
  }

  // 清理方法（向后兼容）
  cleanup() {
  /* c8 ignore start */
  try {
      if (this._multiBar) {
        this._multiBar.stop();
      }
    } catch (_) {
      // ignore
    } finally {
      this._multiBar = null;
  /* c8 ignore next */ this._barsByLabel.clear?.();
    }
  /* c8 ignore stop */
  }

  // 简单进度（向后兼容）
  progress(message, current, total) {
    if (this.silent) return;
  /* c8 ignore next */ if (!Number.isFinite(total) || total <= 0) return;

  /* c8 ignore start */
    if (this._useBars) {
      // 多进度条模式
      if (!this._multiBar) {
        this._multiBar = new cliProgress.MultiBar({
          clearOnComplete: true,
          hideCursor: true,
          stopOnComplete: true,
          forceRedraw: true,
          autopadding: true,
          format: `${chalk.cyan('{label}')}` +
                  ` [{bar}] {percentage}% | {value}/{total} | ETA: {eta_formatted} | {duration_formatted}`,
          barCompleteChar: '█',
          barIncompleteChar: '░',
          barsize: 20,
          stream: process.stderr,
        }, cliProgress.Presets.shades_classic);
      }

      let entry = this._barsByLabel.get(message);
      if (!entry || entry.total !== total) {
        // 如果不存在或 total 变化，则重建
        if (entry?.bar) {
          try { entry.bar.stop(); } catch {}
        }
        const bar = this._multiBar.create(total, 0, { label: message });
        entry = { bar, total };
        this._barsByLabel.set(message, entry);
      }
      const value = Math.max(0, Math.min(total, current));
      entry.bar.update(value);
      if (value >= total) {
        try { entry.bar.stop(); } catch {}
        this._barsByLabel.delete(message);
      }
      return;
    }
  /* c8 ignore stop */

    // 回退为简单文本模式（非 TTY 或被禁用时）
    const percentage = Math.round((current / total) * 100);
    const blocks = Math.round(percentage / 5);
    const bar = '█'.repeat(blocks) + '░'.repeat(20 - blocks);
    const line = `${chalk.cyan(message)} [${bar}] ${percentage}% (${current}/${total})`;
    /* c8 ignore start */
    if (current >= total) {
      process.stdout.write(`\r${line}\n`);
    } else {
      process.stdout.write(`\r${line}`);
    }
    /* c8 ignore stop */
  }
}

export default Logger;
