# 环境实际核查

检查日期：2026-12-03（用户时区）。Windows / PowerShell。

- Codex CLI 0.171.0-alpha.13.2，桌面应用随附 codex.exe；login status 实际返回 Logged in using ChatGPT。没有读取认证文件或切换API。
- Node 24.16.0 / npm 11.13.0 / Python 3.14.5 / Git 2.54.0.windows.1。
- npm 官方源 ping 成功；Chrome / Edge 已安装。Playwright 待项目安装与实际验证。
- PyMuPDF 1.28.2 / Pillow 12.3.0 / pypdf / Poppler 可用；最终PDF一页已渲染为 workflow/materials/architecture-1.png 并由 Bootstrap 实际查看。
- 现有 CLI exec 支持 --json、--image、--output-schema、--output-last-message、-C、sandbox。CLI auth status 不支持，使用实际支持的 login status。
- 模型目录可见 gpt-6.2-sol/astra 等；目录可见不代表执行成功。调度器沿用默认用户模型，不擅自选择模型或推理强度。
- 原生辅助 subagents 可用，未将其等同于外部独立会话。

官方文档核查：[非交互执行](https://learn.chatgpt.com/docs/non-interactive-mode.md)确认 JSONL thread.started.thread_id 和 usage；[SDK](https://learn.chatgpt.com/docs/codex-sdk.md)提供程序化方案。本机现有 CLI 足够，无需新增收费 API。

独立会话、worktree隔离、图像理解、修复复审等结果由真实 smoke 状态与日志另行记录，不能由以上可用性推断。
