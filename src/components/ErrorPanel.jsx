import React, { useState } from 'react';
import { AlertTriangle, X, ChevronDown, ChevronUp, Lock, AlertCircle, FolderX } from 'lucide-react';

const ErrorPanel = ({ errors, onClose }) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!errors || errors.length === 0) return null;

  const permissionErrors = errors.filter(e => e.type === '无权限');
  const scanErrors = errors.filter(e => e.type === '扫描失败');

  const getIcon = (type) => {
    switch (type) {
      case '无权限':
        return <Lock size={14} className="error-icon-lock" />;
      case '扫描失败':
        return <AlertCircle size={14} className="error-icon-alert" />;
      default:
        return <AlertTriangle size={14} />;
    }
  };

  return (
    <div className="error-panel fade-in">
      <div className="error-panel-header" onClick={() => setIsExpanded(!isExpanded)}>
        <div className="error-panel-title">
          <AlertTriangle size={18} className="error-icon" />
          <span>
            扫描过程中遇到 {errors.length} 个问题
            {permissionErrors.length > 0 && ` (${permissionErrors.length} 个无权限)`}
            {scanErrors.length > 0 && ` (${scanErrors.length} 个扫描失败)`}
          </span>
        </div>
        <div className="error-panel-controls">
          {isExpanded ? (
            <ChevronUp size={16} />
          ) : (
            <ChevronDown size={16} />
          )}
          <button 
            className="close-btn"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="error-panel-content">
          <div className="error-list">
            {errors.map((error, index) => (
              <div key={index} className="error-item">
                <div className="error-type-badge">
                  {getIcon(error.type)}
                  <span>{error.type}</span>
                </div>
                <div className="error-path" title={error.path}>
                  {error.path}
                </div>
                <div className="error-message">{error.error}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default ErrorPanel;
