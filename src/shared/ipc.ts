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

export interface AppApi {
  getAppInfo: () => Promise<AppInfo>
  ping: (message: string) => Promise<string>
  echo: (text: string) => Promise<string>
  startTask: (steps: number) => Promise<TaskResult>
  onTaskProgress: (callback: (progress: TaskProgress) => void) => () => void
  window: WindowApi
}
