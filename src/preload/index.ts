import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type AppApi } from '../shared/ipc'

const api: AppApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC.system.getAppInfo),
  ping: (message) => ipcRenderer.invoke(IPC.system.ping, message)
}

contextBridge.exposeInMainWorld('api', api)
