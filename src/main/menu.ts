import { app, Menu, shell, type MenuItemConstructorOptions } from 'electron'
import { openSettingsWindow } from './windows/settingsWindow'

export function setupApplicationMenu(): void {
  const isMac = process.platform === 'darwin'
  const template: MenuItemConstructorOptions[] = []

  if (isMac) {
    template.push({
      label: app.name,
      submenu: [{ role: 'about' }, { type: 'separator' }, { role: 'quit' }]
    })
  }

  template.push(
    {
      label: '文件',
      submenu: [
        {
          label: '设置',
          accelerator: 'CommandOrControl+,',
          click: () => {
            openSettingsWindow()
          }
        },
        { type: 'separator' },
        isMac ? { role: 'close', label: '关闭窗口' } : { role: 'quit', label: '退出' }
      ]
    },
    {
      label: '窗口',
      submenu: [
        { role: 'minimize', label: '最小化' },
        { role: 'togglefullscreen', label: '切换全屏' }
      ]
    },
    {
      label: '帮助',
      submenu: [
        {
          label: 'Electron 文档',
          click: () => {
            void shell.openExternal('https://www.electronjs.org/docs/latest/')
          }
        }
      ]
    }
  )

  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}
