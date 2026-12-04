# HPRL LAB｜无人机射频开集识别

十章本地交互式科研汇报，介绍 **HPRL · Hierarchical Predictive Reciprocal Learning**。标准路线的排练预算为 **9 分 30 秒**，含 540 秒口播和 30 秒操作转场。第 08 章架构口播占 120 秒。真人计时、现场全屏与实体投影尚未经验证。[讲稿](TALK_SCRIPT.md) · [分镜](STORYBOARD.md) · [设计](DESIGN.md)

## Windows 一键启动

在交付目录双击 **`Start-HPRL.cmd`**。入口调用同目录的 `Start-HPRL.ps1`，检查 `dist/index.html`，寻找 Python 3.9 或更新版本，必要时尝试 `py -3`，再运行 `scripts/serve.py --open`。服务从 `dist/` 提供生产网页，并在默认浏览器打开 `127.0.0.1` 回环地址。已有生产产物和 Python 时，启动与演示均可离线进行。演示期间保留服务窗口，结束后在该窗口按 **Ctrl+C** 停止服务。[完整启动路径与证据](DELIVERY.md)

| 入口 | 操作 |
| --- | --- |
| **← / →** | 上一章／下一章，切章进入第 0 步 |
| **Space** | 推进一步。第 4 步可继续进入下一章，末章末步保持显示 |
| **F** | 进入或退出全屏 |
| **R** | 重播当前章，回到第 0 步 |
| **Home / End** | 直接到首章／末章 |
| `?chapter=8&step=3` | 加在本地页面地址末尾，直达第 08 章“全类别有符号残差” |

每章从第 0 步开始，按四次 **Space**，讲完第 4 步后按 **→**。路线从 01–03 的射频观测、开集决策与相关方法，进入 04–07 的潜在预测、标签层级、互反几何与残差设计，再用 08 的同一架构图串起完整链路，最后在 09 说明验证与证伪计划，10 定格完整英文结论。第 04 章可点击条件按钮，或聚焦后按 **Space / Enter**。A1 为正确条件，A2 为同品牌困难负条件，B1 为跨品牌概念对照。切完条件后，点击舞台空白处移开按钮焦点，再用 **Space** 推进。[逐步口播与操作提示](TALK_SCRIPT.md)

## 研究内容与验收状态

- **已完成**　十章各五步、16:9 演示舞台、讲稿和分镜。研发内容以 `references/UAV_RF_OSR_architecture_final_edit.pdf` 第 1 页为最终模型唯一权威。最终链为 `Δ_k=Ẑ_T^(k)−Z_T`、`q_k=σ(−Δ_k/T)`、按序展平与共享 `G_η`、全类投影和 `z_f` 拼接、`F_ω` 联合映射，再逐类评分并比较赢家自身的阈值。残差保留符号和位置。SRE、平方聚合和指数门控属于历史设计。独立工程机器记录核对了 7 份原始资料的哈希，均未变化。[最终架构 PDF](references/UAV_RF_OSR_architecture_final_edit.pdf) · [原始资料哈希](workflow/source-hashes.json)
- **实际通过**　最新独立复审汇总 **93/100**，五项及总分均达到门槛。在复审覆盖范围内未发现一票否决。学术和视觉复审实际查看了权威原页渲染及网页证据，视觉复审还查看了代表性连续合成帧。两份机器记录均为 17 项通过、0 项失败，记录了阻断外网的冷启动和预热后浏览器完全断网的顺序遍历。第一阶段样板的 **94 分**保留为历史记录。[第二阶段验收](reports/final-acceptance.json) · [历史样板](screenshots/prototypes/contact-1920.png)
- **原理示意与待真实数据**　页面中的人工 I/Q、谱图、token、符号色格、散点和判决柱为原理示意。真实得分分布、模型性能、消融收益和成本待实验。`S`、`L_rec` 的实现及数据划分和校准细则仍待确定。
- **已知问题与待验事项**　第 04 章监督归属提示、第 06 章无障碍描述、第 08 章部分动线及小字号、少量转场叠影和第 09 章首步层级有改进项。普通动效的打断与网络监测存在覆盖缺口。现场排演未经验证。调度器还须完成交付根目录工程校验、证据完整性及同版 Windows 启动记录验证，再进行版本晋升。[问题及复审条件](reports/final-acceptance.json)

## 开发与构建

在源码根目录运行 `npm ci` 安装锁定依赖，运行 `npm run dev` 启动开发服务。`npm run typecheck` 用于类型检查，`npm run build` 生成生产目录 `dist/`。已验生产构建含 `dist/index.html` 和本地 JS、CSS、Inter、KaTeX 等资源，共 73 个文件。集成基线与独立复跑记录的产物汇总 SHA-256 均为 `e2acf8f4608d916d7e7225b5a6345d006ae2fb2e390dade31919c487f6baf1c5`。用已有 `dist/` 启动时无需执行开发安装命令。[工程复审](reports/final-engineering-review1.json)

`node scripts/verify.mjs` 是第一阶段入口。第二阶段对正式证据只读复测时，先准备匹配的生产构建，再在源码根目录执行下列命令。`--no-capture` 读取 `screenshots/final` 下既有清单及证据，构建指纹不符或所需清单缺失时失败。复测报告和临时运行产物留在 `tmp/`。[正式静态证据](screenshots/final/contact-1920.png) · [连续动效清单](screenshots/final/motion/manifest.json)

```powershell
node orchestrator/phase2_qa/verify.mjs --scope final --no-capture --report tmp/phase2-verify.json
```

## 调度暂停、恢复与安全停止

暂停或停止前，由当前调度器停止派发并等待在途任务结束，确认状态已落盘，再退出调度进程。调度控制参数以 `python -X utf8 orchestrator/run.py --help` 与当前计划为准。确认无在途会话后，如需在前台人工停止，按一次 **Ctrl+C** 并等待进程退出，保留计划、状态和运行日志。确认旧实例已退出后，从项目根目录使用同一计划与状态恢复。`workflow/` 状态由调度器写入。

```powershell
python -X utf8 orchestrator/run.py --plan workflow/phase2-plan.json --state workflow/state-phase2.json --resume
```

第二阶段从 `workflow/state-phase2.json` 的任务及尝试记录定位会话 ID 与相关日志，具体日志文件以该次调度运行记录的路径为准。随附材料未列出具体会话 ID 或日志物理目录。第一阶段的计划和状态分别在 `workflow/plan.json`、`workflow/state.json`，其 4 小时停止记录保留为历史。[第二阶段状态](workflow/state-phase2.json) · [第二阶段请求](workflow/PHASE2_REQUEST.txt)

当前授权预算为**累计活动时间 24 小时、90 次会话、最大并发 3**。历史活动时间和真实启动次数继续累计，暂停或恢复时沿用现有计数。原始设计文档中的 12 小时为此前版本的预算记录。
