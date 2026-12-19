import { app, BrowserWindow } from 'electron'
import { electronApp, optimizer } from '@electron-toolkit/utils'
import { registerIpcHandlers } from './ipc'
import { initFilesRoot } from './ipc/files'
import { setupApplicationMenu } from './menu'
import { initConfig } from './services/config'
import { closeDatabase, initDatabase } from './services/db'
import { initLogger, logger } from './services/logger'
import { registerShortcuts, unregisterShortcuts } from './shortcuts'
import { createTray, destroyTray } from './tray'
import { initUpdater } from './updater'
import { createMainWindow, showMainWindow } from './windows/mainWindow'

const gotSingleInstanceLock = app.requestSingleInstanceLock()

if (!gotSingleInstanceLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (app.isReady()) {
      showMainWindow()
    }
  })

  app
    .whenReady()
    .then(async () => {
      // Set app user model id for windows
      electronApp.setAppUserModelId('com.felix.electronjourney')

      // Default open or close DevTools by F12 in development
      // and ignore CommandOrControl + R in production.
      // see https://github.com/alex8088/electron-toolkit/tree/master/packages/utils
      app.on('browser-window-created', (_, window) => {
        optimizer.watchWindowShortcuts(window)
      })

      await initLogger()
      await initConfig()
      await initDatabase()
      await initFilesRoot()
      initUpdater()

      logger.info(
        `App started: ${app.getName()} ${app.getVersion()} (Electron ${process.versions.electron})`
      )

      registerIpcHandlers()
      setupApplicationMenu()
      registerShortcuts()
      createTray()
      createMainWindow()

      app.on('activate', function () {
        // On macOS it's common to re-create a window in the app when the
        // dock icon is clicked and there are no other windows open.
        if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
      })
    })
    .catch((error: unknown) => {
      console.error('Failed to start application:', error)
      app.quit()
    })

  app.on('will-quit', () => {
    unregisterShortcuts()
    destroyTray()
    closeDatabase()
  })

  // Quit when all windows are closed, except on macOS. There, it's common
  // for applications and their menu bar to stay active until the user quits
  // explicitly with Cmd + Q.
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit()
    }
  })
}
