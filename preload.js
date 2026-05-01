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
  
  // 删除相关 API
  deleteFile: (filePath) => ipcRenderer.invoke('delete-file', filePath),
  deleteFolder: (folderPath, deleteContentOnly = false) => 
    ipcRenderer.invoke('delete-folder', folderPath, deleteContentOnly),
  deleteItems: (items) => ipcRenderer.invoke('delete-items', items)
});
