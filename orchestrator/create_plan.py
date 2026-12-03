"""Bootstrap-owned bounded project DAG and per-session prompts."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
tasks=[]

def add(tid,role,deps,text,allowed,outputs=None,**kw):
    prompt=f'prompts/{tid}.txt'
    (ROOT/prompt).write_text(text.strip()+'\n',encoding='utf-8')
    tasks.append(dict(id=tid,role=role,deps=deps,prompt=prompt,allowed=allowed,outputs=outputs or allowed,**kw))

def review(tid,role,deps,text,repair_allowed,images=None,minimum=None,**kw):
    path=f'reports/{tid}.json'
    add(tid,role,deps,text,[path],[path],report=path,images=images or [],repair_allowed=repair_allowed,minimum_scores=minimum or {},**kw)

authority='''
最终唯一模型权威 references/UAV_RF_OSR_architecture_final_edit.pdf。必须实际查看附图 workflow/materials/architecture-1.png，同时读取原PDF。历史文档只作历程。禁止原始I/Q JEPA、SRE三路384维、候选相关指数门控作为最终方案。最终 Δ_k=Ẑ_T^(k)−Z_T；q_k=σ(−Δ_k/T) 是有符号逐元素单调递减变换；共享 G_η(Flatten(q_k))；h=[z_f;q′_1;…;q′_K]；h̃=F_ω(h)；s_k=S(h̃,r_k)，k*=argmax s_k，s_k*≥τ_k*接受否则拒识。S与L_rec具体形式待定。Target看完整STFT谱图、Context看BlockMasking谱图、EMA由Context到Target且stop-grad、只选遮盖目标位置；类+掩码位置embedding；同品牌困难负条件。品牌粗监督L_c，型号细监督L_f+λ_i L_intra；预测L_pred+λ_m L_mis，具体形式勿编造。图形数值若人工构造须显式原理示意，所有优势均研究假设，不能让正确条件必然最小残差或未知必然高残差。
'''
abi='''
固定组件契约：每页默认导出 React component，props 为 {step:number,replayKey:number}，类型从 src/types.ts 导入 ChapterProps。每页在 src/chapters/ 中，自己独立 css 文件。文件名 Opening.tsx, OpenWorld.tsx, Beyond.tsx, Predictive.tsx, Hierarchy.tsx, Geometry.tsx, Evolution.tsx, Architecture.tsx, Evidence.tsx, Conclusion.tsx。章节索引0到9，step整数0到4；Space推进0..4，最后一步Space进入下章；方向键仅切章，R将当前step重置0并增加replayKey，重新进入章节必须step0。URL ?chapter=8&step=2 应支持固定初始画面（chapter 1-based），测试与截图使用此接口。App舞台固定1920×1080设计坐标，以整舞台统一缩放到窗口并居中，16:9不裁切；所有字号按设计坐标，正文≥25px，小注≥18px，图内关键字≥19px。stage固定占满设计坐标；header top 38, page content safe y=125..944, footer y=1000。每页根元素 className='chapter chapter-{name}'，不能再次嵌入全局导航。
公共组件接口：从 src/components/Science.tsx import {Formula,Spectrogram,TokenStrip}。Formula props {tex:string,className?:string} 使用本地KaTeX renderToString，Spectrogram props {masked?:boolean,className?:string,seed?:number}为确定性示意SVG，TokenStrip props {color?:string,count?:number,className?:string}。不依赖公共组件也可手绘本页高质量SVG。全局CSS变量 --ink:#152735,--muted:#607282,--paper:#f7f9fb,--blue:#3e73ce,--teal:#168b8e,--purple:#8b69c3,--gold:#b47b36,--unknown:#d65a49。仅用自己页面作用域CSS防止全局污染。不改App/Science/全局CSS。每页需科学图占主体，重点少而清晰，不堆卡片。
'''
art='''
这是10分钟现场科研汇报，不是SaaS网站。Apple Keynote镜头+Distill科学解释；深海军蓝开场结尾，中间清澈浅灰白。大排版、独特构图、精确SVG、科学上有意义的动效。默认构图必须已经精彩且讲得通，step逐步揭示逻辑，不让观众等长动画。空间与热力图有纹理细节，但标明示意。避免普通圆角卡片列表、巨大无效留白、小字堆积、装饰粒子/发光边框。向PDF靠拢技术关系，视觉需要原创重绘。必要动效CSS/SVG即可，不强行3D。离线，无CDN/远程资源。专业英文+中文主解释，最多少量一行脚注。允许系统中文字体但选定英文字体应本地打包。
'''
abi += '''\n页内 step 的科学语义与讲解顺序以已通过独立审查的 STORYBOARD.md 为准，并与 DESIGN.md 对应。任务提示中的镜头序列是初始建议；遇到次序差异时按统一分镜调整，保留全部科学要求。固定组件 API、文件所有权、0..4步数和导航契约保持不变。\n'''

add('research','Research Session',[],authority+'''
实际阅读 references/ 所有7份材料，包括四张无语义文件名图片（本次附图）以及docx（用zipfile/XML提取全文与图片，必要时查看）。逐文件建立 REFERENCE_INDEX.md：路径、hash、图内容、用途、权威等级、和最终模型冲突。编写 RESEARCH.md 权威四模块数据流、公式、训练/推理区别、完整模型核对清单、历史差异；PROJECT_SPEC.md 需求、边界与测试契约；reports/research-open-items.md 待定技术与真实实验缺失清单。必须完整阅读，不能声称未读材料已核查。真实结果如只在历史报告出现，不移植为最终模型实证。优先用Python标准库/pymupdf。
''',['RESEARCH.md','REFERENCE_INDEX.md','PROJECT_SPEC.md','reports/research-open-items.md'],images=['workflow/materials/architecture-1.png','references/0f0b5984db05a472d695195944f2507.png','references/37810e634606d86cfbea7daad6135fe.png','references/3d636c7a141603e0f2c226210fead06.png','references/ee5a8fc66b074626dddc480297c16c6.png'])
review('research-review','Academic Reviewer',['research'],authority+'''
你必须直接查看最终PDF与所有必要原资料，不能只信RESEARCH。核查RESEARCH/REFERENCE_INDEX/PROJECT_SPEC及待定清单，逐项引用实际证据，尤其有符号残差与Teacher数据流。只写报告。对未经证实的细节明确待定，不能强行发明内容。如果无重大问题应通过。
''',['RESEARCH.md','REFERENCE_INDEX.md','PROJECT_SPEC.md','reports/research-open-items.md'],images=['workflow/materials/architecture-1.png'])
add('narrative','Academic Narrative Session',['research-review'],authority+'''
读取研究规范及用户要求，写STORYBOARD.md和TALK_SCRIPT.md。十章明确各自科学论点、独特画面、step0..4每步讲什么、每章预计时间、过渡。总时长≤570秒，预留30秒操作，旗舰模型约120秒。完整中文讲稿自然口语、保留英文核心术语，包含每步Space/右键操作。主线Content→Granularity→Geometry，要公平介绍学习目标差异；不要把未验证假设说成结果。实验页若缺真实最终结果只展示待验证协议/空位。最后核心英文句完整出现。必须实用可照读，不只是大纲。
''',['STORYBOARD.md','TALK_SCRIPT.md'])
add('creative','Creative Director Session',['research-review'],art+abi+'''
编写DESIGN.md，给每章具体构图、字号/字体、留白、科学插图、step的动效/镜头语言、投影可读性、3分辨率验收。设定不同章节构图，旗舰采用可缩放SVG大图+局部镜头、完整数据路径、紧凑说明。不要生成网页代码。必须遵守固定组件契约，在设计中明确这些约束。给Opening/Predictive/Architecture三个高保真样板可实施规范。
''',['DESIGN.md'])
review('design-review','Narrative and Design Reviewer',['narrative','creative'],authority+art+'''
审查STORYBOARD、TALK_SCRIPT、DESIGN是否完整可实施、570秒内、三动机递进、与最终模型一致。此阶段没有网页截图，不得声称网页视觉已验收；只评设计规范与科学叙事。为后续样板给明确实现门槛。scores academic/narrative/design 各25，engineering10，可对规范评分但不代替网页评分。
''',['STORYBOARD.md','TALK_SCRIPT.md','DESIGN.md'],images=['workflow/materials/architecture-1.png'])
add('foundation','Foundation Session',['design-review'],art+abi+'''
实际创建React+TypeScript+Vite项目（根目录已有Git和科研文件，不清空）。用npm安装react/react-dom/katex，dev依赖typescript/vite/@vitejs/plugin-react/@types/react/@types/react-dom/@types/katex/@playwright/test。可用本地打包@fontsource/inter或类似少量字体。禁止CDN。创建package.json/package-lock.json/index.html/tsconfig*.json/vite.config.ts/src/main.tsx/src/App.tsx/src/styles.css/src/types.ts/src/components/Science.tsx，以及10页最小stub和对应css（后续会替换）。App包含精简HPRL LAB header、章节号与主题、底部10点/章节导航、进度与快捷键、F全屏按钮。←→/Space/F/R/Home/End，忽略输入与按键重复。舞台统一等比缩放，浏览器窗口有多余区域填背景。保持chapter/step URL随交互更新；data-testid='stage'，data-chapter/step可供测试；页面预留低调'原理示意 / 非真实模型输出'。
创建 scripts/capture.mjs 与 scripts/verify.mjs（Bootstrap授权此任务建立测试基线，此后其他任务不得降低标准）。Playwright用系统Chrome/Edge executablePath，若无可用则npx playwright install chromium。脚本自己启动Vite/preview临时端口，结束清理自己子进程。capture --scope prototypes|final 自动生成每章3分辨率1366/1920/2560的全页截图，prototype只1/4/8章，还要step0/2/4关键帧；固定文件名 screenshots/<scope>/chapter-XX-<width>-stepN.png。用Python/Pillow生成三分辨率contact sheets，包含实际截图及章节标签。verify实际测试构建产物离线：先HTTP加载所有资源，再setOffline(true)遍历全部10章所有状态，键盘/全屏/重播/回返/控制台/资源失败/适配；另启动context route阻止非localhost请求验证首屏以及全部章节冷加载无远程依赖。明确记录离线测试范围。使用node assert，不写镜像实现无意义测试。输出reports/engineering-actual.json，包含每条check实际结果及截图路径。npm scripts: dev/build/typecheck/test/capture。添加Start-HPRL.ps1、Start-HPRL.cmd，离线启动应使用已构建dist与本地Python HTTP（不能运行时npm联网）。创建scripts/serve.py安全本地静态服务只监听127.0.0.1；点击cmd可打开浏览器。安装构建实际验证。不要提前实现其他页，用stub即可。
''',['package.json','package-lock.json','index.html','tsconfig.json','tsconfig.app.json','tsconfig.node.json','vite.config.ts','src','scripts','Start-HPRL.ps1','Start-HPRL.cmd'],outputs=['package.json','package-lock.json','index.html','src/App.tsx','src/styles.css','src/types.ts','src/components/Science.tsx','scripts/capture.mjs','scripts/verify.mjs','scripts/serve.py','Start-HPRL.ps1','Start-HPRL.cmd'],timeout=2400)
add('opening','Opening Session',['foundation'],authority+art+abi+'''
仅实现Opening.tsx+Opening.css。深海军蓝科学开场，左侧极有力量的大标题 Beyond / Closed-Set / Discriminability，中文副题。右侧大型高精度SVG连续研究链：无人机实体→RF传播波前→I/Q波形→STFT谱图→潜在点云，用step推进镜头/重点：0无人机实体与问题，1 RF/IQ，2 STFT，3latent，4完整标题与三维主线。不是装饰粒子，SVG波形/时频纹理必须精致；无人机不能用emoji，手绘精确俯视结构。最后状态也保持画面丰富。深色独特构图，页码与公共nav由App负责，科学主标题不能被遮挡。查看DESIGN。安装npm ci（若本worktree缺node_modules）并typecheck/build确认。
''',['src/chapters/Opening.tsx','src/chapters/Opening.css'])
add('predictive','Predictive Learning Session',['foundation'],authority+art+abi+'''
仅实现Predictive.tsx+Predictive.css。高保真思想对比页：判别看标签、重建看输入、预测看潜在结构，和类别条件预测。step0三范式漂亮学术示意，step1镜头突出mask/完整两路，step2潜在目标tokens与候选条件c_k，step3预测token对齐和有符号残差矩阵，step4解释残差作为联合表征证据的研究假设。不要重建原谱图作为JEPA。支持本页小型类条件选择按钮，改变示意残差但正确条件不保证最小，明确人工示例。主图大、公式清楚，三面板不能成为模板卡片。避免占用>820px高度或小字；附小注研究假设待验证。实际typecheck/build。
''',['src/chapters/Predictive.tsx','src/chapters/Predictive.css'])
add('architecture','Architecture Session',['foundation'],authority+art+abi+'''
仅实现Architecture.tsx+Architecture.css。这是旗舰，必须可独立讲120秒。原PDF只是权威参照，必须重新绘制原创精密SVG架构，不能嵌PDF截图或普通无细节方框。全局图有4个有序区域：上下双分支（层级与预测）→紫色全类残差与联合表征→金色互反/拒识。图内模块要有局部立体张量、真实可辨认谱图/Mask/Token/残差矩阵、connector箭头、图例；线不能穿文字。分级展示本地相机viewBox：step0全景，step1聚焦层级Open-RFNet三域和监督，step2Teacher/Context/Predictor及EMA/条件与训练损失，step3残差Δ→Sigmoid→Flatten→共享Gη→全类拼接z_f→Fω，step4互反点→S→argmax→类阈值→Known/Unknown。每step清楚写当前科学解释+关键公式，其余图按空间关系仍可理解。可用顶部4模块按钮/全景按钮切焦点，与Space状态协调，但不要加入复杂仪表盘。用SVG viewBox transform transition实现可控镜头，全部在800高主区域以内。重点方向/数据支路要真实准确，z_c只辅助监督、z_f进入拼接。RF predictor细节conditional fusion / DWConv BN ReLU / MLP，训练L_pred+λ_mL_mis，EMA虚线Context→Target，SG。s具体公式待定需显示小注，不能随意定义ARPL距离。
实际读RESEARCH和权威图，typecheck/build。注意13xx视口全景标签不能太小，聚焦时足够大。原理示意始终明确。
''',['src/chapters/Architecture.tsx','src/chapters/Architecture.css'],images=['workflow/materials/architecture-1.png'],timeout=2400)
add('prototype-capture','Prototype QA Capture',['opening','predictive','architecture'],'''
只读取已实现网页，npm ci（缺依赖时），npm run typecheck与build，运行node scripts/capture.mjs --scope prototypes，实际生成指定三个样板在三分辨率step0/2/4截图和contact sheets。脚本若失败不得改验收脚本；在reports/prototype-capture.json中准确报告失败和证据。若脚本正常，报告实际执行命令、输出截图、控制台错误、运行Git版本。只允许写screenshots/prototypes/和reports/prototype-capture.json。
''',['screenshots/prototypes','reports/prototype-capture.json'],outputs=['screenshots/prototypes/contact-1366.png','screenshots/prototypes/contact-1920.png','screenshots/prototypes/contact-2560.png','reports/prototype-capture.json'],timeout=1800)
prototype_images=['screenshots/prototypes/contact-1366.png','screenshots/prototypes/contact-1920.png','screenshots/prototypes/contact-2560.png','screenshots/prototypes/chapter-08-1920-step3.png']
review('prototype-review','Independent Academic and Visual Reviewer',['prototype-capture'],authority+art+'''
严格独立审查三个高保真样板Opening/Predictive/Architecture。必须实际查看附加contact sheets与每页1920关键帧（用view_image打开更多具体截图；不只读代码）；最终模型直接对原PDF。优先把当前最有证据的重大问题一次列全，不能因纯偏好无限磨颜色。明确图上溢出/重叠、小字、架构方向、错误断言；若总体达到高水平需通过。scores key academic/narrative/visual 各0..25,interaction0..15,engineering0..10；通过要求academic/narrative/visual>=22.5，总分>=90。只评实际样板，不因为其余页面还是stub拒绝。issues必须具体可修，图上/代码证据。附images_viewed真实观察。修复需要新截图后才能复审。
''',['src/chapters/Opening.tsx','src/chapters/Opening.css','src/chapters/Predictive.tsx','src/chapters/Predictive.css','src/chapters/Architecture.tsx','src/chapters/Architecture.css','screenshots/prototypes','reports/prototype-capture.json'],images=prototype_images+['workflow/materials/architecture-1.png'],minimum={'academic':22.5,'narrative':22.5,'visual':22.5,'total':90},repair_prompt='prompts/repair-visual.txt',timeout=1800)
add('context-pages','Open World and Perspective Session',['prototype-review'],authority+art+abi+'''
实现OpenWorld.tsx/css与Beyond.tsx/css。OpenWorld以大型可交互SVG分类空间呈现Known簇与多位置Unknown样本，step从仅已知→引入未知→闭集把未知划入已知→开集额外拒识要求→核心问题；图注明原理示意，不保证未知集中中心。切换闭集/开集按钮可解释，不用凭空阈值证明性能。大观点Which known class? / Known or unknown?。Beyond是叙事转折，承认现有特征提取、判别与拒识研究进展，用从Feature Extraction跨向Representation Shaping的连续视觉，三个精确维度Content/Granularity/Geometry逐步展开，三条研究问题形成递进；不用方法性能排名。不要和其他页重复构图。
''',['src/chapters/OpenWorld.tsx','src/chapters/OpenWorld.css','src/chapters/Beyond.tsx','src/chapters/Beyond.css'])
add('granularity-pages','Hierarchical and Evolution Session',['prototype-review'],authority+art+abi+'''
实现Hierarchy.tsx/css与Evolution.tsx/css。Hierarchy大品牌-型号语义树与嵌套空间语义缩放，step依次flat→brand/model→同品牌未知A3（coarse-familiar fine-novel）→同品牌错误条件A2 vs正确A1→与潜在预测协同（假设待实验证明）。已知型号A1,A2,B1及未知A3,C1要语义清晰，品牌并非RF相似性的事实保证。可交互粒度按钮，但不产生虚构预测结果。
Evolution做三种设计取舍漂亮并列/连续信息路径：标量预测误差压缩符号结构，候选向量调制为历史思路，全类别有符号残差保留候选维度并联合几何。step0问题→1标量→2调制→3最终全类→4总结tradeoff。明确这些是设计对比，无真实性能排序；历史方案清楚标出，不能把门控混入最终模型。
''',['src/chapters/Hierarchy.tsx','src/chapters/Hierarchy.css','src/chapters/Evolution.tsx','src/chapters/Evolution.css'])
add('geometry-ending','Geometry, Evidence and Conclusion Session',['prototype-review'],authority+art+abi+'''
实现Geometry.tsx/css、Evidence.tsx/css、Conclusion.tsx/css。Geometry以大二维几何空间连续切换分类边界/正向原型/互反点和类别外空间，step0..4解释目标差异，不暗示未知一定中心；互反不等于类中心，评分具体形式待定，引用抽象S，不发明距离式。不同模式中同一数据点ID连续移动/复用，未知分散多个区域。科学示意清楚标注。
Evidence先查RESEARCH真实最终实验是否存在；如没有，就做有诚意且视觉精致的验证路线和空白结果占位：主结果AUROC/OSCR、Content消融、Near/Far unknown、Geometry分析，所有数值标'待真实实验'而非0或虚构曲线。不把历史训练数值作为最终证据，不要大表格或复杂面板。step推进三个Motivation对应证据。
Conclusion深色收束，三种学习的视觉从三方向形成同一联合表征，科学含义与开场呼应。大排版What / At what granularity / How，最后完整英文核心句与中文核心句。研究旨在/待验证措辞。不同页面构图有变化，typecheck/build。
''',['src/chapters/Geometry.tsx','src/chapters/Geometry.css','src/chapters/Evidence.tsx','src/chapters/Evidence.css','src/chapters/Conclusion.tsx','src/chapters/Conclusion.css'])
add('integration','Integration Session',['context-pages','granularity-pages','geometry-ending'],authority+art+'''
统一全部十章与App的术语、字体、字号、转场、快捷键与页面安全区。实际npm ci、typecheck、build，再启动本地用Playwright获取初步截图（只允许写screenshots/integration），看每页并修复集成产生的真实布局/交互问题。你可以改src/，但不要推翻已经审查的样板或门禁。完善README.md、TALK_SCRIPT.md与操作说明，讲稿≤570秒，每页step一致，最后30秒余量。用户无需模型/API/联网。确保Start-HPRL.ps1/cmd可用已构建dist离线启动。不要修改scripts/verify/capture验收标准；若发现其缺陷写reports/integration-notes.md留证据。主稿中文为主，公式有一致符号。输出reports/integration-notes.md已解决项/待定项。
''',['src','README.md','TALK_SCRIPT.md','Start-HPRL.ps1','Start-HPRL.cmd','scripts/serve.py','screenshots/integration','reports/integration-notes.md'],outputs=['README.md','TALK_SCRIPT.md','reports/integration-notes.md'],timeout=2400)
add('final-capture','Final Automated Verification Session',['integration'],'''
独立实际验证当前完整网页。npm ci（缺依赖），npm run typecheck、npm run build、node scripts/verify.mjs、node scripts/capture.mjs --scope final。不能改源码/测试门禁来掩盖失败。生成screenshots/final/每章三分辨率step0/2/4截图与三contact sheets，reports/engineering-actual.json和reports/final-capture.json精确记录全部结果。若任一失败，必须报告真实失败，不伪造通过。必要修复交由独立修复任务。不能依赖CDN，实际离线浏览器测试必须完成。报告不能把自动化通过说成主观视觉验收。
''',['screenshots/final','reports/engineering-actual.json','reports/final-capture.json'],outputs=['screenshots/final/contact-1366.png','screenshots/final/contact-1920.png','screenshots/final/contact-2560.png','reports/engineering-actual.json','reports/final-capture.json'],timeout=2400)
review('final-academic','Final Independent Academic Reviewer',['final-capture'],authority+'''
最终全新独立学术审查。直接读取全部必要原始资料并查看最终PDF图，不只信RESEARCH。核查全部src/十章、科学公式、训练/推理流、示意声明、讲稿、证据页、历史方案区别。核查核心科学问题三动机与假设/结论边界。无虚构实验数据；互反评分/损失TBD，不能把品牌标签当RF相似性定论。发现一票否决项passed=false。scores academic/narrative各25；必须各≥22.5。对其余维度可不评分，不能代替视觉审查。提供逐项证据和未核实事项。
''',['src','RESEARCH.md','STORYBOARD.md','TALK_SCRIPT.md','reports/research-open-items.md','screenshots/final','reports/engineering-actual.json'],images=['workflow/materials/architecture-1.png'],minimum={'academic':22.5,'narrative':22.5},repair_prompt='prompts/repair-final.txt',timeout=1800)
review('final-visual','Final Independent Visual Reviewer',['final-capture'],art+'''
最终全新独立视觉审查。必须实际查看所有10章三分辨率contact sheets和各页关键帧，不只看代码。使用view_image看原图（尤其1366最小分辨率、旗舰step0/1/2/3/4及Predictive）。附图仅入口，其他截图在screenshots/final/。检查第一焦点、独特构图、投影字清晰、scientific figure细节、图线与文字无交叉重叠、中文公式不裁切、每步动画可控有意义。不能因为审美偏好无证据要求重写；具体问题要路径、位置、表现和合理修改。scores visual0..25,interaction0..15；visual>=22.5且interaction>=13.5方可通过。其他维度不要凭空评分。报告包含images_viewed真实逐张观察，明确主观评分边界。没有真看图片禁止通过。
''',['src','screenshots/final','reports/engineering-actual.json'],images=['screenshots/final/contact-1366.png','screenshots/final/contact-1920.png','screenshots/final/contact-2560.png','screenshots/final/chapter-08-1920-step3.png'],minimum={'visual':22.5,'interaction':13.5},repair_prompt='prompts/repair-final.txt',timeout=1800)
review('final-engineering','Final Independent Engineering Reviewer',['final-capture'],'''
最终全新独立工程审查。读取scripts/verify.mjs和capture.mjs、reports/engineering-actual.json，亲自npm run typecheck/build/test（可在本worktree生成未追踪dist/node_modules，不改门禁），实际验证10章、快捷键、Space最后一步切页、F全屏、R、回返动画、1920/2560/1366等比适配、console与资源、离线冷加载无外网依赖及离线遍历。测试输出可仅写本报告，不覆盖已有自动报告。原始资料哈希与索引一致。Windows一键脚本安全、本地监听、无CDN、运行时不联网。确认实际能重播，animation不无限阻塞。评分engineering满分10，通过须≥9。不把未测事项标通过。只写指定独立审查JSON，不能改测试或源代码。
''',['src','Start-HPRL.ps1','Start-HPRL.cmd','scripts/serve.py','screenshots/final','reports/engineering-actual.json'],minimum={'engineering':9},repair_prompt='prompts/repair-final.txt',timeout=2400)
add('delivery','Final Delivery Integration',['final-academic','final-visual','final-engineering'],'''
最终集成并交付说明，只可修改README.md、DELIVERY.md、reports/final-acceptance.json，不能改源码来逃过审查。读取所有最终独立报告和自动报告，以最新复审为准；真实汇总academic/narrative/visual/interaction/engineering五项计分，总目标≥90，各前三≥22.5。核查无一票否决；图像已真看、离线已实际测。若有阻塞，passed=false，明确剩余工作，不得宣称完整交付。区分实际完成/实际通过/未经验证/原理示意/待真实数据/已知问题。README说明一次启动网页、键盘、演讲路线、开发构建、调度暂停恢复/安全停止、原始资料不变、会话ID日志位置、预算。DELIVERY写紧凑中文使用和验收索引，含完整启动路径与离线说明。final-acceptance.json包含task_id,reviewer_role,git_version,passed,scores,evidence,issues,unverified（严格schema），但本任务不是独立审查替代。必须准确引用真实报告，不凭空打分。
''',['README.md','DELIVERY.md','reports/final-acceptance.json'],outputs=['README.md','DELIVERY.md','reports/final-acceptance.json'],timeout=1200)

(ROOT/'prompts/repair-visual.txt').write_text('''新建独立修复会话。逐条读取指定报告，只修有证据的问题，优先学术/运行/旗舰/严重布局。不得改调度规则/验收测试/报告历史。src可写范围由任务限定。需要npm ci（缺node_modules时）、typecheck/build；对视觉修复必须运行node scripts/capture.mjs --scope prototypes，重新生成同名截图供全新复审，不能沿用旧截图。若脚本问题导致生成失败，准确留证据，不能假装截图更新。全部只写本worktree。\n''',encoding='utf-8')
(ROOT/'prompts/repair-final.txt').write_text('''新建独立最终修复会话。读取指定真实审查JSON，修复全部有证据的blocker/major及合理minor。不得改调度规则、脚本验收标准和历史审查报告。保留研究TBD，不能编造。执行npm ci（缺依赖）、typecheck/build，再node scripts/verify.mjs与node scripts/capture.mjs --scope final，必须更新同名真实截图与reports/engineering-actual.json，供新会话复审。只改任务允许路径，不能写共享根。\n''',encoding='utf-8')
# Ensure image inputs exist before attaching them, and make final acceptance a real gate.
for task in tasks:
    if task['id']=='foundation':
        task['allowed'] += ['reports/engineering-actual.json','screenshots/prototypes','screenshots/final','screenshots/verification']
        pp=ROOT/task['prompt']
        pp.write_text(pp.read_text(encoding='utf-8').replace('还要step0/2/4关键帧','还要step0/1/2/3/4关键帧')+'\nverify.mjs必须支持 --report <path>，默认reports/engineering-actual.json；工程审查可传 --report tmp/engineering-review.json 避免覆盖非授权报告。所有10章最终截图均含step0/1/2/3/4，尤其chapter-08-1920-step3.png必须存在。\n',encoding='utf-8')
    if task['id'] in ['prototype-capture','final-capture']:
        pp=ROOT/task['prompt']; pp.write_text(pp.read_text(encoding='utf-8').replace('step0/2/4','step0/1/2/3/4'),encoding='utf-8')
    if task['id']=='delivery':
        task['report']='reports/final-acceptance.json'
        task['minimum_scores']={'academic':22.5,'narrative':22.5,'visual':22.5,'interaction':13.5,'engineering':9,'total':90}
        task['repair_allowed']=['README.md','DELIVERY.md','reports/final-acceptance.json']
    if task['id']=='prototype-review': task['repair_allowed']=['src','screenshots/prototypes','reports/prototype-capture.json']
    if task['id']=='final-engineering':
        pp=ROOT/task['prompt']; pp.write_text(pp.read_text(encoding='utf-8').replace('亲自npm run typecheck/build/test','亲自npm run typecheck/build及node scripts/verify.mjs --report tmp/engineering-review.json（不要覆盖reports/engineering-actual.json）'),encoding='utf-8')
(ROOT/'workflow/plan.json').write_text(json.dumps({'tasks':tasks},ensure_ascii=False,indent=2),encoding='utf-8')
print(f'Created {len(tasks)} bounded project tasks')
