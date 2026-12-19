import { ipcMain } from 'electron'
import { IPC } from '../../shared/ipc'
import type { UpdaterStatus } from '../../shared/models'
import { checkForUpdates, getUpdaterStatus } from '../updater'

export function registerUpdaterIpc(): void {
  ipcMain.handle(IPC.updater.getStatus, (): UpdaterStatus => {
    return getUpdaterStatus()
  })

  ipcMain.handle(IPC.updater.check, (): Promise<UpdaterStatus> => {
    return checkForUpdates()
  })
}
