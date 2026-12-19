import { globalShortcut } from 'electron'
import { showMainWindow } from './windows/mainWindow'

const TOGGLE_MAIN_SHORTCUT = 'CommandOrControl+Shift+Space'

export function registerShortcuts(): void {
  const registered = globalShortcut.register(TOGGLE_MAIN_SHORTCUT, () => {
    showMainWindow()
  })

  if (registered) {
    console.log(`Global shortcut registered: ${TOGGLE_MAIN_SHORTCUT}`)
  } else {
    console.warn(`Failed to register global shortcut: ${TOGGLE_MAIN_SHORTCUT}`)
  }
}

export function unregisterShortcuts(): void {
  globalShortcut.unregisterAll()
}
