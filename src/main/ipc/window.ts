import { BrowserWindow, ipcMain } from 'electron'
import { IPC, type WindowState } from '../../shared/ipc'
import { getWindowState } from '../windows/common'
import { openSettingsWindow } from '../windows/settingsWindow'

export function registerWindowIpc(): void {
  ipcMain.on(IPC.window.minimize, (event) => {
    BrowserWindow.fromWebContents(event.sender)?.minimize()
  })

  ipcMain.on(IPC.window.toggleMaximize, (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) return

    if (win.isMaximized()) {
      win.unmaximize()
    } else {
      win.maximize()
    }
  })

  ipcMain.on(IPC.window.close, (event) => {
    BrowserWindow.fromWebContents(event.sender)?.close()
  })

  ipcMain.handle(IPC.window.getState, (event): WindowState => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (!win) throw new Error('window not found')
    return getWindowState(win)
  })

  ipcMain.handle(IPC.window.openSettings, (): void => {
    openSettingsWindow()
  })
}
