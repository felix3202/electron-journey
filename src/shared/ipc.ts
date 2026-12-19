export const IPC = {
  system: {
    getAppInfo: 'system:get-app-info',
    ping: 'system:ping'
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

export interface AppApi {
  getAppInfo: () => Promise<AppInfo>
  ping: (message: string) => Promise<string>
}
