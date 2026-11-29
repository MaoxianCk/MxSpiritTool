import { IpcChannels, type RendererApi } from "@shared/ipc";
import { contextBridge, ipcRenderer } from "electron";

const api: RendererApi = {
  getVersions: () => ipcRenderer.invoke(IpcChannels.getVersions),
  openFile: (options) => ipcRenderer.invoke('dialog:openFile', options),
  readImageFile: (filePath) => ipcRenderer.invoke(IpcChannels.readImageFile, filePath),
  readImageThumbnail: (filePath) => ipcRenderer.invoke(IpcChannels.readImageThumbnail, filePath),
  listImages: (options) => ipcRenderer.invoke(IpcChannels.listImages, options),
  splitImages: (options) => ipcRenderer.invoke(IpcChannels.splitImages, options),
  scanImages: (options) => ipcRenderer.invoke(IpcChannels.scanImages, options),
  openPath: (path) => ipcRenderer.invoke(IpcChannels.openPath, path),
};

contextBridge.exposeInMainWorld("api", api);
