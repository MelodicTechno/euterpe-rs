# Tasks

## 1. 移除导入前的替换确认（`src/App.tsx`）

- [x] 1.1 删除 `pendingPaths` 状态与 `requestImport` 的未保存判断分支，`handlePick` 与拖拽入口直接调用 `applyImport`；`npx tsc --noEmit` 通过
- [x] 1.2 删除 `App.tsx` 中「替换当前内容？」的 `ConfirmDialog` 用法；检查 `ConfirmDialog` 是否还有调用方，若已无调用方在任务 1.3 中处理
- [x] 1.3 若 `ConfirmDialog` 已无任何调用方，删除该组件与其测试（结论：已无调用方，`src/components/ConfirmDialog.tsx` 已删除，它本就没有测试文件）
- [x] 1.4 更新 `App.test.tsx`：删除「脏会话取消替换」用例，新增断言「已有音频时导入歌词立即生效、不出现替换确认对话框」

## 2. 退出确认不被其它模态遮挡（`src/components/ExitDialog.tsx`、`src/App.tsx`）

- [x] 2.1 `ExitDialog` 容器层级提到 `z-50`，并在 `App.tsx` 中把它的渲染位置移到所有其它模态之后；组件测试断言层级类名包含 `z-50`
- [x] 2.2 新增回归测试：存在未保存修改且信息对话框（Keyboard Shortcuts）打开时触发关闭请求，退出确认仍可点击并成功关闭窗口（`App.test.tsx`）

## 3. 文档

- [x] 3.1 更新 `README.md`：「使用流程」说明导入会直接替换、不再确认；「已知边界」补充「误导入无法撤销，需重新导入原文件」

## 4. 集成校验

- [x] 4.1 `npm test` 全绿（178 用例）
- [x] 4.2 `npm run build` 通过
- [x] 4.3 `cargo test --manifest-path src-tauri/Cargo.toml` 通过（Rust 侧无改动，3 passed）
- [ ] 4.4 手工冒烟：导入音频 → 导入歌词 → 无替换提示、歌词直接生效 → 打几行点 → 点窗口 X → 退出确认可见可点击，选「取消」窗口仍在，选「直接退出」窗口关闭

## Workflow follow-up

- 实现完成并通过上述校验后，运行 `/opsx-archive` 归档本变更并同步主规范。
