import { IpcChannels, type RendererApi } from "@shared/ipc";
import { contextBridge, ipcRenderer } from "electron";

const api: RendererApi = {
  getVersions: () => ipcRenderer.invoke(IpcChannels.getVersions),
  openFile: (options) => ipcRenderer.invoke('dialog:openFile', options),
  readImageFile: (filePath) => ipcRenderer.invoke(IpcChannels.readImageFile, filePath),
};

contextBridge.exposeInMainWorld("api", api);
