import React, { useMemo, useCallback } from 'react';
import { ChevronRight, Folder, File, FolderOpen } from 'lucide-react';
import { formatSize, calculatePercentage, getTypeColor, getTypeIcon } from '../utils/helpers';

const TreeNode = ({ 
  item, 
  level = 0, 
  onToggle, 
  totalSize, 
  isLast = false,
  expandedNodes = new Set(),
  selectedItems = new Set(),
  onSelect,
  rootPath
}) => {
  const isFolder = item.type === '文件夹' && !item.isFile;
  const isExpanded = expandedNodes.has(item.path);
  const hasChildren = isFolder && item.children && item.children.length > 0;
  const isEmpty = item.isEmpty;
  const isRoot = item.path === rootPath;
  const isSelected = selectedItems.has(item.path);
  
  const percentage = useMemo(() => {
    return calculatePercentage(item.size, totalSize);
  }, [item.size, totalSize]);

  const typeColor = getTypeColor(item.type);

  const handleToggleClick = useCallback((e) => {
    e.stopPropagation();
    if (isFolder && onToggle) {
      onToggle(item.path);
    }
  }, [isFolder, onToggle, item.path]);

  const handleItemClick = useCallback((e) => {
    if (e.target.closest('.checkbox-wrapper') || e.target.closest('.expand-icon-wrapper')) {
      return;
    }
    if (isFolder && onToggle) {
      onToggle(item.path);
    }
  }, [isFolder, onToggle, item.path]);

  const handleCheckboxChange = useCallback((e) => {
    e.stopPropagation();
    if (onSelect) {
      onSelect(item.path, !isSelected, isFolder, item);
    }
  }, [onSelect, item.path, isSelected, isFolder, item]);

  // 计算子节点的选中状态，用于显示部分选中（indeterminate）
  const getChildSelectStatus = useCallback(() => {
    if (!isFolder || !hasChildren) return { all: false, some: false };
    
    let allSelected = true;
    let someSelected = false;
    
    const checkChildren = (children) => {
      children.forEach(child => {
        const isChildFolder = child.type === '文件夹' && !child.isFile;
        const isChildSelected = selectedItems.has(child.path);
        
        if (isChildSelected) {
          someSelected = true;
        } else {
          allSelected = false;
        }
        
        if (isChildFolder && child.children && child.children.length > 0) {
          checkChildren(child.children);
        }
      });
    };
    
    checkChildren(item.children);
    
    return { all: allSelected, some: someSelected };
  }, [isFolder, hasChildren, item.children, selectedItems]);

  const childStatus = getChildSelectStatus();
  const isIndeterminate = !isSelected && childStatus.some;

  return (
    <div className="tree-node">
      <div 
        className={`tree-item ${isFolder ? 'folder-item' : 'file-item'} ${isEmpty ? 'empty-folder' : ''} ${isSelected ? 'item-selected' : ''} ${isIndeterminate ? 'item-indeterminate' : ''}`}
        style={{ paddingLeft: `${level * 24 + 12}px` }}
        onClick={handleItemClick}
      >
        {/* 复选框 */}
        <div className="checkbox-wrapper" onClick={handleCheckboxChange}>
          <input
            type="checkbox"
            checked={isSelected}
            ref={(input) => {
              if (input) {
                input.indeterminate = isIndeterminate;
              }
            }}
            onChange={() => {}}
            className="tree-checkbox"
          />
        </div>

        {/* 展开/折叠图标 */}
        <div 
          className={`expand-icon-wrapper ${isFolder ? 'clickable' : ''}`}
          onClick={handleToggleClick}
        >
          {isFolder ? (
            hasChildren ? (
              <ChevronRight 
                size={16} 
                className={`expand-icon ${isExpanded ? 'expanded' : ''}`}
              />
            ) : (
              <div style={{ width: 16 }} />
            )
          ) : (
            <div style={{ width: 16 }} />
          )}
        </div>

        {/* 图标 */}
        <div className="item-icon" style={{ color: typeColor }}>
          {isFolder ? (
            isExpanded ? <FolderOpen size={18} /> : <Folder size={18} />
          ) : (
            <File size={18} />
          )}
        </div>

        {/* 名称 */}
        <div className="item-name" title={item.path}>
          <span className="name-text">{item.name}</span>
          {isEmpty && (
            <span className="empty-badge">空文件夹</span>
          )}
        </div>

        {/* 类型 */}
        <div className="item-type" title={item.type}>
          <span className="type-badge" style={{ 
            backgroundColor: typeColor + '20',
            color: typeColor,
            borderColor: typeColor + '40'
          }}>
            {item.type}
            {item.extension && `.${item.extension}`}
          </span>
        </div>

        {/* 大小 */}
        <div className="item-size" title={`${item.size} 字节`}>
          <span className="size-text">{formatSize(item.size)}</span>
        </div>

        {/* 占比条 */}
        <div className="item-percentage">
          <div className="percentage-bar-container">
            <div 
              className="percentage-bar"
              style={{ 
                width: `${Math.min(percentage, 100)}%`,
                backgroundColor: typeColor
              }}
            />
          </div>
          <span className="percentage-text">{percentage}%</span>
        </div>
      </div>

      {/* 子节点 */}
      {isExpanded && hasChildren && (
        <div className="tree-children">
          {item.children.map((child, index) => (
            <TreeNode
              key={child.path || `${child.name}-${index}`}
              item={child}
              level={level + 1}
              onToggle={onToggle}
              totalSize={totalSize}
              isLast={index === item.children.length - 1}
              expandedNodes={expandedNodes}
              selectedItems={selectedItems}
              onSelect={onSelect}
              rootPath={rootPath}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default TreeNode;
