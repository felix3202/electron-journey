import { app, BrowserWindow } from 'electron'
import { autoUpdater } from 'electron-updater'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { IPC } from '../shared/ipc'
import type { UpdaterStatus } from '../shared/models'
import { logger } from './services/logger'

const PLACEHOLDER_HOST_PATTERN = /example\.com/i

interface UpdateSource {
  provider: string
  label: string
}

let initialized = false
let status: UpdaterStatus = {
  enabled: false,
  state: 'disabled',
  message: '仅打包版本支持自动更新',
  version: null,
  checkedAt: null,
  progress: null
}

function readYamlValue(yaml: string, key: string): string | null {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = new RegExp(`^\\s*${escapedKey}:\\s*['"]?([^'"\\r\\n]+)['"]?\\s*$`, 'm')
  const match = pattern.exec(yaml)
  return match ? match[1].trim() : null
}

function getConfiguredUpdateSource(): UpdateSource | null {
  if (!app.isPackaged) return null

  let yaml: string
  try {
    yaml = readFileSync(join(process.resourcesPath, 'app-update.yml'), 'utf8')
  } catch (error) {
    logger.warn(
      `Unable to read app-update.yml: ${error instanceof Error ? error.message : String(error)}`
    )
    return null
  }

  const provider = readYamlValue(yaml, 'provider')
  if (!provider) return null

  if (provider === 'github') {
    let owner = readYamlValue(yaml, 'owner')
    let repo = readYamlValue(yaml, 'repo')
    if (!owner && repo && repo.includes('/')) {
      const [parsedOwner, parsedRepo] = repo.split('/')
      owner = parsedOwner || null
      repo = parsedRepo || null
    }
    if (!owner || !repo) return null
    return { provider, label: `GitHub Releases (${owner}/${repo})` }
  }

  const url = readYamlValue(yaml, 'url')
  if (!url || PLACEHOLDER_HOST_PATTERN.test(url)) return null
  return { provider, label: `${provider}：${url}` }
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
      checkedAt: null,
      progress: null
    }
    return
  }

  const source = getConfiguredUpdateSource()
  if (!source) {
    status = {
      enabled: false,
      state: 'disabled',
      message: '未配置更新源，请检查 electron-builder.yml 的 publish 配置后重新打包',
      version: null,
      checkedAt: null,
      progress: null
    }
    logger.info('Updater disabled: no valid update source in app-update.yml')
    return
  }

  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = false

  autoUpdater.on('checking-for-update', () => {
    updateStatus({ state: 'checking', message: '正在检查更新...', progress: null })
  })

  autoUpdater.on('update-available', (info) => {
    updateStatus({
      state: 'available',
      version: info.version,
      message: `发现新版本 ${info.version}`,
      checkedAt: new Date().toISOString(),
      progress: null
    })
  })

  autoUpdater.on('update-not-available', (info) => {
    updateStatus({
      state: 'not-available',
      version: info.version,
      message: '当前已是最新版本',
      checkedAt: new Date().toISOString(),
      progress: null
    })
  })

  autoUpdater.on('download-progress', (progress) => {
    const percent = Math.round(progress.percent)
    updateStatus({
      state: 'downloading',
      progress: percent,
      message: `正在下载更新 ${percent}%`
    })
  })

  autoUpdater.on('update-downloaded', (info) => {
    updateStatus({
      state: 'downloaded',
      version: info.version,
      progress: 100,
      message: `新版本 ${info.version} 已下载，可以安装并重启`,
      checkedAt: new Date().toISOString()
    })
  })

  autoUpdater.on('error', (error) => {
    updateStatus({
      state: 'error',
      message: `更新失败：${error.message}`,
      checkedAt: new Date().toISOString(),
      progress: null
    })
  })

  status = {
    enabled: true,
    state: 'idle',
    message: `更新源：${source.label}`,
    version: null,
    checkedAt: null,
    progress: null
  }
  logger.info(`Updater enabled: ${source.label}`)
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
    checkedAt: new Date().toISOString(),
    progress: null
  })

  try {
    await autoUpdater.checkForUpdates()
  } catch (error) {
    updateStatus({
      state: 'error',
      message: `检查更新失败：${error instanceof Error ? error.message : String(error)}`,
      checkedAt: new Date().toISOString(),
      progress: null
    })
  }

  return getUpdaterStatus()
}

export async function downloadUpdate(): Promise<UpdaterStatus> {
  if (!status.enabled || status.state !== 'available') {
    return getUpdaterStatus()
  }

  updateStatus({
    state: 'downloading',
    progress: 0,
    message: '准备下载更新...'
  })

  try {
    await autoUpdater.downloadUpdate()
  } catch (error) {
    updateStatus({
      state: 'error',
      message: `下载更新失败：${error instanceof Error ? error.message : String(error)}`,
      checkedAt: new Date().toISOString(),
      progress: null
    })
  }

  return getUpdaterStatus()
}

export function installUpdate(): void {
  if (!status.enabled || status.state !== 'downloaded') {
    logger.warn('Install update requested before download completed')
    return
  }

  logger.info(`Quitting and installing update ${status.version ?? ''}`)
  autoUpdater.quitAndInstall(false, true)
}
