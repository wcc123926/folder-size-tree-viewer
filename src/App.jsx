import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  FolderOpen, 
  RefreshCw, 
  Plus, 
  FolderPlus,
  HardDrive,
  FileText,
  AlertTriangle,
  CheckCircle,
  Trash2,
  File,
  Folder
} from 'lucide-react';
import TreeView from './components/TreeView';
import ProgressBar from './components/ProgressBar';
import ErrorPanel from './components/ErrorPanel';
import FileTypeStats from './components/FileTypeStats';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import DeleteResultModal from './components/DeleteResultModal';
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

  // 删除相关状态
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showDeleteResult, setShowDeleteResult] = useState(false);
  const [deleteResult, setDeleteResult] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // 计算选中项目的统计信息
  const selectedStats = useMemo(() => {
    if (!selectedItems || selectedItems.size === 0 || !scanData) {
      return {
        folders: 0,
        files: 0,
        totalSize: 0
      };
    }

    const itemsArray = Array.from(selectedItems);
    let folders = 0;
    let files = 0;
    let totalSize = 0;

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
        const isFolder = item.type === '文件夹' && !item.isFile;
        if (isFolder) {
          folders++;
        } else {
          files++;
        }
        totalSize += item.size;
      }
    });

    return { folders, files, totalSize };
  }, [selectedItems, scanData]);

  // 选择文件夹
  const handleSelectFolder = useCallback(async () => {
    try {
      const folderPath = await electronAPI.selectFolder();
      if (folderPath) {
        setSelectedFolder(folderPath);
        setSelectedItems(new Set());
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
    setSelectedItems(new Set());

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
      setSelectedItems(new Set());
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

  // 处理勾选
  const handleSelectItem = useCallback((path, isSelected, isFolder, item) => {
    setSelectedItems(prev => {
      const newSet = new Set(prev);
      
      if (isSelected) {
        // 选中：添加当前节点及其所有子节点
        newSet.add(path);
        
        // 如果是文件夹，同时选中所有子节点
        if (isFolder && item && item.children) {
          const addAllChildren = (children) => {
            children.forEach(child => {
              newSet.add(child.path);
              if (child.children && child.children.length > 0) {
                addAllChildren(child.children);
              }
            });
          };
          addAllChildren(item.children);
        }
      } else {
        // 取消选中：移除当前节点及其所有子节点
        newSet.delete(path);
        
        // 如果是文件夹，同时取消选中所有子节点
        if (isFolder && item && item.children) {
          const removeAllChildren = (children) => {
            children.forEach(child => {
              newSet.delete(child.path);
              if (child.children && child.children.length > 0) {
                removeAllChildren(child.children);
              }
            });
          };
          removeAllChildren(item.children);
        }
      }
      
      return newSet;
    });
  }, []);

  // 执行删除
  const handleDelete = useCallback(async () => {
    if (selectedItems.size === 0) return;
    
    setShowDeleteConfirm(false);
    setIsDeleting(true);

    try {
      const itemsToDelete = Array.from(selectedItems).map(path => ({
        path,
        deleteContentOnly: false
      }));

      const result = await electronAPI.deleteItems(itemsToDelete);
      
      setDeleteResult(result);
      setShowDeleteResult(true);
      setSelectedItems(new Set());

    } catch (error) {
      console.error('删除失败:', error);
      setDeleteResult({
        success: [],
        failed: [{
          path: '未知',
          reason: error.message,
          type: 'unknown'
        }],
        skipped: [],
        totalSize: 0,
        deletedCount: 0,
        failedCount: 1,
        skippedCount: 0
      });
      setShowDeleteResult(true);
    } finally {
      setIsDeleting(false);
    }
  }, [selectedItems]);

  // 删除完成后刷新
  const handleRefreshAfterDelete = useCallback(() => {
    if (selectedFolder) {
      handleScanFolder(selectedFolder);
    }
  }, [selectedFolder, handleScanFolder]);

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
          <h1 className="app-title">磁盘空间清理工具</h1>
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
              <h2>开始清理您的磁盘空间</h2>
              <p>选择一个文件夹，我们将为您详细分析其中的空间占用情况，并支持安全删除文件</p>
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
                  <div className="feature-icon">🗑️</div>
                  <span>安全删除释放空间</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="content-grid">
            {/* 左侧区域 */}
            <div className="left-panel">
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
                <div className="summary-section">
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
                  </div>
                  <div className="summary-path">
                    <span className="summary-label">路径：</span>
                    <span className="summary-path-text" title={scanData.path}>{scanData.path}</span>
                  </div>
                </div>
              )}

              {/* 选中统计和删除按钮 */}
              {selectedItems.size > 0 && (
                <div className="selection-bar">
                  <div className="selection-info">
                    <div className="selection-stats">
                      <span className="selection-label">已选择：</span>
                      {selectedStats.folders > 0 && (
                        <span className="selection-item">
                          <Folder size={14} />
                          <span>{selectedStats.folders} 个文件夹</span>
                        </span>
                      )}
                      {selectedStats.files > 0 && (
                        <span className="selection-item">
                          <File size={14} />
                          <span>{selectedStats.files} 个文件</span>
                        </span>
                      )}
                      <span className="selection-item selection-size">
                        <HardDrive size={14} />
                        <span>{formatSize(selectedStats.totalSize)}</span>
                      </span>
                    </div>
                  </div>
                  <div className="selection-actions">
                    <button 
                      className="btn btn-secondary btn-sm"
                      onClick={() => setSelectedItems(new Set())}
                      disabled={isDeleting}
                    >
                      取消选择
                    </button>
                    <button 
                      className="btn btn-danger btn-sm"
                      onClick={() => setShowDeleteConfirm(true)}
                      disabled={isDeleting}
                    >
                      <Trash2 size={14} />
                      <span>删除选中</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 树形视图 */}
              <div className="tree-section">
                <TreeView 
                  data={scanData}
                  onToggle={handleToggleNode}
                  expandedNodes={expandedNodes}
                  selectedItems={selectedItems}
                  onSelect={handleSelectItem}
                />
              </div>
            </div>

            {/* 右侧区域 - 文件类型统计 */}
            {showStats && scanData && scanData.fileTypes && (
              <div className="right-panel">
                <div className="stats-section">
                  <FileTypeStats 
                    fileTypes={scanData.fileTypes} 
                    totalSize={scanData.size}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* 删除确认对话框 */}
      <DeleteConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDelete}
        selectedItems={selectedItems}
        scanData={scanData}
        isDeleting={isDeleting}
      />

      {/* 删除结果对话框 */}
      <DeleteResultModal
        isOpen={showDeleteResult}
        onClose={() => {
          setShowDeleteResult(false);
          setDeleteResult(null);
        }}
        deleteResult={deleteResult}
        onRefresh={handleRefreshAfterDelete}
      />
    </div>
  );
}

export default App;
