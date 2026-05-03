import React, { useState, useEffect, useCallback } from 'react';
import { 
  Trash2, 
  X, 
  ChevronDown, 
  ChevronRight, 
  Folder, 
  FileText,
  HardDrive,
  RefreshCw,
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  EmptyTrash
} from 'lucide-react';
import { formatSize, formatRelativeTime } from '../utils/helpers';

const { electronAPI } = window;

const RecycleBinModal = ({ 
  isOpen, 
  onClose,
  onRefreshStats,
  onRefreshTreeView
}) => {
  const [batches, setBatches] = useState([]);
  const [expandedBatches, setExpandedBatches] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingItem, setProcessingItem] = useState(null);
  const [resultMessage, setResultMessage] = useState(null);

  const loadBatches = useCallback(async () => {
    setIsLoading(true);
    try {
      const batchesData = await electronAPI.getBatches();
      setBatches(batchesData || []);
    } catch (error) {
      console.error('获取批次列表失败:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadBatches();
    }
  }, [isOpen, loadBatches]);

  const toggleBatch = useCallback((batchId) => {
    setExpandedBatches(prev => {
      const newSet = new Set(prev);
      if (newSet.has(batchId)) {
        newSet.delete(batchId);
      } else {
        newSet.add(batchId);
      }
      return newSet;
    });
  }, []);

  const showResult = (type, message) => {
    setResultMessage({ type, message });
    setTimeout(() => setResultMessage(null), 3000);
  };

  // 恢复单个文件
  const handleRestoreItem = async (batchId, itemOriginalPath) => {
    setIsProcessing(true);
    setProcessingItem({ batchId, itemOriginalPath, action: 'restore' });
    
    try {
      const result = await electronAPI.restoreItem(batchId, itemOriginalPath);
      
      if (result.success) {
        showResult('success', `已恢复: ${result.restoredPath || itemOriginalPath}`);
        await loadBatches();
        if (onRefreshStats) onRefreshStats();
        if (onRefreshTreeView) onRefreshTreeView();
      } else {
        showResult('error', `恢复失败: ${result.reason}`);
      }
    } catch (error) {
      console.error('恢复文件失败:', error);
      showResult('error', '恢复失败');
    } finally {
      setIsProcessing(false);
      setProcessingItem(null);
    }
  };

  // 恢复整个批次
  const handleRestoreBatch = async (batchId) => {
    setIsProcessing(true);
    setProcessingItem({ batchId, action: 'restoreBatch' });
    
    try {
      const result = await electronAPI.restoreBatch(batchId);
      
      if (result.restoredCount > 0) {
        showResult('success', `已恢复 ${result.restoredCount} 个项目`);
        await loadBatches();
        if (onRefreshStats) onRefreshStats();
        if (onRefreshTreeView) onRefreshTreeView();
      }
      
      if (result.failedCount > 0) {
        showResult('warning', `${result.restoredCount} 个恢复成功，${result.failedCount} 个失败`);
      }
    } catch (error) {
      console.error('恢复批次失败:', error);
      showResult('error', '恢复失败');
    } finally {
      setIsProcessing(false);
      setProcessingItem(null);
    }
  };

  // 永久删除单个文件
  const handlePermanentlyDeleteItem = async (batchId, itemOriginalPath) => {
    if (!confirm('确定要永久删除此文件吗？此操作无法撤销。')) {
      return;
    }

    setIsProcessing(true);
    setProcessingItem({ batchId, itemOriginalPath, action: 'delete' });
    
    try {
      const result = await electronAPI.permanentlyDeleteItem(batchId, itemOriginalPath);
      
      if (result.success) {
        showResult('success', '已永久删除');
        await loadBatches();
        if (onRefreshStats) onRefreshStats();
      } else {
        showResult('error', `删除失败: ${result.reason}`);
      }
    } catch (error) {
      console.error('永久删除失败:', error);
      showResult('error', '删除失败');
    } finally {
      setIsProcessing(false);
      setProcessingItem(null);
    }
  };

  // 永久删除整个批次
  const handlePermanentlyDeleteBatch = async (batchId) => {
    if (!confirm('确定要永久删除此批次的所有文件吗？此操作无法撤销。')) {
      return;
    }

    setIsProcessing(true);
    setProcessingItem({ batchId, action: 'deleteBatch' });
    
    try {
      const result = await electronAPI.permanentlyDeleteBatch(batchId);
      
      if (result.success) {
        showResult('success', `已永久删除 ${result.itemCount} 个项目`);
        await loadBatches();
        if (onRefreshStats) onRefreshStats();
      } else {
        showResult('error', `删除失败: ${result.reason}`);
      }
    } catch (error) {
      console.error('永久删除批次失败:', error);
      showResult('error', '删除失败');
    } finally {
      setIsProcessing(false);
      setProcessingItem(null);
    }
  };

  // 清空回收站
  const handleEmptyRecycleBin = async () => {
    if (!confirm('确定要清空整个回收站吗？所有文件将被永久删除，此操作无法撤销。')) {
      return;
    }

    setIsProcessing(true);
    setProcessingItem({ action: 'emptyAll' });
    
    try {
      const result = await electronAPI.emptyRecycleBin();
      
      if (result.success) {
        showResult('success', `已清空回收站，永久删除 ${result.totalDeletedCount} 个项目`);
        await loadBatches();
        if (onRefreshStats) onRefreshStats();
      }
    } catch (error) {
      console.error('清空回收站失败:', error);
      showResult('error', '清空失败');
    } finally {
      setIsProcessing(false);
      setProcessingItem(null);
    }
  };

  const isItemProcessing = (batchId, itemOriginalPath = null) => {
    if (!processingItem) return false;
    if (processingItem.batchId !== batchId) return false;
    if (itemOriginalPath && processingItem.itemOriginalPath !== itemOriginalPath) return false;
    return true;
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content recycle-bin-modal" onClick={e => e.stopPropagation()}>
        {/* 头部 */}
        <div className="modal-header">
          <div className="modal-title-wrapper">
            <div className="modal-icon info-icon">
              <Trash2 size={24} />
            </div>
            <h2 className="modal-title">回收站管理</h2>
          </div>
          <div className="header-actions">
            <button 
              className="btn btn-ghost btn-xs refresh-btn"
              onClick={loadBatches}
              disabled={isLoading || isProcessing}
            >
              <RefreshCw size={14} className={isLoading ? 'spin' : ''} />
              <span>刷新</span>
            </button>
            {batches.length > 0 && (
              <button 
                className="btn btn-danger btn-xs empty-btn"
                onClick={handleEmptyRecycleBin}
                disabled={isProcessing}
              >
                <EmptyTrash size={14} />
                <span>清空回收站</span>
              </button>
            )}
            <button className="modal-close-btn" onClick={onClose} disabled={isProcessing}>
              <X size={20} />
            </button>
          </div>
        </div>

        {/* 结果消息 */}
        {resultMessage && (
          <div className={`result-message ${resultMessage.type}`}>
            {resultMessage.type === 'success' && <CheckCircle size={16} />}
            {resultMessage.type === 'error' && <AlertTriangle size={16} />}
            {resultMessage.type === 'warning' && <AlertTriangle size={16} />}
            <span>{resultMessage.message}</span>
          </div>
        )}

        {/* 内容 */}
        <div className="modal-body">
          {isLoading ? (
            <div className="loading-state">
              <RefreshCw size={32} className="spin" />
              <p>加载中...</p>
            </div>
          ) : batches.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon-wrapper">
                <CheckCircle size={48} className="empty-icon success" />
              </div>
              <h3>回收站为空</h3>
              <p>删除的文件将按批次保存在这里</p>
              <p className="subtext">您可以随时恢复或永久删除这些文件</p>
            </div>
          ) : (
            <div className="batches-list">
              {batches.map((batch) => {
                const isExpanded = expandedBatches.has(batch.id);
                const isBatchProcessing = isItemProcessing(batch.id);

                return (
                  <div key={batch.id} className="batch-section">
                    {/* 批次头部 */}
                    <div 
                      className={`batch-header ${isExpanded ? 'expanded' : ''}`}
                      onClick={() => toggleBatch(batch.id)}
                    >
                      <div className="batch-left">
                        <div className="batch-expand-icon">
                          {isExpanded ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                        </div>
                        <div className="batch-icon-wrapper">
                          <Folder size={18} />
                        </div>
                        <div className="batch-info">
                          <span className="batch-title">
                            批次 {formatRelativeTime(batch.createdAt)}
                          </span>
                          <span className="batch-time">
                            {new Date(batch.createdAt).toLocaleString('zh-CN')}
                          </span>
                        </div>
                        <div className="batch-stats">
                          <span className="batch-item-count">{batch.itemCount} 项</span>
                          <span className="batch-size">{formatSize(batch.totalSize)}</span>
                        </div>
                      </div>

                      <div className="batch-actions" onClick={e => e.stopPropagation()}>
                        <button 
                          className="btn btn-ghost btn-xs batch-action-btn"
                          onClick={() => handleRestoreBatch(batch.id)}
                          disabled={isProcessing}
                          title="恢复整个批次"
                        >
                          {isBatchProcessing && processingItem.action === 'restoreBatch' ? (
                            <RefreshCw size={14} className="spin" />
                          ) : (
                            <RotateCcw size={14} />
                          )}
                          <span>全部恢复</span>
                        </button>
                        <button 
                          className="btn btn-ghost btn-xs btn-danger batch-action-btn"
                          onClick={() => handlePermanentlyDeleteBatch(batch.id)}
                          disabled={isProcessing}
                          title="永久删除整个批次"
                        >
                          {isBatchProcessing && processingItem.action === 'deleteBatch' ? (
                            <RefreshCw size={14} className="spin" />
                          ) : (
                            <Trash2 size={14} />
                          )}
                          <span>永久删除</span>
                        </button>
                      </div>
                    </div>

                    {/* 批次内容 */}
                    {isExpanded && batch.items && batch.items.length > 0 && (
                      <div className="batch-items">
                        {batch.items.map((item, index) => {
                          const isFile = item.type === 'file';
                          const isProcessingThis = isItemProcessing(batch.id, item.originalPath);

                          return (
                            <div key={item.originalPath || index} className="batch-item-row">
                              <div className="item-icon-wrapper" style={{ 
                                color: isFile ? getTypeColor(item.type) : '#4A90E2' 
                              }}>
                                {isFile ? <FileText size={16} /> : <Folder size={16} />}
                              </div>
                              <div className="item-details">
                                <span className="item-name">{item.name}</span>
                                <span className="item-path" title={item.originalPath}>{item.originalPath}</span>
                              </div>
                              <span className="item-size">{formatSize(item.size)}</span>
                              <div className="item-actions">
                                <button 
                                  className="btn btn-ghost btn-xs item-action-btn"
                                  onClick={() => handleRestoreItem(batch.id, item.originalPath)}
                                  disabled={isProcessing}
                                  title="恢复此文件"
                                >
                                  {isProcessingThis && processingItem.action === 'restore' ? (
                                    <RefreshCw size={14} className="spin" />
                                  ) : (
                                    <RotateCcw size={14} />
                                  )}
                                </button>
                                <button 
                                  className="btn btn-ghost btn-xs btn-danger item-action-btn"
                                  onClick={() => handlePermanentlyDeleteItem(batch.id, item.originalPath)}
                                  disabled={isProcessing}
                                  title="永久删除此文件"
                                >
                                  {isProcessingThis && processingItem.action === 'delete' ? (
                                    <RefreshCw size={14} className="spin" />
                                  ) : (
                                    <Trash2 size={14} />
                                  )}
                                </button>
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
          )}
        </div>

        {/* 底部提示 */}
        <div className="modal-footer notice-footer">
          <div className="notice-icon">
            <HardDrive size={16} />
          </div>
          <div className="notice-text">
            <p>
              <strong>提示：</strong>
              恢复文件将返回到原位置（如果原位置已存在文件，会自动重命名）。永久删除操作无法撤销。
            </p>
          </div>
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
    '文件夹': '#4A90E2',
    'file': '#96CEB4'
  };
  return colorMap[type] || '#C0C0C0';
};

// 缺少的图标组件
const EmptyTrash = ({ size = 24, className = '' }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <polyline points="3 6 5 6 21 6"></polyline>
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
  </svg>
);

const RotateCcw = ({ size = 24, className = '' }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <polyline points="1 4 1 10 7 10"></polyline>
    <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"></path>
  </svg>
);

export default RecycleBinModal;
