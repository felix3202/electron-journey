import { useEffect, useState } from 'react'

export type AppRoute = 'home' | 'ipc'

function readRoute(): AppRoute {
  const raw = window.location.hash.replace(/^#\/?/, '')
  return raw === 'ipc' ? 'ipc' : 'home'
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
