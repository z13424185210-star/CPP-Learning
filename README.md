# HPRL LAB — 预算边界候选版

**当前不是最终验收通过版本。** 十章前端候选代码和构建产物已保存，原定4小时累计活动运行预算达到边界。未提高运行上限或降低质量门禁。

## 启动与操作

在本目录双击 `Start-HPRL.cmd`。已有 `dist/` 构建产物；演示运行使用本机 Python 本地静态服务，不需要 npm、AI 或深度学习模型。也可运行 `Start-HPRL.ps1`。启动脚本绑定本机回环地址。

- ← / →：切换章节。
- Space：推进章内步骤；末步进入下一章。
- R：重播当前章。
- F：进入或退出全屏。
- Home / End：首章 / 末章。

## 实际完成与验证边界

- 十章候选前端源代码在 `src/`，候选生产构建在 `dist/`，本次实际 TypeScript 与 Vite 构建通过。
- Opening、Predictive、Architecture 三个高保真样板通过独立学术、视觉与工程审查，内部辅助评分94/100，仅覆盖三个样板。报告：`reports/prototype-review.json`。
- 基础工程12项检查曾实际通过；这是对应阶段版本的结果，不代表当前十章已通过最终验收。
- 其余章节由独立 CLI 会话实现。OpenWorld / Beyond 的首轮实现已从超时工作树逐字节保存为候选代码，尚未通过播放路径一致性门禁，任务没有标记为 ACCEPTED。
- 已有三分辨率30个首屏加载检查。预算边界的两种补充 smoke 范围和真实结果分别保存在 `reports/budget-candidate-smoke.json`、`reports/budget-candidate-local-smoke.json`（后者50个冷加载状态实际通过，未发现外部请求或脚本错误）。第一种强制浏览器断网且未预热全部构建文件的检查捕获了 ERR_INTERNET_DISCONNECTED，保留原始失败记录；不得据此宣称完整离线门禁通过。
- `screenshots/prototypes/` 保存三个样板45张正式关键帧及三张联系图；`screenshots/final/` 中仍可能包含基础占位版本证据，**不能当作最终十章截图**。
- 全部人工波形、谱图、残差与空间图为原理示意。最终模型真实实验结果仍待填，评分与损失等未定技术细节没有补造。见 `reports/research-open-items.md`。

## 尚未完成

1. OpenWorld / Beyond 的一致性问题修复与独立验收。
2. 整体集成、十分钟讲稿逐页核对，以及旗舰总览小字号建议的处理。
3. 最终十章150张截图、完整工程与正式离线测试。
4. 全新的最终学术、视觉、工程独立审查，以及必要的修复、复审和最终交付。

讲稿草案为 `TALK_SCRIPT.md`，按540秒口播与30秒操作编排，尚未进行真人计时和最终集成核对。

## 开发与自主工作流

常规开发：`npm ci`、`npm run dev`；构建：`npm run build`；完整验证：`node scripts/verify.mjs`。完整验证会生成正式报告和截图，请保留真实结果。

外部调度器：`orchestrator/run.py`；依赖图：`workflow/plan.json` 和 `workflow/tasks.dot`；持久化状态：`workflow/state.json`；预算账本：`workflow/budget.json`；角色提示词：`prompts/`；真实独立会话日志：`logs/`；隔离工作树：`.worktrees/`。没有远程推送或额外收费 API 切换。

`Launch-Autonomous.ps1` 用于独立后台启动；额度中断恢复支持 `-RecoverResources`。`Pause-Workflow.ps1` 为任务边界暂停，`Stop-Workflow.ps1` 为安全终止。调度器在额度耗尽时保存 RESOURCE_LIMIT，避免普通失败重试；Windows瞬时状态文件占用使用有限原子替换重试。

**当前运行时间预算已经耗尽。** 原有成果、真实会话记录和未完成任务全部保留。未获新的明确运行预算前，重新启动不会自动扩大4小时上限。后续应复用已验收成果并从保存的中断点处理，不应重新初始化或重做科研/设计。

原始科研资料 `references/` 保持不变，哈希基线为 `workflow/source-hashes.json`。当前工作目录处于 `candidate` 分支；没有把未验收候选提升到 `accepted` 或 `master`。
