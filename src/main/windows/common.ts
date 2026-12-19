import { BrowserWindow, type WebPreferences } from 'electron'
import { join } from 'node:path'
import { IPC, type WindowState } from '../../shared/ipc'

export function getWebPreferences(): WebPreferences {
  return {
    preload: join(__dirname, '../preload/index.js'),
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true
  }
}

export function getWindowState(win: BrowserWindow): WindowState {
  return {
    isMaximized: win.isMaximized(),
    isMinimized: win.isMinimized(),
    isFullScreen: win.isFullScreen()
  }
}

export function bindWindowStateEvents(win: BrowserWindow): void {
  const sendState = (): void => {
    if (win.isDestroyed() || win.webContents.isDestroyed()) return
    win.webContents.send(IPC.window.stateChanged, getWindowState(win))
  }

  win.on('maximize', sendState)
  win.on('unmaximize', sendState)
  win.on('minimize', sendState)
  win.on('restore', sendState)
  win.on('enter-full-screen', sendState)
  win.on('leave-full-screen', sendState)
  win.on('focus', sendState)
  win.on('blur', sendState)
}
