// 格式化文件大小
export const formatSize = (bytes) => {
  if (bytes === 0) return '0 B';
  if (bytes === undefined || bytes === null) return '-';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

// 计算占比
export const calculatePercentage = (current, total) => {
  if (total === 0) return 0;
  return parseFloat(((current / total) * 100).toFixed(1));
};

// 按大小排序
export const sortBySize = (items, ascending = false) => {
  return [...items].sort((a, b) => {
    const sizeA = a.size || 0;
    const sizeB = b.size || 0;
    return ascending ? sizeA - sizeB : sizeB - sizeA;
  });
};

// 按名称排序
export const sortByName = (items, ascending = true) => {
  return [...items].sort((a, b) => {
    return ascending 
      ? a.name.localeCompare(b.name, 'zh-CN')
      : b.name.localeCompare(a.name, 'zh-CN');
  });
};

// 按类型排序
export const sortByType = (items, ascending = true) => {
  return [...items].sort((a, b) => {
    const typeA = a.type || '';
    const typeB = b.type || '';
    return ascending 
      ? typeA.localeCompare(typeB, 'zh-CN')
      : typeB.localeCompare(typeA, 'zh-CN');
  });
};

// 获取文件类型图标颜色
export const getTypeColor = (type) => {
  const colorMap = {
    '图片': '#FF6B6B',
    '音视频': '#4ECDC4',
    '文档': '#96CEB4',
    '代码配置': '#FFEAA7',
    '压缩包': '#FFA07A',
    '其他': '#C0C0C0',
    '文件夹': '#4A90E2'
  };
  return colorMap[type] || '#C0C0C0';
};

// 获取文件类型图标
export const getTypeIcon = (type, extension) => {
  const iconMap = {
    '图片': 'image',
    '音视频': 'video',
    '文档': 'file-text',
    '代码配置': 'code',
    '压缩包': 'archive',
    '其他': 'file',
    '文件夹': 'folder'
  };
  return iconMap[type] || 'file';
};

// 深度克隆对象
export const deepClone = (obj) => {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime());
  if (obj instanceof Array) return obj.map(item => deepClone(item));
  if (typeof obj === 'object') {
    const clonedObj = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key]);
      }
    }
    return clonedObj;
  }
  return obj;
};

// 查找节点
export const findNode = (tree, path) => {
  if (!tree) return null;
  if (tree.path === path) return tree;
  
  if (tree.children) {
    for (const child of tree.children) {
      const found = findNode(child, path);
      if (found) return found;
    }
  }
  return null;
};

// 更新节点
export const updateNode = (tree, path, updates) => {
  if (!tree) return tree;
  
  if (tree.path === path) {
    return { ...tree, ...updates };
  }
  
  if (tree.children) {
    return {
      ...tree,
      children: tree.children.map(child => updateNode(child, path, updates))
    };
  }
  
  return tree;
};

// 切换节点展开状态
export const toggleNodeExpand = (tree, path) => {
  if (!tree) return tree;
  
  if (tree.path === path) {
    return { ...tree, isExpanded: !tree.isExpanded };
  }
  
  if (tree.children) {
    return {
      ...tree,
      children: tree.children.map(child => toggleNodeExpand(child, path))
    };
  }
  
  return tree;
};

// 按类型统计
export const getFileTypeStats = (fileTypes) => {
  if (!fileTypes) return [];
  
  const stats = Object.entries(fileTypes).map(([extension, data]) => ({
    extension,
    ...data
  }));
  
  // 按大小排序
  return stats.sort((a, b) => b.size - a.size);
};

// 大文件阈值（100MB）
const LARGE_FILE_THRESHOLD = 100 * 1024 * 1024;

// 长期未修改文件阈值（180天）
const OLD_FILE_DAYS_THRESHOLD = 180;
const OLD_FILE_MS_THRESHOLD = OLD_FILE_DAYS_THRESHOLD * 24 * 60 * 60 * 1000;

// 疑似可清理文件扩展名
const CLEANABLE_EXTENSIONS = new Set([
  'tmp', 'temp', 'log', 'bak', 'backup', 'old', 'cache',
  'tmp~', '~', 'lnk', 'url', 'url~', 'db-journal', 'db-wal',
  'part', 'crdownload', 'downloading', 'partial', 'thumbs',
  'thumbs.db', 'desktop.ini', 'ntuser.dat', 'ntuser.ini'
]);

// 获取所有文件和文件夹的扁平化列表
export const flattenTree = (tree) => {
  const items = [];
  
  const traverse = (node) => {
    items.push(node);
    if (node.children) {
      node.children.forEach(child => traverse(child));
    }
  };
  
  traverse(tree);
  return items;
};

// 查找大文件
export const findLargeFiles = (tree, threshold = LARGE_FILE_THRESHOLD) => {
  const items = flattenTree(tree);
  return items.filter(item => 
    item.isFile && item.size >= threshold
  ).map(item => ({
    ...item,
    reason: `文件大小超过 ${formatSize(threshold)}，建议清理或转移`,
    category: 'large'
  }));
};

// 查找空文件夹
export const findEmptyFolders = (tree) => {
  const items = flattenTree(tree);
  return items.filter(item => 
    item.type === '文件夹' && 
    !item.isFile && 
    (item.children?.length === 0 || item.fileCount === 0)
  ).map(item => ({
    ...item,
    reason: '空文件夹，不占用空间但影响文件结构整洁',
    category: 'empty'
  }));
};

// 查找长期未修改文件
export const findOldFiles = (tree, daysThreshold = OLD_FILE_DAYS_THRESHOLD) => {
  const items = flattenTree(tree);
  const now = Date.now();
  const msThreshold = daysThreshold * 24 * 60 * 60 * 1000;
  
  return items.filter(item => 
    item.isFile && 
    item.modifiedAt && 
    (now - item.modifiedAt) > msThreshold
  ).map(item => {
    const daysAgo = Math.floor((now - item.modifiedAt) / (24 * 60 * 60 * 1000));
    return {
      ...item,
      reason: `超过 ${daysThreshold} 天未修改（最后修改于 ${daysAgo} 天前）`,
      category: 'old',
      daysAgo
    };
  });
};

// 查找疑似可清理文件
export const findCleanableFiles = (tree) => {
  const items = flattenTree(tree);
  return items.filter(item => 
    item.isFile && 
    item.extension && 
    CLEANABLE_EXTENSIONS.has(item.extension.toLowerCase())
  ).map(item => ({
    ...item,
    reason: '疑似临时文件、日志文件或缓存文件，通常可以安全删除',
    category: 'cleanable'
  }));
};

// 生成建议删除汇总
export const generateDeletionSuggestions = (tree, options = {}) => {
  const {
    largeFileThreshold = LARGE_FILE_THRESHOLD,
    oldFileDaysThreshold = OLD_FILE_DAYS_THRESHOLD
  } = options;

  const largeFiles = findLargeFiles(tree, largeFileThreshold);
  const emptyFolders = findEmptyFolders(tree);
  const oldFiles = findOldFiles(tree, oldFileDaysThreshold);
  const cleanableFiles = findCleanableFiles(tree);

  // 计算预计可释放空间
  const calculateTotalSize = (items) => items.reduce((sum, item) => sum + item.size, 0);

  return {
    largeFiles: {
      title: '大文件',
      items: largeFiles,
      count: largeFiles.length,
      totalSize: calculateTotalSize(largeFiles),
      icon: 'FileText',
      color: '#FF6B6B'
    },
    emptyFolders: {
      title: '空文件夹',
      items: emptyFolders,
      count: emptyFolders.length,
      totalSize: 0,
      icon: 'Folder',
      color: '#FFA07A'
    },
    oldFiles: {
      title: '长期未修改文件',
      items: oldFiles,
      count: oldFiles.length,
      totalSize: calculateTotalSize(oldFiles),
      icon: 'Clock',
      color: '#96CEB4'
    },
    cleanableFiles: {
      title: '疑似可清理文件',
      items: cleanableFiles,
      count: cleanableFiles.length,
      totalSize: calculateTotalSize(cleanableFiles),
      icon: 'Trash2',
      color: '#4ECDC4'
    },
    totalCount: largeFiles.length + emptyFolders.length + oldFiles.length + cleanableFiles.length,
    totalSize: calculateTotalSize([...largeFiles, ...oldFiles, ...cleanableFiles])
  };
};

// 格式化日期（用于显示最后修改时间）
export const formatDate = (timestamp) => {
  if (!timestamp) return '-';
  const date = new Date(timestamp);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}`;
};

// 格式化相对时间
export const formatRelativeTime = (timestamp) => {
  if (!timestamp) return '-';
  const now = Date.now();
  const diff = now - timestamp;
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const months = Math.floor(days / 30);
  const years = Math.floor(days / 365);
  
  if (years > 0) return `${years} 年前`;
  if (months > 0) return `${months} 个月前`;
  if (days > 0) return `${days} 天前`;
  if (hours > 0) return `${hours} 小时前`;
  if (minutes > 0) return `${minutes} 分钟前`;
  return '刚刚';
};
