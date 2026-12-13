# Proposal

## Why

现在只有 `O` 一个回退键，而且它身兼两职：撤销最近一次修改**并且**把播放位置跳到那一行。它的定位是「打点时的快速回退」，不适合当通用撤销——想反悔一次 `R` 清空、或者在撤销后再撤销回去，都没有键可用。更麻烦的是会话级替换：导入新文件、打开另一个工程都会清空历史，一旦点错就再也回不到之前的打点成果。

## What Changes

- 新增 **Ctrl+Z 撤销** 与 **Ctrl+Y 重做**（同时接受 Ctrl+Shift+Z），作为通用历史操作，不移动播放位置。
- 撤销 / 重做覆盖两类操作：
  - **时间编辑**：空格打点、手动微调、`R` 清空。
  - **会话级替换**：导入文件替换会话、打开另一个 `.eusrt` 工程。
- `O` 的既有语义**保持不变**：撤销最近一次修改，并在有目标时间时把播放位置跳到该行开始。它现在是「撤销 + 跳转」的快捷方式，而不是唯一的撤销途径。
- 重做栈在任何新修改产生时清空（包括新的导入或打开工程）。
- 输入框内不拦截 Ctrl+Z / Ctrl+Y，文本编辑行为不受影响。
- 撤销回到「上次保存时的内容」时，窗口标题的 `*` 随之消失。

## Capabilities

### New Capabilities

（无）

### Modified Capabilities

- `lyric-timing`: 新增「Ctrl+Z 撤销 / Ctrl+Y 重做」与「会话级替换可撤销」要求；并澄清 `O` 键语义（撤销 + 跳转），其原有场景不变。
- `app-menu`: `Settings > Keyboard Shortcuts` 帮助需要列出新增的 Ctrl+Z / Ctrl+Y。

## Impact

- `src/state/sessionReducer.ts`：历史模型从「逐行时间快照数组」改为「会话快照栈 + 重做栈」。`TimingEdit` 不再承担撤销职责，`history` 字段被快照栈取代。
- `src/state/types.ts`：新增 `HistoryEntry`（快照 + 可选跳转目标）与栈上限常量。
- `src/hooks/useKeyboardShortcuts.ts`：新增 Ctrl+Z / Ctrl+Y（含 Ctrl+Shift+Z）分支，放在 `isEditableTarget` 判断之前或之后需保持输入框不受影响。
- `src/App.tsx`：撤销/重做的处理函数；导入与打开工程的 dispatch 不需要额外改动（快照由 reducer 统一压栈）。
- `README.md`：快捷键表与「使用流程」补充撤销 / 重做；「已知边界」中关于 `O` 的描述更新为「撤销 + 跳转」。
- 内存：快照只持有歌词与时间等小对象，音频字节按引用共享，不复制；栈上限 100 条。
