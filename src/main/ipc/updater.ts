import { ipcMain } from 'electron'
import { IPC } from '../../shared/ipc'
import type { UpdaterStatus } from '../../shared/models'
import { checkForUpdates, downloadUpdate, getUpdaterStatus, installUpdate } from '../updater'

export function registerUpdaterIpc(): void {
  ipcMain.handle(IPC.updater.getStatus, (): UpdaterStatus => {
    return getUpdaterStatus()
  })

  ipcMain.handle(IPC.updater.check, (): Promise<UpdaterStatus> => {
    return checkForUpdates()
  })

  ipcMain.handle(IPC.updater.download, (): Promise<UpdaterStatus> => {
    return downloadUpdate()
  })

  ipcMain.on(IPC.updater.install, () => {
    installUpdate()
  })
}
