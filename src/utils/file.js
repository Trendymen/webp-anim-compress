import fs from 'fs';
import path from 'path';

class FileUtils {
  static exists(filePath) {
    try {
      return fs.existsSync(filePath);
    } catch {
      return false;
    }
  }

  static ensureDir(dirPath) {
    if (!this.exists(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true });
    }
    return dirPath;
  }

  // 确保输出目录存在，并根据配置删除已存在的目标文件
  static prepareOutputFile(filePath, { overwrite = true, ensureDir = true } = {}) {
    if (!filePath || typeof filePath !== 'string') return false;
    const dir = path.dirname(filePath);
    if (ensureDir) {
      this.ensureDir(dir);
    }
    if (overwrite && this.exists(filePath)) {
      try { fs.rmSync(filePath, { force: true }); } catch /* c8 ignore next */ {}
    }
    return true;
  }

  static remove(targetPath) {
  if (!targetPath || !this.exists(targetPath)) /* c8 ignore next */ return;
    
    try {
      fs.rmSync(targetPath, { recursive: true, force: true });
    } catch (error) {
      // 静默失败，避免清理时的错误影响主流程
    }
  }

  static getFileSize(filePath) {
    try {
      const stats = fs.statSync(filePath);
      return stats.size;
    } catch {
      return 0;
    }
  }

  static formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  }

  static getFileInfo(filePath) {
    if (!this.exists(filePath)) {
      return null;
    }

    try {
      const stats = fs.statSync(filePath);
      return {
        path: path.resolve(filePath),
        name: path.basename(filePath),
        ext: path.extname(filePath),
        size: stats.size,
        sizeFormatted: this.formatFileSize(stats.size),
        created: stats.birthtime,
        modified: stats.mtime,
        isFile: stats.isFile(),
        isDirectory: stats.isDirectory()
      };
  } catch (error) /* c8 ignore next */ {
      throw new Error(`无法获取文件信息: ${error.message}`);
    }
  }

  static createTempDir(basePath, prefix = 'temp') {
    const timestamp = Date.now();
    const randomId = Math.random().toString(36).substring(2, 8);
    const tempDirName = `${prefix}-${timestamp}-${randomId}`;
    const tempDirPath = path.join(basePath, tempDirName);
    
    this.ensureDir(tempDirPath);
    return tempDirPath;
  }

  static validateFile(filePath, extensions = []) {
    const fileInfo = this.getFileInfo(filePath);
    
    if (!fileInfo) {
      throw new Error(`文件不存在: ${filePath}`);
    }

    if (!fileInfo.isFile) {
      throw new Error(`路径不是文件: ${filePath}`);
    }

    if (extensions.length > 0) {
      const ext = fileInfo.ext.toLowerCase();
      if (!extensions.includes(ext)) {
        throw new Error(`不支持的文件格式: ${ext}，支持的格式: ${extensions.join(', ')}`);
      }
    }

    return fileInfo;
  }

  static copyFile(source, destination) {
    try {
      fs.copyFileSync(source, destination);
      return true;
    } catch (error) {
      throw new Error(`文件复制失败: ${error.message}`);
    }
  }

  static moveFile(source, destination) {
    try {
      fs.renameSync(source, destination);
      return true;
    } catch (error) {
      // 如果重命名失败，尝试复制后删除
      try {
        this.copyFile(source, destination);
        this.remove(source);
        return true;
      } catch (copyError) {
        throw new Error(`文件移动失败: ${copyError.message}`);
      }
    }
  }
}

export default FileUtils;
