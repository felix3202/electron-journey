import { app } from 'electron'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { AppConfig, WindowBoundsConfig } from '../../shared/models'
import { logger } from './logger'

const CONFIG_VERSION = 1

const DEFAULT_CONFIG: AppConfig = {
  configVersion: CONFIG_VERSION,
  scanDepth: 6,
  lastRoot: null,
  windowBounds: null
}

let cachedConfig: AppConfig | null = null
let saveQueue: Promise<void> = Promise.resolve()

function getConfigPath(): string {
  return join(app.getPath('userData'), 'config.json')
}

function cloneConfig(config: AppConfig): AppConfig {
  return {
    ...config,
    windowBounds: config.windowBounds ? { ...config.windowBounds } : null
  }
}

function sanitizeWindowBounds(value: unknown): WindowBoundsConfig | null {
  if (!value || typeof value !== 'object') return null

  const bounds = value as Record<string, unknown>
  const numbers = [bounds.x, bounds.y, bounds.width, bounds.height]
  if (!numbers.every((item) => typeof item === 'number' && Number.isFinite(item))) {
    return null
  }

  const width = Math.round(bounds.width as number)
  const height = Math.round(bounds.height as number)
  if (width < 400 || height < 300) return null

  return {
    x: Math.round(bounds.x as number),
    y: Math.round(bounds.y as number),
    width,
    height
  }
}

function sanitizeConfig(input: unknown): AppConfig {
  const record = input && typeof input === 'object' ? (input as Record<string, unknown>) : {}

  const scanDepth =
    typeof record.scanDepth === 'number' &&
    Number.isInteger(record.scanDepth) &&
    record.scanDepth >= 1 &&
    record.scanDepth <= 12
      ? record.scanDepth
      : DEFAULT_CONFIG.scanDepth

  const lastRoot =
    typeof record.lastRoot === 'string' && record.lastRoot.trim().length > 0
      ? record.lastRoot
      : null

  return {
    configVersion: CONFIG_VERSION,
    scanDepth,
    lastRoot,
    windowBounds: sanitizeWindowBounds(record.windowBounds)
  }
}

export async function initConfig(): Promise<void> {
  const filePath = getConfigPath()

  try {
    await mkdir(dirname(filePath), { recursive: true })
    const raw = await readFile(filePath, 'utf8')
    cachedConfig = sanitizeConfig(JSON.parse(raw))
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code !== 'ENOENT') {
      logger.warn(
        `Failed to load config, using defaults: ${error instanceof Error ? error.message : String(error)}`
      )
    }
    cachedConfig = { ...DEFAULT_CONFIG }
  }
}

export function getConfig(): AppConfig {
  return cloneConfig(cachedConfig ?? DEFAULT_CONFIG)
}

export function updateConfig(patch: Partial<AppConfig>): Promise<AppConfig> {
  const task = saveQueue.then(async () => {
    const base = cachedConfig ?? DEFAULT_CONFIG
    const next = sanitizeConfig({ ...base, ...patch })
    const filePath = getConfigPath()
    const tmpPath = `${filePath}.tmp`

    await mkdir(dirname(filePath), { recursive: true })
    await writeFile(tmpPath, JSON.stringify(next, null, 2), 'utf8')
    await rename(tmpPath, filePath)
    cachedConfig = next

    return cloneConfig(next)
  })

  saveQueue = task.then(
    () => undefined,
    () => undefined
  )

  return task
}
