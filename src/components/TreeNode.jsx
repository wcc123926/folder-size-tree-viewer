import React, { useMemo } from 'react';
import { ChevronRight, Folder, File, FolderOpen } from 'lucide-react';
import { formatSize, calculatePercentage, getTypeColor, getTypeIcon } from '../utils/helpers';

const TreeNode = ({ 
  item, 
  level = 0, 
  onToggle, 
  totalSize, 
  isLast = false,
  expandedNodes = new Set()
}) => {
  const isFolder = item.type === '文件夹' && !item.isFile;
  const isExpanded = expandedNodes.has(item.path);
  const hasChildren = isFolder && item.children && item.children.length > 0;
  const isEmpty = item.isEmpty;
  
  const percentage = useMemo(() => {
    return calculatePercentage(item.size, totalSize);
  }, [item.size, totalSize]);

  const typeColor = getTypeColor(item.type);

  const handleClick = () => {
    if (isFolder && onToggle) {
      onToggle(item.path);
    }
  };

  return (
    <div className="tree-node">
      <div 
        className={`tree-item ${isFolder ? 'folder-item' : 'file-item'} ${isEmpty ? 'empty-folder' : ''}`}
        style={{ paddingLeft: `${level * 24 + 12}px` }}
        onClick={handleClick}
      >
        {/* 展开/折叠图标 */}
        <div className={`expand-icon-wrapper ${isFolder ? 'clickable' : ''}`}>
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
        <div className="item-name" title={item.name}>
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
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default TreeNode;
