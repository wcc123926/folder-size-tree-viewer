// 简单的测试脚本，验证文件夹生成和扫描逻辑
const fs = require('fs');
const path = require('path');

// 模拟测试文件夹生成逻辑
const testBasePath = 'E:\\solo coder\\q4\\folder-size-tree-viewer';
const testFolder = path.join(testBasePath, '测试文件夹结构');

console.log('=== 测试文件夹生成验证 ===\n');

// 首先删除已存在的测试文件夹
if (fs.existsSync(testFolder)) {
  console.log('删除已存在的测试文件夹...');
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
console.log('创建文件夹结构...');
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
  console.log(`  创建: ${folder}`);
});

// 生成测试文件
console.log('\n生成测试文件...');

const createTestFile = (filePath, content) => {
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`  文件: ${path.relative(testFolder, filePath)}`);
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

console.log('\n=== 测试文件夹生成完成 ===');
console.log(`路径: ${testFolder}`);

// 统计文件数量
console.log('\n=== 统计信息 ===');
let totalFiles = 0;
let totalFolders = 0;
let totalSize = 0;

const fileTypes = {};

const scanFolder = (folderPath) => {
  const items = fs.readdirSync(folderPath);
  items.forEach(item => {
    const fullPath = path.join(folderPath, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      totalFolders++;
      scanFolder(fullPath);
    } else {
      totalFiles++;
      totalSize += stat.size;
      const ext = path.extname(item).slice(1).toLowerCase();
      if (!fileTypes[ext]) {
        fileTypes[ext] = { count: 0, size: 0 };
      }
      fileTypes[ext].count++;
      fileTypes[ext].size += stat.size;
    }
  });
};

scanFolder(testFolder);

console.log(`文件夹数量: ${totalFolders}`);
console.log(`文件数量: ${totalFiles}`);
console.log(`总大小: ${totalSize} 字节`);

console.log('\n文件类型统计:');
Object.entries(fileTypes).sort((a, b) => b[1].size - a[1].size).forEach(([ext, data]) => {
  console.log(`  .${ext}: ${data.count} 个文件, ${data.size} 字节`);
});

console.log('\n=== 验证完成 ===');
console.log('现在可以在应用中点击"生成测试文件夹"按钮，或直接选择这个文件夹进行扫描测试。');
