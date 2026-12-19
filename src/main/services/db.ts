import { app } from 'electron'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { SearchHistoryItem } from '../../shared/models'
import { logger } from './logger'

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS search_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    keyword TEXT NOT NULL,
    root TEXT NOT NULL,
    created_at TEXT NOT NULL
  )
`

let db: DatabaseSync | null = null

function openDatabase(path: string): DatabaseSync {
  const database = new DatabaseSync(path)
  database.exec(SCHEMA)
  return database
}

export async function initDatabase(): Promise<void> {
  const userDataDir = app.getPath('userData')
  const dbPath = join(userDataDir, 'app.db')

  try {
    await mkdir(userDataDir, { recursive: true })
    db = openDatabase(dbPath)
    logger.info(`SQLite database ready: ${dbPath}`)
  } catch (error) {
    logger.error(
      `Failed to open SQLite database: ${error instanceof Error ? error.message : String(error)}`
    )

    try {
      db = openDatabase(':memory:')
      logger.warn('SQLite falling back to in-memory database')
    } catch (fallbackError) {
      db = null
      logger.error(
        `Failed to open in-memory SQLite database: ${
          fallbackError instanceof Error ? fallbackError.message : String(fallbackError)
        }`
      )
    }
  }
}

function requireDatabase(): DatabaseSync {
  if (!db) {
    throw new Error('SQLite database is not initialized')
  }
  return db
}

export function addSearchHistory(keyword: string, root: string): void {
  const database = requireDatabase()
  const trimmed = keyword.trim()
  if (!trimmed) return

  database.prepare('DELETE FROM search_history WHERE keyword = ? AND root = ?').run(trimmed, root)
  database
    .prepare('INSERT INTO search_history (keyword, root, created_at) VALUES (?, ?, ?)')
    .run(trimmed, root, new Date().toISOString())
}

export function listSearchHistory(limit = 20): SearchHistoryItem[] {
  const database = requireDatabase()
  const safeLimit = Math.min(Math.max(Math.trunc(limit), 1), 100)
  const rows = database
    .prepare(
      'SELECT id, keyword, root, created_at AS createdAt FROM search_history ORDER BY id DESC LIMIT ?'
    )
    .all(safeLimit)

  return rows.map((row) => ({
    id: Number(row.id),
    keyword: String(row.keyword),
    root: String(row.root),
    createdAt: String(row.createdAt)
  }))
}

export function clearSearchHistory(): void {
  requireDatabase().exec('DELETE FROM search_history')
}

export function closeDatabase(): void {
  if (!db) return
  try {
    db.close()
  } catch (error) {
    console.error('Failed to close SQLite database:', error)
  }
  db = null
}
