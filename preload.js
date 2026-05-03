const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  scanFolder: (folderPath) => ipcRenderer.invoke('scan-folder', folderPath),
  onScanProgress: (callback) => {
    ipcRenderer.on('scan-progress', (event, data) => callback(data));
  },
  onScanError: (callback) => {
    ipcRenderer.on('scan-error', (event, data) => callback(data));
  },
  removeAllListeners: () => {
    ipcRenderer.removeAllListeners('scan-progress');
    ipcRenderer.removeAllListeners('scan-error');
  },
  generateTestFolder: (basePath) => ipcRenderer.invoke('generate-test-folder', basePath),
  
  // 删除相关 API（永久删除）
  deleteFile: (filePath) => ipcRenderer.invoke('delete-file', filePath),
  deleteFolder: (folderPath, deleteContentOnly = false) => 
    ipcRenderer.invoke('delete-folder', folderPath, deleteContentOnly),
  deleteItems: (items) => ipcRenderer.invoke('delete-items', items),
  
  // 回收站相关 API
  moveToRecycleBin: (items) => ipcRenderer.invoke('move-to-recycle-bin', items),
  getRecycleBinStats: () => ipcRenderer.invoke('get-recycle-bin-stats'),
  getBatches: () => ipcRenderer.invoke('get-batches'),
  restoreItem: (batchId, itemOriginalPath) => 
    ipcRenderer.invoke('restore-item', batchId, itemOriginalPath),
  restoreBatch: (batchId) => ipcRenderer.invoke('restore-batch', batchId),
  permanentlyDeleteItem: (batchId, itemOriginalPath) => 
    ipcRenderer.invoke('permanently-delete-item', batchId, itemOriginalPath),
  permanentlyDeleteBatch: (batchId) => 
    ipcRenderer.invoke('permanently-delete-batch', batchId),
  emptyRecycleBin: () => ipcRenderer.invoke('empty-recycle-bin')
});
