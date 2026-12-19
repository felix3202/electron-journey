export interface WindowBoundsConfig {
  x: number
  y: number
  width: number
  height: number
}

export interface AppConfig {
  configVersion: number
  scanDepth: number
  lastRoot: string | null
  windowBounds: WindowBoundsConfig | null
}

export interface FileNode {
  name: string
  relativePath: string
  isDirectory: boolean
  size: number
  mtimeMs: number
}

export interface FileListResult {
  relativePath: string
  entries: FileNode[]
}

export interface FileSearchResult {
  query: string
  matches: FileNode[]
  truncated: boolean
}

export interface FilePreview {
  relativePath: string
  size: number
  content: string
  truncated: boolean
}

export interface SelectRootResult {
  canceled: boolean
  root: string | null
}

export interface SearchHistoryItem {
  id: number
  keyword: string
  root: string
  createdAt: string
}

export type UpdaterState =
  | 'disabled'
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error'

export interface UpdaterStatus {
  enabled: boolean
  state: UpdaterState
  message: string
  version: string | null
  checkedAt: string | null
  progress: number | null
}
