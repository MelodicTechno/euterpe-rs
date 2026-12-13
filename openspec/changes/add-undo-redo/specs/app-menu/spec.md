# Spec Delta

## MODIFIED Requirements

### Requirement: Settings 快捷键帮助

Settings > Keyboard Shortcuts MUST 打开一个快捷键帮助界面，列出空格、P、O、R、Ctrl+Z、Ctrl+Y 以及菜单加速键的用途，并 MUST 说明 O 是「撤销并跳到该行」而 Ctrl+Z / Ctrl+Y 是不移动播放位置的通用撤销与重做。

#### Scenario: 打开快捷键帮助

- **WHEN** 用户选择 Settings > Keyboard Shortcuts
- **THEN** 应用显示快捷键说明，包含播放、打点、回滚、清空、撤销、重做、导入、保存与导出的按键

#### Scenario: 区分 O 与 Ctrl+Z

- **WHEN** 用户查看快捷键帮助
- **THEN** 帮助中明确 O 会跳转播放位置，而 Ctrl+Z / Ctrl+Y 不会
