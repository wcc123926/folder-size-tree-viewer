import React, { useMemo } from 'react';
import { 
  AlertTriangle, 
  Trash2, 
  X, 
  FileText, 
  Folder, 
  HardDrive,
  CheckCircle,
  Shield,
  RefreshCw
} from 'lucide-react';
import { formatSize } from '../utils/helpers';

const DeleteConfirmModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  selectedItems, 
  scanData,
  isDeleting,
  recycleBinStats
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
            <div className="modal-icon info-icon">
              <Shield size={24} />
            </div>
            <h2 className="modal-title">安全删除确认</h2>
          </div>
          <button className="modal-close-btn" onClick={onClose} disabled={isDeleting}>
            <X size={20} />
          </button>
        </div>

        {/* 内容 */}
        <div className="modal-body">
          {/* 安全删除说明 */}
          <div className="safe-delete-info-box">
            <div className="safe-delete-icon-box">
              <Shield size={20} />
            </div>
            <div className="safe-delete-text">
              <p className="safe-delete-title">安全删除模式 - 可恢复</p>
              <p className="safe-delete-desc">
                以下文件和文件夹将被移动到应用回收站，您可以随时恢复。此操作不会立即永久删除文件。
              </p>
            </div>
          </div>

          {/* 回收站空间占用提示 */}
          {recycleBinStats && (
            <div className="recycle-bin-space-notice">
              <div className="notice-icon">
                <HardDrive size={16} />
              </div>
              <div className="notice-text">
                <p>
                  当前回收站已占用 <strong>{formatSize(recycleBinStats.totalSize)}</strong>（{recycleBinStats.totalItems} 个项目，{recycleBinStats.batchCount} 个批次）
                </p>
                <p className="notice-subtext">
                  本次删除后将增加约 <strong>{formatSize(stats.totalSize)}</strong>
                </p>
              </div>
            </div>
          )}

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

          {/* 操作提示 */}
          <div className="operation-notice">
            <div className="notice-icon">
              <CheckCircle size={16} />
            </div>
            <div className="notice-text">
              <p>
                <strong>提示：</strong>
                文件将被移动到应用回收站，您可以通过回收站管理功能随时恢复或永久删除。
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
            className="btn btn-primary btn-modal"
            onClick={onConfirm}
            disabled={isDeleting || (stats.folders === 0 && stats.files === 0)}
          >
            {isDeleting ? (
              <>
                <div className="btn-spinner"></div>
                <span>移动中...</span>
              </>
            ) : (
              <>
                <RefreshCw size={16} />
                <span>移动到回收站</span>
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
