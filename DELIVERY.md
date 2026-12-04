# HPRL LAB｜使用与验收索引

第二阶段独立复审汇总 **93/100**，达到分数门槛。当前报告覆盖独立结果的集成汇总。交付根目录的构建、证据文件完整性、同版 Windows 快捷启动记录和版本晋升由调度器办理。**现场排演未经验证**，包括真人计时和实体投影。[汇总报告](reports/final-acceptance.json)

## 启动与演示

调度器完成版本晋升后，Windows 交付根目录的一键入口为：

```text
C:\Users\21974\Desktop\开集识别PPT制作\Start-HPRL.cmd
```

双击脚本。完整链路为 `Start-HPRL.cmd` → `Start-HPRL.ps1` → Python 3.9+（`python` 或 `py -3`）→ `scripts/serve.py --open` → 从 `dist/` 提供 `dist/index.html` 和本地资源 → 浏览器打开 `127.0.0.1` 上的页面。服务窗口应保持运行。若在尚未构建的源码目录准备演示，先在该目录运行 `npm ci` 和 `npm run build`。Bootstrap 的实际 Windows 启动记录由工程复审引用，记录入口取到回环 HTTP 200，并覆盖仅 `py` 可用及 `python` 过旧时的回退。[Windows 启动与产物证据](reports/final-engineering-review1.json)

**Space** 推进，**← / →** 切章，**F** 全屏，**R** 重播，**Home / End** 跳首末章。标准路线每章四次 Space，讲完按 →，末章停在完整英文结论。全程排练预算 9 分 30 秒，第 08 章架构口播占 120 秒。[完整讲稿](TALK_SCRIPT.md) · [操作说明](README.md)

## 离线实测

| 模式 | 独立机器复跑结果 |
| --- | --- |
| 冷启动，拦截外部网络 | 禁用 HTTP 缓存，阻断并记录非回环请求，保持本地静态服务。50 个章节步骤均可直达。受监测路径的外网请求及控制台、资源错误均为 0。 |
| 预加载后浏览器完全断网 | 逐个从回环读取 73 个生产文件，均返回非空 HTTP 200，再预热各步骤字体和图像。切换 `context.setOffline(true)` 后，同一已加载文档走完 10 章 50 个状态并在末步稳定。 |

有 `dist/` 和 Python 的演示电脑可在无外网环境下通过回环服务启动。应在进入浏览器完全断网模式之前打开并预加载演示。完全断网后刷新文档、停止本地服务后重新启动的情形未经验证。普通动效及科学控件上下文的网络监测亦有覆盖缺口。[独立机器复跑](reports/phase2-engineering-independent.json) · [集成机器报告](reports/phase2-engineering-actual.json)

## 验收索引

| 项目 | 得分 | 门槛 | 第二阶段有效复审 |
| --- | ---: | ---: | --- |
| 学术 | 24.0/25 | 22.5 | [学术复审](reports/final-academic-review1.json) |
| 叙事 | 23.5/25 | 22.5 | [学术复审](reports/final-academic-review1.json) |
| 视觉 | 23.0/25 | 22.5 | [视觉复审](reports/final-visual-review1.json) |
| 交互 | 13.5/15 | 13.5 | [视觉复审](reports/final-visual-review1.json) |
| 工程 | 9/10 | 9 | [工程复审](reports/final-engineering-review1.json) |
| **总分** | **93/100** | **90** | [交付汇总](reports/final-acceptance.json) |

- **原图与稳定态**　学术、视觉和工程复审均记录实际查看权威 PDF 第 1 页渲染。视觉复审逐格查看了三档的十章五步接触表。第 04 章另有 A2 困难负条件与 B1 跨品牌对照的实际运行截图，画面基于人工示意输入。[权威渲染](workflow/materials/architecture-1.png) · [1366](screenshots/final/contact-1366.png) · [1920](screenshots/final/contact-1920.png) · [2560](screenshots/final/contact-2560.png) · [A2 步骤 3](screenshots/final/chapter-04-1920-step3-condition-a2.png) · [B1 步骤 3](screenshots/final/chapter-04-1920-step3-condition-b1.png) · [A2 步骤 4](screenshots/final/chapter-04-1920-step4-condition-a2.png) · [B1 步骤 4](screenshots/final/chapter-04-1920-step4-condition-b1.png)
- **真实连续动效**　机器复跑核验 60 个分时抽帧片段及 9 段代表性连续录制的结构与覆盖。视觉复审实看三档五时点接触表和 1920 档底部九条 Chromium 合成帧带，帧带标注的源录制合计 327 帧。可见 STFT 窗与谱列同步、固定点集上的区域揭示、第 08 章全类残差投影与赢家判决的推进。其余两档的人工复核覆盖五时点，复用录制逐段对应的构建映射仍未经独立核验。[连续帧清单](screenshots/final/motion/manifest.json) · [1920 动效接触表](screenshots/final/motion/contact-1920.png) · [视觉复审](reports/final-visual-review1.json)
- **版本与历史**　本汇总记录候选版本 `33ba761d7fb2a91c4002f662a3f237b09889b750`。按任务指定采用复审源码快照 `fa237ad2ba19147603df393fed5a5358021969b0` 的现有独立结果。工程报告记录集成基线与独立复跑的 73 个生产文件指纹一致，调度器以实交目录指纹相同为复用条件。第一阶段样板的 94 分与旧十章候选 `ff97a94f20be` 的对照继续作为历史证据。[工程复审](reports/final-engineering-review1.json) · [历史样板](screenshots/prototypes/contact-1920.png) · [旧候选十章对照](screenshots/final/phase1-comparison-1920.png)
- **已知问题**　主要包括部分监督标注、无障碍描述、架构动线与小字号、转场叠影及普通动效监测覆盖。本轮汇总保留原复审的严重程度和复审条件。[问题清单](reports/final-acceptance.json)
- **原理示意与待真实数据**　页面中的波形、谱图、残差格、空间分布和判决值用于讲解原理。最终模型真实性能、消融、成本及校准结果待实测，评分 `S` 与损失 `L_rec` 的实现仍待确定。[最终模型权威 PDF](references/UAV_RF_OSR_architecture_final_edit.pdf) · [学术复审](reports/final-academic-review1.json)
