import { useState } from 'react'
import type { DisplayInfo, OpenDialogResult } from '../../../shared/ipc'
import { api } from '../lib/api'

function DesktopPage(): React.JSX.Element {
  const [selectedPath, setSelectedPath] = useState('')
  const [clipboardText, setClipboardText] = useState('')
  const [displays, setDisplays] = useState<DisplayInfo[]>([])
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  const run = async (action: () => Promise<void>): Promise<void> => {
    setError('')
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const handleDialog = (action: () => Promise<OpenDialogResult>, label: string): Promise<void> =>
    run(async () => {
      const result = await action()
      if (result.canceled || result.paths.length === 0) {
        setStatus(`${label}：已取消`)
        return
      }
      setSelectedPath(result.paths[0])
      setStatus(`${label}：${result.paths[0]}`)
    })

  const handleWriteClipboard = (): Promise<void> =>
    run(async () => {
      await api.desktop.writeClipboard(clipboardText)
      setStatus('已写入剪贴板')
    })

  const handleReadClipboard = (): Promise<void> =>
    run(async () => {
      setClipboardText(await api.desktop.readClipboard())
      setStatus('已读取剪贴板')
    })

  const handleNotification = (): Promise<void> =>
    run(async () => {
      await api.desktop.showNotification({
        title: 'electron-journey',
        body: '来自主进程的系统通知'
      })
      setStatus('通知已发送')
    })

  const handleDisplays = (): Promise<void> =>
    run(async () => {
      const list = await api.desktop.getDisplays()
      setDisplays(list)
      setStatus(`检测到 ${list.length} 个显示器`)
    })

  const handleShowInFolder = (): Promise<void> =>
    run(async () => {
      await api.desktop.showItemInFolder(selectedPath)
      setStatus('已在文件夹中显示')
    })

  const handleOpenExternal = (): Promise<void> =>
    run(async () => {
      await api.desktop.openExternal('https://www.electronjs.org/docs/latest/')
      setStatus('已在系统浏览器打开 Electron 文档')
    })

  return (
    <section className="page">
      <header className="page-header">
        <h1>Desktop</h1>
        <p className="page-lead">
          dialog / shell / clipboard / Notification / screen 均由主进程调用，渲染层通过
          window.api.desktop 访问。
        </p>
      </header>
      <div className="panel desktop-panel">
        <div className="desktop-section">
          <h2>Dialog</h2>
          <div className="desktop-row">
            <button
              type="button"
              onClick={() => void handleDialog(() => api.desktop.selectFile(), '选择文件')}
            >
              Select File
            </button>
            <button
              type="button"
              onClick={() => void handleDialog(() => api.desktop.selectDirectory(), '选择目录')}
            >
              Select Directory
            </button>
            <button
              type="button"
              onClick={() => void handleDialog(() => api.desktop.saveFile(), '保存文件')}
            >
              Save File
            </button>
          </div>
        </div>

        <div className="desktop-section">
          <h2>Clipboard</h2>
          <div className="desktop-row">
            <input
              aria-label="Clipboard text"
              value={clipboardText}
              onChange={(event) => setClipboardText(event.target.value)}
              placeholder="输入要写入剪贴板的文本"
            />
            <button type="button" onClick={() => void handleWriteClipboard()}>
              Copy
            </button>
            <button type="button" onClick={() => void handleReadClipboard()}>
              Paste
            </button>
          </div>
        </div>

        <div className="desktop-section">
          <h2>System</h2>
          <div className="desktop-row">
            <button type="button" onClick={() => void handleNotification()}>
              Notify
            </button>
            <button type="button" onClick={() => void handleDisplays()}>
              Displays
            </button>
            <button type="button" onClick={() => void handleOpenExternal()}>
              Open Docs
            </button>
            <button
              type="button"
              disabled={!selectedPath}
              onClick={() => void handleShowInFolder()}
            >
              Show in Folder
            </button>
          </div>
          {displays.length > 0 && (
            <ul className="display-list">
              {displays.map((display) => (
                <li key={display.id}>
                  <span>
                    {display.label}
                    {display.primary ? ' (primary)' : ''}
                  </span>
                  <code>
                    {display.bounds.width}×{display.bounds.height} @ {display.scaleFactor}x
                  </code>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="desktop-status" role="status">
          {status}
        </p>
        {error && (
          <p className="ipc-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </section>
  )
}

export default DesktopPage
