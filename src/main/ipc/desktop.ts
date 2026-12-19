import { existsSync } from 'node:fs'
import {
  BrowserWindow,
  clipboard,
  dialog,
  ipcMain,
  Notification,
  screen,
  shell,
  type IpcMainInvokeEvent,
  type OpenDialogOptions
} from 'electron'
import {
  IPC,
  type DisplayInfo,
  type NotificationPayload,
  type OpenDialogResult
} from '../../shared/ipc'

function getSenderWindow(event: IpcMainInvokeEvent): BrowserWindow | null {
  return BrowserWindow.fromWebContents(event.sender)
}

export function registerDesktopIpc(): void {
  ipcMain.handle(IPC.desktop.selectFile, async (event): Promise<OpenDialogResult> => {
    const options: OpenDialogOptions = {
      properties: ['openFile'],
      filters: [
        { name: 'Text', extensions: ['txt', 'md', 'json'] },
        { name: 'All Files', extensions: ['*'] }
      ]
    }
    const win = getSenderWindow(event)
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options)
    return { canceled: result.canceled, paths: result.filePaths }
  })

  ipcMain.handle(IPC.desktop.selectDirectory, async (event): Promise<OpenDialogResult> => {
    const options: OpenDialogOptions = { properties: ['openDirectory'] }
    const win = getSenderWindow(event)
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options)
    return { canceled: result.canceled, paths: result.filePaths }
  })

  ipcMain.handle(IPC.desktop.saveFile, async (event): Promise<OpenDialogResult> => {
    const options: Electron.SaveDialogOptions = {
      defaultPath: 'electron-journey.txt',
      filters: [{ name: 'Text', extensions: ['txt'] }]
    }
    const win = getSenderWindow(event)
    const result = win
      ? await dialog.showSaveDialog(win, options)
      : await dialog.showSaveDialog(options)
    return {
      canceled: result.canceled,
      paths: result.filePath ? [result.filePath] : []
    }
  })

  ipcMain.handle(IPC.desktop.readClipboard, async (): Promise<string> => {
    return await clipboard.readText()
  })

  ipcMain.handle(IPC.desktop.writeClipboard, async (_event, text: unknown): Promise<void> => {
    if (typeof text !== 'string') {
      throw new Error('text must be a string')
    }
    await clipboard.writeText(text)
  })

  ipcMain.handle(IPC.desktop.showNotification, (_event, payload: unknown): void => {
    if (!payload || typeof payload !== 'object') {
      throw new Error('payload must be an object')
    }

    const { title, body } = payload as Partial<NotificationPayload>
    if (typeof title !== 'string' || title.trim().length === 0) {
      throw new Error('title must be a non-empty string')
    }
    if (typeof body !== 'string') {
      throw new Error('body must be a string')
    }
    if (!Notification.isSupported()) {
      throw new Error('notifications are not supported on this system')
    }

    new Notification({ title, body }).show()
  })

  ipcMain.handle(IPC.desktop.getDisplays, (): DisplayInfo[] => {
    const primaryDisplayId = screen.getPrimaryDisplay().id
    return screen.getAllDisplays().map((display) => ({
      id: display.id,
      label: display.label || `Display ${display.id}`,
      bounds: display.bounds,
      workArea: display.workArea,
      scaleFactor: display.scaleFactor,
      primary: display.id === primaryDisplayId
    }))
  })

  ipcMain.handle(IPC.desktop.showItemInFolder, (_event, filePath: unknown): void => {
    if (typeof filePath !== 'string' || filePath.length === 0) {
      throw new Error('filePath must be a non-empty string')
    }
    if (!existsSync(filePath)) {
      throw new Error(`file does not exist: ${filePath}`)
    }
    shell.showItemInFolder(filePath)
  })

  ipcMain.handle(IPC.desktop.openExternal, async (_event, rawUrl: unknown): Promise<void> => {
    if (typeof rawUrl !== 'string') {
      throw new Error('url must be a string')
    }

    let url: URL
    try {
      url = new URL(rawUrl)
    } catch {
      throw new Error('invalid url')
    }

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      throw new Error('only http/https urls are allowed')
    }

    await shell.openExternal(url.toString())
  })
}
