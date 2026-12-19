import { randomUUID } from 'node:crypto'
import { ipcMain } from 'electron'
import { IPC, type TaskProgress, type TaskResult } from '../../shared/ipc'

export function registerTaskIpc(): void {
  ipcMain.handle(IPC.task.start, async (event, steps: unknown): Promise<TaskResult> => {
    if (typeof steps !== 'number' || !Number.isInteger(steps) || steps < 1 || steps > 20) {
      throw new Error('steps must be an integer between 1 and 20')
    }

    const taskId = randomUUID()
    const sender = event.sender

    void (async () => {
      for (let i = 1; i <= steps; i += 1) {
        await new Promise((resolve) => setTimeout(resolve, 300))
        if (sender.isDestroyed()) return

        const payload: TaskProgress = {
          taskId,
          percent: Math.round((i / steps) * 100),
          message: `step ${i}/${steps}`
        }
        sender.send(IPC.task.progress, payload)
      }
    })()

    return { taskId, total: steps }
  })
}
