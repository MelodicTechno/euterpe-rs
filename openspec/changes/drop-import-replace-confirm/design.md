# Design

## Context

- `App.tsx` 的导入路径是 `handlePick / useFileDrop → requestImport(paths)`：`requestImport` 在 `hasUnsavedChanges(state)` 为真时 `setPendingPaths(paths)` 并渲染 `ConfirmDialog`，否则直接 `applyImport(paths)`。
- `applyImport` 已经实现了正确的替换语义（`session/loadAudio` 清空时间、`session/loadLyrics` 保留音轨），不需要改动。
- 模态组件（`ConfirmDialog`、`InfoDialog`、`ExitDialog`）都是 `fixed inset-0 z-40` + 半透明遮罩；同一层级时**后渲染者在上**，先渲染的对话框会完全无法点击。
- 退出确认与替换确认曾同时存在，因此出现「点 X 没反应」的现象：退出确认被替换确认盖住。

## Goals / Non-Goals

**Goals:**

- 导入音频后再导入歌词不产生任何中间确认，一次操作即生效。
- 任何情况下退出确认都可点击、可取消、可真正关闭窗口。

**Non-Goals:**

- 不做导入的撤销（不引入「撤销导入」的能力）。
- 不做导入前的自动保存。
- 不改动替换语义本身（清空时间、回到第一行）。

## Decisions

### 1. 删除 `pendingPaths` 与其确认分支，而不是保留但默认不弹

直接移除 `requestImport` 里的未保存判断、`pendingPaths` 状态与相关 `ConfirmDialog`，`handlePick` 与拖拽都直接调用 `applyImport`。

- **理由**：保留死代码会让「导入到底会不会问」变得难以判断；规范里这条要求已删除，代码不应留半套实现。
- **替代方案**：加一个设置项控制是否确认。为一个已被判定为多余的提示增加配置面，否决。
- **取舍**：误导入无法取消，只能重新导入。已写入 proposal 的 BREAKING 说明与 README。

### 2. 退出确认提到 `z-50` 并最后渲染

`ExitDialog` 的容器改为 `z-50`，并在 `App` 的 JSX 中把它放到所有其它模态之后。

- **理由**：退出是最高优先级、必须可响应的模态；层级与顺序双重保证它不会被任何其它对话框盖住。
- **替代方案**：统一抽一个模态栈管理层级。当前只有三个模态，收益不抵成本，否决。
- **取舍**：`Toast` 也是 `z-50`，但它位于底部且 `pointer-events` 不遮挡，冲突无实际影响。

### 3. 未保存提醒只保留退出时的三选确认

导入不再提示，保存/导出也不提示；唯一提醒是退出确认 + 标题栏 `*`。

- **理由**：提醒应当出现在真正会造成不可逆损失的时刻（关闭应用），而不是每次补素材时。
- **取舍**：用户在同一会话内反复替换素材时看不到任何警告，需依赖标题栏的 `*` 与自己的判断。

## Risks / Trade-offs

- **误导入无法撤销** → 已在 README 与 proposal 中明确；用户可通过重新导入原文件恢复（打点结果会丢失，这是既有替换语义）。
- **删除 `ConfirmDialog` 的替换用法后组件可能变成未使用** → `ConfirmDialog` 仍被 `App.tsx` 之外的测试引用；若最终无人使用，实现阶段一并清理或保留给未来确认场景，需在任务里明确。
- **层级提升后 `ExitDialog` 可能盖住错误提示 Toast** → Toast 在底部、宽度受限，且退出成功后窗口即关闭，影响可忽略。
- **`Escape` 同时被多个模态监听** → 删除替换确认后，只剩退出确认与信息对话框可能共存；两者同时关闭属可接受行为。

## Migration Plan

- 无数据迁移，纯行为调整。
- 回滚：恢复 `requestImport` 的未保存分支与 `pendingPaths` 状态即可；规范需同步回滚。

## Open Questions

- `ConfirmDialog` 在移除替换用法后是否还有调用方：实现阶段确认，若已无调用方则在任务中决定「保留供未来使用」或删除。
