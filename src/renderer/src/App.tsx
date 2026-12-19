import { useEffect, useState } from 'react'
import type { AppInfo } from '../../shared/ipc'
import IpcPlayground from './components/IpcPlayground'
import Versions from './components/Versions'
import electronLogo from './assets/electron.svg'

function App(): React.JSX.Element {
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null)
  const [infoError, setInfoError] = useState('')

  useEffect(() => {
    let active = true

    window.api
      .getAppInfo()
      .then((info) => {
        if (active) setAppInfo(info)
      })
      .catch((error: unknown) => {
        if (active) setInfoError(error instanceof Error ? error.message : String(error))
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <>
      <img alt="logo" className="logo" src={electronLogo} />
      <div className="creator">Powered by electron-vite</div>
      <div className="text">
        Build an Electron app with <span className="react">React</span>
        &nbsp;and <span className="ts">TypeScript</span>
      </div>
      <p className="tip">
        Please try pressing <code>F12</code> to open the devTool
      </p>
      <div className="actions">
        <div className="action">
          <a href="https://electron-vite.org/" target="_blank" rel="noreferrer">
            Documentation
          </a>
        </div>
      </div>
      {infoError && (
        <p className="ipc-error" role="alert">
          {infoError}
        </p>
      )}
      <IpcPlayground />
      <Versions info={appInfo} />
    </>
  )
}

export default App
