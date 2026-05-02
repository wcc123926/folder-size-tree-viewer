import React, { useState, useMemo, useCallback } from 'react';
import { 
  ChevronDown, 
  ChevronRight, 
  FileText, 
  Folder, 
  Clock, 
  Trash2,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { formatSize, formatRelativeTime } from '../utils/helpers';

const SuggestedDeletion = ({ 
  suggestions, 
  selectedItems, 
  onSelectItem,
  scanData
}) => {
  const [expandedCategories, setExpandedCategories] = useState(new Set());

  const toggleCategory = useCallback((categoryKey) => {
    setExpandedCategories(prev => {
      const newSet = new Set(prev);
      if (newSet.has(categoryKey)) {
        newSet.delete(categoryKey);
      } else {
        newSet.add(categoryKey);
      }
      return newSet;
    });
  }, []);

  const getIconComponent = (iconName) => {
    const iconMap = {
      'FileText': FileText,
      'Folder': Folder,
      'Clock': Clock,
      'Trash2': Trash2
    };
    return iconMap[iconName] || AlertCircle;
  };

  const isItemSelected = (path) => {
    return selectedItems && selectedItems.has(path);
  };

  const findItemInTree = (path) => {
    if (!scanData) return null;
    
    const search = (node) => {
      if (node.path === path) return node;
      if (node.children) {
        for (const child of node.children) {
          const found = search(child);
          if (found) return found;
        }
      }
      return null;
    };
    
    return search(scanData);
  };

  const handleCheckboxChange = (item) => {
    const isCurrentlySelected = isItemSelected(item.path);
    const isFolder = item.type === '文件夹' && !item.isFile;
    const treeItem = findItemInTree(item.path);
    
    onSelectItem(item.path, !isCurrentlySelected, isFolder, treeItem);
  };

  if (!suggestions || suggestions.totalCount === 0) {
    return (
      <div className="suggested-deletion-card empty">
        <div className="card-header">
          <div className="card-title-wrapper">
            <CheckCircle2 size={20} className="card-icon success" />
            <h3 className="card-title">建议删除</h3>
          </div>
        </div>
        <div className="empty-suggestions">
          <div className="empty-icon-wrapper">
            <CheckCircle2 size={48} className="empty-icon success" />
          </div>
          <p className="empty-text">暂无建议删除的项目</p>
          <p className="empty-subtext">您的文件系统看起来很整洁！</p>
        </div>
      </div>
    );
  }

  const categories = [
    { key: 'largeFiles', data: suggestions.largeFiles },
    { key: 'emptyFolders', data: suggestions.emptyFolders },
    { key: 'oldFiles', data: suggestions.oldFiles },
    { key: 'cleanableFiles', data: suggestions.cleanableFiles }
  ];

  const selectedInCategory = (categoryKey) => {
    const category = suggestions[categoryKey];
    if (!category || !category.items) return 0;
    return category.items.filter(item => isItemSelected(item.path)).length;
  };

  const totalSelected = useMemo(() => {
    if (!selectedItems || selectedItems.size === 0) return 0;
    return categories.reduce((total, { key }) => total + selectedInCategory(key), 0);
  }, [selectedItems, suggestions]);

  return (
    <div className="suggested-deletion-card">
      <div className="card-header">
        <div className="card-title-wrapper">
          <AlertCircle size={20} className="card-icon warning" />
          <h3 className="card-title">建议删除</h3>
        </div>
        <div className="card-summary">
          <span className="summary-count">{suggestions.totalCount} 项</span>
          <span className="summary-separator">|</span>
          <span className="summary-size">预计可释放 {formatSize(suggestions.totalSize)}</span>
        </div>
      </div>

      {totalSelected > 0 && (
        <div className="selected-summary-bar">
          <span className="selected-text">已选择 <strong>{totalSelected}</strong> 项建议删除</span>
        </div>
      )}

      <div className="categories-list">
        {categories.map(({ key, data }) => {
          if (!data || data.count === 0) return null;
          
          const Icon = getIconComponent(data.icon);
          const isExpanded = expandedCategories.has(key);
          const selectedCount = selectedInCategory(key);
          const allSelected = selectedCount === data.count;
          const someSelected = selectedCount > 0 && selectedCount < data.count;

          const handleCategorySelect = () => {
            const shouldSelect = !allSelected;
            data.items.forEach(item => {
              const isFolder = item.type === '文件夹' && !item.isFile;
              const treeItem = findItemInTree(item.path);
              onSelectItem(item.path, shouldSelect, isFolder, treeItem);
            });
          };

          return (
            <div key={key} className="category-section">
              <div 
                className="category-header"
                onClick={() => toggleCategory(key)}
              >
                <div className="category-left">
                  <div className="category-checkbox-wrapper" onClick={(e) => {
                    e.stopPropagation();
                    handleCategorySelect();
                  }}>
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = someSelected;
                      }}
                      onChange={handleCategorySelect}
                      className="category-checkbox"
                    />
                  </div>
                  <div className="category-icon-wrapper" style={{ color: data.color }}>
                    <Icon size={18} />
                  </div>
                  <span className="category-title">{data.title}</span>
                  <span className="category-badge">{data.count} 项</span>
                  {data.totalSize > 0 && (
                    <span className="category-size">{formatSize(data.totalSize)}</span>
                  )}
                </div>
                <div className="category-expand-icon">
                  {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                </div>
              </div>

              {isExpanded && data.items.length > 0 && (
                <div className="category-items">
                  {data.items.map((item, index) => {
                    const isSelected = isItemSelected(item.path);
                    const isFolder = item.type === '文件夹' && !item.isFile;

                    return (
                      <div 
                        key={item.path}
                        className={`suggestion-item ${isSelected ? 'selected' : ''}`}
                      >
                        <div className="item-checkbox-wrapper">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleCheckboxChange(item)}
                            className="item-checkbox"
                          />
                        </div>
                        
                        <div className="item-content">
                          <div className="item-header">
                            <span className="item-name" title={item.name}>{item.name}</span>
                            {item.size > 0 && (
                              <span className="item-size">{formatSize(item.size)}</span>
                            )}
                          </div>
                          <div className="item-path" title={item.path}>{item.path}</div>
                          <div className="item-reason">
                            <AlertCircle size={12} className="reason-icon" />
                            <span className="reason-text">{item.reason}</span>
                          </div>
                          {item.modifiedAt && (
                            <div className="item-meta">
                              <Clock size={12} className="meta-icon" />
                              <span className="meta-text">最后修改: {formatRelativeTime(item.modifiedAt)}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="card-footer">
        <p className="footer-note">
          <AlertCircle size={12} className="note-icon" />
          勾选项目后，点击右侧"删除选中"按钮进行删除
        </p>
      </div>
    </div>
  );
};

export default SuggestedDeletion;
