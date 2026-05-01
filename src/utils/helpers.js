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
    '视频': '#4ECDC4',
    '音频': '#45B7D1',
    '文档': '#96CEB4',
    '代码': '#FFEAA7',
    '数据': '#DDA0DD',
    '压缩包': '#FFA07A',
    '网页': '#87CEEB',
    '样式': '#DDA0DD',
    '文本': '#A9A9A9',
    '日志': '#CD853F',
    '其他': '#C0C0C0',
    '文件夹': '#4A90E2'
  };
  return colorMap[type] || '#C0C0C0';
};

// 获取文件类型图标
export const getTypeIcon = (type, extension) => {
  const iconMap = {
    '图片': 'image',
    '视频': 'video',
    '音频': 'music',
    '文档': 'file-text',
    '代码': 'code',
    '数据': 'database',
    '压缩包': 'archive',
    '网页': 'globe',
    '样式': 'palette',
    '文本': 'file',
    '日志': 'file-text',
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
