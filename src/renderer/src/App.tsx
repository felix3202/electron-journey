import AppNav from './components/AppNav'
import { useHashRoute, type AppRoute } from './hooks/useHashRoute'
import DesktopPage from './pages/DesktopPage'
import FilesPage from './pages/FilesPage'
import HomePage from './pages/HomePage'
import IpcPage from './pages/IpcPage'
import SettingsPage from './pages/SettingsPage'
import WindowPage from './pages/WindowPage'

function renderPage(route: Exclude<AppRoute, 'settings'>): React.JSX.Element {
  switch (route) {
    case 'ipc':
      return <IpcPage />
    case 'window':
      return <WindowPage />
    case 'desktop':
      return <DesktopPage />
    case 'files':
      return <FilesPage />
    default:
      return <HomePage />
  }
}

function App(): React.JSX.Element {
  const route = useHashRoute()

  if (route === 'settings') {
    return <SettingsPage />
  }

  return (
    <div className="app-shell">
      <AppNav route={route} />
      <main className="app-main">{renderPage(route)}</main>
    </div>
  )
}

export default App
