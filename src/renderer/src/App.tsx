import AppNav from './components/AppNav'
import { useHashRoute } from './hooks/useHashRoute'
import HomePage from './pages/HomePage'
import IpcPage from './pages/IpcPage'

function App(): React.JSX.Element {
  const route = useHashRoute()

  return (
    <div className="app-shell">
      <AppNav route={route} />
      <main className="app-main">{route === 'ipc' ? <IpcPage /> : <HomePage />}</main>
    </div>
  )
}

export default App
