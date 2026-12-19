import { useEffect, useRef, useState } from 'react'
import type { TaskProgress } from '../../../shared/ipc'

function IpcPlayground(): React.JSX.Element {
  const [pingResult, setPingResult] = useState('')
  const [echoInput, setEchoInput] = useState('hello ipc')
  const [echoResult, setEchoResult] = useState('')
  const [taskId, setTaskId] = useState<string | null>(null)
  const [progress, setProgress] = useState<TaskProgress | null>(null)
  const [taskStarting, setTaskStarting] = useState(false)
  const [error, setError] = useState('')

  const activeTaskId = useRef<string | null>(null)
  const isTaskRunning = taskStarting || (progress !== null && progress.percent < 100)

  useEffect(() => {
    return window.api.onTaskProgress((payload) => {
      const current = activeTaskId.current
      if (current === null) return
      if (current !== 'pending' && payload.taskId !== current) return

      setProgress(payload)
      if (payload.percent >= 100) {
        activeTaskId.current = null
      }
    })
  }, [])

  const handlePing = async (): Promise<void> => {
    setError('')
    try {
      setPingResult(await window.api.ping('hello'))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const handleEcho = async (): Promise<void> => {
    setError('')
    try {
      setEchoResult(await window.api.echo(echoInput))
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  const handleStartTask = async (): Promise<void> => {
    setError('')
    setTaskId(null)
    setProgress(null)
    setTaskStarting(true)
    activeTaskId.current = 'pending'

    try {
      const result = await window.api.startTask(5)
      activeTaskId.current = result.taskId
      setTaskId(result.taskId)
    } catch (err) {
      activeTaskId.current = null
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setTaskStarting(false)
    }
  }

  const taskOutput = taskStarting
    ? 'starting...'
    : progress
      ? `${progress.percent}% · ${progress.message}`
      : taskId
        ? `task ${taskId.slice(0, 8)}`
        : 'task:start → push progress'

  return (
    <section className="ipc-playground" aria-label="IPC playground">
      <h2>IPC Playground</h2>

      <div className="ipc-row">
        <button type="button" onClick={() => void handlePing()}>
          Ping
        </button>
        <span className="ipc-output">{pingResult || 'system:ping → invoke/handle'}</span>
      </div>

      <div className="ipc-row">
        <input
          aria-label="Echo text"
          value={echoInput}
          onChange={(event) => setEchoInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void handleEcho()
          }}
        />
        <button type="button" onClick={() => void handleEcho()}>
          Echo
        </button>
        <span className="ipc-output">{echoResult || 'system:echo → invoke/handle'}</span>
      </div>

      <div className="ipc-row">
        <button type="button" disabled={isTaskRunning} onClick={() => void handleStartTask()}>
          {isTaskRunning ? 'Task running...' : 'Start Task'}
        </button>
        <div className="progress-track" aria-hidden="true">
          <div className="progress-fill" style={{ width: `${progress?.percent ?? 0}%` }} />
        </div>
        <span className="ipc-output" title={taskId ?? undefined}>
          {taskOutput}
        </span>
      </div>

      {error && (
        <p className="ipc-error" role="alert">
          {error}
        </p>
      )}
    </section>
  )
}

export default IpcPlayground
