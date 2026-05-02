import React, { useState } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  X, 
  Trash2,
  FileText,
  Folder,
  ChevronDown,
  ChevronRight
} from 'lucide-react';
import { formatSize } from '../utils/helpers';

const DeleteResultModal = ({ 
  isOpen, 
  onClose, 
  deleteResult,
  onRefresh
}) => {
  const [showFailedDetails, setShowFailedDetails] = useState(false);
  const [showSkippedDetails, setShowSkippedDetails] = useState(false);

  if (!isOpen || !deleteResult) return null;

  const { 
    success = [], 
    failed = [], 
    skipped = [], 
    totalSize = 0,
    deletedCount = 0,
    failedCount = 0,
    skippedCount = 0
  } = deleteResult;

  const hasFailed = failedCount > 0;
  const hasSkipped = skippedCount > 0;
  const hasSuccess = deletedCount > 0;

  // 统计失败类型
  const failedByType = {};
  failed.forEach(item => {
    const type = item.type || 'unknown';
    if (!failedByType[type]) {
      failedByType[type] = { count: 0, items: [] };
    }
    failedByType[type].count++;
    failedByType[type].items.push(item);
  });

  // 统计跳过类型
  const skippedByType = {};
  skipped.forEach(item => {
    const type = item.type || 'unknown';
    if (!skippedByType[type]) {
      skippedByType[type] = { count: 0, items: [] };
    }
    skippedByType[type].count++;
    skippedByType[type].items.push(item);
  });

  const getTypeLabel = (type) => {
    const labels = {
      'permission_denied': '无权限',
      'file_busy': '文件被占用',
      'not_found': '不存在',
      'delete_failed': '删除失败',
      'is_directory': '是文件夹',
      'not_directory': '不是文件夹',
      'empty_folder': '空文件夹',
      'unknown': '未知错误'
    };
    return labels[type] || type;
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'permission_denied':
        return <AlertTriangle size={16} className="icon-warning" />;
      case 'file_busy':
        return <AlertTriangle size={16} className="icon-info" />;
      case 'not_found':
        return <AlertTriangle size={16} className="icon-info" />;
      default:
        return <XCircle size={16} className="icon-error" />;
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content delete-result-modal" onClick={e => e.stopPropagation()}>
        {/* 头部 */}
        <div className="modal-header">
          <div className="modal-title-wrapper">
            <div className={`modal-icon ${hasSuccess && !hasFailed ? 'success-icon' : hasFailed ? 'error-icon' : 'warning-icon'}`}>
              {hasSuccess && !hasFailed ? (
                <CheckCircle size={24} />
              ) : hasFailed ? (
                <XCircle size={24} />
              ) : (
                <AlertTriangle size={24} />
              )}
            </div>
            <h2 className="modal-title">
              {hasSuccess && !hasFailed ? '删除成功' : hasSuccess ? '部分删除成功' : '删除失败'}
            </h2>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* 内容 */}
        <div className="modal-body">
          {/* 统计概览 */}
          <div className="result-stats">
            {hasSuccess && (
              <div className="result-stat success-stat">
                <div className="result-stat-icon">
                  <CheckCircle size={20} />
                </div>
                <div className="result-stat-info">
                  <span className="result-stat-number">{deletedCount}</span>
                  <span className="result-stat-label">成功删除</span>
                </div>
              </div>
            )}
            
            {hasFailed && (
              <div className="result-stat error-stat">
                <div className="result-stat-icon">
                  <XCircle size={20} />
                </div>
                <div className="result-stat-info">
                  <span className="result-stat-number">{failedCount}</span>
                  <span className="result-stat-label">删除失败</span>
                </div>
              </div>
            )}
            
            {hasSkipped && (
              <div className="result-stat warning-stat">
                <div className="result-stat-icon">
                  <AlertTriangle size={20} />
                </div>
                <div className="result-stat-info">
                  <span className="result-stat-number">{skippedCount}</span>
                  <span className="result-stat-label">跳过</span>
                </div>
              </div>
            )}
            
            {hasSuccess && (
              <div className="result-stat highlight-stat">
                <div className="result-stat-icon">
                  <Trash2 size={20} />
                </div>
                <div className="result-stat-info">
                  <span className="result-stat-number highlight">{formatSize(totalSize)}</span>
                  <span className="result-stat-label">已释放空间</span>
                </div>
              </div>
            )}
          </div>

          {/* 失败详情 */}
          {hasFailed && (
            <div className="result-details-section">
              <div 
                className="details-header error-header"
                onClick={() => setShowFailedDetails(!showFailedDetails)}
              >
                <div className="details-title">
                  {showFailedDetails ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  <span>失败详情 ({failedCount})</span>
                </div>
              </div>
              
              {showFailedDetails && (
                <div className="details-content">
                  {Object.entries(failedByType).map(([type, data]) => (
                    <div key={type} className="error-group">
                      <div className="error-group-header">
                        {getTypeIcon(type)}
                        <span className="error-group-title">
                          {getTypeLabel(type)}
                        </span>
                        <span className="error-group-count">{data.count} 个</span>
                      </div>
                      <div className="error-items">
                        {data.items.slice(0, 5).map((item, index) => (
                          <div key={index} className="error-item">
                            <div className="error-item-icon">
                              {item.type === 'folder' || item.type === 'empty_folder' ? (
                                <Folder size={14} />
                              ) : (
                                <FileText size={14} />
                              )}
                            </div>
                            <div className="error-item-info">
                              <span className="error-item-path" title={item.path}>{item.path}</span>
                              {item.reason && (
                                <span className="error-item-reason">{item.reason}</span>
                              )}
                            </div>
                          </div>
                        ))}
                        {data.items.length > 5 && (
                          <div className="more-errors">
                            还有 {data.items.length - 5} 个项目...
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 跳过详情 */}
          {hasSkipped && (
            <div className="result-details-section">
              <div 
                className="details-header warning-header"
                onClick={() => setShowSkippedDetails(!showSkippedDetails)}
              >
                <div className="details-title">
                  {showSkippedDetails ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  <span>跳过详情 ({skippedCount})</span>
                </div>
              </div>
              
              {showSkippedDetails && (
                <div className="details-content">
                  {Object.entries(skippedByType).map(([type, data]) => (
                    <div key={type} className="error-group">
                      <div className="error-group-header">
                        <AlertTriangle size={16} className="icon-warning" />
                        <span className="error-group-title">
                          {getTypeLabel(type)}
                        </span>
                        <span className="error-group-count">{data.count} 个</span>
                      </div>
                      <div className="error-items">
                        {data.items.slice(0, 5).map((item, index) => (
                          <div key={index} className="error-item">
                            <div className="error-item-icon">
                              {item.type === 'folder' || item.type === 'empty_folder' ? (
                                <Folder size={14} />
                              ) : (
                                <FileText size={14} />
                              )}
                            </div>
                            <div className="error-item-info">
                              <span className="error-item-path" title={item.path}>{item.path}</span>
                              {item.reason && (
                                <span className="error-item-reason">{item.reason}</span>
                              )}
                            </div>
                          </div>
                        ))}
                        {data.items.length > 5 && (
                          <div className="more-errors">
                            还有 {data.items.length - 5} 个项目...
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 底部按钮 */}
        <div className="modal-footer">
          <button 
            className="btn btn-secondary btn-modal"
            onClick={onClose}
          >
            关闭
          </button>
          {hasSuccess && (
            <button 
              className="btn btn-primary btn-modal"
              onClick={() => {
                onClose();
                if (onRefresh) onRefresh();
              }}
            >
              刷新统计
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default DeleteResultModal;
