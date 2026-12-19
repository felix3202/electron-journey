import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type AppApi, type TaskProgress, type WindowState } from '../shared/ipc'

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
  },
  window: {
    minimize: () => ipcRenderer.send(IPC.window.minimize),
    toggleMaximize: () => ipcRenderer.send(IPC.window.toggleMaximize),
    close: () => ipcRenderer.send(IPC.window.close),
    getState: () => ipcRenderer.invoke(IPC.window.getState),
    openSettings: () => ipcRenderer.invoke(IPC.window.openSettings),
    onStateChange: (callback) => {
      const listener = (_event: Electron.IpcRendererEvent, state: WindowState): void => {
        callback(state)
      }
      ipcRenderer.on(IPC.window.stateChanged, listener)

      return () => {
        ipcRenderer.removeListener(IPC.window.stateChanged, listener)
      }
    }
  }
}

contextBridge.exposeInMainWorld('api', api)
