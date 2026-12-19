import { useEffect, useState } from 'react'
import type { UpdaterStatus } from '../../../shared/models'
import { api } from '../lib/api'

const INITIAL_STATUS: UpdaterStatus = {
  enabled: false,
  state: 'disabled',
  message: '正在读取更新状态...',
  version: null,
  checkedAt: null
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

  const checking = status.state === 'checking'

  return (
    <section className="updater-panel">
      <h2>Updates</h2>
      <p className="updater-message" role="status">
        {status.message}
      </p>
      {status.version && (
        <p className="updater-meta">
          版本：{status.version}
          {status.checkedAt ? ` · ${status.checkedAt}` : ''}
        </p>
      )}
      <div className="updater-actions">
        <button
          type="button"
          disabled={!status.enabled || checking}
          onClick={() => void handleCheck()}
        >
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
