import { useEffect, useState } from 'react'

export type AppRoute = 'home' | 'ipc' | 'window' | 'desktop' | 'settings'

function readRoute(): AppRoute {
  const raw = window.location.hash.replace(/^#\/?/, '')
  if (raw === 'ipc' || raw === 'window' || raw === 'desktop' || raw === 'settings') return raw
  return 'home'
}

export function useHashRoute(): AppRoute {
  const [route, setRoute] = useState<AppRoute>(readRoute)

  useEffect(() => {
    const handleHashChange = (): void => setRoute(readRoute())
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  return route
}
