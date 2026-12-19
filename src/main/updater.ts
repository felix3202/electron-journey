import { app, BrowserWindow } from 'electron'
import { autoUpdater } from 'electron-updater'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { IPC } from '../shared/ipc'
import type { UpdaterStatus } from '../shared/models'
import { logger } from './services/logger'

const PLACEHOLDER_HOST_PATTERN = /example\.com/i

let initialized = false
let status: UpdaterStatus = {
  enabled: false,
  state: 'disabled',
  message: '仅打包版本支持自动更新',
  version: null,
  checkedAt: null
}

function getConfiguredFeedUrl(): string | null {
  if (!app.isPackaged) return null

  try {
    const yaml = readFileSync(join(process.resourcesPath, 'app-update.yml'), 'utf8')
    const match = /^\s*url:\s*['"]?([^'"\r\n]+)['"]?\s*$/m.exec(yaml)
    return match ? match[1].trim() : null
  } catch (error) {
    logger.warn(
      `Unable to read app-update.yml: ${error instanceof Error ? error.message : String(error)}`
    )
    return null
  }
}

function updateStatus(patch: Partial<UpdaterStatus>): void {
  status = { ...status, ...patch }
  logger.info(`Updater status: ${status.state} - ${status.message}`)

  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed() && !win.webContents.isDestroyed()) {
      win.webContents.send(IPC.updater.statusChanged, status)
    }
  }
}

export function initUpdater(): void {
  if (initialized) return
  initialized = true

  if (!app.isPackaged) {
    status = {
      enabled: false,
      state: 'disabled',
      message: '开发环境不检查更新（仅打包版本可用）',
      version: null,
      checkedAt: null
    }
    return
  }

  const feedUrl = getConfiguredFeedUrl()
  if (!feedUrl || PLACEHOLDER_HOST_PATTERN.test(feedUrl)) {
    status = {
      enabled: false,
      state: 'disabled',
      message: '未配置更新源，请修改 electron-builder.yml 的 publish.url 后重新打包',
      version: null,
      checkedAt: null
    }
    logger.info(`Updater disabled: ${feedUrl ?? 'no app-update.yml'}`)
    return
  }

  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = false

  autoUpdater.on('checking-for-update', () => {
    updateStatus({ state: 'checking', message: '正在检查更新...' })
  })

  autoUpdater.on('update-available', (info) => {
    updateStatus({
      state: 'available',
      version: info.version,
      message: `发现新版本 ${info.version}`,
      checkedAt: new Date().toISOString()
    })
  })

  autoUpdater.on('update-not-available', (info) => {
    updateStatus({
      state: 'not-available',
      version: info.version,
      message: '当前已是最新版本',
      checkedAt: new Date().toISOString()
    })
  })

  autoUpdater.on('update-downloaded', (info) => {
    updateStatus({
      state: 'available',
      version: info.version,
      message: `新版本 ${info.version} 已下载，将在退出时安装`,
      checkedAt: new Date().toISOString()
    })
  })

  autoUpdater.on('error', (error) => {
    updateStatus({
      state: 'error',
      message: `检查更新失败：${error.message}`,
      checkedAt: new Date().toISOString()
    })
  })

  status = {
    enabled: true,
    state: 'idle',
    message: `已配置更新源：${feedUrl}`,
    version: null,
    checkedAt: null
  }
  logger.info(`Updater enabled: ${feedUrl}`)
}

export function getUpdaterStatus(): UpdaterStatus {
  return { ...status }
}

export async function checkForUpdates(): Promise<UpdaterStatus> {
  if (!status.enabled) {
    return getUpdaterStatus()
  }

  updateStatus({
    state: 'checking',
    message: '正在检查更新...',
    checkedAt: new Date().toISOString()
  })

  try {
    await autoUpdater.checkForUpdates()
  } catch (error) {
    updateStatus({
      state: 'error',
      message: `检查更新失败：${error instanceof Error ? error.message : String(error)}`,
      checkedAt: new Date().toISOString()
    })
  }

  return getUpdaterStatus()
}
