import type {
  AppConfig,
  FileListResult,
  FilePreview,
  FileSearchResult,
  SearchHistoryItem,
  SelectRootResult,
  UpdaterStatus
} from './models'

export const IPC = {
  system: {
    getAppInfo: 'system:get-app-info',
    ping: 'system:ping',
    echo: 'system:echo'
  },
  task: {
    start: 'task:start',
    progress: 'task:progress'
  },
  window: {
    minimize: 'window:minimize',
    toggleMaximize: 'window:toggle-maximize',
    close: 'window:close',
    getState: 'window:get-state',
    openSettings: 'window:open-settings',
    stateChanged: 'window:state-changed'
  },
  desktop: {
    selectFile: 'desktop:select-file',
    selectDirectory: 'desktop:select-directory',
    saveFile: 'desktop:save-file',
    readClipboard: 'desktop:read-clipboard',
    writeClipboard: 'desktop:write-clipboard',
    showNotification: 'desktop:show-notification',
    getDisplays: 'desktop:get-displays',
    showItemInFolder: 'desktop:show-item-in-folder',
    openExternal: 'desktop:open-external'
  },
  files: {
    selectRoot: 'files:select-root',
    getRoot: 'files:get-root',
    list: 'files:list',
    search: 'files:search',
    readText: 'files:read-text'
  },
  history: {
    list: 'history:list',
    clear: 'history:clear'
  },
  config: {
    get: 'config:get',
    update: 'config:update'
  },
  updater: {
    getStatus: 'updater:get-status',
    check: 'updater:check',
    download: 'updater:download',
    install: 'updater:install',
    statusChanged: 'updater:status-changed'
  }
} as const

export interface AppInfo {
  appVersion: string
  electron: string
  chrome: string
  node: string
  platform: string
  arch: string
}

export interface TaskProgress {
  taskId: string
  percent: number
  message: string
}

export interface TaskResult {
  taskId: string
  total: number
}

export interface WindowState {
  isMaximized: boolean
  isMinimized: boolean
  isFullScreen: boolean
}

export interface WindowApi {
  minimize: () => void
  toggleMaximize: () => void
  close: () => void
  getState: () => Promise<WindowState>
  openSettings: () => Promise<void>
  onStateChange: (callback: (state: WindowState) => void) => () => void
}

export interface OpenDialogResult {
  canceled: boolean
  paths: string[]
}

export interface DisplayInfo {
  id: number
  label: string
  bounds: { x: number; y: number; width: number; height: number }
  workArea: { x: number; y: number; width: number; height: number }
  scaleFactor: number
  primary: boolean
}

export interface NotificationPayload {
  title: string
  body: string
}

export interface DesktopApi {
  selectFile: () => Promise<OpenDialogResult>
  selectDirectory: () => Promise<OpenDialogResult>
  saveFile: () => Promise<OpenDialogResult>
  readClipboard: () => Promise<string>
  writeClipboard: (text: string) => Promise<void>
  showNotification: (payload: NotificationPayload) => Promise<void>
  getDisplays: () => Promise<DisplayInfo[]>
  showItemInFolder: (filePath: string) => Promise<void>
  openExternal: (url: string) => Promise<void>
}

export interface FilesApi {
  selectRoot: () => Promise<SelectRootResult>
  getRoot: () => Promise<string | null>
  list: (relativePath: string) => Promise<FileListResult>
  search: (query: string) => Promise<FileSearchResult>
  readText: (relativePath: string) => Promise<FilePreview>
}

export interface HistoryApi {
  list: () => Promise<SearchHistoryItem[]>
  clear: () => Promise<void>
}

export interface ConfigApi {
  get: () => Promise<AppConfig>
  update: (patch: Partial<AppConfig>) => Promise<AppConfig>
}

export interface UpdaterApi {
  getStatus: () => Promise<UpdaterStatus>
  check: () => Promise<UpdaterStatus>
  download: () => Promise<UpdaterStatus>
  install: () => void
  onStatusChange: (callback: (status: UpdaterStatus) => void) => () => void
}

export interface AppApi {
  getAppInfo: () => Promise<AppInfo>
  ping: (message: string) => Promise<string>
  echo: (text: string) => Promise<string>
  startTask: (steps: number) => Promise<TaskResult>
  onTaskProgress: (callback: (progress: TaskProgress) => void) => () => void
  window: WindowApi
  desktop: DesktopApi
  files: FilesApi
  history: HistoryApi
  config: ConfigApi
  updater: UpdaterApi
}
