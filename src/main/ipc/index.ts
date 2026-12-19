import { registerConfigIpc } from './config'
import { registerDesktopIpc } from './desktop'
import { registerFilesIpc } from './files'
import { registerHistoryIpc } from './history'
import { registerSystemIpc } from './system'
import { registerTaskIpc } from './task'
import { registerUpdaterIpc } from './updater'
import { registerWindowIpc } from './window'

export function registerIpcHandlers(): void {
  registerSystemIpc()
  registerTaskIpc()
  registerWindowIpc()
  registerDesktopIpc()
  registerFilesIpc()
  registerHistoryIpc()
  registerConfigIpc()
  registerUpdaterIpc()
}
