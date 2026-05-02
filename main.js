const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { exec } = require('child_process');

let mainWindow;

const fileExtensions = [
  'jpg', 'jpeg', 'png', 'gif', 'bmp', 'svg',
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
  'zip', 'rar', '7z', 'tar', 'gz',
  'mp4', 'avi', 'mkv', 'mov', 'wmv',
  'mp3', 'wav', 'flac', 'aac',
  'js', 'ts', 'jsx', 'tsx',
  'py', 'pyc', 'json', 'html', 'css',
  'txt', 'md', 'log'
];

const extensionToType = {
  // 图片类
  'jpg': '图片', 'jpeg': '图片', 'png': '图片', 'gif': '图片', 'bmp': '图片', 'svg': '图片',
  'webp': '图片', 'ico': '图片', 'tiff': '图片', 'tif': '图片', 'raw': '图片',
  'psd': '图片', 'ai': '图片', 'eps': '图片',
  
  // 文档类
  'pdf': '文档', 'doc': '文档', 'docx': '文档', 'xls': '文档', 'xlsx': '文档', 
  'ppt': '文档', 'pptx': '文档', 'txt': '文档', 'md': '文档', 'rtf': '文档',
  'odt': '文档', 'ods': '文档', 'odp': '文档', 'csv': '文档', 'log': '文档',
  
  // 压缩包类
  'zip': '压缩包', 'rar': '压缩包', '7z': '压缩包', 'tar': '压缩包', 'gz': '压缩包',
  'bz2': '压缩包', 'xz': '压缩包', 'z': '压缩包', 'iso': '压缩包', 'dmg': '压缩包',
  
  // 音视频类（音频+视频合并）
  'mp4': '音视频', 'avi': '音视频', 'mkv': '音视频', 'mov': '音视频', 'wmv': '音视频',
  'flv': '音视频', 'webm': '音视频', 'mp3': '音视频', 'wav': '音视频', 'flac': '音视频',
  'aac': '音视频', 'ogg': '音视频', 'wma': '音视频', 'm4a': '音视频', 'ape': '音视频',
  
  // 代码配置类（代码、数据、网页、样式等）
  'js': '代码配置', 'ts': '代码配置', 'jsx': '代码配置', 'tsx': '代码配置',
  'py': '代码配置', 'pyc': '代码配置', 'json': '代码配置', 'html': '代码配置', 
  'css': '代码配置', 'scss': '代码配置', 'sass': '代码配置', 'less': '代码配置',
  'yaml': '代码配置', 'yml': '代码配置', 'xml': '代码配置', 'ini': '代码配置',
  'conf': '代码配置', 'cfg': '代码配置', 'env': '代码配置', 'sh': '代码配置',
  'bat': '代码配置', 'cmd': '代码配置', 'ps1': '代码配置', 'go': '代码配置',
  'java': '代码配置', 'class': '代码配置', 'jar': '代码配置', 'rb': '代码配置',
  'php': '代码配置', 'c': '代码配置', 'cpp': '代码配置', 'h': '代码配置',
  'hpp': '代码配置', 'cs': '代码配置', 'swift': '代码配置', 'kt': '代码配置',
  'rs': '代码配置', 'vue': '代码配置', 'svelte': '代码配置'
};

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    title: '文件夹空间占用分析工具',
    icon: path.join(__dirname, 'icon.png')
  });

  // 开发模式使用 Vite 开发服务器
  const isDev = !app.isPackaged;
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// IPC 处理
ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });
  return result.filePaths[0] || null;
});

function scanFolder(folderPath, progressCallback, errorCallback) {
  const results = {
    name: path.basename(folderPath),
    path: folderPath,
    type: '文件夹',
    size: 0,
    fileCount: 0,
    folderCount: 0,
    children: [],
    fileTypes: {},
    errors: []
  };

  let scanned = 0;
  let totalItems = 0;

  function countItems(dirPath) {
    try {
      const items = fs.readdirSync(dirPath);
      totalItems += items.length;
      items.forEach(item => {
        const fullPath = path.join(dirPath, item);
        try {
          const stat = fs.statSync(fullPath);
          if (stat.isDirectory()) {
            countItems(fullPath);
          }
        } catch (e) {
          // 忽略权限错误
        }
      });
    } catch (e) {
      // 忽略权限错误
    }
  }

  try {
    countItems(folderPath);
  } catch (e) {
    // 忽略
  }

  function scanDirectory(dirPath, parentNode) {
    try {
      const items = fs.readdirSync(dirPath);
      
      items.forEach(item => {
        const fullPath = path.join(dirPath, item);
        try {
          const stat = fs.statSync(fullPath);
          scanned++;

          if (progressCallback && totalItems > 0) {
            progressCallback(Math.floor((scanned / totalItems) * 100), item);
          }

          if (stat.isDirectory()) {
            const folderNode = {
              name: item,
              path: fullPath,
              type: '文件夹',
              size: 0,
              fileCount: 0,
              folderCount: 0,
              children: [],
              fileTypes: {},
              isExpanded: false,
              modifiedAt: stat.mtimeMs
            };

            scanDirectory(fullPath, folderNode);
            parentNode.children.push(folderNode);
            parentNode.size += folderNode.size;
            parentNode.fileCount += folderNode.fileCount;
            parentNode.folderCount += folderNode.folderCount + 1;

            // 合并子文件夹的文件类型统计
            Object.keys(folderNode.fileTypes).forEach(ext => {
              if (!parentNode.fileTypes[ext]) {
                parentNode.fileTypes[ext] = { 
                  size: 0, 
                  count: 0, 
                  type: folderNode.fileTypes[ext].type  // 确保传递 type 字段
                };
              }
              parentNode.fileTypes[ext].size += folderNode.fileTypes[ext].size;
              parentNode.fileTypes[ext].count += folderNode.fileTypes[ext].count;
            });

          } else {
            const ext = path.extname(item).slice(1).toLowerCase();
            const fileType = extensionToType[ext] || '其他';
            
            parentNode.size += stat.size;
            parentNode.fileCount += 1;

            if (!parentNode.fileTypes[ext]) {
              parentNode.fileTypes[ext] = { size: 0, count: 0, type: fileType };
            }
            parentNode.fileTypes[ext].size += stat.size;
            parentNode.fileTypes[ext].count += 1;

            parentNode.children.push({
              name: item,
              path: fullPath,
              type: fileType,
              size: stat.size,
              extension: ext,
              isFile: true,
              modifiedAt: stat.mtimeMs
            });
          }
        } catch (error) {
          const errorMsg = {
            path: fullPath,
            error: error.message,
            type: error.code === 'EACCES' ? '无权限' : '扫描失败'
          };
          parentNode.errors.push(errorMsg);
          results.errors.push(errorMsg);
          if (errorCallback) {
            errorCallback(errorMsg);
          }
        }
      });

      // 检查是否为空文件夹
      if (parentNode.children.length === 0 && parentNode.fileCount === 0) {
        parentNode.isEmpty = true;
      }

    } catch (error) {
      const errorMsg = {
        path: dirPath,
        error: error.message,
        type: error.code === 'EACCES' ? '无权限' : '扫描失败'
      };
      results.errors.push(errorMsg);
      if (errorCallback) {
        errorCallback(errorMsg);
      }
    }
  }

  scanDirectory(folderPath, results);
  return results;
}

ipcMain.handle('scan-folder', async (event, folderPath) => {
  return new Promise((resolve, reject) => {
    try {
      const progressCallback = (percent, currentFile) => {
        mainWindow.webContents.send('scan-progress', { percent, currentFile });
      };

      const errorCallback = (error) => {
        mainWindow.webContents.send('scan-error', error);
      };

      const result = scanFolder(folderPath, progressCallback, errorCallback);
      resolve(result);
    } catch (error) {
      reject(error);
    }
  });
});

// 获取文件夹图标（系统图标）
ipcMain.handle('get-folder-icon', async (event, folderPath) => {
  try {
    // 简单返回默认图标路径，实际项目可以使用系统图标
    return null;
  } catch (error) {
    return null;
  }
});

// 删除单个文件
function deleteFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      return {
        success: false,
        path: filePath,
        reason: '文件不存在',
        type: 'not_found'
      };
    }

    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      return {
        success: false,
        path: filePath,
        reason: '不是文件（是文件夹）',
        type: 'is_directory'
      };
    }

    fs.unlinkSync(filePath);
    return {
      success: true,
      path: filePath,
      type: 'file'
    };
  } catch (error) {
    let reason = '删除失败';
    let errorType = 'unknown';

    if (error.code === 'EACCES') {
      reason = '无权限';
      errorType = 'permission_denied';
    } else if (error.code === 'EPERM') {
      reason = '操作被拒绝';
      errorType = 'permission_denied';
    } else if (error.code === 'EBUSY') {
      reason = '文件被占用';
      errorType = 'file_busy';
    } else if (error.code === 'ENOENT') {
      reason = '文件不存在';
      errorType = 'not_found';
    }

    return {
      success: false,
      path: filePath,
      reason,
      type: errorType,
      error: error.message
    };
  }
}

// 删除文件夹及其内容
function deleteFolder(folderPath, deleteFolderItself = true) {
  const results = {
    success: [],
    failed: [],
    skipped: [],
    totalSize: 0,
    deletedCount: 0,
    failedCount: 0,
    skippedCount: 0
  };

  if (!fs.existsSync(folderPath)) {
    results.failed.push({
      path: folderPath,
      reason: '文件夹不存在',
      type: 'not_found'
    });
    results.failedCount = 1;
    return results;
  }

  try {
    const stat = fs.statSync(folderPath);
    if (!stat.isDirectory()) {
      results.failed.push({
        path: folderPath,
        reason: '不是文件夹',
        type: 'not_directory'
      });
      results.failedCount = 1;
      return results;
    }

    const items = fs.readdirSync(folderPath);

    if (items.length === 0) {
      if (deleteFolderItself) {
        try {
          fs.rmdirSync(folderPath);
          results.success.push({
            path: folderPath,
            type: 'empty_folder'
          });
          results.deletedCount = 1;
        } catch (error) {
          results.failed.push({
            path: folderPath,
            reason: '删除空文件夹失败',
            type: 'delete_failed',
            error: error.message
          });
          results.failedCount = 1;
        }
      } else {
        results.skipped.push({
          path: folderPath,
          reason: '空文件夹，无需删除内容',
          type: 'empty_folder'
        });
        results.skippedCount = 1;
      }
      return results;
    }

    items.forEach(item => {
      const fullPath = path.join(folderPath, item);
      try {
        const itemStat = fs.statSync(fullPath);
        
        if (itemStat.isDirectory()) {
          const subResults = deleteFolder(fullPath, true);
          results.success.push(...subResults.success);
          results.failed.push(...subResults.failed);
          results.skipped.push(...subResults.skipped);
          results.totalSize += subResults.totalSize;
          results.deletedCount += subResults.deletedCount;
          results.failedCount += subResults.failedCount;
          results.skippedCount += subResults.skippedCount;
        } else {
          const fileResult = deleteFile(fullPath);
          if (fileResult.success) {
            results.success.push(fileResult);
            results.totalSize += itemStat.size;
            results.deletedCount++;
          } else {
            results.failed.push(fileResult);
            results.failedCount++;
          }
        }
      } catch (error) {
        let reason = '访问失败';
        let errorType = 'unknown';

        if (error.code === 'EACCES') {
          reason = '无权限访问';
          errorType = 'permission_denied';
        } else if (error.code === 'EPERM') {
          reason = '操作被拒绝';
          errorType = 'permission_denied';
        }

        results.failed.push({
          path: fullPath,
          reason,
          type: errorType,
          error: error.message
        });
        results.failedCount++;
      }
    });

    if (deleteFolderItself) {
      try {
        fs.rmdirSync(folderPath);
        results.success.push({
          path: folderPath,
          type: 'folder'
        });
        results.deletedCount++;
      } catch (error) {
        results.failed.push({
          path: folderPath,
          reason: '删除文件夹失败',
          type: 'delete_failed',
          error: error.message
        });
        results.failedCount++;
      }
    }

    return results;
  } catch (error) {
    let reason = '读取文件夹失败';
    let errorType = 'unknown';

    if (error.code === 'EACCES') {
      reason = '无权限访问文件夹';
      errorType = 'permission_denied';
    }

    results.failed.push({
      path: folderPath,
      reason,
      type: errorType,
      error: error.message
    });
    results.failedCount++;
    return results;
  }
}

// 批量删除项目 - 优化版
function deleteItems(items) {
  const results = {
    success: [],
    failed: [],
    skipped: [],
    totalSize: 0,
    deletedCount: 0,
    failedCount: 0,
    skippedCount: 0,
    foldersDeleted: 0,
    filesDeleted: 0
  };

  // 第一步：过滤和排序
  // 按路径长度排序（短路径在前，这样父路径会先被处理）
  const sortedItems = [...items].sort((a, b) => a.path.length - b.path.length);
  
  // 第二步：过滤掉子路径（如果父路径已在列表中）
  const filteredItems = [];
  const processedPaths = new Set();
  
  sortedItems.forEach(item => {
    // 检查这个路径是否是已过滤路径中某个路径的子路径
    const isSubPath = filteredItems.some(filteredItem => 
      item.path.startsWith(filteredItem.path + '\\') || 
      item.path.startsWith(filteredItem.path + '/')
    );
    
    // 如果不是子路径，添加到过滤列表
    if (!isSubPath) {
      filteredItems.push(item);
    }
  });

  // 第三步：处理过滤后的路径
  filteredItems.forEach(item => {
    // 检查路径是否已经被删除（可能被父路径删除）
    let alreadyDeleted = false;
    processedPaths.forEach(processedPath => {
      if (item.path.startsWith(processedPath + '\\') || 
          item.path.startsWith(processedPath + '/')) {
        alreadyDeleted = true;
      }
    });
    
    if (alreadyDeleted) {
      results.skipped.push({
        path: item.path,
        reason: '已随父文件夹删除',
        type: 'already_deleted'
      });
      results.skippedCount++;
      return;
    }
    
    if (!fs.existsSync(item.path)) {
      results.skipped.push({
        path: item.path,
        reason: '路径不存在',
        type: 'not_found'
      });
      results.skippedCount++;
      return;
    }

    try {
      const stat = fs.statSync(item.path);
      
      if (stat.isDirectory()) {
        if (item.deleteContentOnly) {
          const folderResults = deleteFolder(item.path, false);
          results.success.push(...folderResults.success);
          results.failed.push(...folderResults.failed);
          results.skipped.push(...folderResults.skipped);
          results.totalSize += folderResults.totalSize;
          results.deletedCount += folderResults.deletedCount;
          results.failedCount += folderResults.failedCount;
          results.skippedCount += folderResults.skippedCount;
        } else {
          const folderResults = deleteFolder(item.path, true);
          results.success.push(...folderResults.success);
          results.failed.push(...folderResults.failed);
          results.skipped.push(...folderResults.skipped);
          results.totalSize += folderResults.totalSize;
          results.deletedCount += folderResults.deletedCount;
          results.failedCount += folderResults.failedCount;
          results.skippedCount += folderResults.skippedCount;
          
          // 记录已删除的路径
          processedPaths.add(item.path);
        }
      } else {
        const fileResult = deleteFile(item.path);
        if (fileResult.success) {
          results.success.push(fileResult);
          results.totalSize += stat.size;
          results.deletedCount++;
          results.filesDeleted++;
        } else {
          results.failed.push(fileResult);
          results.failedCount++;
        }
      }
    } catch (error) {
      let reason = '访问失败';
      let errorType = 'unknown';

      if (error.code === 'EACCES') {
        reason = '无权限访问';
        errorType = 'permission_denied';
      } else if (error.code === 'EPERM') {
        reason = '操作被拒绝';
        errorType = 'permission_denied';
      }

      results.failed.push({
        path: item.path,
        reason,
        type: errorType,
        error: error.message
      });
      results.failedCount++;
    }
  });

  // 第四步：清理重复的结果（因为 deleteFolder 会返回子项的结果）
  // 这里我们可以选择保留所有结果，或者只保留顶层结果
  // 目前保留所有结果，这样用户可以看到详细的删除过程

  return results;
}

// IPC: 删除单个文件
ipcMain.handle('delete-file', async (event, filePath) => {
  return deleteFile(filePath);
});

// IPC: 删除文件夹
ipcMain.handle('delete-folder', async (event, folderPath, deleteContentOnly = false) => {
  return deleteFolder(folderPath, !deleteContentOnly);
});

// IPC: 批量删除
ipcMain.handle('delete-items', async (event, items) => {
  return deleteItems(items);
});

// 生成测试文件夹
ipcMain.handle('generate-test-folder', async (event, basePath) => {
  const testFolder = path.join(basePath, '测试文件夹结构');
  
  try {
    if (fs.existsSync(testFolder)) {
      // 删除已存在的测试文件夹
      const deleteFolderRecursive = (folderPath) => {
        if (fs.existsSync(folderPath)) {
          fs.readdirSync(folderPath).forEach(file => {
            const curPath = path.join(folderPath, file);
            if (fs.lstatSync(curPath).isDirectory()) {
              deleteFolderRecursive(curPath);
            } else {
              fs.unlinkSync(curPath);
            }
          });
          fs.rmdirSync(folderPath);
        }
      };
      deleteFolderRecursive(testFolder);
    }

    // 创建文件夹结构
    const folders = [
      '文档',
      '图片',
      '视频',
      '音乐',
      '代码',
      '压缩包',
      '文档/旧文档',
      '图片/截图',
      '图片/照片/2024',
      '图片/照片/2023',
      '视频/电影',
      '视频/教程',
      '代码/前端',
      '代码/后端',
      '代码/前端/react',
      '代码/前端/vue',
      '空文件夹'
    ];

    folders.forEach(folder => {
      const fullPath = path.join(testFolder, folder);
      fs.mkdirSync(fullPath, { recursive: true });
    });

    // 生成测试文件（实际文件内容）
    const createTestFile = (filePath, content) => {
      fs.writeFileSync(filePath, content, 'utf8');
    };

    // 文档类文件
    createTestFile(path.join(testFolder, '文档', '报告.pdf'), 'PDF文档内容');
    createTestFile(path.join(testFolder, '文档', '合同.docx'), 'Word文档内容');
    createTestFile(path.join(testFolder, '文档', '数据.xlsx'), 'Excel表格内容');
    createTestFile(path.join(testFolder, '文档', '演示.pptx'), 'PPT演示内容');
    createTestFile(path.join(testFolder, '文档', '旧文档', '存档.doc'), '旧Word文档');
    createTestFile(path.join(testFolder, '文档', '说明.txt'), '纯文本说明文件');

    // 图片类文件
    createTestFile(path.join(testFolder, '图片', '风景.jpg'), 'JPG图片模拟');
    createTestFile(path.join(testFolder, '图片', '图标.png'), 'PNG图标模拟');
    createTestFile(path.join(testFolder, '图片', '截图', '截图01.png'), '截图内容');
    createTestFile(path.join(testFolder, '图片', '照片', '2024', '照片001.jpg'), '2024年照片');
    createTestFile(path.join(testFolder, '图片', '照片', '2024', '照片002.jpg'), '2024年照片');
    createTestFile(path.join(testFolder, '图片', '照片', '2023', '老照片.jpg'), '2023年照片');
    createTestFile(path.join(testFolder, '图片', '照片', '2023', '相册.png'), '2023年相册');

    // 视频类文件
    createTestFile(path.join(testFolder, '视频', '电影', '影片.mp4'), 'MP4视频模拟');
    createTestFile(path.join(testFolder, '视频', '教程', '教学视频.mp4'), '教学视频内容');
    createTestFile(path.join(testFolder, '视频', '宣传片.avi'), 'AVI视频格式');

    // 音乐类文件
    createTestFile(path.join(testFolder, '音乐', '歌曲.mp3'), 'MP3音频模拟');
    createTestFile(path.join(testFolder, '音乐', '音乐.wav'), 'WAV音频格式');
    createTestFile(path.join(testFolder, '音乐', '铃声.flac'), 'FLAC无损音频');

    // 代码类文件
    createTestFile(path.join(testFolder, '代码', 'main.js'), '// JavaScript 代码\nconst hello = "Hello World";\nconsole.log(hello);');
    createTestFile(path.join(testFolder, '代码', 'app.py'), '# Python 代码\ndef hello():\n    print("Hello World")\n');
    createTestFile(path.join(testFolder, '代码', 'config.json'), '{"name": "test", "version": "1.0"}');
    createTestFile(path.join(testFolder, '代码', '前端', 'index.html'), '<html><body>Hello</body></html>');
    createTestFile(path.join(testFolder, '代码', '前端', 'style.css'), 'body { color: red; }');
    createTestFile(path.join(testFolder, '代码', '前端', 'react', 'App.jsx'), 'import React from "react";\nexport default function App() { return <div>App</div>; }');
    createTestFile(path.join(testFolder, '代码', '前端', 'vue', 'App.vue'), '<template><div>App</div></template>');
    createTestFile(path.join(testFolder, '代码', '后端', 'server.js'), 'const express = require("express");');
    createTestFile(path.join(testFolder, '代码', '后端', 'api.ts'), 'import express from "express";');

    // 压缩包类文件
    createTestFile(path.join(testFolder, '压缩包', '归档.zip'), 'ZIP压缩包模拟');
    createTestFile(path.join(testFolder, '压缩包', '备份.rar'), 'RAR压缩包模拟');
    createTestFile(path.join(testFolder, '压缩包', '数据.7z'), '7z压缩包模拟');

    // 根目录文件
    createTestFile(path.join(testFolder, 'README.md'), '# 测试文件夹\n这是一个用于测试的文件夹结构。');
    createTestFile(path.join(testFolder, 'package.json'), '{"name": "test"}');
    createTestFile(path.join(testFolder, 'logo.svg'), '<svg></svg>');

    return { success: true, path: testFolder };
  } catch (error) {
    return { success: false, error: error.message };
  }
});
