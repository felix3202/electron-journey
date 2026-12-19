import type { AppInfo } from '../../../shared/ipc'

interface VersionsProps {
  info: AppInfo | null
}

function Versions({ info }: VersionsProps): React.JSX.Element {
  if (!info) {
    return (
      <ul className="versions">
        <li className="electron-version">Loading versions...</li>
      </ul>
    )
  }

  return (
    <ul className="versions">
      <li className="electron-version">Electron v{info.electron}</li>
      <li className="chrome-version">Chromium v{info.chrome}</li>
      <li className="node-version">Node v{info.node}</li>
    </ul>
  )
}

export default Versions
