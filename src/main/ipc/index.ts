import { registerDesktopIpc } from './desktop'
import { registerSystemIpc } from './system'
import { registerTaskIpc } from './task'
import { registerWindowIpc } from './window'

export function registerIpcHandlers(): void {
  registerSystemIpc()
  registerTaskIpc()
  registerWindowIpc()
  registerDesktopIpc()
}
