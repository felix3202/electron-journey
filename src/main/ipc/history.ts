import { ipcMain } from 'electron'
import { IPC } from '../../shared/ipc'
import type { SearchHistoryItem } from '../../shared/models'
import { clearSearchHistory, listSearchHistory } from '../services/db'

export function registerHistoryIpc(): void {
  ipcMain.handle(IPC.history.list, (): SearchHistoryItem[] => {
    return listSearchHistory(20)
  })

  ipcMain.handle(IPC.history.clear, (): void => {
    clearSearchHistory()
  })
}
