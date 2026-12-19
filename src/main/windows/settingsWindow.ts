import { BrowserWindow, shell } from 'electron'
import { join } from 'node:path'
import { is } from '@electron-toolkit/utils'
import { bindWindowStateEvents, getWebPreferences } from './common'
import { getMainWindow } from './mainWindow'

let settingsWindow: BrowserWindow | null = null

export function openSettingsWindow(): BrowserWindow {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    if (settingsWindow.isMinimized()) settingsWindow.restore()
    settingsWindow.show()
    settingsWindow.focus()
    return settingsWindow
  }

  const parent = getMainWindow()
  const win = new BrowserWindow({
    width: 520,
    height: 420,
    minWidth: 420,
    minHeight: 320,
    show: false,
    resizable: false,
    parent: parent ?? undefined,
    autoHideMenuBar: true,
    webPreferences: getWebPreferences()
  })

  settingsWindow = win
  bindWindowStateEvents(win)

  win.on('ready-to-show', () => {
    win.show()
  })

  win.on('closed', () => {
    if (settingsWindow === win) {
      settingsWindow = null
    }
  })

  win.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(`${process.env['ELECTRON_RENDERER_URL']}#/settings`)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'), { hash: '/settings' })
  }

  return win
}
