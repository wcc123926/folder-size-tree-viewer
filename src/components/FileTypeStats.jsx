import React, { useMemo } from 'react';
import { PieChart } from 'lucide-react';
import { formatSize, calculatePercentage, getTypeColor, getFileTypeStats } from '../utils/helpers';

const FileTypeStats = ({ fileTypes, totalSize }) => {
  const stats = useMemo(() => {
    return getFileTypeStats(fileTypes);
  }, [fileTypes]);

  if (!stats || stats.length === 0) {
    return null;
  }

  // 计算类型汇总（按类型合并）
  const typeSummary = useMemo(() => {
    const summary = {};
    stats.forEach(item => {
      const type = item.type || '其他';
      if (!summary[type]) {
        summary[type] = { type, size: 0, count: 0, extensions: [] };
      }
      summary[type].size += item.size;
      summary[type].count += item.count;
      summary[type].extensions.push(item.extension);
    });
    
    return Object.values(summary).sort((a, b) => b.size - a.size);
  }, [stats]);

  return (
    <div className="file-type-stats fade-in">
      <div className="stats-header">
        <PieChart size={20} className="stats-icon" />
        <h3>文件类型统计</h3>
      </div>
      
      <div className="stats-content">
        {/* 概览条 */}
        <div className="stats-overview-bar">
          {typeSummary.slice(0, 5).map((item, index) => {
            const percentage = calculatePercentage(item.size, totalSize);
            const color = getTypeColor(item.type);
            
            return (
              <div
                key={item.type}
                className="overview-segment"
                style={{
                  width: `${Math.max(percentage, 2)}%`,
                  backgroundColor: color
                }}
                title={`${item.type}: ${formatSize(item.size)} (${percentage}%)`}
              />
            );
          })}
        </div>

        {/* 详细列表 */}
        <div className="stats-list">
          {typeSummary.map((item, index) => {
            const percentage = calculatePercentage(item.size, totalSize);
            const color = getTypeColor(item.type);
            
            return (
              <div key={item.type} className="stat-item">
                <div className="stat-color" style={{ backgroundColor: color }} />
                <div className="stat-info">
                  <div className="stat-type">{item.type}</div>
                  <div className="stat-extensions">
                    {item.extensions.slice(0, 3).map(ext => `.${ext}`).join(', ')}
                    {item.extensions.length > 3 && `, +${item.extensions.length - 3} 更多`}
                  </div>
                </div>
                <div className="stat-details">
                  <div className="stat-size">{formatSize(item.size)}</div>
                  <div className="stat-count">{item.count} 个文件</div>
                </div>
                <div className="stat-percentage">
                  <div className="stat-percentage-bar">
                    <div 
                      className="stat-percentage-fill"
                      style={{ width: `${percentage}%`, backgroundColor: color }}
                    />
                  </div>
                  <span className="stat-percentage-text">{percentage}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default FileTypeStats;
