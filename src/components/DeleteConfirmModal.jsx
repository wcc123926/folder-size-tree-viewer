import React, { useMemo } from 'react';
import { 
  AlertTriangle, 
  Trash2, 
  X, 
  FileText, 
  Folder, 
  HardDrive,
  CheckCircle
} from 'lucide-react';
import { formatSize } from '../utils/helpers';

const DeleteConfirmModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  selectedItems, 
  scanData,
  isDeleting 
}) => {
  const stats = useMemo(() => {
    if (!selectedItems || selectedItems.size === 0 || !scanData) {
      return {
        folders: 0,
        files: 0,
        totalSize: 0,
        items: []
      };
    }

    const itemsArray = Array.from(selectedItems);
    let folders = 0;
    let files = 0;
    let totalSize = 0;
    const items = [];

    const findItemInTree = (tree, path) => {
      if (tree.path === path) return tree;
      if (tree.children) {
        for (const child of tree.children) {
          const found = findItemInTree(child, path);
          if (found) return found;
        }
      }
      return null;
    };

    itemsArray.forEach(path => {
      const item = findItemInTree(scanData, path);
      if (item) {
        items.push(item);
        const isFolder = item.type === '文件夹' && !item.isFile;
        if (isFolder) {
          folders++;
        } else {
          files++;
        }
        totalSize += item.size;
      }
    });

    return { folders, files, totalSize, items };
  }, [selectedItems, scanData]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content delete-confirm-modal" onClick={e => e.stopPropagation()}>
        {/* 头部 */}
        <div className="modal-header">
          <div className="modal-title-wrapper">
            <div className="modal-icon warning-icon">
              <AlertTriangle size={24} />
            </div>
            <h2 className="modal-title">确认删除</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose} disabled={isDeleting}>
            <X size={20} />
          </button>
        </div>

        {/* 内容 */}
        <div className="modal-body">
          {/* 警告信息 */}
          <div className="warning-box">
            <div className="warning-icon-box">
              <AlertTriangle size={20} />
            </div>
            <div className="warning-text">
              <p className="warning-title">删除操作不可恢复！</p>
              <p className="warning-desc">
                以下文件和文件夹将被永久删除，此操作无法撤销。请确保您选择了正确的项目。
              </p>
            </div>
          </div>

          {/* 统计信息 */}
          <div className="delete-stats">
            <div className="stat-card">
              <div className="stat-icon folder-stat-icon">
                <Folder size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-number">{stats.folders}</span>
                <span className="stat-label">文件夹</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon file-stat-icon">
                <FileText size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-number">{stats.files}</span>
                <span className="stat-label">文件</span>
              </div>
            </div>
            <div className="stat-card highlight">
              <div className="stat-icon size-stat-icon">
                <HardDrive size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-number highlight">{formatSize(stats.totalSize)}</span>
                <span className="stat-label">将释放空间</span>
              </div>
            </div>
          </div>

          {/* 选中项目列表 */}
          {stats.items.length > 0 && (
            <div className="selected-items-list">
              <h3 className="list-title">选中的项目：</h3>
              <div className="items-scroll">
                {stats.items.slice(0, 10).map((item, index) => {
                  const isFolder = item.type === '文件夹' && !item.isFile;
                  return (
                    <div key={index} className="selected-item-row">
                      <div className="item-icon-wrapper" style={{ 
                        color: isFolder ? '#4A90E2' : getTypeColor(item.type) 
                      }}>
                        {isFolder ? <Folder size={16} /> : <FileText size={16} />}
                      </div>
                      <div className="item-details">
                        <span className="item-name">{item.name}</span>
                        <span className="item-path" title={item.path}>{item.path}</span>
                      </div>
                      <span className="item-size">{formatSize(item.size)}</span>
                    </div>
                  );
                })}
                {stats.items.length > 10 && (
                  <div className="more-items">
                    <span>还有 {stats.items.length - 10} 个项目...</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 风险提示 */}
          <div className="risk-notice">
            <div className="risk-icon">
              <CheckCircle size={16} />
            </div>
            <div className="risk-text">
              <p>
                <strong>注意：</strong>
                如果文件被其他程序占用或您没有足够的权限，删除操作可能会失败。
              </p>
            </div>
          </div>
        </div>

        {/* 底部按钮 */}
        <div className="modal-footer">
          <button 
            className="btn btn-secondary btn-modal"
            onClick={onClose}
            disabled={isDeleting}
          >
            取消
          </button>
          <button 
            className="btn btn-danger btn-modal"
            onClick={onConfirm}
            disabled={isDeleting || (stats.folders === 0 && stats.files === 0)}
          >
            {isDeleting ? (
              <>
                <div className="btn-spinner"></div>
                <span>删除中...</span>
              </>
            ) : (
              <>
                <Trash2 size={16} />
                <span>确认删除</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

// 辅助函数
const getTypeColor = (type) => {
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

export default DeleteConfirmModal;
