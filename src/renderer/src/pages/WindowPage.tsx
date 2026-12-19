import { useWindowState } from '../hooks/useWindowState'
import { api } from '../lib/api'

interface StateItemProps {
  label: string
  value: boolean
}

function StateItem({ label, value }: StateItemProps): React.JSX.Element {
  return (
    <div className="state-item">
      <span>{label}</span>
      <code>{String(value)}</code>
    </div>
  )
}

function WindowPage(): React.JSX.Element {
  const state = useWindowState()

  return (
    <section className="page">
      <header className="page-header">
        <h1>Window</h1>
        <p className="page-lead">
          窗口控制使用 send/on，状态变化由主进程通过 webContents.send 推送到当前窗口。
        </p>
      </header>
      <div className="panel">
        <div className="state-grid">
          <StateItem label="isMaximized" value={state.isMaximized} />
          <StateItem label="isMinimized" value={state.isMinimized} />
          <StateItem label="isFullScreen" value={state.isFullScreen} />
        </div>
        <div className="button-row">
          <button type="button" onClick={() => api.window.minimize()}>
            Minimize
          </button>
          <button type="button" onClick={() => api.window.toggleMaximize()}>
            Toggle Maximize
          </button>
          <button type="button" onClick={() => void api.window.openSettings()}>
            Open Settings
          </button>
          <button type="button" className="danger" onClick={() => api.window.close()}>
            Close Window
          </button>
        </div>
      </div>
    </section>
  )
}

export default WindowPage
