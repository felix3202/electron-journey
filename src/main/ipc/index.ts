import { registerSystemIpc } from './system'
import { registerTaskIpc } from './task'

export function registerIpcHandlers(): void {
  registerSystemIpc()
  registerTaskIpc()
}
