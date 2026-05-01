import React, { useState, useMemo, useCallback } from 'react';
import { ArrowUpDown, ArrowUp, ArrowDown, Folder } from 'lucide-react';
import TreeNode from './TreeNode';
import { sortBySize, sortByName, sortByType } from '../utils/helpers';

const TreeView = ({ 
  data, 
  onToggle, 
  expandedNodes, 
  selectedItems, 
  onSelect 
}) => {
  const [sortBy, setSortBy] = useState('size');
  const [sortOrder, setSortOrder] = useState('desc');

  // 排序函数
  const sortItems = useCallback((items) => {
    if (!items || items.length === 0) return [];
    
    // 先按文件夹/文件分类，文件夹在前
    const folders = items.filter(item => item.type === '文件夹' && !item.isFile);
    const files = items.filter(item => item.isFile || item.type !== '文件夹');
    
    const sortFunction = (arr) => {
      switch (sortBy) {
        case 'size':
          return sortBySize(arr, sortOrder === 'asc');
        case 'name':
          return sortByName(arr, sortOrder === 'asc');
        case 'type':
          return sortByType(arr, sortOrder === 'asc');
        default:
          return arr;
      }
    };

    return [...sortFunction(folders), ...sortFunction(files)];
  }, [sortBy, sortOrder]);

  // 处理排序切换
  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  // 获取排序图标
  const SortIcon = ({ column }) => {
    if (sortBy !== column) {
      return <ArrowUpDown size={14} className="sort-icon-inactive" />;
    }
    return sortOrder === 'asc' 
      ? <ArrowUp size={14} className="sort-icon-active" />
      : <ArrowDown size={14} className="sort-icon-active" />;
  };

  if (!data) {
    return (
      <div className="tree-view-empty">
        <Folder size={64} className="empty-icon" />
        <p>请选择一个文件夹开始扫描</p>
      </div>
    );
  }

  const sortedChildren = sortItems(data.children || []);

  return (
    <div className="tree-view">
      {/* 表头 */}
      <div className="tree-header">
        <div className="header-cell header-select">
          <span>选择</span>
        </div>
        <div 
          className="header-cell header-name"
          onClick={() => handleSort('name')}
        >
          <span>名称</span>
          <SortIcon column="name" />
        </div>
        <div 
          className="header-cell header-type"
          onClick={() => handleSort('type')}
        >
          <span>类型</span>
          <SortIcon column="type" />
        </div>
        <div 
          className="header-cell header-size"
          onClick={() => handleSort('size')}
        >
          <span>大小</span>
          <SortIcon column="size" />
        </div>
        <div className="header-cell header-percentage">
          <span>占比</span>
        </div>
      </div>

      {/* 树形内容 */}
      <div className="tree-content">
        {/* 根节点 */}
        <div className="root-node">
          <TreeNode
            item={{ ...data, children: sortedChildren }}
            level={0}
            onToggle={onToggle}
            totalSize={data.size}
            expandedNodes={expandedNodes}
            selectedItems={selectedItems}
            onSelect={onSelect}
            rootPath={data.path}
          />
        </div>
      </div>
    </div>
  );
};

export default TreeView;
