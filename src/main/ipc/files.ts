import { BrowserWindow, dialog, ipcMain } from 'electron'
import { open, readdir, realpath, stat } from 'node:fs/promises'
import { isAbsolute, join, relative, resolve, sep } from 'node:path'
import { IPC } from '../../shared/ipc'
import type {
  FileListResult,
  FileNode,
  FilePreview,
  FileSearchResult,
  SelectRootResult
} from '../../shared/models'
import { getConfig, updateConfig } from '../services/config'
import { addSearchHistory } from '../services/db'
import { logger } from '../services/logger'

const MAX_ENTRIES_PER_DIR = 200
const MAX_SEARCH_RESULTS = 100
const MAX_SEARCH_VISITED = 5000
const MAX_PREVIEW_BYTES = 1024 * 1024

let allowedRoot: string | null = null

function isOutside(root: string, target: string): boolean {
  const rel = relative(root, target)
  return rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)
}

function toRelative(absPath: string): string {
  if (!allowedRoot) return ''
  return relative(allowedRoot, absPath).split(sep).join('/')
}

export async function initFilesRoot(): Promise<void> {
  const savedRoot = getConfig().lastRoot
  if (!savedRoot) {
    allowedRoot = null
    return
  }

  try {
    const info = await stat(savedRoot)
    if (!info.isDirectory()) throw new Error('not a directory')
    allowedRoot = await realpath(savedRoot)
  } catch {
    allowedRoot = null
    logger.warn(`Ignoring unavailable lastRoot: ${savedRoot}`)
  }
}

function requireRoot(): string {
  if (!allowedRoot) {
    throw new Error('请先选择根目录')
  }
  return allowedRoot
}

function resolveLexical(relativePath: string): string {
  const root = requireRoot()
  if (typeof relativePath !== 'string') {
    throw new Error('relativePath must be a string')
  }
  if (isAbsolute(relativePath)) {
    throw new Error('absolute paths are not allowed')
  }

  const candidate = resolve(root, relativePath)
  if (isOutside(root, candidate)) {
    throw new Error('path is outside root')
  }
  return candidate
}

async function resolveExisting(relativePath: string): Promise<string> {
  const root = requireRoot()
  const candidate = resolveLexical(relativePath)

  let real: string
  try {
    real = await realpath(candidate)
  } catch {
    throw new Error(`path does not exist: ${relativePath || '/'}`)
  }

  if (isOutside(root, real)) {
    throw new Error('path is outside root')
  }
  return real
}

export function registerFilesIpc(): void {
  ipcMain.handle(IPC.files.selectRoot, async (event): Promise<SelectRootResult> => {
    const win = BrowserWindow.fromWebContents(event.sender)
    const options: Electron.OpenDialogOptions = { properties: ['openDirectory'] }
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options)

    if (result.canceled || result.filePaths.length === 0) {
      return { canceled: true, root: allowedRoot }
    }

    const root = await realpath(result.filePaths[0])
    const info = await stat(root)
    if (!info.isDirectory()) {
      throw new Error('所选路径不是目录')
    }

    allowedRoot = root
    await updateConfig({ lastRoot: root })
    logger.info(`Files root selected: ${root}`)
    return { canceled: false, root }
  })

  ipcMain.handle(IPC.files.getRoot, (): string | null => {
    return allowedRoot
  })

  ipcMain.handle(IPC.files.list, async (_event, relativePath: unknown): Promise<FileListResult> => {
    if (typeof relativePath !== 'string') {
      throw new Error('relativePath must be a string')
    }

    const target = await resolveExisting(relativePath)
    const info = await stat(target)
    if (!info.isDirectory()) {
      throw new Error('目标不是目录')
    }

    const dirents = await readdir(target, { withFileTypes: true })
    const sorted = dirents
      .filter((entry) => !entry.isSymbolicLink())
      .sort((a, b) => {
        if (a.isDirectory() !== b.isDirectory()) {
          return a.isDirectory() ? -1 : 1
        }
        return a.name.localeCompare(b.name, 'zh-CN')
      })
      .slice(0, MAX_ENTRIES_PER_DIR)

    const entries: FileNode[] = []
    for (const entry of sorted) {
      const fullPath = join(target, entry.name)
      try {
        const entryInfo = await stat(fullPath)
        entries.push({
          name: entry.name,
          relativePath: toRelative(fullPath),
          isDirectory: entry.isDirectory(),
          size: entry.isDirectory() ? 0 : entryInfo.size,
          mtimeMs: entryInfo.mtimeMs
        })
      } catch {
        // Skip entries that disappeared or cannot be read.
      }
    }

    return { relativePath: toRelative(target), entries }
  })

  ipcMain.handle(IPC.files.search, async (_event, query: unknown): Promise<FileSearchResult> => {
    if (typeof query !== 'string') {
      throw new Error('query must be a string')
    }

    const keyword = query.trim()
    if (keyword.length === 0) {
      throw new Error('搜索关键字不能为空')
    }
    if (keyword.length > 100) {
      throw new Error('搜索关键字不能超过 100 个字符')
    }

    const root = requireRoot()
    const maxDepth = getConfig().scanDepth
    const lowered = keyword.toLowerCase()
    const matches: FileNode[] = []
    let truncated = false
    let visited = 0
    const queue: Array<{ dir: string; depth: number }> = [{ dir: root, depth: 0 }]

    while (queue.length > 0 && matches.length < MAX_SEARCH_RESULTS) {
      const current = queue.shift()
      if (!current) break

      const dirents = await readdir(current.dir, { withFileTypes: true }).catch(() => null)
      if (!dirents) continue

      for (const entry of dirents) {
        if (entry.isSymbolicLink()) continue

        visited += 1
        if (visited > MAX_SEARCH_VISITED) {
          truncated = true
          break
        }

        const fullPath = join(current.dir, entry.name)
        if (entry.name.toLowerCase().includes(lowered)) {
          let size = 0
          let mtimeMs = 0
          try {
            const entryInfo = await stat(fullPath)
            size = entry.isDirectory() ? 0 : entryInfo.size
            mtimeMs = entryInfo.mtimeMs
          } catch {
            // Keep zero metadata for unreadable matches.
          }

          matches.push({
            name: entry.name,
            relativePath: toRelative(fullPath),
            isDirectory: entry.isDirectory(),
            size,
            mtimeMs
          })

          if (matches.length >= MAX_SEARCH_RESULTS) {
            truncated = true
            break
          }
        }

        if (entry.isDirectory() && current.depth < maxDepth) {
          queue.push({ dir: fullPath, depth: current.depth + 1 })
        }
      }
    }

    try {
      addSearchHistory(keyword, root)
    } catch (error) {
      logger.warn(
        `Failed to record search history: ${error instanceof Error ? error.message : String(error)}`
      )
    }

    logger.info(
      `Search "${keyword}" in ${root}: ${matches.length} matches${truncated ? ' (truncated)' : ''}`
    )

    return { query: keyword, matches, truncated }
  })

  ipcMain.handle(
    IPC.files.readText,
    async (_event, relativePath: unknown): Promise<FilePreview> => {
      if (typeof relativePath !== 'string') {
        throw new Error('relativePath must be a string')
      }

      const target = await resolveExisting(relativePath)
      const info = await stat(target)
      if (!info.isFile()) {
        throw new Error('只能预览文件')
      }

      const length = Math.min(info.size, MAX_PREVIEW_BYTES)
      const handle = await open(target, 'r')

      try {
        const buffer = Buffer.alloc(length)
        const { bytesRead } = await handle.read(buffer, 0, length, 0)
        const contentBuffer = buffer.subarray(0, bytesRead)

        if (contentBuffer.includes(0)) {
          throw new Error('二进制文件不支持文本预览')
        }

        return {
          relativePath: toRelative(target),
          size: info.size,
          content: contentBuffer.toString('utf8'),
          truncated: info.size > MAX_PREVIEW_BYTES
        }
      } finally {
        await handle.close()
      }
    }
  )
}
