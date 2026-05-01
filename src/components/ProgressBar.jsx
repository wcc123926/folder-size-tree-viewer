import React from 'react';

const ProgressBar = ({ percent, currentFile, isScanning }) => {
  if (!isScanning) return null;

  return (
    <div className="progress-container">
      <div className="progress-header">
        <span className="progress-title">正在扫描文件夹...</span>
        <span className="progress-percent">{percent}%</span>
      </div>
      <div className="progress-bar-container">
        <div 
          className="progress-bar" 
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="progress-current-file">
        <span>当前: </span>
        <span className="file-path">{currentFile || '准备中...'}</span>
      </div>
    </div>
  );
};

export default ProgressBar;
