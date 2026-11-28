import { IpcChannels, type RendererApi } from "@shared/ipc";
import { contextBridge, ipcRenderer } from "electron";

const api: RendererApi = {
  getVersions: () => ipcRenderer.invoke(IpcChannels.getVersions),
  openFile: (properties) => ipcRenderer.invoke('dialog:openFile', properties)
};

contextBridge.exposeInMainWorld("api", api);
