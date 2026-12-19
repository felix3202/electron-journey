import { useEffect, useState } from 'react'
import type { UpdaterStatus } from '../../../shared/models'
import { api } from '../lib/api'

const INITIAL_STATUS: UpdaterStatus = {
  enabled: false,
  state: 'disabled',
  message: '正在读取更新状态...',
  version: null,
  checkedAt: null,
  progress: null
}

function UpdaterPanel(): React.JSX.Element {
  const [status, setStatus] = useState<UpdaterStatus>(INITIAL_STATUS)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    const unsubscribe = api.updater.onStatusChange((next) => {
      if (active) setStatus(next)
    })

    api.updater
      .getStatus()
      .then((next) => {
        if (active) setStatus(next)
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : String(err))
      })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const handleCheck = async (): Promise<void> => {
    setError('')
    try {
      setStatus(await api.updater.check())
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const handleDownload = async (): Promise<void> => {
    setError('')
    try {
      setStatus(await api.updater.download())
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const checking = status.state === 'checking'
  const available = status.state === 'available'
  const downloading = status.state === 'downloading'
  const downloaded = status.state === 'downloaded'
  const busy = checking || downloading || downloaded

  return (
    <section className="updater-panel">
      <h2>Updates</h2>
      <p className="updater-message" role="status">
        {status.message}
      </p>
      {(downloading || downloaded) && (
        <div className="updater-progress" aria-hidden="true">
          <div className="updater-progress-fill" style={{ width: `${status.progress ?? 0}%` }} />
        </div>
      )}
      {status.version && (
        <p className="updater-meta">
          版本：{status.version}
          {status.checkedAt ? ` · ${status.checkedAt}` : ''}
        </p>
      )}
      <div className="updater-actions">
        {available && (
          <button type="button" onClick={() => void handleDownload()}>
            下载更新
          </button>
        )}
        {downloaded && (
          <button type="button" onClick={() => api.updater.install()}>
            安装并重启
          </button>
        )}
        <button type="button" disabled={!status.enabled || busy} onClick={() => void handleCheck()}>
          {checking ? '检查中...' : '检查更新'}
        </button>
      </div>
      {error && (
        <p className="ipc-error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}

export default UpdaterPanel
