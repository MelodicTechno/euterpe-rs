# Tasks

## 1. 快照式历史模型（`src/state/types.ts`、`src/state/sessionReducer.ts`）

- [ ] 1.1 新增 `SessionSnapshot`、`HistoryEntry` 与 `UNDO_LIMIT = 100`，把 `SessionState.history` 换成 `undoStack` / `redoStack`；`npx tsc --noEmit` 通过
- [ ] 1.2 实现 `withHistory` 包装：几何状态（`lines` / `currentLineId` / `projectPath` / `audio`）变化时压入旧快照、清空 `redoStack`、超限丢最旧；`session/setDuration` 不入栈。单测断言「打点一次 → 栈 +1」「重复设同样时长 → 栈不变」
- [ ] 1.3 实现 `timing/undo` 与 `timing/redo`，恢复快照并把当前状态压入对侧栈，返回该条的 `seekToMs`；单测覆盖撤销后可重做、重做后可再撤销
- [ ] 1.4 时间编辑压栈时计算 `seekToMs`（受影响行的 `startMs`；清空取清空前的值），单测断言打点、微调、清空三种 action 的目标时间
- [ ] 1.5 会话级 action（`session/loadAudio` / `loadLyrics` / `loadProject`）入栈且 `seekToMs` 为 `null`，单测断言撤销后恢复原歌词、时间、`currentLineId` 与 `projectPath`
- [ ] 1.6 覆盖 `revision` / `savedRevision`：撤销回到已保存状态时 `hasUnsavedChanges` 为假，再撤销一步为真；单测断言 `selectors.hasUnsavedChanges` 的结果
- [ ] 1.7 单测断言快照不被后续修改污染（撤销后改当前状态，不影响栈内旧快照），并覆盖 100 次上限（第 101 次后最旧条目被丢弃）

## 2. 快捷键（`src/hooks/useKeyboardShortcuts.ts`）

- [ ] 2.1 新增 `onRedo`，Ctrl+Z 触发撤销、Ctrl+Y 与 Ctrl+Shift+Z 触发重做；单测断言三种组合各自调用对应回调
- [ ] 2.2 保证输入框内 Ctrl+Z / Ctrl+Y 不触发应用级撤销（`isEditableTarget` 判断在 Ctrl 分支之前生效），单测断言在 `input` 上派发这两个键时回调未被调用

## 3. 接入 App 与帮助界面（`src/App.tsx`）

- [ ] 3.1 `handleUndo` 改为读取 `timing/undo` 返回的 `seekToMs` 决定是否 `player.seek`（`O` 与之前手感一致），新增 `handleRedo`；组件测试断言 O 会 seek、Ctrl+Z 不 seek、Ctrl+Y 恢复内容
- [ ] 3.2 更新 Settings > Keyboard Shortcuts 帮助：加入 Ctrl+Z / Ctrl+Y，并说明 O 会跳转而它们不会；`App.test.tsx` 断言帮助内容含这四个条目
- [ ] 3.3 验证导入替换后撤销：`App.test.tsx` 断言导入新文件 → Ctrl+Z → 原歌词与时间、工程路径、窗口标题都恢复

## 4. 文档

- [ ] 4.1 更新 `README.md`：快捷键表增加 Ctrl+Z / Ctrl+Y，`O` 的说明改为「撤销并跳到该行」，「使用流程」补一条撤销/重做；人工核对文档已含这三处

## 5. 集成校验

- [ ] 5.1 `npm test` 全绿（含改写后的历史相关用例）
- [ ] 5.2 `npm run build` 通过
- [ ] 5.3 `cargo test --manifest-path src-tauri/Cargo.toml` 通过（Rust 侧无改动）
- [ ] 5.4 手工冒烟：打 5 行 → Ctrl+Z 撤回 3 次 → Ctrl+Y 重做 2 次 → 按 O 确认会跳到该行开始；导入另一个文件 → Ctrl+Z 确认原会话完整恢复；撤销到保存点后确认标题 `*` 消失
- [ ] 5.5 手工冒烟：撤销后重放音频，确认撤销回到的会话播放正常（Blob 重建无异常）

## Workflow follow-up

- 实现完成并通过上述校验后，运行 `/opsx-archive` 归档本变更并同步主规范。
