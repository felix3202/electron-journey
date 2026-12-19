import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type AppApi, type TaskProgress, type WindowState } from '../shared/ipc'
import type { UpdaterStatus } from '../shared/models'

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
  },
  desktop: {
    selectFile: () => ipcRenderer.invoke(IPC.desktop.selectFile),
    selectDirectory: () => ipcRenderer.invoke(IPC.desktop.selectDirectory),
    saveFile: () => ipcRenderer.invoke(IPC.desktop.saveFile),
    readClipboard: () => ipcRenderer.invoke(IPC.desktop.readClipboard),
    writeClipboard: (text) => ipcRenderer.invoke(IPC.desktop.writeClipboard, text),
    showNotification: (payload) => ipcRenderer.invoke(IPC.desktop.showNotification, payload),
    getDisplays: () => ipcRenderer.invoke(IPC.desktop.getDisplays),
    showItemInFolder: (filePath) => ipcRenderer.invoke(IPC.desktop.showItemInFolder, filePath),
    openExternal: (url) => ipcRenderer.invoke(IPC.desktop.openExternal, url)
  },
  files: {
    selectRoot: () => ipcRenderer.invoke(IPC.files.selectRoot),
    getRoot: () => ipcRenderer.invoke(IPC.files.getRoot),
    list: (relativePath) => ipcRenderer.invoke(IPC.files.list, relativePath),
    search: (query) => ipcRenderer.invoke(IPC.files.search, query),
    readText: (relativePath) => ipcRenderer.invoke(IPC.files.readText, relativePath)
  },
  history: {
    list: () => ipcRenderer.invoke(IPC.history.list),
    clear: () => ipcRenderer.invoke(IPC.history.clear)
  },
  config: {
    get: () => ipcRenderer.invoke(IPC.config.get),
    update: (patch) => ipcRenderer.invoke(IPC.config.update, patch)
  },
  updater: {
    getStatus: () => ipcRenderer.invoke(IPC.updater.getStatus),
    check: () => ipcRenderer.invoke(IPC.updater.check),
    download: () => ipcRenderer.invoke(IPC.updater.download),
    install: () => ipcRenderer.send(IPC.updater.install),
    onStatusChange: (callback) => {
      const listener = (_event: Electron.IpcRendererEvent, next: UpdaterStatus): void => {
        callback(next)
      }
      ipcRenderer.on(IPC.updater.statusChanged, listener)

      return () => {
        ipcRenderer.removeListener(IPC.updater.statusChanged, listener)
      }
    }
  }
}

contextBridge.exposeInMainWorld('api', api)
