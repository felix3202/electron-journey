import type { AppRoute } from '../hooks/useHashRoute'

type NavRoute = Exclude<AppRoute, 'settings'>

interface AppNavProps {
  route: NavRoute
}

const NAV_ITEMS: Array<{ route: NavRoute; label: string; href: string }> = [
  { route: 'home', label: 'Home', href: '#/home' },
  { route: 'ipc', label: 'IPC', href: '#/ipc' },
  { route: 'window', label: 'Window', href: '#/window' },
  { route: 'desktop', label: 'Desktop', href: '#/desktop' },
  { route: 'files', label: 'Files', href: '#/files' }
]

function AppNav({ route }: AppNavProps): React.JSX.Element {
  return (
    <header className="app-header">
      <div className="app-brand">electron-journey</div>
      <nav className="app-nav" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const isActive = route === item.route
          return (
            <a
              key={item.route}
              href={item.href}
              className={isActive ? 'active' : undefined}
              aria-current={isActive ? 'page' : undefined}
            >
              {item.label}
            </a>
          )
        })}
      </nav>
    </header>
  )
}

export default AppNav
