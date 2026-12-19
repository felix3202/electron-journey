import { app, ipcMain } from 'electron'
import { IPC, type AppInfo } from '../../shared/ipc'

export function registerSystemIpc(): void {
  ipcMain.handle(IPC.system.getAppInfo, (): AppInfo => {
    return {
      appVersion: app.getVersion(),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
      platform: process.platform,
      arch: process.arch
    }
  })

  ipcMain.handle(IPC.system.ping, (_event, message: unknown): string => {
    if (typeof message !== 'string') {
      throw new Error('message must be a string')
    }

    return `pong: ${message}`
  })

  ipcMain.handle(IPC.system.echo, (_event, text: unknown): string => {
    if (typeof text !== 'string') {
      throw new Error('text must be a string')
    }
    if (text.length > 200) {
      throw new Error('text must be at most 200 characters')
    }

    return `echo: ${text}`
  })
}
