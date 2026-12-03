# HPRL LAB｜无人机射频开集识别

十章本地交互式科研汇报，介绍 **HPRL · Hierarchical Predictive Reciprocal Learning**。标准路线约 **9 分 30 秒**，其中架构章口播 **120 秒**。时长为排练预算。人工波形、谱图、潜在差异和空间图为原理示意，最终模型真实实验结果待填。[讲稿](TALK_SCRIPT.md) · [分镜](STORYBOARD.md) · [设计](DESIGN.md)

## Windows 启动

在项目根目录双击 **`Start-HPRL.cmd`**。演示使用 `dist/` 中的生产文件，由本机 Python 在回环地址提供静态服务。已有构建产物时可直接启动。也可运行 `Start-HPRL.ps1`。源码工作树尚无 `dist/` 时，在项目根目录执行 `npm ci` 和 `npm run build` 生成生产文件，再运行启动脚本。

| 操作 | 动作 |
| --- | --- |
| **← / →** | 上一章／下一章，切章进入 step0 |
| **Space** | 推进一个步骤。末步可继续进入下一章，末章末步停留 |
| **F** | 进入或退出全屏 |
| **R** | 重播当前章，从 step0 开始 |
| **Home / End** | 直接到首章／末章 |
| `?chapter=8&step=3` | 将查询串放在本地页面地址末尾，直达第 08 章“全类别有符号残差” |

标准讲解路线为进入章节后按四次 Space，step4 讲完按 →，末章留在完整英文结论。第 04 章可点击条件按钮，或在它聚焦时按 **Space / Enter**。A1 是正确条件，A2 是同品牌困难负条件，B1 是跨品牌普通错配。继续推进前，把焦点移出按钮，例如点击舞台空白处。

## 集成与证据状态

- 十章的讲解位置与五步路线见分镜。第 08 章按同一地图的五步推进，第 09 章保留验证设计和证伪条件，第 10 章完整呈现英文结论。模型以原 PDF 第 1 页为唯一权威。[最终架构 PDF](references/UAV_RF_OSR_architecture_final_edit.pdf)
- 本轮根据随任务提供的文本和界面核对记录同步文档，并对十章节拍做了只读计算。当前基线的生产构建、启动与浏览器 QA 未在本轮执行。正式的学术、视觉、工程及离线验收由后续独立任务记录。[集成记录](reports/integration-notes.md)
- 第一阶段样板、候选截图和 smoke 报告按原有版本留存。严格离线复核分别覆盖本地服务仍可用时的外网阻断冷启动，以及预加载后浏览器完全断网的遍历。第 02、03 章稳定态一致性、08 总览低分辨率标签及结尾全文可读性按当前构建重新取证。

## 开发与调度

开发命令为 `npm ci`、`npm run dev`，生产构建为 `npm run build`。正式工程验收入口为 `node scripts/verify.mjs`，运行会生成正式报告和截图，由后续验收任务执行。

第二阶段工作流通过外部调度器恢复：

```powershell
python -X utf8 orchestrator/run.py --plan workflow/phase2-plan.json --state workflow/state-phase2.json --resume
```

第一阶段的 4 小时停止记录属于历史，原计划和状态为 `workflow/plan.json`、`workflow/state.json`。第二阶段使用自己的计划与状态文件，按第二阶段批准的累计运行和会话额度继续计算。任务状态由调度器写入，独立会话和截图按对应版本及任务留存。[第二阶段请求](workflow/PHASE2_REQUEST.txt)
