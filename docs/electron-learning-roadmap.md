# Electron 学习路线

结合已有的 Vue、React、TypeScript 和 Node.js 前端开发经验，学习 Electron
不需要从零开始。建议采用 **TypeScript + Electron + Vue 3（或
React）**，重点掌握主进程、渲染进程、进程通信、系统 API 和打包发布。

## 一、理解 Electron 架构

Electron 将 Chromium 和 Node.js 结合起来，使 Web 技术能够开发
Windows、macOS 和 Linux 桌面应用。

  ----------------------------------------------------------------------------------
  模块                    作用                               常用技术
  ----------------------- ---------------------------------- -----------------------
  Main 主进程             管理窗口、应用生命周期、系统功能   Node.js、Electron API

  Renderer 渲染进程       展示桌面应用界面                   Vue / React

  Preload 预加载脚本      安全地向前端暴露有限的系统能力     Node.js、Electron API
  ----------------------------------------------------------------------------------

核心原则：Renderer 不应随意直接访问 Node.js 能力，通常通过 Preload
暴露受控 API，再通过 IPC 与 Main 通信。

## 二、分阶段学习路线

### 阶段 1：Electron 基础与项目搭建

学习内容：

-   Electron 安装与项目结构
-   创建窗口 `BrowserWindow`
-   加载本地 HTML 或 Vite 开发服务器
-   应用生命周期 `app`
-   窗口管理

阶段目标：创建一个可以独立运行的桌面窗口。

### 阶段 2：Main、Renderer、Preload 与 IPC

学习内容：

-   主进程和渲染进程的区别
-   Preload 的作用
-   `contextBridge`
-   `ipcMain`、`ipcRenderer`
-   `invoke`、`handle`

阶段目标：让 Vue 页面能够安全调用系统功能。

这是 Electron 最重要的知识点之一。

**Main 主进程：**

``` ts
// main/index.ts
import { ipcMain } from 'electron'
import os from 'node:os'

ipcMain.handle('system:get-username', () => {
  return os.userInfo().username
})
```

**Preload 预加载脚本：**

``` ts
// preload/index.ts
import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('systemAPI', {
  getUsername: () =>
    ipcRenderer.invoke('system:get-username')
})
```

**Renderer 渲染进程：**

``` ts
// Vue 组件
const username = await window.systemAPI.getUsername()
console.log(username)
```

数据流：

``` text
Vue Renderer
    ↓ 调用暴露的 API
Preload（contextBridge）
    ↓ ipcRenderer.invoke
Main（ipcMain.handle）
    ↓
Node.js / Windows API
    ↓
返回执行结果
```

建议至少理解以下安全配置：

``` ts
webPreferences: {
  preload: preloadPath,
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true
}
```

不要为了方便直接开启 `nodeIntegration`，也不要把完整的 `ipcRenderer`
暴露给网页。应只暴露具体、受控的业务方法，并在主进程校验 IPC 参数。

### 阶段 3：桌面系统 API

重点学习：

  API                用途
  ------------------ --------------------
  `BrowserWindow`    窗口管理
  `dialog`           文件选择框、消息框
  `shell`            打开文件、网址
  `clipboard`        剪贴板
  `Notification`     系统通知
  `Tray`             系统托盘
  `globalShortcut`   全局快捷键
  `Menu`             菜单管理
  `screen`           屏幕信息

阶段目标：开发具有桌面应用特征的功能。

### 阶段 4：本地数据与文件管理

学习内容：

-   Node.js 文件系统 `fs`
-   `path`
-   应用数据目录 `app.getPath()`
-   SQLite
-   本地配置持久化
-   日志管理

阶段目标：实现不依赖服务器的桌面应用。

### 阶段 5：打包与自动更新

学习内容：

-   electron-vite
-   electron-builder 或 Electron Forge
-   Windows 安装包
-   macOS / Linux 构建
-   代码签名
-   自动更新
-   原生模块重建

阶段目标：生成可以分发给其他用户安装的程序。

### 阶段 6：进阶------原生模块与系统集成

学习内容：

-   Node-API
-   C++ Addon
-   node-gyp
-   CMake
-   Windows API
-   原生模块跨平台编译

阶段目标：实现 Electron 本身不具备的底层功能。

## 三、推荐技术栈

  层次            技术
  --------------- ------------------
  桌面框架        Electron
  前端            Vue 3
  语言            TypeScript
  构建工具        Vite
  Electron 集成   electron-vite
  UI              Element Plus
  数据库          SQLite
  ORM             Drizzle ORM
  打包            electron-builder

项目目录可以参考：

``` text
my-desktop-app/
├── src/
│   ├── main/
│   │   ├── index.ts
│   │   ├── ipc/
│   │   └── services/
│   ├── preload/
│   │   └── index.ts
│   └── renderer/
│       ├── src/
│       │   ├── components/
│       │   ├── views/
│       │   └── stores/
│       └── index.html
├── resources/
├── electron.vite.config.ts
└── package.json
```

## 四、推荐学习资料

1.  **Electron 官方文档**：<https://www.electronjs.org/docs/latest/>
    -   重点阅读 Tutorials、Process Model、IPC、Security。
2.  **electron-vite**：<https://electron-vite.org/>
    -   学习使用 Vite 开发 Electron 应用。
3.  **electron-builder**：<https://www.electron.build/>
    -   学习安装包生成、资源配置和自动更新。

## 五、实战项目：本地文件管理工具

建议通过一个小型桌面工具巩固知识。

技术栈：Vue 3 + Electron + TypeScript + SQLite。

功能清单：

-   [ ] 选择本地文件夹
-   [ ] 遍历文件和目录
-   [ ] 文件搜索
-   [ ] 文件复制、移动、删除
-   [ ] SQLite 保存搜索历史
-   [ ] 系统托盘
-   [ ] 全局快捷键
-   [ ] 打包为 Windows 安装程序

## 六、学习建议

建议先用 1～2 周掌握 Electron 基础和
IPC，再完成一个完整的桌面应用，最后研究原生模块和打包。

需要区分两类开发：

-   **Electron 应用开发**：主要涉及 TypeScript、Node.js、Chromium
    和进程通信。
-   **Electron 原生模块开发**：可能涉及 C++、MSVC、CMake、Node-API 等。

大多数 Electron 应用不需要自己编写 C++。即使打包时遇到 C++
编译错误，也不意味着必须先系统学习 C++ 才能学习 Electron。
