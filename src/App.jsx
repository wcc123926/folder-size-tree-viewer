import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  FolderOpen, 
  RefreshCw, 
  Plus, 
  FolderPlus,
  HardDrive,
  FileText,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import TreeView from './components/TreeView';
import ProgressBar from './components/ProgressBar';
import ErrorPanel from './components/ErrorPanel';
import FileTypeStats from './components/FileTypeStats';
import { formatSize } from './utils/helpers';
import './App.css';

const { electronAPI } = window;

function App() {
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [scanData, setScanData] = useState(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [currentFile, setCurrentFile] = useState('');
  const [errors, setErrors] = useState([]);
  const [showErrors, setShowErrors] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState(new Set());
  const [testFolderStatus, setTestFolderStatus] = useState(null);
  const [showStats, setShowStats] = useState(true);

  // 选择文件夹
  const handleSelectFolder = useCallback(async () => {
    try {
      const folderPath = await electronAPI.selectFolder();
      if (folderPath) {
        setSelectedFolder(folderPath);
        await handleScanFolder(folderPath);
      }
    } catch (error) {
      console.error('选择文件夹失败:', error);
    }
  }, []);

  // 扫描文件夹
  const handleScanFolder = useCallback(async (folderPath) => {
    setIsScanning(true);
    setScanProgress(0);
    setCurrentFile('准备中...');
    setErrors([]);
    setShowErrors(false);
    setExpandedNodes(new Set());
    setScanData(null);

    try {
      // 设置事件监听器
      electronAPI.onScanProgress((data) => {
        setScanProgress(data.percent);
        setCurrentFile(data.currentFile);
      });

      electronAPI.onScanError((error) => {
        setErrors(prev => [...prev, error]);
      });

      // 开始扫描
      const result = await electronAPI.scanFolder(folderPath);
      setScanData(result);
      
      if (result.errors && result.errors.length > 0) {
        setErrors(result.errors);
        setShowErrors(true);
      }

      // 默认展开根节点
      setExpandedNodes(new Set([result.path]));

    } catch (error) {
      console.error('扫描文件夹失败:', error);
      setErrors(prev => [...prev, {
        path: folderPath,
        error: error.message,
        type: '扫描失败'
      }]);
      setShowErrors(true);
    } finally {
      setIsScanning(false);
      setScanProgress(100);
      // 清理监听器
      electronAPI.removeAllListeners();
    }
  }, []);

  // 重新扫描
  const handleRescan = useCallback(() => {
    if (selectedFolder) {
      handleScanFolder(selectedFolder);
    }
  }, [selectedFolder, handleScanFolder]);

  // 切换节点展开
  const handleToggleNode = useCallback((path) => {
    setExpandedNodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(path)) {
        newSet.delete(path);
      } else {
        newSet.add(path);
      }
      return newSet;
    });
  }, []);

  // 生成测试文件夹
  const handleGenerateTestFolder = useCallback(async () => {
    try {
      setTestFolderStatus('generating');
      const result = await electronAPI.generateTestFolder(selectedFolder || 'E:\\');
      
      if (result.success) {
        setTestFolderStatus('success');
        setSelectedFolder(result.path);
        // 自动扫描新生成的测试文件夹
        await handleScanFolder(result.path);
        setTimeout(() => setTestFolderStatus(null), 3000);
      } else {
        setTestFolderStatus('error');
        console.error('生成测试文件夹失败:', result.error);
        setTimeout(() => setTestFolderStatus(null), 3000);
      }
    } catch (error) {
      setTestFolderStatus('error');
      console.error('生成测试文件夹失败:', error);
      setTimeout(() => setTestFolderStatus(null), 3000);
    }
  }, [selectedFolder, handleScanFolder]);

  // 清理事件监听器
  useEffect(() => {
    return () => {
      electronAPI.removeAllListeners();
    };
  }, []);

  return (
    <div className="app">
      {/* 顶部导航栏 */}
      <header className="header">
        <div className="header-left">
          <HardDrive className="app-icon" size={28} />
          <h1 className="app-title">文件夹空间占用分析工具</h1>
        </div>
        
        <div className="header-right">
          {/* 生成测试文件夹按钮 */}
          <button 
            className={`btn btn-secondary ${testFolderStatus === 'generating' ? 'btn-loading' : ''}`}
            onClick={handleGenerateTestFolder}
            disabled={isScanning || testFolderStatus === 'generating'}
          >
            {testFolderStatus === 'generating' ? (
              <RefreshCw size={16} className="spin" />
            ) : testFolderStatus === 'success' ? (
              <CheckCircle size={16} />
            ) : testFolderStatus === 'error' ? (
              <AlertTriangle size={16} />
            ) : (
              <FolderPlus size={16} />
            )}
            <span>
              {testFolderStatus === 'generating' ? '生成中...' : 
               testFolderStatus === 'success' ? '生成成功!' : 
               testFolderStatus === 'error' ? '生成失败' : 
               '生成测试文件夹'}
            </span>
          </button>

          {/* 选择文件夹按钮 */}
          <button 
            className="btn btn-primary"
            onClick={handleSelectFolder}
            disabled={isScanning}
          >
            <FolderOpen size={16} />
            <span>选择文件夹</span>
          </button>

          {/* 重新扫描按钮 */}
          {scanData && (
            <button 
              className={`btn btn-secondary ${isScanning ? 'btn-loading' : ''}`}
              onClick={handleRescan}
              disabled={isScanning}
            >
              {isScanning ? (
                <RefreshCw size={16} className="spin" />
              ) : (
                <RefreshCw size={16} />
              )}
              <span>{isScanning ? '扫描中...' : '重新扫描'}</span>
            </button>
          )}
        </div>
      </header>

      {/* 主内容区 */}
      <main className="main-content">
        {/* 空状态 - 当没有数据且不在扫描中时显示 */}
        {!scanData && !isScanning ? (
          <div className="empty-state">
            <div className="empty-content">
              <div className="empty-icon-wrapper">
                <HardDrive size={80} className="empty-main-icon" />
                <div className="empty-badge">
                  <Plus size={24} />
                </div>
              </div>
              <h2>开始分析您的文件夹</h2>
              <p>选择一个文件夹，我们将为您详细分析其中的空间占用情况</p>
              <div className="empty-buttons">
                <button 
                  className="btn btn-primary btn-lg"
                  onClick={handleSelectFolder}
                >
                  <FolderOpen size={20} />
                  选择文件夹
                </button>
                <button 
                  className={`btn btn-secondary btn-lg ${testFolderStatus === 'generating' ? 'btn-loading' : ''}`}
                  onClick={handleGenerateTestFolder}
                  disabled={testFolderStatus === 'generating'}
                >
                  {testFolderStatus === 'generating' ? (
                    <RefreshCw size={20} className="spin" />
                  ) : (
                    <FolderPlus size={20} />
                  )}
                  {testFolderStatus === 'generating' ? '生成中...' : '或生成测试文件夹'}
                </button>
              </div>
              <div className="empty-features">
                <div className="feature-item">
                  <div className="feature-icon">📁</div>
                  <span>递归扫描所有子文件夹</span>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">📊</div>
                  <span>按文件类型统计大小</span>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">🌳</div>
                  <span>树形结构直观展示</span>
                </div>
                <div className="feature-item">
                  <div className="feature-icon">📈</div>
                  <span>显示占比和排序功能</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* 进度条 */}
            {(isScanning || scanProgress > 0) && (
              <div className="progress-section">
                <ProgressBar 
                  percent={scanProgress} 
                  currentFile={currentFile}
                  isScanning={isScanning}
                />
              </div>
            )}

            {/* 错误面板 */}
            {showErrors && errors.length > 0 && (
              <div className="error-section">
                <ErrorPanel 
                  errors={errors} 
                  onClose={() => setShowErrors(false)}
                />
              </div>
            )}

            {/* 统计信息栏 */}
            {scanData && (
              <div className="summary-bar">
                <div className="summary-item">
                  <FolderOpen size={18} className="summary-icon" />
                  <div className="summary-info">
                    <span className="summary-label">文件夹</span>
                    <span className="summary-value">{scanData.folderCount}</span>
                  </div>
                </div>
                <div className="summary-item">
                  <FileText size={18} className="summary-icon" />
                  <div className="summary-info">
                    <span className="summary-label">文件数</span>
                    <span className="summary-value">{scanData.fileCount}</span>
                  </div>
                </div>
                <div className="summary-item total-size">
                  <HardDrive size={18} className="summary-icon" />
                  <div className="summary-info">
                    <span className="summary-label">总大小</span>
                    <span className="summary-value">{formatSize(scanData.size)}</span>
                  </div>
                </div>
                <div className="summary-item path-info">
                  <div className="summary-info">
                    <span className="summary-label">路径</span>
                    <span className="summary-path" title={scanData.path}>{scanData.path}</span>
                  </div>
                </div>
              </div>
            )}

            {/* 文件类型统计 */}
            {showStats && scanData && scanData.fileTypes && (
              <div className="stats-section">
                <FileTypeStats 
                  fileTypes={scanData.fileTypes} 
                  totalSize={scanData.size}
                />
              </div>
            )}

            {/* 树形视图 */}
            <div className="tree-section">
              <TreeView 
                data={scanData}
                onToggle={handleToggleNode}
                expandedNodes={expandedNodes}
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
