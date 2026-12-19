import { app, Menu, nativeImage, Tray } from 'electron'
import icon from '../../resources/icon.png?asset'
import { openSettingsWindow } from './windows/settingsWindow'
import { showMainWindow } from './windows/mainWindow'

let tray: Tray | null = null

export function createTray(): void {
  if (tray) return

  const image = nativeImage.createFromPath(icon).resize({ width: 16, height: 16 })
  tray = new Tray(image)
  tray.setToolTip('electron-journey')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: '显示主窗口',
        click: () => {
          showMainWindow()
        }
      },
      {
        label: '打开设置',
        click: () => {
          openSettingsWindow()
        }
      },
      { type: 'separator' },
      {
        label: '退出',
        click: () => {
          app.quit()
        }
      }
    ])
  )

  tray.on('double-click', () => {
    showMainWindow()
  })
}

export function destroyTray(): void {
  tray?.destroy()
  tray = null
}
