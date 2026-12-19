import electronLogo from '../assets/electron.svg'
import Versions from '../components/Versions'
import { useAppInfo } from '../hooks/useAppInfo'

function HomePage(): React.JSX.Element {
  const { info, loading, error } = useAppInfo()

  return (
    <section className="home-page">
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
      {error ? (
        <p className="ipc-error" role="alert">
          {error}
        </p>
      ) : loading ? (
        <ul className="versions">
          <li className="electron-version">Loading versions...</li>
        </ul>
      ) : (
        <Versions info={info} />
      )}
    </section>
  )
}

export default HomePage
