import { useEffect, useState } from 'react'
import type { AppInfo } from '../../../shared/ipc'
import { api } from '../lib/api'

interface AppInfoState {
  info: AppInfo | null
  loading: boolean
  error: string
}

export function useAppInfo(): AppInfoState {
  const [info, setInfo] = useState<AppInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true

    api
      .getAppInfo()
      .then((data) => {
        if (active) setInfo(data)
      })
      .catch((err: unknown) => {
        if (active) setError(err instanceof Error ? err.message : String(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return { info, loading, error }
}
