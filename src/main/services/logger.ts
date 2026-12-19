import { app } from 'electron'
import { appendFile, mkdir, rename, stat } from 'node:fs/promises'
import { join } from 'node:path'

type LogLevel = 'INFO' | 'WARN' | 'ERROR'

const MAX_LOG_SIZE = 1024 * 1024

let logFile: string | null = null
let writeQueue: Promise<void> = Promise.resolve()

export async function initLogger(): Promise<void> {
  const logDir = join(app.getPath('userData'), 'logs')
  const file = join(logDir, 'main.log')

  try {
    await mkdir(logDir, { recursive: true })

    try {
      const info = await stat(file)
      if (info.size >= MAX_LOG_SIZE) {
        await rename(file, join(logDir, 'main.old.log')).catch(() => undefined)
      }
    } catch {
      // No existing log file yet.
    }

    logFile = file
  } catch (error) {
    console.error('Failed to initialize logger:', error)
    logFile = null
  }
}

function write(level: LogLevel, message: string): void {
  if (!logFile) return

  const file = logFile
  const line = `[${new Date().toISOString()}] [${level}] ${message}\n`

  writeQueue = writeQueue
    .then(() => appendFile(file, line, 'utf8'))
    .catch((error: unknown) => {
      console.error('Failed to write log file:', error)
    })
}

export const logger = {
  info: (message: string): void => write('INFO', message),
  warn: (message: string): void => {
    write('WARN', message)
    console.warn(message)
  },
  error: (message: string): void => {
    write('ERROR', message)
    console.error(message)
  }
}

export async function flushLogger(): Promise<void> {
  await writeQueue
}
