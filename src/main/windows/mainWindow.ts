import { BrowserWindow, screen, shell } from 'electron'
import { join } from 'node:path'
import { is } from '@electron-toolkit/utils'
import icon from '../../../resources/icon.png?asset'
import { getConfig, updateConfig } from '../services/config'
import { logger } from '../services/logger'
import { bindWindowStateEvents, getWebPreferences } from './common'

let mainWindow: BrowserWindow | null = null

function getInitialBounds(): { x?: number; y?: number; width: number; height: number } {
  const saved = getConfig().windowBounds
  if (!saved) {
    return { width: 1000, height: 720 }
  }

  const visible = screen.getAllDisplays().some((display) => {
    const area = display.workArea
    return (
      saved.x < area.x + area.width &&
      saved.x + saved.width > area.x &&
      saved.y < area.y + area.height &&
      saved.y + saved.height > area.y
    )
  })

  if (!visible) {
    return { width: 1000, height: 720 }
  }

  return { x: saved.x, y: saved.y, width: saved.width, height: saved.height }
}

export function createMainWindow(): BrowserWindow {
  if (mainWindow && !mainWindow.isDestroyed()) {
    return mainWindow
  }

  const win = new BrowserWindow({
    ...getInitialBounds(),
    minWidth: 800,
    minHeight: 560,
    show: false,
    autoHideMenuBar: false,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: getWebPreferences()
  })

  mainWindow = win
  bindWindowStateEvents(win)

  let boundsTimer: NodeJS.Timeout | null = null

  const persistBounds = (): void => {
    if (win.isDestroyed()) return
    const bounds = win.getNormalBounds()
    void updateConfig({ windowBounds: bounds }).catch((error: unknown) => {
      logger.error(
        `Failed to save window bounds: ${error instanceof Error ? error.message : String(error)}`
      )
    })
  }

  const schedulePersistBounds = (): void => {
    if (boundsTimer) clearTimeout(boundsTimer)
    boundsTimer = setTimeout(() => {
      boundsTimer = null
      persistBounds()
    }, 400)
  }

  win.on('resize', schedulePersistBounds)
  win.on('move', schedulePersistBounds)
  win.on('close', () => {
    if (boundsTimer) {
      clearTimeout(boundsTimer)
      boundsTimer = null
    }
    persistBounds()
  })

  win.on('ready-to-show', () => {
    win.show()
  })

  win.on('closed', () => {
    if (boundsTimer) {
      clearTimeout(boundsTimer)
      boundsTimer = null
    }
    if (mainWindow === win) {
      mainWindow = null
    }
  })

  win.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    win.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}

export function getMainWindow(): BrowserWindow | null {
  return mainWindow && !mainWindow.isDestroyed() ? mainWindow : null
}

export function showMainWindow(): BrowserWindow {
  const win = getMainWindow() ?? createMainWindow()
  if (win.isMinimized()) win.restore()
  if (!win.isVisible()) win.show()
  win.focus()
  return win
}
