import { ipcMain } from 'electron'
import { IPC } from '../../shared/ipc'
import type { AppConfig } from '../../shared/models'
import { getConfig, updateConfig } from '../services/config'
import { logger } from '../services/logger'

export function registerConfigIpc(): void {
  ipcMain.handle(IPC.config.get, (): AppConfig => {
    return getConfig()
  })

  ipcMain.handle(IPC.config.update, async (_event, patch: unknown): Promise<AppConfig> => {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      throw new Error('patch must be an object')
    }

    const updated = await updateConfig(patch as Partial<AppConfig>)
    logger.info(`Config updated: scanDepth=${updated.scanDepth}`)
    return updated
  })
}
