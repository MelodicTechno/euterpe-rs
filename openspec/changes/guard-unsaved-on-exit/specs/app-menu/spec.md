# Spec Delta

## MODIFIED Requirements

### Requirement: File 菜单命令

File 菜单中的命令 MUST 复用现有业务流程：Import 打开文件选择器；Save 在已有工程路径时直接保存，没有路径时等同于 Save As；Save As 始终打开保存对话框；Export 触发 SRT 导出；Exit 关闭主窗口，存在未保存修改时 MUST 先走 `app-shell` 的退出确认流程而不是立即关闭。Windows 下 Import、Save、Save As、Export MUST 分别使用 `Ctrl+O`、`Ctrl+S`、`Ctrl+Shift+S`、`Ctrl+E` 加速键。

#### Scenario: 从菜单导入

- **WHEN** 用户选择 File > Import
- **THEN** 应用打开文件选择器，后续导入行为与拖拽导入一致

#### Scenario: 从菜单保存已有工程

- **WHEN** 当前会话已有 `.eusrt` 路径，用户选择 File > Save
- **THEN** 应用直接覆盖当前工程，不打开保存对话框

#### Scenario: 从菜单保存未命名会话

- **WHEN** 当前会话没有 `.eusrt` 路径，用户选择 File > Save
- **THEN** 应用打开保存对话框，保存行为与 Save As 一致

#### Scenario: 从菜单另存为

- **WHEN** 用户选择 File > Save As
- **THEN** 应用始终打开保存对话框，并把保存后的路径设为当前工程路径

#### Scenario: 从菜单导出

- **WHEN** 用户选择 File > Export
- **THEN** 应用执行与既有导出按钮相同的校验、保存对话框与 SRT 写入流程

#### Scenario: 从菜单退出

- **WHEN** 用户选择 File > Exit
- **THEN** 主窗口关闭，应用退出

#### Scenario: 从菜单退出且有未保存修改

- **WHEN** 会话存在未保存修改，用户选择 File > Exit
- **THEN** 应用显示退出确认，按用户选择保存并退出、直接退出或取消
