import { useEffect, useState, type FormEvent } from 'react'
import type { AppConfig } from '../../../shared/models'
import UpdaterPanel from '../components/UpdaterPanel'
import { api } from '../lib/api'

function SettingsPage(): React.JSX.Element {
  const [config, setConfig] = useState<AppConfig | null>(null)
  const [scanDepth, setScanDepth] = useState('6')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    api.config
      .get()
      .then((value) => {
        if (!active) return
        setConfig(value)
        setScanDepth(String(value.scanDepth))
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : String(err))
      })

    return () => {
      active = false
    }
  }, [])

  const handleSave = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    setError('')
    setStatus('')

    const depth = Number(scanDepth)
    if (!Number.isInteger(depth) || depth < 1 || depth > 12) {
      setError('扫描深度必须是 1–12 的整数')
      return
    }

    setSaving(true)
    try {
      const updated = await api.config.update({ scanDepth: depth })
      setConfig(updated)
      setScanDepth(String(updated.scanDepth))
      setStatus('设置已保存')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="settings-page">
      <h1>Settings</h1>
      <p>
        设置保存到 <code>userData/config.json</code>，由主进程校验并原子写入。
      </p>

      <form className="settings-form" noValidate onSubmit={(event) => void handleSave(event)}>
        <label className="settings-field">
          <span>文件搜索最大深度（1–12）</span>
          <input
            type="number"
            min={1}
            max={12}
            value={scanDepth}
            disabled={!config}
            onChange={(event) => setScanDepth(event.target.value)}
          />
        </label>

        <div className="settings-meta">
          <span>上次根目录：</span>
          <code>{config?.lastRoot ?? '未选择'}</code>
        </div>

        <div className="settings-meta">
          <span>窗口尺寸：</span>
          <code>
            {config?.windowBounds
              ? `${config.windowBounds.width}×${config.windowBounds.height}`
              : '默认'}
          </code>
        </div>

        <div className="settings-actions">
          <button type="submit" disabled={!config || saving}>
            {saving ? '保存中...' : '保存设置'}
          </button>
          <button type="button" onClick={() => api.window.close()}>
            关闭设置窗口
          </button>
        </div>

        {status && (
          <p className="settings-status" role="status">
            {status}
          </p>
        )}
        {error && (
          <p className="ipc-error" role="alert">
            {error}
          </p>
        )}
      </form>

      <UpdaterPanel />
    </main>
  )
}

export default SettingsPage
