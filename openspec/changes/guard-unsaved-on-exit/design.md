# Design

## Context

- `src/App.tsx` 的 `onExit` 目前就是 `void getCurrentWindow().close()`，`File > Exit` 与「用户点 X」在 Tauri 里都会走窗口的关闭流程，因此**一处拦截即可覆盖两条路径**——这是本设计的关键前提。
- `saveProject(forceDialog)` 现有实现：无会话内容直接返回；`forceDialog || !projectPath` 时弹保存对话框；用户取消返回；写入失败 `notify('error')` 后返回。它**不返回成功与否**，调用方无法判断能否继续。
- `hasUnsavedChanges(state)` 已经存在（`src/state/selectors.ts`），窗口标题的 `*` 就由它驱动，可直接复用作为拦截条件。
- 提示组件只有 `Toast`（error/warning）与 `ConfirmDialog`（确认/取消两个动作）；`app-shell` 规范禁止成功类通知，模态确认不受此限制。
- `src-tauri/capabilities/default.json` 目前授权 `core:default`、`core:window:allow-set-title`、`core:window:allow-close`、`dialog:default`。

## Goals / Non-Goals

**Goals:**

- 关窗口、Alt+F4、`File > Exit` 三条路径行为一致。
- 「保存并退出」只有在保存真正成功后才关窗，失败与取消都不能丢数据。
- 不新增 Rust 代码、不改 `.eusrt` 格式。

**Non-Goals:**

- 不做退出时的自动备份 / 崩溃恢复 / 临时文件。
- 不处理 macOS 的 Cmd+Q 等本平台之外的退出语义。
- 不引入「退出前二次确认」（已有三选确认，够了）。

## Decisions

### 1. 用 `onCloseRequested` 单点拦截，而不是分别改两条路径

在 `useExitGuard` 里订阅 `getCurrentWindow().onCloseRequested(event => ...)`。有未保存修改时 `event.preventDefault()` 并让界面弹出确认；没有修改时什么都不做，让关闭继续。

- **理由**：`File > Exit` 已经是 `close()`，与点 X 走同一条请求，天然统一；以后新增退出入口也不用再改。
- **替代方案**：分别给菜单项加确认、再给窗口加监听。两处逻辑重复，且容易漏掉 Alt+F4。否决。
- **取舍**：`preventDefault()` 之后必须由我们自己真正关闭窗口，否则窗口会「卡住」（见决策 2）。

### 2. 用「放行标记 + 再次 close()」完成关闭

用户选择「直接退出」或保存成功后，置 `allowCloseRef.current = true`，再调用一次 `getCurrentWindow().close()`；守卫看到标记即不拦截。

- **理由**：不需要 `core:window:allow-destroy` 这类更强权限，也不会绕过窗口的正常关闭事件。
- **替代方案**：`getCurrentWindow().destroy()`。需要新增权限，且跳过关闭事件，语义更粗暴。否决。
- **替代方案**：在守卫里直接 `process.exit` 类似的强制退出。桌面应用不适合，否决。

### 3. 三选确认新建组件，不改 `ConfirmDialog`

新增 `ExitDialog`（标题 + 说明 + 三个按钮：保存并退出 / 直接退出 / 取消），复用现有对话框的样式类与 Esc 处理，但动作语义与 `ConfirmDialog` 不同。

- **理由**：`ConfirmDialog` 的 API 是「确认/取消」二选一，硬塞第三个动作会让现有五处调用点都要传可选参数，读起来更糟。
- **替代方案**：给 `ConfirmDialog` 加 `secondaryAction`。会让「替换会话」这类简单确认也带着未使用的第三个按钮，否决。
- **取舍**：两个对话框样式有重复（约 20 行 className），可接受；若后续第三种模态出现再抽公共外壳。

### 4. `saveProject` 改为返回布尔值

`saveProject(forceDialog): Promise<boolean>`：`true` 表示已写入成功；`false` 表示无内容、用户取消或写入失败。所有现有调用点忽略返回值即可，只有退出流程使用它。

- **理由**：最小改动地让调用方知道结果，避免用额外的状态位或异常传播。
- **替代方案**：让 `saveProject` 抛异常表示失败。会破坏现有 `notify` 内部的错误处理风格，否决。

### 5. Esc / 点击遮罩不视为「保存并退出」

退出确认里 Esc 与「取消」等价，绝不触发保存或关闭。

- **理由**：退出是破坏性动作，键盘误触必须落到最安全的分支。

## Risks / Trade-offs

- **`onCloseRequested` 的权限覆盖不足会静默失效** → 实现时先在真机验证事件回调被触达（临时日志），必要时补 `core:event:allow-listen` 之类的权限声明；单测只能覆盖逻辑，覆盖不到真实事件。
- **保存是异步的，期间用户可能再次点 X** → 守卫用 `pendingRef` 标记「确认框已打开」，重复请求不再弹第二个对话框。
- **保存成功但 `project/saved` dispatch 尚未落到标题** → 关闭前不依赖标题状态，只用 `saveProject` 的返回值判断。
- **会话为「未命名」时保存并退出会弹 Save As** → 属预期行为；用户在对话框里取消则窗口不关，符合规范。
- **关闭流程中若 `notify` 触发 Toast 而窗口随即关闭** → 用户看不到；保存失败时我们不关闭窗口，所以提示可见。

## Migration Plan

- 无数据格式变更，旧工程照常打开。
- 权限若需补充，只改 `src-tauri/capabilities/default.json`，属于声明式改动，可随时回退。
- 回滚：移除 `useExitGuard` 订阅、删除 `ExitDialog`、`saveProject` 返回值可保留（无害）。

## Open Questions

- 无。`onCloseRequested` 在当前 Tauri 版本与已有权限下是否可用，是实现阶段一次真机验证即可确认的问题，不影响规范与任务拆分。
