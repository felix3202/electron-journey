import { api } from '../lib/api'

function SettingsPage(): React.JSX.Element {
  return (
    <main className="settings-page">
      <h1>Settings</h1>
      <p>
        这是独立的设置窗口：由主进程单例管理，和主窗口共用同一个 React 入口，通过{' '}
        <code>#/settings</code> 区分页面。
      </p>
      <p className="settings-hint">配置表单将在阶段 7 接入本地配置服务。</p>
      <button type="button" onClick={() => api.window.close()}>
        关闭设置窗口
      </button>
    </main>
  )
}

export default SettingsPage
