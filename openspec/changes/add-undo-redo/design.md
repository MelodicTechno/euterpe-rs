# Design

## Context

- 撤销历史现在是 `SessionState.history: TimingEdit[]`，每条记录**一行**的 `before/after` 快照加一个 `seekToMs`；`timing/undo` 弹出最后一条并恢复那一行，`O` 用它决定是否跳转（`App.handleUndo` 读 `seekToMs`）。
- 会话级动作（`session/loadAudio`、`session/loadLyrics`、`session/loadProject`）都会把 `history` 清空、把 `revision` 归零，因此这些动作现在**不可撤销**。
- `revision` / `savedRevision` 决定窗口标题的 `*`；`project/saved` 会把 `savedRevision` 设成当前 `revision`。
- `useKeyboardShortcuts` 已经有 `isEditableTarget()` 判断与 Ctrl 组合键分支（Ctrl+S / Ctrl+O / Ctrl+E），新增键可直接挂在同一处。
- 会话状态里唯一的大对象是 `AudioTrack.bytes`（`Uint8Array`），它只在导入/换音频时变化。

## Goals / Non-Goals

**Goals:**

- 一套历史模型同时覆盖「时间编辑」与「会话级替换」，不需要两套栈互相协调。
- `O` 的既有可观察行为（撤销 + 跳转）保持不变。
- 撤销/重做不移动播放位置（区别于 `O`）。

**Non-Goals:**

- 不做持久化的撤销历史（关闭应用即丢弃）。
- 不做细粒度文本级撤销（歌词文本本身不可编辑）。
- 不改 `.eusrt` 格式，历史不进工程文件。

## Decisions

### 1. 历史改为一套「会话快照栈」，不再用逐行条目

新增 `HistoryEntry = { snapshot: SessionSnapshot; seekToMs: number | null }`，`SessionSnapshot` 取 `{ lines, currentLineId, projectPath, revision, savedRevision, audio }`（`audio` 按引用共享，不复制 bytes）。`SessionState` 用 `undoStack` / `redoStack` 取代 `history`。

- **理由**：会话级替换本质上是「整个状态变了」，用快照表达最自然；时间编辑也是状态变化，同一套机制即可。撤销后恢复 `revision`/`savedRevision` 还能让 `*` 标记自动回到当时的样子。
- **替代方案**：保留逐行 `TimingEdit` 处理时间编辑，另加一个「会话快照」层处理替换。两套栈需要定义交叉顺序（替换后逐行栈要不要清空？redo 怎么合并？），复杂度高且容易出边界 bug。否决。
- **替代方案**：只在导入/打开工程时做快照，时间编辑继续用逐行条目。同样是两层模型，否决。
- **取舍**：每次打点都要复制一次 `lines` 数组（40–50 个小对象），量级几十 KB，栈上限 100 条即数 MB 内的上限；相对收益完全值得。

### 2. 所有「改变可撤销状态」的 action 统一压栈

在 reducer 里用一个 `withHistory(state, action)` 包装：先算出新状态，若几何上发生了变化（`lines` / `currentLineId` / `projectPath` / `audio` 有变），就把**旧状态快照**压入 `undoStack`，同时清空 `redoStack`。

- **理由**：免得每个 action 手写一遍压栈逻辑；也保证「会话级替换」不用单独处理。
- **取舍**：`session/setDuration` 这类只更新音频时长的 action 会产生噪声历史，需要在包装器里排除（它不改变几何状态，只改 `audio.durationMs`——快照比较时不纳入该字段）。

### 3. `O` 与 `Ctrl+Z` 共用撤销，区别只在于是否跳转

- `undo` 弹出 `undoStack` 顶部条目，恢复快照，把**当前状态**压入 `redoStack`，并返回该条目的 `seekToMs`。
- `O`（`handleUndo`）在撤销后若有 `seekToMs` 则 `player.seek(...)`；`Ctrl+Z` 忽略它。
- **理由**：规范要求 O 跳转、Ctrl+Z 不跳转；共用同一条撤销路径可以保证两者永远一致。
- **替代方案**：Ctrl+Z 走另一套实现。会出现「O 能撤但 Ctrl+Z 撤不了」这类不一致，否决。

### 4. 跳转目标由「这次修改影响的行的开始时间」决定

压栈时把 `seekToMs` 算好写入条目：时间编辑取受影响行的 `startMs`（`R` 清空时取清空前的 `startMs`，与现状一致）；会话级替换写 `null`。

- **理由**：与现有 `TimingEdit.seekToMs` 的取值规则一致，用户手感不变。
- **取舍**：批量修改（未来可能出现的功能）需要定义一个代表行，届时再扩展。

### 5. 快捷键挂在现有 Ctrl 分支，输入框内让位

`useKeyboardShortcuts` 的 Ctrl 分支新增：`z` → 撤销（`shift+z` 视为重做）、`y` → 重做。判断顺序保持「Ctrl 组合键先于 `isEditableTarget` 返回」会导致输入框里 Ctrl+Z 被吞，因此这两个键必须在 `isEditableTarget` 判断**之后**处理。

- **理由**：规范明确要求输入框内的 Ctrl+Z 交给文本框自身。
- **取舍**：`Ctrl+S` 等已有键继续在输入框内生效（那是保存，与文本无关），行为不变。

### 6. 栈上限 100，超出丢最旧

- **理由**：内存可控；100 步远超实际使用。
- **替代方案**：不设上限。长时间会话可能堆积 MB 级快照，否决。

## Risks / Trade-offs

- **快照共享 `lines` 数组引用会串味** → 所有快照必须存不可变引用；reducer 现有实现已经用 `map` 生成新数组，只要不原地改就安全。实现时补一条单测：撤销后修改旧快照不应影响当前状态。
- **`revision` 回退导致 `*` 状态跳变**（例如保存后又撤销两步，`*` 应该重新出现） → 用快照里的 `savedRevision` 比较，行为正确；补单测覆盖「撤销回到已保存状态 → `*` 消失」「再撤销一步 → `*` 出现」。
- **导入替换后撤销，音频对象是否还在** → 快照持有 `audio` 引用，`Uint8Array` 未被释放，可以恢复；但撤销后 `useAudioPlayer` 会重建 Blob URL，需要一次真机确认播放正常。
- **`setDuration` 噪声** → 包装器排除该 action，只让几何变化入栈。
- **既有 `history` 相关单测全部失效** → 需要成批改写为快照语义，属预期成本；改动集中在一个测试文件。

## Migration Plan

- 无持久化格式变更：历史不进 `.eusrt`，旧工程照常打开。
- 回滚：`undoStack`/`redoStack` 换回 `history` 即可，新增快捷键分支可保留但无效果。

## Open Questions

- 无。栈深度是否足够、快照内存是否可观，实测后若需要再调常量，不影响规范与任务拆分。
