# Proposal

## Why

导入流程现在有两条互相打架的保护。先导入音频（会话变成「有内容」），再导入歌词时，应用因为「存在未保存修改」弹出「替换当前内容？」——但用户的操作意图就是「补上歌词」，这个提示既多余又打断流程。更糟的是它与新加的退出确认叠在一起：两个模态都是 `fixed inset-0 z-40`，替换提示渲染在后、盖住了退出确认，表现为**点关闭按钮后窗口没反应、关也关不掉**。

## What Changes

- **删除导入前的替换确认**：`requestImport` 不再检查未保存修改、不再弹「替换当前内容？」。导入新音频或新歌词立即执行替换。
- 保留「替换当前会话内容」的既有语义（替换音频清空时间并回到开头；替换歌词保留音轨、清空时间、回到第一行）。
- 未保存修改的唯一提醒收敛到**退出时**的三选确认（`guard-unsaved-on-exit` 变更提供），导入路径不再就未保存状态询问。
- 顺带加固：退出确认对话框渲染在所有其它模态之后并用更高层级，避免任何模态叠压导致窗口无法关闭。
- **BREAKING**（行为层面）：不再提供「取消导入」的撤销机会；用户若误导入需要重新导入原文件。

## Capabilities

### New Capabilities

（无）

### Modified Capabilities

- `media-import`: 删除「替换前确认未保存的修改」这条要求，其两个场景随之作废；「替换当前会话内容」要求保持不变。

## Impact

- `src/App.tsx`：移除 `pendingPaths` 状态、`requestImport` 的确认分支与 `ConfirmDialog` 的替换用法；`handlePick` 直接调用 `applyImport`。
- `src/components/ExitDialog.tsx`：层级提升到 `z-50`；`App.tsx` 中把 `ExitDialog` 渲染在其它模态之后。
- `src/App.test.tsx`：删除「脏会话替换被取消」相关用例，改为断言「导入立即生效、不再弹出替换确认」。
- `src/lib/import.ts` 与 `media-import` 的其它要求不受影响。
- 不改变 `.eusrt` 格式、不新增依赖、不新增权限。
