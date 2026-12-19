import { useEffect, useState } from 'react'
import type { AppInfo } from '../../shared/ipc'
import Versions from './components/Versions'
import electronLogo from './assets/electron.svg'

function App(): React.JSX.Element {
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null)
  const [pingReply, setPingReply] = useState('')
  const [pingError, setPingError] = useState('')

  useEffect(() => {
    let active = true

    window.api
      .getAppInfo()
      .then((info) => {
        if (active) setAppInfo(info)
      })
      .catch((error: unknown) => {
        if (active) setPingError(error instanceof Error ? error.message : String(error))
      })

    return () => {
      active = false
    }
  }, [])

  const handlePing = async (): Promise<void> => {
    setPingError('')
    setPingReply('')

    try {
      const reply = await window.api.ping('hello')
      setPingReply(reply)
    } catch (error) {
      setPingError(error instanceof Error ? error.message : String(error))
    }
  }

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
        <div className="action">
          <button type="button" onClick={() => void handlePing()}>
            Send IPC
          </button>
        </div>
      </div>
      <div className="ipc-result" role="status">
        {pingError ? `错误：${pingError}` : pingReply}
      </div>
      <Versions info={appInfo} />
    </>
  )
}

export default App
