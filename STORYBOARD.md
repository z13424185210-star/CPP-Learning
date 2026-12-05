# HPRL LAB 第三阶段分镜

当前演示为 13 章、49 个状态。完整口播位于 [TALK_SCRIPT.md](TALK_SCRIPT.md)，界面样式与科学核对位于 [DESIGN.md](DESIGN.md)。第 09 章使用 HiPR_RF_architecture_clean.pdf 的完整原图和同一原图的四个局部视图。波形、token、矩阵、点集和几何区域均标注为原理示意，真实实验指标只来自已核对的数据表。

## 现场路线

| 章 | 内容 | 状态 | 预算 |
| --- | --- | ---: | ---: |
| 01 | Overview | 1 | 28 秒 |
| 02 | Background | 5 | 46 秒 |
| 03 | Related Work | 8 | 71 秒 |
| 04 | Motivation | 5 | 63 秒 |
| 05 | Contribution I | 4 | 47 秒 |
| 06 | Contribution II | 4 | 43 秒 |
| 07 | Contribution III | 4 | 42 秒 |
| 08 | Evolution of Our Method | 4 | 36 秒 |
| 09 | Final Architecture | 5 | 94 秒 |
| 10 | Experimental Setup | 2 | 27 秒 |
| 11 | Training Process | 2 | 31 秒 |
| 12 | Experimental Results | 3 | 54 秒 |
| 13 | Conclusion | 2 | 18 秒 |
| 总计 | 49 个状态 |  | 600 秒 |

## 状态与视觉锚点

- **01 Overview**　研究路线图将预测、层级、互反三条问题线汇聚到面向开集的表征塑造。
- **02 Background**　从已知集合、未知重叠、闭集赢家、开集阈值到误接和误拒，保留动态点簇演示。
- **03 Related Work**　上方是 OpenMax、ARPL、MLS、S3R、Open-RFNet，下方是 I-JEPA 和 WirelessJEPA。焦点状态优先显示本地原论文图版并附来源。
- **04 Motivation**　依次论证 Representation Content、Semantic Granularity 和 Representation Geometry，最后汇聚三问。
- **05 Contribution I**　用同一 I/Q 窗的完整 Target、遮盖 Context、类别条件和逐格预测证据说明潜在预测学习。
- **06 Contribution II**　用 13 粗类和 20 细类的层级关系解释同系列困难负条件。
- **07 Contribution III**　展示 Gaussian 兼容度、共享投影、全类拼接和互反阈值决策。
- **08 Evolution**　严格区分标量误差、历史门控、历史 Sigmoid 和当前 Gaussian Ours。
- **09 Final Architecture**　step0 全幅原图，step1–4 依次聚焦四个模块。放大阅图由原图资源驱动，不修改或重绘原图。
- **10 Experimental Setup**　展示录制级隔离、近远未知、参数量和可核验环境快照。
- **11 Training Process**　展示实际七阶段训练策略、主检查点和预测机制诊断边界。
- **12 Experimental Results**　展示基础指标、近远未知 FAR、KAR 及争议派生指标的审计边界。
- **13 Conclusion**　回收三项贡献，最后保留用户指定英文研究思想。

## 演示操作

按 Space 推进当前章，按 ← / → 切章，按 F 全屏，按 R 回到当前章 step0，按 Home / End 跳首末章。第 09 章模块按钮可以直接跳局部，原图阅图支持 + / −、拖动、方向键和 Esc 返回。生产版地址支持 ?chapter=9&step=3 形式的直达。
