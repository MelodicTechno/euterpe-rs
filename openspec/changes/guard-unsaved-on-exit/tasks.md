# Tasks

## 1. 三选退出对话框（`src/components/ExitDialog.tsx`）

- [x] 1.1 新增 `ExitDialog` 组件：标题、说明、三个动作按钮（保存并退出 / 直接退出 / 取消），Esc 与「取消」等价；组件单测断言三个按钮可点击并各自触发对应回调，Esc 只触发取消
- [x] 1.2 断言对话框具备 `role="dialog"`、`aria-modal` 与标题关联（与 `ConfirmDialog` 的可访问性一致），组件测试验证

## 2. 退出守卫（`src/hooks/useExitGuard.ts`）

- [x] 2.1 实现 `useExitGuard`：订阅 `getCurrentWindow().onCloseRequested`，`shouldBlock()` 为真时 `preventDefault()` 并把「待决退出」暴露给界面；`allowCloseRef` 为真时放行；单测用桩 window 对象验证这三条分支
- [x] 2.2 实现 `confirmExit()`：置放行标记后再调用 `close()`，验证只调用一次关闭且不会重复弹确认；单测断言调用顺序
- [x] 2.3 挡住在确认期间的重复关闭请求（`pending` 标记），单测断言连续两次关闭请求只产生一个待决状态

## 3. 接入 App 与保存流程（`src/App.tsx`）

- [x] 3.1 `saveProject` 改为返回 `Promise<boolean>`（无内容 / 取消 / 失败返回 false），现有调用点行为不变；`App.test.tsx` 断言保存成功返回 true、保存对话框取消返回 false
- [x] 3.2 接入守卫：存在未保存修改时显示 `ExitDialog`；「直接退出」调用 `confirmExit()`、「取消」仅关闭对话框；`App.test.tsx` 覆盖两条路径且断言取消后会话内容与标题不变
- [x] 3.3 「保存并退出」串联：`await saveProject(false)` 为真才 `confirmExit()`，为假保持窗口打开；测试覆盖成功、Save As 取消、写入失败三种情况
- [x] 3.4 `File > Exit` 改用同一守卫入口（不再直接 `close()`），测试断言菜单 Exit 在有未保存修改时触发对话框而不是关闭

## 4. 权限与文档

- [ ] 4.1 真机验证 `onCloseRequested` 能收到事件；若权限不足，在 `src-tauri/capabilities/default.json` 只补所需声明，并记录到本变更的 design 未决项里
- [x] 4.2 更新 `README.md`：从「已知边界」删除「退出不拦截未保存修改」，在「使用流程」补充退出时三选确认的行为；人工核对文档已不含该旧边界

## 5. 集成校验

- [x] 5.1 `npm test` 全绿（176 用例）
- [x] 5.2 `npm run build` 通过
- [x] 5.3 `cargo test --manifest-path src-tauri/Cargo.toml` 通过（Rust 侧无改动，3 passed）
- [ ] 5.4 手工冒烟：打几行点后点窗口 X → 出现三选确认 → 取消后窗口仍在且标题仍是 `未命名.eusrt*` → 再点 X 选「直接退出」→ 进程结束、文件未写
- [ ] 5.5 手工冒烟：有未保存修改时选「保存并退出」→ 弹 Save As → 取消后窗口仍在；再次保存并退出 → 文件生成且窗口关闭，重开该工程时间完整

## Workflow follow-up

- 实现完成并通过上述校验后，运行 `/opsx-archive` 归档本变更并同步主规范。
