# 科研资料索引与权威边界

核查日期：2026-12-03。任务：research。本索引覆盖 references/ 下实际存在的全部 7 份材料，另列必须核对的配套架构图。已逐份读取；“读取”和“实测复现”含义不同，本次没有运行科研模型或验证历史实验。最终模型唯一权威始终是 [最终架构 PDF](references/UAV_RF_OSR_architecture_final_edit.pdf)。

## 读取范围与证据方法

- PDF：用 PyMuPDF 打开原文件，提取唯一一页的全部可提取文字，并将该页以 1.6 倍比例在内存渲染为 2560×1248 PNG，实际查看整页。部分数学符号不在可提取文字中，公式与连线按渲染图核对，不能仅靠文字提取判断。
- 图片：实际打开四张无语义文件名 PNG 以及 workflow/materials/architecture-1.png，读取图内标题、连线、图例、图注和表注。
- TXT：全文逐段读取，覆盖一至十三节；按非空行计共 402 项，其中 5 项是内嵌 SVG。5 个 data URI 均完整解码、读取 SVG 源内容并在内存渲染查看。
- DOCX：用 Python 标准库 zipfile 与 ElementTree 读取 word/document.xml 全文，按文档顺序读取全部 198 个 w:p（含表格单元格与空段），复核 8 个表格。检查关系文件、图像说明、页脚、脚注、尾注及 customXml；无正文修订插入或删除，无 OMML 公式对象。公式以普通文本出现。提取并实际查看唯一嵌入图片 word/media/image1.png。脚注和尾注仅有分隔符，页脚为版本名与页码，customXml 是空的书目容器。没有进行 DOCX 排版逐页渲染验收，不能据此声称其页面布局已审查。
- 本 worktree 的上述 7 份原件及配套架构图均逐字节比对了 AUTHORITATIVE_PROJECT 中同相对路径的源文件，结果一致。共享项目只读；本任务仅写入获准的四份 Markdown 文档。渲染和解包检查没有落地中间文件。

下文 DOCX 的 P001 等定位是 word/document.xml 中按 .//w:p 顺序从 1 开始计数，含空段和表格段落；TXT 的定位优先采用原文节标题。像素、文件字节数、段落数和哈希是资料元数据，不是模型维度或科研性能。

## 权威等级

| 等级 | 含义 | 使用边界 |
| --- | --- | --- |
| A | 最终模型唯一权威 | 仅 R01；决定四模块、公式、监督与推理数据流 |
| B | 本项目历史叙事或历史实现报告 | R02、R03、R04；可解释研究问题和演进，不能覆盖 R01 |
| C | 外部架构视觉参考或实验表格草案 | R05、R06、R07；不构成本模型组件或最终实证 |
| D | 最终 PDF 的配套查看图 | D01；用于视觉交叉核对，不能成为第二个模型权威 |

用户当前指令和 AGENTS.md 决定任务与表达约束；这里的等级只针对科研资料，不能用历史文档中的“已确定”改变最终模型。

## 文件身份清单

SHA-256 对原文件二进制字节计算，完整列出以便复核。

| ID | 相对路径 | 字节数 | SHA-256 |
| --- | --- | ---: | --- |
| R01 | references/UAV_RF_OSR_architecture_final_edit.pdf | 153262 | 60a3ed9ec5fd1e0c9ad17244a7efba5f36c3fc63544283767663503bfaf19e09 |
| R02 | references/论文核心叙事.txt | 50056 | 3aecd9a2b1a73b539ba6f63f990e048da21013a041c3c9dc926c7ca894549064 |
| R03 | references/DroneRFa开集识别框架与训练讲解报告.docx | 129458 | 5fb91a58c3ca28d91f31f7d951d76c72c53855d6ad372193533b7dda9918c067 |
| R04 | references/0f0b5984db05a472d695195944f2507.png | 215127 | f9656b17af75f54e220bc325599b114f9a6ffbb1f7dfd34e0fc8d00bb951ef19 |
| R05 | references/37810e634606d86cfbea7daad6135fe.png | 143092 | 0c08d4e989b72108ed699764662d2416218856438085c38ae45195faae85cf14 |
| R06 | references/3d636c7a141603e0f2c226210fead06.png | 108484 | 9986047ad08f1faba2c15d0d17d5b4b28235de5ff53365902663dfe6708b846f |
| R07 | references/ee5a8fc66b074626dddc480297c16c6.png | 198974 | ae1f956fd0350db2190b34b89ec41ea55ac0eee44852be053c8896dbc0be1a8d |
| D01 | workflow/materials/architecture-1.png | 418806 | c1f447896ddd8c924f7de074d0fec0240f45b6adfacd01f0d550da3903f6a0d5 |

## R01 最终模型架构

路径：[references/UAV_RF_OSR_architecture_final_edit.pdf](references/UAV_RF_OSR_architecture_final_edit.pdf)。等级 A。1 页，PDF 页面尺寸为 1600×780 页面单位；已读取文字并实际查看整页渲染。

**图内容。** 标题为 Hierarchical Predictive Reciprocal Learning。左侧 RF observations 展示 I/Q 观测经 STFT 得完整谱图 X，再经 Block masking 得 X_C；标签树为品牌到型号。主体有四个带编号区域：

1. Hierarchical discriminative learning：完整谱图进入 ResNet-18、Time Transformer、Frequency Transformer，经过 Fusion，分别由 MLP P_c、P_f 生成品牌粗特征与型号细特征；线性头对应 L_c 和 L_f+λ_i L_intra。
2. Class-conditional prediction：完整 X 进入 Target Encoder；遮盖 X_C 进入 Context Encoder。Target 标有 EMA / stop-grad；蓝色虚线 EMA 箭头由 Context 指向 Target。只选遮盖目标位置形成 Z_T。RF Predictor 接收上下文、类别与掩码位置嵌入；图中含 Conditional fusion、DW Conv + BN + ReLU、MLP projection。同品牌正确/错误条件用于困难负预测，监督标注为 L_pred+λ_m L_mis。
3. All-class residuals：细特征 z_f 与全部候选的有符号残差联合使用。依次为 Δ_k=Ẑ_T^(k)−Z_T、q_k=σ(−Δ_k/T)、q′_k=G_η(Flatten(q_k))、h=[z_f;q′_1;…;q′_K]、h̃=F_ω(h)。投影网络在候选间共享。
4. Reciprocal geometry：学习互反点 r_k，以同一个 h̃ 产生 s_k=S(h̃,r_k)，选 k*=argmax_k s_k；赢家分数 s_k*≥τ_k* 接受，否则输出 Unknown。S 与 L_rec 的具体形式未给出。

**用途。** 所有模型正文、架构重绘、公式、动画与学术核查的唯一模型基准。具体完整解释见 [RESEARCH.md](RESEARCH.md)。

**原件自身的限定。** 页脚明确写有 Illustrative features、Layer / projection details schematic、Reciprocal score and loss TBD。彩色谱图、token 数量、矩阵格数、空间散点和分数柱均为原理示意，不是最终模型实测输出，也不能据此数出真实维度或性能。M、D、K、d_f 仅为符号维度；没有提供它们的最终数值。

**冲突处理。** R02 的指数门控、R03 的原始波形 JEPA / SRE / 固定融合维度，以及外部截图中的机器人组件，均不得混入这张图的最终方案。R01 中前部 Fusion 输出与后部拼接式都使用 h 记号，讲解时须说明位置，不能把两者当作同一张量。

## R02 论文核心叙事

路径：[references/论文核心叙事.txt](references/论文核心叙事.txt)。等级 B。已全文阅读一至十三节，包括表格、普通文本公式和全部 5 个内嵌 SVG。

**全文内容。** 一节提出 Representation Shaping；二节组织 Introduction；三至五节分别讨论判别偏置、语义粒度与类别外几何；六节列候选贡献；七节把贡献对应到旧完整模型；八节拟定论文各部分；九节提出分析实验；十节给出汇报目录；十一节给出题目；十二节整合叙事；十三节标注当时已定与待完善项目。全文末尾的继续讨论选项也已读取。

**图内容。**

| 内嵌图 | 原文位置 | 实际内容 | 可用范围 |
| --- | --- | --- | --- |
| SVG 1 | 4.2 为什么层级学习适合这个问题 | Coarse A/B 中的型号簇及 Unknown A3 | 原理示意；可说明粗熟悉、细未知，不能认定真实 RF 簇必然嵌套 |
| SVG 2 | 5.3 Vector-wise Predictive Reciprocal Shaping | 困难 Unknown 经旧调制向互反点附近移动 | 历史门控思想的原理示意；不能作为最终 F_ω 的必然效果 |
| SVG 3 | 九 Figure 1 | Closed-Set Accuracy 与 OSR AUROC 散点、趋势和垂直差异 | 拟开展实验的原理示意，无真实数值 |
| SVG 4 | 九 Figure 2 | Known、Near Unknown、Far Unknown 得分分布 | 拟开展实验的原理示意，无实测分布 |
| SVG 5 | 九 Figure 3 | Before / After Modulation 的簇与互反点 | 历史调制假设的原理示意，无实测几何 |

**用途。** 可保留 Content → Granularity → Geometry 的问题链、Coarse-Familiar but Fine-Novel 的概念、对已有方法的公平比较要求，以及“实验完成后才写结果”的谨慎表达。有关外部论文的文字是该叙事的描述，本次没有读到这些论文原文，不能声称已独立核验其结论。

**与最终模型的冲突。**

- 第 5.3 节先对残差平方聚合，再用 q_k=exp(−Av_k)、u_k=z_f⊙q_k 做候选相关调制；第七、十二和十三节仍沿用此想法。R01 已改为有符号逐元素 Sigmoid、共享 G_η、全类拼接与 F_ω。
- “正确条件误差更小”“Unknown 残差较大”“调制后更接近互反点”等只能作为历史研究假设，不是样本级保证或最终实验结论。
- 文中给出的平方预测损失、层级总损失权重、错配 margin 关系和 Teacher 可冻结等说法，不能补全 R01 未明确的最终损失与训练计划。R01 的 Target 更新关系为 Context → Target 的 EMA。
- 原文把“向量级调制”标成当时已确定，不代表当前最终模型仍有乘法门控；图中文字与旧贡献标题需要随最终方案改写。

## R03 DroneRFa 历史训练讲解报告

路径：[references/DroneRFa开集识别框架与训练讲解报告.docx](references/DroneRFa开集识别框架与训练讲解报告.docx)。等级 B。完整 XML 提取、表格复核及唯一嵌图查看已完成；未进行文档排版逐页视觉验收。

**全文覆盖。** P001–P008 为标题、问题、图注及旧正式实验安排；P009–P049 为划分与层级标签；P050–P073 为两路输入与 Open-RFNet；P074–P095 为波形 JEPA、候选条件及诊断；P096–P121 为 SRE、融合、ARPL 和判决；P122–P173 为六个阶段、更新预算及优化器；P174–P198 为基线、消融、结果读法和来源。8 个表格依次是覆盖统计、近/远未知、两路输入、JEPA 阶段、残差到 ARPL 的形状、训练阶段预算、学习率、对照实验。没有遗漏表格中的空白基线说明项。

**嵌入图。** word/media/image1.png，1620×665，85837 字节，SHA-256 为 39823d84d54369dac12b78b3a98bcef4ecb2973ea62ee7b99988dc3a2986038b。关系 rId8 指向该图，图像说明与实际图一致：同一连续 I/Q 分成谱图和原始波形两路；谱图得粗/细特征，波形经 Student / Teacher 和候选 Predictor 得残差；SRE 后三组特征融合到 ARPL。图中的 128 维、384 维及候选数是**历史架构参数，不是最终模型参数或实测性能**。

**用途。** 记录早期实现思路、录制级划分意识、同窗对齐、验证校准及实验归因问题。报告中的样本规模、采样与 STFT 参数、token / 网络维度、参数量、训练轮数、EMA 日程和更新计数均仅作为**历史报告记载，未独立复现，非最终模型实证**。本索引不将它们转为最终模型配置。

**与最终模型的冲突。**

- P057–P069 与 P076–P079：旧预测分支直接读一维 I/Q 波形；最终 Target / Context 都读 STFT 谱图，分别为完整和 Block Masking 视图。
- P071–P072、P100–P118：旧 SRE 先在同一位置拼候选、投影并池化，再与粗/细特征拼成固定 384 维；最终是每候选完整 q_k Flatten 后共享 G_η，全类结果与 z_f 拼接，再经 F_ω；没有 z_c 直接拼入最终 h 的路径。
- P092、P117–P118：旧 MSE、hinge 错配、具体 ARPL 距离/内积/半径公式与系数不能移植。最终相应损失及 S 的形式待定。
- P120、P196：旧全局 τ 与校准读法不能替代最终赢家类别阈值 τ_k*；最终具体校准协议未冻结。
- P006、P123–P173 的 seed 0、阶段冻结策略和训练预算只能说明旧计划或旧报告声称的记录。现有七份材料未附其引用的协议正文、覆盖表、训练脚本及更新日志，无法独立核验。
- P006 说“七组”，实验表列有 Full Ours、Native、三个空白说明的基线以及三项消融，末尾又提两个 SRE 归因对照。旧实验清单未在本报告内完全闭合，不能据此生成最终已完成实验列表。

**实证状态。** 该报告含被作者称为实际的覆盖统计与更新数，但没有给出可核验的最终 PDF 模型性能表。其“怎样读结果”是协议说明，不是最终性能证据。

## R04 论文叙事组织截图

路径：[references/0f0b5984db05a472d695195944f2507.png](references/0f0b5984db05a472d695195944f2507.png)。等级 B。1866×1052，已实际查看全图。

**图内容。** 标题“七、整篇论文的叙事应该怎样组织？”。表格从 Introduction 的内容/粒度/几何 Motivation，经过 Related Work、Problem Formulation、层级 RF 表征、类别条件预测、预测一致性互反几何、训练与推理，到 Experiments 和 Conclusion。末行建议汇报围绕三个 Motivation 展开。

**用途。** 支持问题驱动的汇报顺序，解释论文结构与汇报结构的区别。

**冲突。** 本图属于尚待具体 Method 讨论的历史章节建议，既不定义最终评分/损失，也不能强制覆盖 R01 四模块或当前十章节网页。没有实测性能或实际参数。

## R05 Shared DiT 动作与未来预测截图

路径：[references/37810e634606d86cfbea7daad6135fe.png](references/37810e634606d86cfbea7daad6135fe.png)。等级 C。1338×614，已实际查看完整图及 Figure 2 图注。

**图内容。** Current / Goal 图像经 ViT Encoder 得潜在量，Shared DiT 分别接 Action Mode 与 Future Mode token；Action Head、Latent Head 输出动作与未来潜在表征。右侧 attention mask 对照双向动作注意力与因果前缀，图注说明未来查询可并行预测。

**用途。** 借鉴 token 排列、模式配色、局部放大、注意力矩阵和图注组织的视觉方法。

**冲突。** 本模型没有在 R01 中定义机器人动作生成、Goal 输入、Shared DiT、ViT 或这两种 attention mask。图中的 q_h 是外部查询 token，不是本研究的 q_k。只核查了截图，没有读取其所属论文全文或验证该外部模型；不能将其性能、组件或任务迁移为本模型证据。

## R06 主结果表草案

路径：[references/3d636c7a141603e0f2c226210fead06.png](references/3d636c7a141603e0f2c226210fead06.png)。等级 C。1345×645，已实际查看整表、列方向及表下注释。

**图内容。** “表3 主结果：本文方法与基线在 DroneRFb-Spectra 场景 I 上的开集性能”。列为已知 Acc.↑、AUROC↑、AUPR-U↑、FAR-U↓、OSCR↑；按通用基线、无人机射频方法及本文方法分组，含 MLS、OpenMax、ARPL、COSTARR、S3R、Open-RFNet、GE-OSR。**全部性能单元格均为横线，没有实测值。**

**用途。** 可借鉴精简实验表的结构、指标方向和缺失数据表达。注中“五个相同种子均值±标准差”“已知校准集 95% 接受率”是**实验协议草案，非结果数值或最终已执行协议**。

**冲突。** 图用 DroneRFb-Spectra，而 R03 用 DroneRFa；五种子草案与 R03 单划分报告也不相同。材料没有把它们统一为最终数据集与协议，不能自行合并。AUPR-U 与旧报告 AUPR-Out、FAR-U 与 FPR95 的定义也不能直接视为相同。本图不能支持“本文优于基线”。

## R07 JEPA-WAM 机器人架构截图

路径：[references/ee5a8fc66b074626dddc480297c16c6.png](references/ee5a8fc66b074626dddc480297c16c6.png)。等级 C。1416×794，已实际查看完整图与 Figure 3 图注。

**图内容。** 左为 Transition Prediction，V-JEPA 2.1 的 Target / Current Encoder、LLM as Predictor、MLP 与 Future Alignment Loss；右为 Action Generation，含 Action Expert (DiT)、Cross-Attention、Self-Attention 与 Flow Matching Loss。下方有全局/腕部图像、任务文本、action placeholder、proprio、future tokens 和 noisy actions。图注称该外部 target 分支仅训练使用。

**用途。** 借鉴分区边界、训练损失虚线、潜在 token、跨模块条件连线及科学图注。

**冲突。** R01 不包含 V-JEPA、LLM、语言任务、机器人动作专家或 flow matching。该截图“Target 仅训练使用”的结论尤其不能移植：最终 HPRL 推理需要 Z_T 来形成全类别残差，Target 前向必须保留。本次只读了截图，未核查所属论文全文；图中文字的模型规格不属于本模型参数。

## D01 必查配套架构图

路径：[workflow/materials/architecture-1.png](workflow/materials/architecture-1.png)。等级 D。2560×1248，已实际打开完整图，并与 R01 原 PDF 的整页内存渲染交叉查看。整体分区、关键连线、公式、损失标注和页脚限定一致。

它是查看证据，不是独立模型来源；即使未来配套图片与 PDF 不一致，也必须回到原 PDF 确认。尤其注意：蓝色虚线为 EMA，红色虚线为训练监督，实线为特征/推理流；细特征从上方进入全类拼接，Z_T 与 Ẑ_T^(k) 同时进入有符号残差。

## 交接结论与未覆盖范围

七份材料均已实际阅读；PDF、四张独立图、配套图、DOCX 唯一嵌图及 TXT 五个 SVG 均已实际查看。没有把未提供的引用论文、旧实验协议、旧代码或日志声称为已读。没有获得最终模型可核验的真实性能、消融或实测嵌入分布。

最终解释、完整模型核对项见 [RESEARCH.md](RESEARCH.md)；网页需求及原有验收要求的转述见 [PROJECT_SPEC.md](PROJECT_SPEC.md)；仍待确定的技术与实证见 [research-open-items.md](reports/research-open-items.md)。这些派生文档均不能替代 R01。
