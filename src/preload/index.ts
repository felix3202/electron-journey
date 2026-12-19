import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type AppApi, type TaskProgress } from '../shared/ipc'

const api: AppApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC.system.getAppInfo),
  ping: (message) => ipcRenderer.invoke(IPC.system.ping, message),
  echo: (text) => ipcRenderer.invoke(IPC.system.echo, text),
  startTask: (steps) => ipcRenderer.invoke(IPC.task.start, steps),
  onTaskProgress: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: TaskProgress): void => {
      callback(payload)
    }
    ipcRenderer.on(IPC.task.progress, listener)

    return () => {
      ipcRenderer.removeListener(IPC.task.progress, listener)
    }
  }
}

contextBridge.exposeInMainWorld('api', api)
