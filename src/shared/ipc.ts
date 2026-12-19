export const IPC = {
  system: {
    getAppInfo: 'system:get-app-info',
    ping: 'system:ping',
    echo: 'system:echo'
  },
  task: {
    start: 'task:start',
    progress: 'task:progress'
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

export interface AppApi {
  getAppInfo: () => Promise<AppInfo>
  ping: (message: string) => Promise<string>
  echo: (text: string) => Promise<string>
  startTask: (steps: number) => Promise<TaskResult>
  onTaskProgress: (callback: (progress: TaskProgress) => void) => () => void
}
