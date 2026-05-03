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
import SuggestedDeletion from './components/SuggestedDeletion';
import DeleteConfirmModal from './components/DeleteConfirmModal';
import DeleteResultModal from './components/DeleteResultModal';
import RecycleBinManager from './components/RecycleBinManager';
import RecycleBinModal from './components/RecycleBinModal';
import { formatSize, generateDeletionSuggestions } from './utils/helpers';
import './App.css';

const electronAPI = window.electronAPI || {
  selectFolder: () => Promise.resolve(null),
  scanFolder: () => Promise.resolve(null),
  onScanProgress: () => {},
  onScanError: () => {},
  removeAllListeners: () => {},
  generateTestFolder: () => Promise.resolve({ success: false }),
  deleteFile: () => Promise.resolve({ success: false }),
  deleteFolder: () => Promise.resolve({ success: false }),
  deleteItems: () => Promise.resolve({ success: [], failed: [], skipped: [], totalSize: 0, deletedCount: 0, failedCount: 0, skippedCount: 0 }),
  moveToRecycleBin: () => Promise.resolve({ success: [], failed: [], skipped: [], totalSize: 0, movedCount: 0, failedCount: 0, skippedCount: 0 }),
  getRecycleBinStats: () => Promise.resolve({ totalSize: 0, totalItems: 0, batchCount: 0, recycleBinDir: '' }),
  getBatches: () => Promise.resolve([]),
  restoreItem: () => Promise.resolve({ success: false, reason: 'Electron API not available' }),
  restoreBatch: () => Promise.resolve({ success: [], failed: [], totalSize: 0, restoredCount: 0, failedCount: 0 }),
  permanentlyDeleteItem: () => Promise.resolve({ success: false, reason: 'Electron API not available' }),
  permanentlyDeleteBatch: () => Promise.resolve({ success: false, reason: 'Electron API not available' }),
  emptyRecycleBin: () => Promise.resolve({ success: false, reason: 'Electron API not available' })
};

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

  // 回收站相关状态
  const [recycleBinStats, setRecycleBinStats] = useState(null);
  const [showRecycleBinModal, setShowRecycleBinModal] = useState(false);

  // 加载回收站统计
  const loadRecycleBinStats = useCallback(async () => {
    try {
      const stats = await electronAPI.getRecycleBinStats();
      setRecycleBinStats(stats);
    } catch (error) {
      console.error('获取回收站统计失败:', error);
    }
  }, []);

  // 初始化时加载回收站统计
  useEffect(() => {
    loadRecycleBinStats();
  }, [loadRecycleBinStats]);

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

  // 生成建议删除列表
  const deletionSuggestions = useMemo(() => {
    if (!scanData) return null;
    return generateDeletionSuggestions(scanData, {
      largeFileThreshold: 10 * 1024 * 1024,
      oldFileDaysThreshold: 30
    });
  }, [scanData]);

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

  // 过滤掉子路径（如果父路径已在列表中，子路径不需要单独删除）
  const filterDuplicatePaths = useCallback((paths) => {
    if (paths.length === 0) return [];
    
    // 按路径长度排序（短路径在前，这样父路径会先被处理）
    const sortedPaths = [...paths].sort((a, b) => a.length - b.length);
    
    const filteredPaths = [];
    
    sortedPaths.forEach(path => {
      // 检查这个路径是否是已过滤路径中某个路径的子路径
      const isSubPath = filteredPaths.some(filteredPath => 
        path.startsWith(filteredPath + '\\') || 
        path.startsWith(filteredPath + '/')
      );
      
      // 如果不是子路径，添加到过滤列表
      if (!isSubPath) {
        filteredPaths.push(path);
      }
    });
    
    return filteredPaths;
  }, []);

  // 执行删除（移动到回收站）
  const handleDelete = useCallback(async () => {
    if (selectedItems.size === 0) return;
    
    setShowDeleteConfirm(false);
    setIsDeleting(true);

    try {
      // 过滤掉子路径，避免重复删除
      const uniquePaths = filterDuplicatePaths(Array.from(selectedItems));
      
      const itemsToDelete = uniquePaths.map(path => ({
        path,
        deleteContentOnly: false
      }));

      // 使用移动到回收站 API，而非永久删除
      const result = await electronAPI.moveToRecycleBin(itemsToDelete);
      
      // 转换结果格式以兼容 DeleteResultModal
      const compatibleResult = {
        success: result.success || [],
        failed: result.failed || [],
        skipped: result.skipped || [],
        totalSize: result.totalSize || 0,
        deletedCount: result.movedCount || 0,
        failedCount: result.failedCount || 0,
        skippedCount: result.skippedCount || 0,
        batchId: result.batchId
      };
      
      setDeleteResult(compatibleResult);
      setShowDeleteResult(true);
      setSelectedItems(new Set());

      // 刷新回收站统计
      await loadRecycleBinStats();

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
  }, [selectedItems, filterDuplicatePaths, loadRecycleBinStats]);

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
          <div className="main-layout">
            {/* 进度条 - 扫描时显示 */}
            {(isScanning || scanProgress > 0) && (
              <div className="progress-bar-wrapper">
                <ProgressBar 
                  percent={scanProgress} 
                  currentFile={currentFile}
                  isScanning={isScanning}
                />
              </div>
            )}

            {/* 错误面板 - 有错误时显示 */}
            {showErrors && errors.length > 0 && (
              <div className="error-panel-wrapper">
                <ErrorPanel 
                  errors={errors} 
                  onClose={() => setShowErrors(false)}
                />
              </div>
            )}

            {/* 主内容区域 - 左右两栏布局 */}
            <div className="content-area">
              {/* 左侧 - 固定宽度侧栏（路径概览 + 文件类型统计 + 建议删除） */}
              <div className="sidebar-panel">
                {/* 路径概览 */}
                {scanData && (
                  <div className="sidebar-card path-overview-card">
                    <h3 className="card-title">路径概览</h3>
                    <div className="overview-path">
                      <span className="overview-label">当前路径</span>
                      <span className="overview-path-text" title={scanData.path}>
                        {scanData.path}
                      </span>
                    </div>
                    <div className="overview-stats">
                      <div className="overview-stat-item">
                        <Folder size={18} className="overview-icon" />
                        <div className="overview-stat-info">
                          <span className="overview-stat-value">{scanData.folderCount}</span>
                          <span className="overview-stat-label">文件夹</span>
                        </div>
                      </div>
                      <div className="overview-stat-item">
                        <File size={18} className="overview-icon" />
                        <div className="overview-stat-info">
                          <span className="overview-stat-value">{scanData.fileCount}</span>
                          <span className="overview-stat-label">文件</span>
                        </div>
                      </div>
                      <div className="overview-stat-item highlight">
                        <HardDrive size={18} className="overview-icon" />
                        <div className="overview-stat-info">
                          <span className="overview-stat-value highlight">{formatSize(scanData.size)}</span>
                          <span className="overview-stat-label">总大小</span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 文件类型统计 */}
                {showStats && scanData && scanData.fileTypes && (
                  <div className="sidebar-card file-type-stats-card">
                    <h3 className="card-title">文件类型统计</h3>
                    <div className="stats-container">
                      <FileTypeStats 
                        fileTypes={scanData.fileTypes} 
                        totalSize={scanData.size}
                      />
                    </div>
                  </div>
                )}

                {/* 建议删除 */}
                {deletionSuggestions && (
                  <div className="sidebar-card suggested-deletion-wrapper">
                    <SuggestedDeletion 
                      suggestions={deletionSuggestions}
                      selectedItems={selectedItems}
                      onSelectItem={handleSelectItem}
                      scanData={scanData}
                    />
                  </div>
                )}

                {/* 回收站管理器 */}
                <RecycleBinManager 
                  onOpenModal={() => setShowRecycleBinModal(true)}
                  onRefreshStats={loadRecycleBinStats}
                />
              </div>

              {/* 右侧 - 主要操作区（文件树 + 勾选统计 + 删除操作） */}
              <div className="main-panel">
                {/* 树形视图标题栏 */}
                <div className="tree-header-bar">
                  <h3 className="tree-panel-title">文件树形结构</h3>
                  <div className="tree-actions">
                    <span className="tree-hint">勾选文件/文件夹进行删除</span>
                  </div>
                </div>

                {/* 树形视图 */}
                <div className="tree-container">
                  <TreeView 
                    data={scanData}
                    onToggle={handleToggleNode}
                    expandedNodes={expandedNodes}
                    selectedItems={selectedItems}
                    onSelect={handleSelectItem}
                  />
                </div>

                {/* 选中统计栏 - 有选中时显示 */}
                {selectedItems.size > 0 && (
                  <div className="selection-bar-fixed">
                    <div className="selection-info">
                      <span className="selection-title">已选择：</span>
                      {selectedStats.folders > 0 && (
                        <span className="selection-tag">
                          <Folder size={12} />
                          <span>{selectedStats.folders} 个文件夹</span>
                        </span>
                      )}
                      {selectedStats.files > 0 && (
                        <span className="selection-tag">
                          <File size={12} />
                          <span>{selectedStats.files} 个文件</span>
                        </span>
                      )}
                      <span className="selection-tag highlight">
                        <HardDrive size={12} />
                        <span>{formatSize(selectedStats.totalSize)}</span>
                      </span>
                    </div>
                    <div className="selection-actions">
                      <button 
                        className="btn btn-ghost btn-xs"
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
              </div>
            </div>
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
        recycleBinStats={recycleBinStats}
      />

      {/* 删除结果对话框 */}
      <DeleteResultModal
        isOpen={showDeleteResult}
        onClose={() => {
          setShowDeleteResult(false);
          setDeleteResult(null);
          // 如果有成功删除的内容，自动刷新
          if (deleteResult && deleteResult.deletedCount > 0) {
            handleRefreshAfterDelete();
          }
        }}
        deleteResult={deleteResult}
        onRefresh={handleRefreshAfterDelete}
      />

      {/* 回收站管理模态框 */}
      <RecycleBinModal
        isOpen={showRecycleBinModal}
        onClose={() => setShowRecycleBinModal(false)}
        onRefreshStats={loadRecycleBinStats}
        onRefreshTreeView={handleRefreshAfterDelete}
      />
    </div>
  );
}

export default App;
