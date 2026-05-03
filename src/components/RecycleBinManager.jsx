import React, { useEffect, useState } from 'react';
import { 
  Trash2, 
  HardDrive, 
  FileText, 
  Folder,
  ChevronRight,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';
import { formatSize } from '../utils/helpers';

const electronAPI = window.electronAPI || {
  getRecycleBinStats: () => Promise.resolve({ totalSize: 0, totalItems: 0, batchCount: 0, recycleBinDir: '' })
};

const RecycleBinManager = ({ 
  onOpenModal,
  onRefreshStats
}) => {
  const [stats, setStats] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadStats = async () => {
    setIsLoading(true);
    try {
      const recycleBinStats = await electronAPI.getRecycleBinStats();
      setStats(recycleBinStats);
    } catch (error) {
      console.error('获取回收站统计失败:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleRefresh = async () => {
    await loadStats();
    if (onRefreshStats) {
      onRefreshStats();
    }
  };

  const handleOpenModal = () => {
    if (onOpenModal) {
      onOpenModal();
    }
  };

  if (!stats) {
    return (
      <div className="recycle-bin-card loading">
        <div className="card-header">
          <div className="card-title-wrapper">
            <Trash2 size={20} className="card-icon" />
            <h3 className="card-title">回收站</h3>
          </div>
        </div>
        <div className="loading-content">
          <RefreshCw size={24} className="spin" />
          <span>加载中...</span>
        </div>
      </div>
    );
  }

  const hasItems = stats.totalItems > 0;

  return (
    <div className="recycle-bin-card">
      <div className="card-header">
        <div className="card-title-wrapper">
          <Trash2 size={20} className="card-icon" />
          <h3 className="card-title">回收站</h3>
        </div>
        <button 
          className="btn btn-ghost btn-xs"
          onClick={handleRefresh}
          disabled={isLoading}
        >
          <RefreshCw size={14} className={isLoading ? 'spin' : ''} />
        </button>
      </div>

      {!hasItems ? (
        <div className="empty-recycle-bin">
          <div className="empty-icon-wrapper">
            <CheckCircle2 size={36} className="empty-icon success" />
          </div>
          <p className="empty-text">回收站为空</p>
          <p className="empty-subtext">已删除的文件将显示在这里</p>
        </div>
      ) : (
        <div className="recycle-bin-stats">
          <div className="stats-row">
            <div className="stat-item">
              <div className="stat-icon-wrapper">
                <HardDrive size={16} />
              </div>
              <div className="stat-info">
                <span className="stat-value highlight">{formatSize(stats.totalSize)}</span>
                <span className="stat-label">占用空间</span>
              </div>
            </div>

            <div className="stat-item">
              <div className="stat-icon-wrapper">
                <FileText size={16} />
              </div>
              <div className="stat-info">
                <span className="stat-value">{stats.totalItems}</span>
                <span className="stat-label">个项目</span>
              </div>
            </div>

            <div className="stat-item">
              <div className="stat-icon-wrapper">
                <Folder size={16} />
              </div>
              <div className="stat-info">
                <span className="stat-value">{stats.batchCount}</span>
                <span className="stat-label">个批次</span>
              </div>
            </div>
          </div>

          <button 
            className="btn btn-primary btn-sm manage-btn"
            onClick={handleOpenModal}
          >
            <span>管理回收站</span>
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
};

export default RecycleBinManager;
