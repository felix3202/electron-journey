# electron-journey 实践学习路线（项目版）

本文档是同目录的 [`electron-learning-roadmap.md`](./electron-learning-roadmap.md) 的**可执行版本**：保留原路线的主进程、渲染进程、Preload、IPC、打包发布等主题，但把技术栈替换为当前项目实际使用的 **electron-vite 6 + Electron 44 + React 19 + TypeScript 5.9**，并按当前代码结构拆成可以逐阶段落地的小步任务。

> 使用方式：每次只做一个阶段，阶段结束必须能通过 `pnpm dev`、`pnpm typecheck`、`pnpm lint`，再进入下一阶段；建议每个阶段单独 commit，失败可直接回退。

---

## 0. 当前项目基线

### 0.1 已有结构

```text
electron-journey/
├── electron.vite.config.ts        # main / preload / renderer 三入口配置
├── electron-builder.yml           # 打包配置（appId/发布地址仍是模板默认值）
├── dev-app-update.yml             # 自动更新开发配置（占位地址）
├── resources/icon.png             # 应用图标
├── src/
│   ├── main/index.ts              # 创建窗口 + 生命周期 + ping 示例混在一起
│   ├── preload/
│   │   ├── index.ts               # 暴露了完整 electronAPI 和空的 api
│   │   └── index.d.ts             # Window.api 目前是 unknown
│   └── renderer/
│       ├── index.html             # 已有 CSP meta，title 仍为 Electron
│       └── src/
│           ├── App.tsx            # 通过 window.electron.ipcRenderer.send('ping')
│           ├── components/Versions.tsx  # 直接读 window.electron.process.versions
│           ├── main.tsx / env.d.ts
│           └── assets/
├── tsconfig.node.json             # include: config + src/main + src/preload
└── tsconfig.web.json              # include: src/renderer + src/preload/*.d.ts
```

### 0.2 需要逐步修正的现状

| 位置 | 当前情况 | 处理阶段 |
| --- | --- | --- |
| `src/main/index.ts` | 窗口创建、生命周期、演示 IPC 混在一个文件 | 阶段 1、2 |
| `src/main/index.ts` 中 `sandbox: false` | 渲染进程未启用沙箱 | 阶段 2 |
| `src/preload/index.ts` | 暴露完整 `electronAPI`（包含 `ipcRenderer`） | 阶段 2 |
| `src/preload/index.d.ts` | `api: unknown`，没有类型约束 | 阶段 2 |
| `src/renderer/src/App.tsx` | 渲染层直接调用 `window.electron.ipcRenderer` | 阶段 2 |
| `src/renderer/src/components/Versions.tsx` | 依赖 preload 暴露的 `process` | 阶段 2 |
| `tsconfig.node.json` / `tsconfig.web.json` | 未包含 `src/shared` | 阶段 2 |
| `electron-builder.yml` | `appId: com.electron.app`，更新地址为 example.com | 阶段 8 |

### 0.3 目标目录结构（逐步形成，第 7 阶段后基本稳定）

```text
src/
├── shared/                        # 纯类型与常量，不依赖 Node / DOM
│   ├── ipc.ts                     # 通道常量 + 请求/响应类型 + Window API 类型
│   └── models.ts                  # AppConfig / FileNode 等业务类型
├── main/
│   ├── index.ts                   # 只做生命周期编排、单实例锁、注册模块
│   ├── windows/
│   │   ├── common.ts              # 统一的 webPreferences（安全配置只写一次）
│   │   ├── mainWindow.ts          # 主窗口单例
│   │   └── settingsWindow.ts      # 设置窗口（阶段 5）
│   ├── ipc/
│   │   ├── index.ts               # registerIpcHandlers()
│   │   ├── system.ts              # 应用信息 / ping
│   │   ├── task.ts                # 主进程推送进度示例
│   │   ├── window.ts              # 窗口控制与状态同步
│   │   ├── desktop.ts             # dialog / clipboard / Notification 等
│   │   ├── files.ts               # 目录读取 / 搜索 / 文本预览
│   │   └── config.ts              # 配置读写
│   ├── services/
│   │   ├── config.ts              # userData/config.json 持久化
│   │   ├── logger.ts              # 简单文件日志
│   │   └── sidecar.ts             # 可选：C#/.NET 或原生进程桥接
│   ├── tray.ts / shortcuts.ts / menu.ts
│   └── updater.ts
├── preload/
│   ├── index.ts                   # 只通过 contextBridge 暴露 window.api
│   └── index.d.ts                 # Window.api 类型声明
└── renderer/src/
    ├── App.tsx                    # 很薄的壳：路由切换 + 全局布局
    ├── lib/api.ts                 # 对 window.api 的薄封装
    ├── hooks/                     # useAppInfo / useIpcEvent 等
    ├── components/                # Versions / ErrorBoundary / WindowControls 等
    └── pages/                     # HomePage / IpcPage / WindowPage / DesktopPage
                                   # FilesPage / SettingsPage
```

---

## 1. 阶段总览

| 阶段 | 主题 | 核心文件 | 主要知识点 | 建议时长 |
| --- | --- | --- | --- | --- |
| 0 | 基线验证 | 不修改代码 | electron-vite 三入口、开发/生产加载链路 | 0.5 h |
| 1 | 主进程拆分与主窗口管理 | `src/main/index.ts`、`src/main/windows/mainWindow.ts` | `app` 生命周期、`BrowserWindow`、`ready-to-show` | 1–2 h |
| 2 | Preload 安全边界与首个 IPC | `src/shared/ipc.ts`、`src/preload/*`、`src/main/ipc/*`、`window.ts`、两个 tsconfig、`App.tsx`、`Versions.tsx` | `contextBridge`、`contextIsolation`、`sandbox`、`invoke/handle` | 1.5–2.5 h |
| 3 | IPC 体系化与类型契约 | `src/shared/ipc.ts`、`src/main/ipc/system.ts`、`task.ts`、`src/preload/index.ts`、`IpcPlayground.tsx` | `invoke/handle`、`send/on`、`webContents.send`、参数校验 | 2–3 h |
| 4 | 渲染进程工程化 | `src/renderer/src/{lib,hooks,pages,components}` | 无 Node 的渲染层、视图组织、订阅清理 | 2–3 h |
| 5 | 窗口管理进阶 | `src/main/windows/*`、`src/main/ipc/window.ts`、`src/main/menu.ts`、`WindowPage.tsx` | 多窗口、窗口状态同步、单实例锁、`Menu` | 3–4 h |
| 6 | 桌面系统能力 | `src/main/ipc/desktop.ts`、`src/main/tray.ts`、`src/main/shortcuts.ts`、`DesktopPage.tsx` | `dialog`、`shell`、`clipboard`、`Notification`、`Tray`、`globalShortcut`、`screen` | 3–4 h |
| 7 | 本地数据与文件管理 | `src/main/services/{config,logger}.ts`、`src/main/ipc/files.ts`、`FilesPage.tsx`、`SettingsPage.tsx` | `app.getPath()`、`fs/promises`、原子写、路径安全；SQLite 可选 | 4–6 h |
| 8 | 打包、发布与自动更新 | `electron-builder.yml`、`build/`、`src/main/updater.ts` | asar、NSIS、`app.isPackaged`、`electron-updater`、签名 | 2–3 h |
| 9 | 可选：原生模块或 C#/.NET Sidecar | `native/` 或 `sidecar/`、`src/main/services/sidecar.ts` | Node-API、ABI、`child_process`、stdio 协议、进程回收 | 按需 |

**统一验证命令**：`pnpm dev`（功能）、`pnpm typecheck`（主进程 + 渲染层两套 tsconfig）、`pnpm lint`；格式化可选 `pnpm format`。

---

## 2. 分阶段详细计划

### 阶段 0：基线验证（不写业务代码）

**实现目标**

- 跑通当前模板，建立“改代码 → 看窗口 / 看终端 / 看 DevTools → typecheck”的反馈循环。
- 弄清 electron-vite 的开发链路，而不是急着改结构。

**涉及文件（只读）**

- `package.json`：`main` 指向 `./out/main/index.js`；脚本有 `dev`、`build`、`build:unpack`、`build:win`。
- `electron.vite.config.ts`：`main`、`preload`、`renderer` 三个入口；`@renderer` 别名指向 `src/renderer/src`。
- `src/main/index.ts`：窗口 900×670、`show: false`、`autoHideMenuBar: true`、`sandbox: false`；开发环境用 `ELECTRON_RENDERER_URL` 加载 Vite 服务，生产环境 `loadFile('../renderer/index.html')`。
- `src/preload/index.ts`：同时暴露 `window.electron` 和空的 `window.api`。
- `src/renderer/src/App.tsx`：点击 “Send IPC” 时执行 `window.electron.ipcRenderer.send('ping')`。

**验证方式**

1. `pnpm install`（如果依赖未安装）。
2. `pnpm dev`，窗口正常显示。
3. 点击 “Send IPC”，在运行 `pnpm dev` 的**终端**看到 `pong`（主进程的 `console.log` 不在 DevTools 里）。
4. 按 `F12` 能打开 DevTools；Console 执行 `Object.keys(window.electron)`，能看到 `ipcRenderer` 等完整能力（记录为阶段 2 要移除的问题）。
5. `pnpm typecheck` 通过。

**预期效果**

- 明确当前只是“能跑的模板”，并知道后续每一步都不能破坏 `pnpm dev` 与 `pnpm typecheck`。
- 理解 `out/main/index.js`、`out/preload/index.js`、`out/renderer/index.html` 在生产环境中的位置关系。

---

### 阶段 1：主进程拆分与主窗口管理

**实现目标**

- 把窗口创建从 `index.ts` 抽到独立模块，`index.ts` 只保留应用生命周期编排。
- 掌握 `BrowserWindow` 常用选项、窗口显示时机和生命周期事件。
- 页面现有功能（ping 示例）保持可用，为阶段 2 的 IPC 改造留出清晰位置。

**新增 / 修改文件**

- 新增 `src/main/windows/mainWindow.ts`
- 修改 `src/main/index.ts`（删除内联 `createWindow`，改为 `createMainWindow`）
- 暂不动 `src/preload/*` 与 `src/renderer/*`；`ipcMain.on('ping')` 暂时保留在 `src/main/index.ts`

**关键实现**

```ts
// src/main/windows/mainWindow.ts
import { BrowserWindow, shell } from 'electron'
import { join } from 'node:path'
import { is } from '@electron-toolkit/utils'

let mainWindow: BrowserWindow | null = null

export function createMainWindow(): BrowserWindow {
  if (mainWindow && !mainWindow.isDestroyed()) return mainWindow

  mainWindow = new BrowserWindow({
    width: 1000,
    height: 720,
    minWidth: 800,
    minHeight: 560,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.js')
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow?.show())
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return mainWindow
}

export function getMainWindow(): BrowserWindow | null {
  return mainWindow && !mainWindow.isDestroyed() ? mainWindow : null
}
```

`src/main/index.ts` 只保留：

- `app.whenReady()`：设置 `electronApp.setAppUserModelId(...)`、`optimizer.watchWindowShortcuts`、调用 `createMainWindow()`。
- `app.on('activate')`：macOS 无窗口时重新 `createMainWindow()`。
- `app.on('window-all-closed')`：非 macOS 退出。
- 原先 Linux 图标逻辑一并搬到 `mainWindow.ts`（注意从 `src/main/windows/` 到 `resources/icon.png?asset` 的相对路径是 `../../../resources/icon.png`）。

**Electron 知识点**

- `app.whenReady()`、`activate`、`window-all-closed` 的跨平台差异。
- `BrowserWindow` 选项：`width/height/minWidth/minHeight`、`show: false`、`backgroundColor`、`autoHideMenuBar`。
- `ready-to-show`：避免白屏闪烁，比 `loadURL` 后立刻 `show()` 更稳。
- 模块级变量持有窗口引用，防止被垃圾回收；窗口 `closed` 后置 `null`。
- 开发环境 `loadURL(ELECTRON_RENDERER_URL)` 与生产环境 `loadFile` 的区别。
- `setWindowOpenHandler`：禁止在应用内开新窗口，外链交给系统浏览器。

**验证方式**

- `pnpm dev`：窗口出现；拖拽缩小到 `800×560` 后无法继续缩小；点击 “Send IPC” 终端仍输出 `pong`。
- 关闭窗口后应用退出（Windows 上 `window-all-closed` 触发）；重新 `pnpm dev` 可正常启动。
- `pnpm typecheck && pnpm lint` 通过。
- 在 `mainWindow.ts` 临时打日志确认 `ready-to-show` 只触发一次。

**预期效果**

- `src/main/index.ts` 约 40 行以内，只负责“应用级”逻辑；窗口参数集中在 `mainWindow.ts`，为多窗口与窗口状态管理打基础。

---

### 阶段 2：Preload 安全边界与首个 IPC 闭环

**实现目标**

- 移除模板对完整 `ipcRenderer` 的暴露，改为只暴露业务方法 `window.api`。
- 打开 `contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`。
- 跑通第一条 `Renderer → Preload → ipcMain.handle` 请求-响应链路，并把 `Versions` 迁移到 IPC 获取版本信息。

**新增 / 修改文件**

- 新增 `src/shared/ipc.ts`：通道常量、`AppInfo`、`AppApi` 类型。
- 新增 `src/main/ipc/system.ts`、`src/main/ipc/index.ts`。
- 修改 `src/main/windows/mainWindow.ts`：`webPreferences` 显式安全配置。
- 修改 `src/main/index.ts`：启动时调用 `registerIpcHandlers()`，删除旧 `ipcMain.on('ping')`。
- 重写 `src/preload/index.ts`、`src/preload/index.d.ts`。
- 修改 `src/renderer/src/App.tsx`、`src/renderer/src/components/Versions.tsx`。
- 修改 `tsconfig.node.json`、`tsconfig.web.json`：两个 `include` 都加入 `"src/shared/**/*"`（否则 composite / IDE 会报文件不在项目内）。

**关键实现**

```ts
// src/shared/ipc.ts（保持纯类型与常量，不要 import electron / node 模块）
export const IPC = {
  system: {
    getAppInfo: 'system:get-app-info',
    ping: 'system:ping'
  }
} as const

export interface AppInfo {
  appVersion: string
  electron: string
  chrome: string
  node: string
  platform: string
  arch: string
}

export interface AppApi {
  getAppInfo: () => Promise<AppInfo>
  ping: (message: string) => Promise<string>
}
```

```ts
// src/main/ipc/system.ts
import { app, ipcMain } from 'electron'
import { IPC, type AppInfo } from '../../shared/ipc'

export function registerSystemIpc(): void {
  ipcMain.handle(IPC.system.getAppInfo, (): AppInfo => ({
    appVersion: app.getVersion(),
    electron: process.versions.electron,
    chrome: process.versions.chrome,
    node: process.versions.node,
    platform: process.platform,
    arch: process.arch
  }))

  ipcMain.handle(IPC.system.ping, (_event, message: unknown): string => {
    if (typeof message !== 'string') throw new Error('message must be a string')
    return `pong: ${message}`
  })
}
```

```ts
// src/preload/index.ts
import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type AppApi } from '../shared/ipc'

const api: AppApi = {
  getAppInfo: () => ipcRenderer.invoke(IPC.system.getAppInfo),
  ping: (message) => ipcRenderer.invoke(IPC.system.ping, message)
}

contextBridge.exposeInMainWorld('api', api)
```

```ts
// src/preload/index.d.ts
import type { AppApi } from '../shared/ipc'

declare global {
  interface Window {
    api: AppApi
  }
}

export {}
```

```ts
// src/main/windows/mainWindow.ts 中的 webPreferences
webPreferences: {
  preload: join(__dirname, '../preload/index.js'),
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true
}
```

**渲染层改法**

- `App.tsx` 用 `useEffect` 调用 `window.api.getAppInfo()` 存入 state，把 `info` 作为 prop 传给 `Versions`；`Versions.tsx` 变成纯展示组件，不再访问 `window.electron.process`。
- “Send IPC” 改为异步调用 `window.api.ping('hello')`，在页面上显示返回值或错误信息。
- 删除 `@electron-toolkit/preload` 的使用。`package.json` 中的依赖可以稍后清理，不影响本阶段。
- React `StrictMode` 在开发环境会让 `useEffect` 执行两次，本阶段 `getAppInfo` 是幂等的，可忽略；阶段 3 的订阅必须写清理函数。

**Electron 知识点**

- 为什么不能暴露完整 `ipcRenderer`：页面一旦拿到它就可以向任意通道发消息，等于绕过白名单。
- `contextBridge.exposeInMainWorld` 只复制可序列化数据、代理函数；只暴露具体业务方法。
- `contextIsolation`、`nodeIntegration`、`sandbox` 三者的含义与组合。
- 沙箱化 preload 只能使用 `electron` 的有限模块（`contextBridge`、`ipcRenderer` 等），不能 `import fs/path`；electron-vite 会把 preload 打成 CJS，保持不含 Node 内置模块即可。
- `ipcRenderer.invoke` 返回 Promise，`ipcMain.handle` 的返回值或抛出的 Error 会被序列化回渲染层。

**验证方式**

- `pnpm dev`：
  - DevTools Console 执行 `typeof window.electron` → `"undefined"`。
  - 执行 `Object.keys(window.api)` → 只有 `getAppInfo`、`ping`。
  - 页面显示 Electron / Chromium / Node 版本；点击按钮显示 `pong: hello`。
  - 执行 `window.api.ping(123).catch((e) => console.log(e.message))` 能看到主进程校验抛出的错误。
- 终端不再出现旧 `ipcMain.on('ping')` 的 `pong` 日志。
- `pnpm typecheck && pnpm lint` 通过；修改 `window.api` 方法名时渲染层会立即出现类型错误。

**预期效果**

- 完成第一条完整、受限、带类型的 IPC 链路；安全基线建立，后续所有系统能力都通过 `window.api` 的命名空间扩展。

---

### 阶段 3：IPC 体系化与类型契约

**实现目标**

- 同时掌握三种通信方式：请求-响应（`invoke/handle`）、单向发送（`send/on`）、主进程主动推送（`webContents.send` + `ipcRenderer.on`）。
- 把通道集中管理，主进程做参数校验，渲染层用“订阅返回取消函数”的方式清理监听，避免泄漏和重复触发。
- 在界面上做一个可观察的“任务进度”演示。

**新增 / 修改文件**

- 修改 `src/shared/ipc.ts`：增加 `task` 通道与事件类型、`echo` 等示例。
- 修改 `src/main/ipc/system.ts`：保留 `getAppInfo/ping`，可加 `system:echo`。
- 新增 `src/main/ipc/task.ts`：`task:start` 处理器，模拟分步任务并推送进度。
- 修改 `src/main/ipc/index.ts`：注册 `registerTaskIpc()`。
- 修改 `src/preload/index.ts`、`src/preload/index.d.ts`：增加 `startTask`、`onTaskProgress`。
- 新增 `src/renderer/src/components/IpcPlayground.tsx`（或先临时放进 `App.tsx`，阶段 4 再拆页），修改 `App.tsx` 挂载。

**关键实现**

```ts
// src/shared/ipc.ts 追加
export const IPC = {
  system: {
    getAppInfo: 'system:get-app-info',
    ping: 'system:ping',
    echo: 'system:echo'
  },
  task: {
    start: 'task:start',
    progress: 'task:progress'
  }
} as const

export interface TaskProgress {
  taskId: string
  percent: number
  message: string
}

export interface TaskResult {
  taskId: string
  total: number
}

export interface AppApi {
  getAppInfo: () => Promise<AppInfo>
  ping: (message: string) => Promise<string>
  echo: (text: string) => Promise<string>
  startTask: (steps: number) => Promise<TaskResult>
  onTaskProgress: (callback: (progress: TaskProgress) => void) => () => void
}
```

```ts
// src/main/ipc/task.ts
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
```

```ts
// src/preload/index.ts 中订阅事件的关键写法
onTaskProgress: (callback) => {
  const listener = (_event: Electron.IpcRendererEvent, payload: TaskProgress): void => {
    callback(payload)
  }
  ipcRenderer.on(IPC.task.progress, listener)
  return () => {
    ipcRenderer.removeListener(IPC.task.progress, listener)
  }
}
```

```tsx
// React 组件内
useEffect(() => {
  return window.api.onTaskProgress((progress) => {
    setProgress(progress)
  })
}, [])
```

**Electron 知识点**

- `invoke/handle`：需要返回值、需要 `await` 的请求-响应场景优先使用。
- `send/on`：单向通知，如窗口控制按钮；不要用它做需要结果的请求。
- `webContents.send`：主进程向指定渲染进程推送数据；渲染层只拿 payload，**不要把 `_event` 传给回调**。
- `event.sender`：主进程可从事件拿到发起方 `WebContents`；窗口控制类 IPC 应通过 `BrowserWindow.fromWebContents(event.sender)` 操作调用方自己的窗口，而不是硬编码主窗口。
- 发送前检查 `sender.isDestroyed()`，避免窗口关闭后继续发送报错。
- 监听清理：`useEffect` 返回取消函数；React `StrictMode` 下开发环境会“挂载-卸载-再挂载”，清理正确时仍只有一条进度流。
- 参数校验放在主进程边界，不信任来自渲染层的任何输入；错误抛 `Error` 时，渲染层收到的 message 会被加上 `Error invoking remote method '...'` 前缀。
- 业务型失败与异常可区分：异常用 throw；可预期结果可返回 `{ ok: true, data } | { ok: false, error }`（本路线默认校验失败 throw，文件操作可再引入 Result 模式）。

**验证方式**

- 点击“开始任务”，进度条依次显示 20%、40%、……、100%，且连续点击两次时进度不会串台（每次带 `taskId`）。
- 在页面切换到别处再切回，或利用阶段 4 的页面卸载再挂载，进度只更新一次，控制台无最大监听数警告。
- DevTools 执行 `await window.api.startTask(2)` 可返回 `{ taskId, total: 2 }`；执行 `await window.api.startTask(999)` 被拒绝。
- 检查 `Object.keys(window.api)` 只增加了业务方法，仍然没有 `ipcRenderer`。
- `pnpm typecheck && pnpm lint`。

**预期效果**

- 三种 IPC 模式都跑通；后续新增功能遵循固定流程：在 `shared/ipc.ts` 定义通道与类型 → 主进程 handler → preload 暴露方法 → 页面调用。

---

### 阶段 4：渲染进程工程化与视图组织

**实现目标**

- 把模板式的 `App.tsx` 拆成可持续扩展的 React 结构，同时严格遵守“渲染层不碰 Node、系统能力只走 `window.api`”。
- 为阶段 5 的多窗口（使用 hash 区分页面）和阶段 6/7 的多功能页面做好准备。

**新增 / 修改文件**

- 新增 `src/renderer/src/lib/api.ts`：集中导出 `window.api`（可在这里做一次存在性检查，避免 preload 未加载时满屏报错）。
- 新增 `src/renderer/src/hooks/useAppInfo.ts`（可选：加载/错误状态封装）。
- 新增 `src/renderer/src/pages/HomePage.tsx`：应用信息、版本列表、环境说明。
- 新增 `src/renderer/src/pages/IpcPage.tsx`：承载阶段 3 的 `IpcPlayground` 内容。
- 新增 `src/renderer/src/components/AppNav.tsx`、`ErrorBoundary.tsx`。
- 修改 `src/renderer/src/App.tsx`：只做 hash 路由（如 `#home`、`#ipc`，后续增加 `#window`、`#desktop`、`#files`、`#settings`）和布局。
- 修改 `src/renderer/src/main.tsx`：用 `ErrorBoundary` 包裹 `App`。
- 样式继续放在 `src/renderer/src/assets/main.css`（也可按需使用 Vite 支持的 `.module.css`）。

**关键实现要点**

```ts
// src/renderer/src/lib/api.ts
export const api = window.api
```

```tsx
// App.tsx 的简单 hash 路由思路（不引入 react-router，减少依赖）
function useHashRoute(): string {
  const [route, setRoute] = useState(() => window.location.hash.replace(/^#\/?/, '') || 'home')
  useEffect(() => {
    const onChange = (): void => setRoute(window.location.hash.replace(/^#\/?/, '') || 'home')
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
```

- `App.tsx` 根据 `route` 渲染 `HomePage / IpcPage`，后续阶段继续加分支；设置窗口直接用 `#settings` 打开（阶段 5）。
- `HomePage` 使用 `useEffect` 加载 `api.getAppInfo()`，处理 loading / error / data 三态；`Versions` 只接收 `AppInfo` 展示。
- `ErrorBoundary` 用类组件实现 `getDerivedStateFromError`，兜底渲染错误，避免白屏。
- 使用 `@renderer` 别名（已在 `electron.vite.config.ts` 与 `tsconfig.web.json` 配好）导入 `@renderer/lib/api` 等。

**Electron / React 知识点**

- 渲染进程就是 Chromium 页面：没有 `require`、`fs`、`__dirname`；所有系统能力都通过 preload 的 `window.api`。
- 视图层与传输层分离：页面不直接 `ipcRenderer`，也不关心通道名，只调用 `api.*`。
- `StrictMode` 下 effect 双执行的调试方法；订阅类 effect 必须有 cleanup。
- `ErrorBoundary` 只能捕获渲染期错误，捕获不了事件处理器和异步 Promise 错误；异步调用仍需 `try/catch` 并更新错误状态。
- 类型只在 `src/shared` 定义一次，主进程、preload、渲染层共用，改通道或字段时 `pnpm typecheck` 会同时报出三处问题。

**验证方式**

- 页面可在 Home / IPC 间切换，刷新（开发时 `Ctrl+R`）后仍正常；`#ipc` 直接可打开对应页面。
- IpcPage 反复进入/离开，进度订阅仍只触发一次；控制台无警告。
- 删除 `window.api` 中某个方法时，渲染层类型检查立即报错（验证类型链路）。
- DevTools Console 中 `window.require`、`window.process`（Node 的）不可用，确认隔离生效。
- `pnpm typecheck && pnpm lint`。

**预期效果**

- `App.tsx` 成为薄壳；后续每个功能是一个 `pages/*.tsx` + `api.*` 调用，新增功能有固定落点，不再往 `App.tsx` 堆代码。

---

### 阶段 5：窗口管理进阶（多窗口、状态同步、单实例、菜单）

**实现目标**

- 掌握多窗口的创建、复用、父子关系与销毁；窗口状态由主进程推送给渲染层。
- 实现单实例锁；应用菜单与快捷键可触发窗口操作。
- 学习用 `send/on` 做窗口控制、用 `invoke/handle` 查询状态，并演示不依赖主窗口硬编码的安全写法。

**新增 / 修改文件**

- 新增 `src/main/windows/common.ts`：统一的 `getWebPreferences()`（preload 路径 + 三项安全配置），主窗口和设置窗口共用。
- 修改 `src/main/windows/mainWindow.ts`：改用 `getWebPreferences()`；可增加 `showMainWindow()`（`restore` + `show` + `focus`）。
- 新增 `src/main/windows/settingsWindow.ts`：单例设置窗口，`parent` 指向主窗口，加载 `#settings`。
- 新增 `src/main/ipc/window.ts`：窗口控制与状态事件。
- 新增 `src/main/menu.ts`：`Menu.buildFromTemplate` 搭建“文件 / 窗口 / 帮助”菜单。
- 修改 `src/shared/ipc.ts`、`src/preload/index.ts`：增加 `api.window` 命名空间与 `WindowState` 类型。
- 修改 `src/main/index.ts`：单实例锁、`second-instance` 唤醒主窗口、`setupApplicationMenu()`。
- 修改 `src/renderer/src/App.tsx`：识别 `#settings` 渲染 `SettingsPage`。
- 新增 `src/renderer/src/pages/WindowPage.tsx`、`src/renderer/src/pages/SettingsPage.tsx`；修改导航。
- 可选挑战：新增 `src/renderer/src/components/WindowControls.tsx`，把主窗口改为 `frame: false` 并加 `-webkit-app-region: drag` 拖拽标题栏。

**关键实现**

```ts
// src/shared/ipc.ts 追加
export interface WindowState {
  isMaximized: boolean
  isMinimized: boolean
  isFullScreen: boolean
}

// IPC.window 追加：
// minimize: 'window:minimize'（send/on）
// toggleMaximize: 'window:toggle-maximize'（send/on）
// close: 'window:close'（send/on）
// getState: 'window:get-state'（invoke/handle）
// stateChanged: 'window:state-changed'（主进程推送）
// openSettings: 'window:open-settings'（invoke/handle）
```

```ts
// src/main/ipc/window.ts 核心：始终操作调用方自己的窗口
ipcMain.on(IPC.window.minimize, (event) => {
  BrowserWindow.fromWebContents(event.sender)?.minimize()
})

ipcMain.handle(IPC.window.getState, (event): WindowState => {
  const win = BrowserWindow.fromWebContents(event.sender)
  if (!win) throw new Error('window not found')
  return {
    isMaximized: win.isMaximized(),
    isMinimized: win.isMinimized(),
    isFullScreen: win.isFullScreen()
  }
})
```

- 设置窗口在 `createSettingsWindow()` 中复用单例：已存在且未销毁则 `focus()` 返回；`closed` 时置 `null`。加载页面用 `loadFile(..., { hash: 'settings' })`（生产）/ `loadURL(\`${url}#settings\`)`（开发）。
- 主进程监听窗口的 `maximize`、`unmaximize`、`enter-full-screen`、`leave-full-screen`、`focus`、`blur`，通过 `win.webContents.send(IPC.window.stateChanged, state)` 推送；发送前检查 `!win.isDestroyed()`。
- preload 的 `onStateChange(callback)` 同样只回传 `WindowState`，并返回取消订阅函数。

```ts
// src/main/index.ts 单实例锁结构示意
const gotLock = app.requestSingleInstanceLock()

if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => {
    showMainWindow()
  })

  app.whenReady().then(() => {
    registerIpcHandlers()
    setupApplicationMenu()
    createMainWindow()
    // ... activate 等
  })
}
```

**Electron 知识点**

- `parent` / `modal`：子窗口随父窗口关闭；`modal: true` 会阻塞父窗口交互，按产品需要选择。
- 多窗口单例模式：模块变量保存引用、`isDestroyed()` 判断、`closed` 清理、已存在时 `focus()` 而不是重复创建。
- `BrowserWindow.fromWebContents(event.sender)`：多窗口下不要默认“操作主窗口”，否则设置窗口点最小化会把主窗口最小化。
- 窗口事件 + `webContents.send`：原生窗口按钮（最大化、全屏、失焦）触发的状态变化同步到自绘 UI。
- `app.requestSingleInstanceLock()` 与 `second-instance`：Windows/Linux 第二次启动时唤醒已有窗口；macOS 由 `open` 事件体现。
- `Menu.buildFromTemplate`、`role`、`accelerator`；`autoHideMenuBar: true` 时 Windows 需按 `Alt` 才显示菜单，调菜单时可先临时改为 `false` 方便观察。
- 无边框窗口：`frame: false`、`-webkit-app-region: drag`（按钮区域要设 `no-drag`），并自行处理关闭/最大化；作为可选挑战，不阻塞主线。

**验证方式**

- WindowPage 的按钮可最小化、切换最大化；状态文字随系统原生窗口按钮同步变化；`api.window.getState()` 结果与界面一致。
- 连续点击“打开设置”只出现一个设置窗口且聚焦；关闭主窗口时设置窗口一并关闭；在设置窗口内调用最小化只影响设置窗口。
- `#settings` 直接打开时只渲染 `SettingsPage`，不显示主导航。
- 菜单“文件 → 设置”（`Ctrl+,`）可打开设置；菜单“窗口 → 最小化”生效。
- 单实例验证：`pnpm build:unpack` 后运行 `dist/win-unpacked/electron-journey.exe` 两次，第二次不会产生新进程，而是唤醒并聚焦第一个窗口。开发环境因 Vite 端口占用，不建议用两次 `pnpm dev` 验证。
- 可选无边框模式：标题栏可拖拽，按钮区域可点击且不触发拖拽；窗口可正常关闭。

**预期效果**

- 主进程成为窗口的唯一管理者：窗口创建、复用、状态、销毁都集中可控；渲染层只调用 `window.api.window.*`，不关心窗口句柄。

---

### 阶段 6：桌面系统能力

**实现目标**

- 用真实功能覆盖 `dialog`、`shell`、`clipboard`、`Notification`、`Tray`、`globalShortcut`、`screen`。
- 继续保持“渲染层只调用受控方法、主进程校验参数”的边界，尤其注意路径与 URL 的安全限制。

**新增 / 修改文件**

- 新增 `src/main/ipc/desktop.ts`：文件/目录选择、保存对话框、剪贴板、通知、显示器信息、在文件夹中显示、打开外部链接。
- 新增 `src/main/tray.ts`：系统托盘图标与菜单（显示主窗口、打开设置、退出）。
- 新增 `src/main/shortcuts.ts`：注册/注销全局快捷键。
- 修改 `src/main/index.ts`：`whenReady` 后初始化托盘与快捷键；`will-quit` 注销快捷键；退出前销毁托盘。
- 修改 `src/shared/ipc.ts`、`src/preload/index.ts`：增加 `api.desktop` 命名空间及返回类型。
- 新增 `src/renderer/src/pages/DesktopPage.tsx`；修改 `App.tsx` 路由与 `AppNav.tsx`。

**关键实现要点**

```ts
// src/main/ipc/desktop.ts 示例
ipcMain.handle(IPC.desktop.selectDirectory, async (event) => {
  const win = BrowserWindow.fromWebContents(event.sender)
  const result = win
    ? await dialog.showOpenDialog(win, { properties: ['openDirectory'] })
    : await dialog.showOpenDialog({ properties: ['openDirectory'] })
  return { canceled: result.canceled, paths: result.filePaths }
})

ipcMain.handle(IPC.desktop.openExternal, async (_event, rawUrl: unknown) => {
  if (typeof rawUrl !== 'string') throw new Error('url must be a string')
  const url = new URL(rawUrl)
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('only http/https urls are allowed')
  }
  await shell.openExternal(url.toString())
})
```

```ts
// src/main/tray.ts 思路
let tray: Tray | null = null

export function createTray(): void {
  if (tray) return
  const image = nativeImage.createFromPath(icon).resize({ width: 16, height: 16 })
  tray = new Tray(image)
  tray.setToolTip('electron-journey')
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: '显示主窗口', click: () => showMainWindow() },
      { label: '打开设置', click: () => openSettingsWindow() },
      { type: 'separator' },
      { label: '退出', click: () => app.quit() }
    ])
  )
  tray.on('double-click', () => showMainWindow())
}

export function destroyTray(): void {
  tray?.destroy()
  tray = null
}
```

- 快捷键：`globalShortcut.register('CommandOrControl+Shift+Space', () => toggleMainWindow())`，注册失败要记录日志；`app.on('will-quit', () => globalShortcut.unregisterAll())`。
- `screen` 只能在 `app` ready 后使用：`screen.getAllDisplays().map(...)` 返回 `{ id, bounds, scaleFactor, primary }`，渲染层只拿可序列化数据。
- 通知：`new Notification({ title, body }).show()`；Windows 上依赖 AppUserModelID，模板已有 `setAppUserModelId('com.electron')`，阶段 8 与 `electron-builder.yml` 的 `appId` 对齐；开发环境通知可能显示为 Electron。
- 剪贴板：`clipboard.readText()` / `clipboard.writeText(text)` 在主进程（或 preload）调用，渲染层通过 `api.desktop` 访问。
- “在文件夹中显示”：`shell.showItemInFolder(path)`，路径应来自本应用对话框选择或文件列表，不接受任意字符串；`shell.trashItem(path)` 可在阶段 7 作为安全删除方案。
- 可选“关闭到托盘”：主窗口监听 `close`，未真正退出时 `preventDefault()` + `hide()`；`before-quit` 时设置 `isQuitting = true`，否则托盘应用一关窗口就退出、托盘也没有意义。注意隐藏窗口不会触发 `window-all-closed`。

**Electron 知识点**

- `dialog.showOpenDialog/showSaveDialog` 的 `properties`、`filters` 与返回结构 `{ canceled, filePaths }`。
- `shell.openExternal` 只允许 http/https（参数校验）；不要暴露任意外部命令执行。
- `Notification`、`Tray`、`nativeImage`、`globalShortcut`、`screen` 都是主进程模块，渲染层无法直接使用。
- 托盘对象必须用模块级变量持有，否则局部变量被回收后图标会消失。
- `globalShortcut` 在应用退出时要注销；快捷键被其他程序占用时 `register` 返回 `false`。
- Windows 通知与 AppUserModelID 的关系（模板与打包配置的 `appId` 不一致时排查方向）。

**验证方式**

- DesktopPage 每个按钮都有可见结果：选择目录返回路径、保存对话框返回路径、复制到剪贴板后在别处可粘贴、通知弹出（若系统专注助手屏蔽需临时关闭）、显示器列表数量正确、外链用系统浏览器打开。
- 托盘图标存在，右键菜单可显示主窗口/打开设置/退出；双击托盘显示主窗口。
- 全局快捷键在应用失焦时也能唤起主窗口；完全退出后快捷键不再响应。
- 在 DevTools 调用 `window.api.desktop.openExternal('file:///C:/Windows')` 被拒绝（协议校验生效）。
- `pnpm typecheck && pnpm lint`。

**预期效果**

- 应用具备典型桌面软件特征；渲染层仍然无法直接访问 Node 或 Electron 模块，所有系统能力都有明确白名单。

---

### 阶段 7：本地数据、配置与文件管理（里程碑：本地文件管理工具）

**实现目标**

- 完成 `electron-learning-roadmap.md` 中的实战项目 MVP：选择本地文件夹、遍历目录、文件搜索、文本预览、配置持久化、窗口尺寸记忆、日志。
- 掌握 `app.getPath()`、异步文件 API、原子写入与路径越界防护；SQLite 作为可选升级。

**新增 / 修改文件**

- 新增 `src/shared/models.ts`：`AppConfig`、`FileNode`、`FileSearchResult`、`DisplayInfo` 等类型。
- 新增 `src/main/services/config.ts`：`userData/config.json` 读写、默认值、合并、原子写。
- 新增 `src/main/services/logger.ts`：简单追加日志（带时间戳、级别）。
- 新增 `src/main/ipc/config.ts`、`src/main/ipc/files.ts`。
- 修改 `src/main/ipc/index.ts`：注册上述 IPC。
- 修改 `src/main/index.ts`：`whenReady` 中先 `initConfig()`，再创建主窗口。
- 修改 `src/main/windows/mainWindow.ts`：创建时读取保存的窗口 bounds；`close` 时异步保存；校验 bounds 是否仍在可见显示器范围内。
- 修改 `src/shared/ipc.ts`、`src/preload/index.ts`：`api.config`、`api.files` 命名空间。
- 新增 `src/renderer/src/pages/FilesPage.tsx`；修改 `SettingsPage.tsx`（配置表单）、`AppNav.tsx`、`App.tsx`。
- 可选：新增 `src/main/services/db.ts` + `better-sqlite3` 存搜索历史（见下方注意事项）。

**关键实现**

```ts
// src/main/services/config.ts 要点
const configPath = (): string => join(app.getPath('userData'), 'config.json')
const defaultConfig: AppConfig = {
  configVersion: 1,
  theme: 'system',
  lastRoot: null,
  scanDepth: 6,
  windowBounds: { width: 1000, height: 720 }
}

// 原子写：先写临时文件，再 rename 覆盖
async function saveConfig(next: AppConfig): Promise<void> {
  const file = configPath()
  const tmp = `${file}.tmp`
  await writeFile(tmp, JSON.stringify(next, null, 2), 'utf8')
  await rename(tmp, file)
}
```

- 读取时 `try/catch` JSON 解析，并校验字段类型；配置损坏时回退默认值，不让应用启动失败。
- 保存用串行队列（如模块级 `let chain = Promise.resolve()`）避免并发写 `.tmp` 互相覆盖。
- 文件 IPC 必须维护“当前允许根目录”：`files:select-root` 通过对话框选择后，用 `realpath` 规范化并保存；之后 `list/search/read-text` 收到的相对路径必须做前缀校验：

```ts
const root = currentRoot
if (!root) throw new Error('no root selected')
const target = await realpath(join(root, relativePath))
const rel = relative(root, target)
if (rel.startsWith('..') || isAbsolute(rel)) throw new Error('path is outside root')
```

- `files:list`：`readdir(target, { withFileTypes: true })`，目录在前、文件在后，跳过符号链接或单独处理，限制单层数量与递归深度；返回 `FileNode[]`。
- `files:search`：按名称大小写不敏感匹配，限制结果数与深度，避免一次性扫描整个磁盘；遍历是异步的，但大目录仍可能占用主进程事件循环，先用深度/数量上限控制，后续可再学 `worker_threads`。
- `files:read-text`：限制文件大小（如 1 MB）、检测二进制（含 `\0` 字节则拒绝），用 `utf8` 读取返回预览。
- 文件写操作先不做；若要加删除，优先 `shell.trashItem(target)` 进回收站，并在渲染层二次确认。
- 窗口 bounds 保存：`mainWindow.on('close', () => { const bounds = mainWindow?.getBounds(); if (bounds) void updateConfig({ windowBounds: bounds }) })`；创建时用 `screen.getAllDisplays()` 判断保存的矩形是否与某个显示器相交，不相交则用默认值。
- 日志：`join(app.getPath('userData'), 'logs', 'main.log')`，启动时 `mkdir(..., { recursive: true })`，`appendFile` 写入；可加简单大小轮转（超过 1 MB 重命名为 `.old`）。

**可选：SQLite 搜索历史**

- 依赖 `better-sqlite3`（原生模块），放在主进程：`userData/app.db`，建表 `search_history(id, keyword, root, created_at)`。
- 安装后执行 `pnpm exec electron-builder install-app-deps`（`pnpm install` 的 `postinstall` 也会执行）以针对 Electron ABI 重建；`electron-builder.yml` 目前 `npmRebuild: false`，打包前确认原生 `.node` 已正确重建并能被解包；必要时调整 `npmRebuild` 与 `asarUnpack`。
- 先让 JSON 配置与文件读取稳定，再加 SQLite，避免一次引入两类问题。

**Electron 知识点**

- `app.getPath('userData')`（Windows 通常为 `%APPDATA%\electron-journey`）、`app.getPath('logs')`、`app.getPath('documents')` 等；开发与打包后路径一致，但应用名需与 `package.json` / `productName` 对齐。
- 主进程里的 `fs/promises` 不会阻塞渲染层，但大循环仍会阻塞主进程事件循环，需限流或分片。
- `path.resolve/join/relative/isAbsolute` 与 `realpath` 在路径穿越、符号链接场景中的作用。
- JSON 配置：默认值、版本号、容错读取、原子写。
- 配置与窗口 bounds 结合：持久化窗口状态是桌面应用的常见需求。
- 原生模块 ABI 与重建（为阶段 9 做铺垫）。

**验证方式**

- FilesPage：选择目录 → 列出第一层 → 进入子目录 → 搜索关键字 → 点击文本文件出现预览；非文本/超大文件给出提示而不是崩溃。
- DevTools 尝试 `window.api.files.list('C:/Windows')` 或 `'../../'`，被“超出根目录”拒绝。
- SettingsPage：修改主题/扫描深度并保存；完全退出再 `pnpm dev`，值仍在；手动把 `config.json` 改成非法 JSON，启动不崩溃且回退默认值。
- 调整窗口大小并关闭，重新打开后尺寸恢复（显示器拔掉场景可临时改配置验证回退）。
- 查看 `%APPDATA%\electron-journey\logs\main.log` 有启动日志。
- 大目录（如 `C:\Windows\System32`）下操作时界面仍可交互，搜索受结果数上限约束。
- `pnpm typecheck && pnpm lint`。

**预期效果**

- 一个可离线使用的本地文件管理工具 MVP；配置、日志、文件权限边界都落在主进程，渲染层只负责展示与交互。

---

### 阶段 8：打包、发布与自动更新

**实现目标**

- 生成可分发安装包，理解开发态与打包态的差异，验证 preload/sandbox/图标/托盘/配置路径在打包后都正常。
- 走通 `electron-updater` 的打包态保护与更新事件流程；真实自动更新需自备 HTTPS 更新服务与签名，不在本地伪造成功。

**新增 / 修改文件**

- 修改 `electron-builder.yml`：`appId`、`productName`、图标、NSIS 选项、发布地址；与主进程 `electronApp.setAppUserModelId(...)` 统一。
- 新增 `build/` 目录：`icon.ico`（Windows，建议 256×256）、按需 `icon.icns` / `icon.png`。
- 新增 `src/main/updater.ts`：仅打包态初始化 `autoUpdater`，记录 `checking-for-update`、`update-available`、`update-not-available`、`download-progress`、`update-downloaded`、`error` 日志。
- 新增 `src/main/ipc/updater.ts`（或并入 `system.ts`）：`updater:check`、`updater:status`；在 `SettingsPage` 增加“检查更新”和状态显示（仅打包态可用）。
- 修改 `dev-app-update.yml`：与真实更新源一致，或保留占位并在没有服务时禁用。
- 可选：修改 `package.json` 的 `description`、`author`、版本号。

**配置要点**

```yaml
# electron-builder.yml 关键片段（示例）
appId: com.felix.electronjourney
productName: electron-journey
directories:
  buildResources: build
win:
  executableName: electron-journey
  icon: build/icon.ico
nsis:
  oneClick: false
  allowToChangeInstallationDirectory: true
  artifactName: ${name}-${version}-setup.${ext}
```

- 将 `main` 中的 `electronApp.setAppUserModelId('com.felix.electronjourney')` 与 `appId` 对齐（Windows 通知/任务栏分组依赖它）。
- `publish` 当前是 `provider: generic` + `url: https://example.com/auto-updates` 占位；未部署更新服务前，不要让打包应用自动请求该地址。真实更新源需要能访问安装包与 `latest.yml`（以及 blockmap），建议 HTTPS；Windows 正式分发还应考虑代码签名。
- `asarUnpack: resources/**` 保留；若阶段 7 引入了 SQLite 等原生 `.node`，确认其被正确解包并已按 Electron ABI 重建。
- 自写 `updater.ts` 的入口条件：

```ts
export function initUpdater(): void {
  if (!app.isPackaged) return
  // autoUpdater.autoDownload = false
  // 绑定事件日志 + ipcMain.handle(IPC.updater.check, ...)
}
```

**Electron 知识点**

- `electron-vite build` 产物在 `out/`；electron-builder 负责 asar 打包、资源拷贝、安装器生成，产物在 `dist/`。
- `app.isPackaged`：区分开发与安装后运行；更新、单实例、日志路径等逻辑要基于它判断。
- asar 内文件只读；需要读写的文件放到 `app.getPath('userData')`。
- `process.resourcesPath`、`app.getAppPath()` 在开发与打包后的差异（阶段 9 调 sidecar 会用到）。
- NSIS 安装器配置；`buildResources` 目录默认 `build/`。
- `electron-updater` 需要发布配置生成 `latest.yml`，且更新包与签名/发布源一致；开发环境未打包时不会也不能正常更新。
- 生产环境快捷键行为：模板通过 `optimizer.watchWindowShortcuts` 在开发时用 F12 开关 DevTools，并在生产忽略刷新快捷键；打包后实测确认。

**验证方式**

1. `pnpm typecheck && pnpm lint && pnpm build`。
2. `pnpm build:unpack`，运行 `dist/win-unpacked/electron-journey.exe`：
   - 页面正常、`window.api` 可用、无白屏、无 preload 加载失败报错（控制台检查）。
   - 托盘图标、通知、外链、文件选择、配置读写、窗口尺寸恢复全部可用。
   - 配置与日志位于 `%APPDATA%\electron-journey\`，而不是安装目录。
3. `pnpm build:win` 生成 `dist/electron-journey-1.0.0-setup.exe`（名称随 `name`/`version` 变化）；安装、启动、卸载各验证一次。
4. 单实例：安装版启动两次，第二次聚焦已有窗口。
5. 自动更新：未部署更新服务时，确认界面明确提示“未配置更新源”或按钮禁用，日志无无限重试；部署真实源后再验证检查、下载、安装流程。

**预期效果**

- 能交付一个 Windows 安装包，并清楚知道哪些问题只在打包后出现（preload 路径、图标资源、原生模块、权限与签名）。

---

### 阶段 9（可选）：原生能力与 C#/.NET Sidecar

> 按需选择，不影响前面阶段的价值。结合你正在学 C#、方向是工业软件/上位机，推荐先做 **B 路线**：Electron 负责界面，C# 程序负责设备通信/采集，两者通过本地进程协议通信。

**A. Node-API / C++ Addon**

- 新增 `native/`：`binding.gyp`、`src/addon.cc`、`package.json` 脚本；使用 `node-addon-api`。
- 修改 `electron-builder.yml`：`asarUnpack` 包含 `.node`，必要时 `npmRebuild: true`；构建前用 `electron-builder install-app-deps` 或 `@electron/rebuild` 对齐 Electron ABI。
- 验证：主进程调用 addon；打包后（`build:unpack`）在安装目录外运行正常；报错时区分 Node ABI 与 Electron ABI。

**B. C#/.NET Sidecar（推荐）**

- 新增 `sidecar/`：一个 .NET 控制台程序，使用 stdin/stdout 的 JSON Lines 协议（每行一个 JSON）：`{"id":"1","method":"ping","params":{}}` → `{"id":"1","result":{...}}`，或推送 `{"event":"device-data","payload":{...}}`。
- 新增 `src/main/services/sidecar.ts`：`child_process.spawn` 启动，按行解析、按 `id` 关联请求 Promise、处理超时与进程退出；`app.on('before-quit')` 时先关闭 stdin 再 `kill`，确保无残留进程；崩溃后可重试重启。
- 新增 `src/main/ipc/device.ts` 与 preload `api.device`（`ping`、`startCollect`、`onDeviceData`），渲染层 `DevicePage.tsx` 只展示数据。
- 修改 `electron-builder.yml`：

```yaml
extraResources:
  - from: sidecar/publish
    to: sidecar
```

- 主进程解析可执行文件路径时区分 `app.isPackaged`：`join(process.resourcesPath, 'sidecar', 'Sidecar.exe')` 与开发目录构建产物。
- 验证：页面发送 ping 收到 pong；采集事件持续推送到渲染层；退出应用后任务管理器无残留 Sidecar 进程；打包后同样可用。
- 预期效果：掌握“Electron UI + 本地服务/设备进程”的常见上位机架构，后续接串口、PLC、Modbus 等协议只需扩展 sidecar 协议。

---

## 3. 关键决策与避坑清单

1. **不开启 `nodeIntegration`**：渲染层永远通过 `window.api` 访问系统能力；`contextIsolation: true`、`sandbox: true` 保持开启。
2. **不暴露 `ipcRenderer`、`fs`、`child_process` 等通用能力**；preload 只暴露命名空间下的具体业务方法。
3. **主进程是信任边界**：所有 IPC 参数在主进程校验；窗口控制类 IPC 使用 `BrowserWindow.fromWebContents(event.sender)`；文件访问限制在用户通过对话框选定的根目录内；外链只允许 `http/https`。
4. **不要一次性把目录全建好**：每阶段只新增该阶段用到的 2–4 个文件，先跑通再重构。
5. **`src/shared` 保持平台无关**：只放常量与 TypeScript 类型，不要引入 `electron`、`node:fs` 或 DOM API；新增后记得两个 tsconfig 的 `include` 都加上。
6. **每阶段手动验证再提交**：commit 使用 Conventional Commits，如 `refactor(main): extract main window module`、`feat(ipc): add typed task progress channel`；每阶段完成打语义化 tag，如 `stage-1-main-window`、`stage-2-preload-ipc`、`stage-3-ipc-task`，出错可直接回退。
7. **先验证再引入依赖**：React 路由、UI 组件库、SQLite 都不是前期必需；`electron-updater`、`better-sqlite3` 等放到对应阶段再加，避免同时排查多个变量。
8. **控制学习节奏**：阶段 0–8 预计 20–30 小时，按每天 1–2 小时约 2–4 周；阶段 9 按需延长。每个阶段完成后，用“新增一个功能要改哪几个文件”来检验自己是否真的掌握：`shared/ipc.ts` → 主进程 handler → preload 暴露 → 页面调用 → 验证。
