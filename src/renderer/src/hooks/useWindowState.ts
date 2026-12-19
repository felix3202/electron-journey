import { useEffect, useState } from 'react'
import type { WindowState } from '../../../shared/ipc'
import { api } from '../lib/api'

const INITIAL_STATE: WindowState = {
  isMaximized: false,
  isMinimized: false,
  isFullScreen: false
}

export function useWindowState(): WindowState {
  const [state, setState] = useState<WindowState>(INITIAL_STATE)

  useEffect(() => {
    let active = true

    const unsubscribe = api.window.onStateChange((next) => {
      if (active) setState(next)
    })

    api.window
      .getState()
      .then((next) => {
        if (active) setState(next)
      })
      .catch((error: unknown) => {
        console.error('Failed to get window state:', error)
      })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  return state
}
