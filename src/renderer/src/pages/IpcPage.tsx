import IpcPlayground from '../components/IpcPlayground'

function IpcPage(): React.JSX.Element {
  return (
    <section className="page">
      <p className="page-lead">
        调用链：Renderer → window.api → Preload → ipcMain；进度事件由主进程主动推送。
      </p>
      <IpcPlayground />
    </section>
  )
}

export default IpcPage
