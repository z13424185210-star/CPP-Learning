from pathlib import Path
import copy
import json

root = Path(__file__).resolve().parents[1]
old = {task['id']: task for task in json.loads((root/'workflow/plan.json').read_text(encoding='utf-8'))['tasks']}
tasks = []
authority = '''先读 AGENTS.md、RESEARCH.md 及 VISUAL_UPGRADE.md（若已存在）。第二阶段用户全文位于 AUTHORITATIVE_PROJECT/workflow/PHASE2_REQUEST.txt，方法原论文核对见 AUTHORITATIVE_PROJECT/PHASE2_RELATED_WORK.md，两者是只读 Bootstrap 输入。最终架构只以原 PDF 和其渲染图为准。所有模型图示、演示值须清晰标注原理示意；禁填未知公式、性能、维度。保留本地资源与五步控制。'''
visual = '''用真实短时序呈现科学因果：对象生成、位置变化、邻接关系或视角变化。避免只有颜色/边框/透明度变化。动效可跳过、快速切步中断和重播，遵循 prefers-reduced-motion；直达同一步和顺播稳定终态一致，每个稳定状态单独看得懂。保留16:9及1366可读性。新 css 作用域严格限定。'''

def add(id, role, deps, prompt, allowed, outputs=None, **extras):
    filename = f'prompts/phase2-{id}.txt'
    (root/filename).write_text(authority+'\n'+prompt.strip()+'\n',encoding='utf-8')
    task = dict(id=id,role=role,deps=deps,prompt=filename,allowed=allowed,outputs=outputs or allowed,**extras)
    tasks.append(task)
    return task

def chapters(*names):
    return [f'src/chapters/{name}.{ext}' for name in names for ext in ('tsx','css')]

def review(id, role, deps, prompt, images, repair_paths, **extras):
    report=f'reports/{id}.json'
    return add(id,role,deps,prompt,[report],report=report,images=images,repair_allowed=repair_paths,**extras)

arch_image='workflow/materials/architecture-1.png'
docs=['VISUAL_UPGRADE.md','DESIGN.md','STORYBOARD.md']
add('upgrade-design','独立视觉叙事设计',[], '''
读外部审查结论和候选真实历史截图（附图）及权威架构图。设计十章五步，有当前目标/开端/过渡/终态、保留科学对象、触发方式、可跳过/减弱动效和转场节奏。重点交付01/03/04/05/06/07/08的不同主构图、连续科学变换与记忆点；02误拒/误接保持，09精简，10收束。移除旧 step0 完整揭示限制，更新 DESIGN/STORYBOARD 的冲突条款，以状态可独立理解代替。卡点保留120秒架构、总约570秒。明确 Motion CSS/React 可实现路径，设计不改前端。设计指南应集中实际画面而不重复 RESEARCH。''',
docs,images=['screenshots/prototypes/contact-1920.png',arch_image])
review('upgrade-creative-review','独立创意设计审查',['upgrade-design'],'''
对照基线实际图和第二阶段用户任务，审查设计是否可执行、不同构图是否真实不同、每章关键帧和动作是否讲清科学。分别核查01的信号-STFT关系、04三种学习目标、05语义粒度、06示意几何、07历史与最终、08共享投影与一体相机、09诚实证据、10中英收束。定性判据落实到状态和真实过程，避免只用分数判定；此门禁只评设计可行性。''',['screenshots/prototypes/contact-1920.png',arch_image],docs)

design=['upgrade-creative-review']
add('upgrade-opening','独立开发 开场／转场／结尾',design,visual+'''
负责01、10和公共转场。01大尺度SVG无人机/通信景深，镜头到 I/Q 窗，最好实际由同一确定性合成复信号算短时傅里叶变换（Hann、固定窗、归一过程明确标为示意），由窗位置驱动谱图列揭示，最后转向示意潜在表征并完整明示中文研究主题、HPRL 和三问。10轨迹按顺序生长与合流，保留完整用户英文句和中文，注明实验待验证。App 使用轻量出入场效果并保护五步 URL、键盘与路由行为。无服务端，不装依赖。跑 npm build 与临时截图。''',
chapters('Opening','Conclusion')+['src/App.tsx','src/styles.css'],build_env=True,browser_qa=True,timeout=2700)

add('upgrade-context','独立开发 开放世界／方法思想／证据',design,visual+'''
02固定示意点集中分阶段生成已知空间、引入未知、绘制强制决策区/箭头，再增加含误拒和误接的开集决策，保留可操作样本。03基于只读 PHASE2_RELATED_WORK.md 的原论文将现有方法思想映射到表征内容、粒度和几何，渐生成方法—问题连接，不排名、不移植 IG-OpenMax。02/03同一状态直达/顺播/重播语义终态一致，特别实测02 step2。09清晰简洁说明如何否定三个假设和怎样校准/拆分；保留真实结果待填，不增加空表堆叠。跑 npm build 与临时截图。''',
chapters('OpenWorld','Beyond','Evidence'),images=[arch_image],build_env=True,browser_qa=True,timeout=2700)

add('upgrade-motivations','独立开发 内容与语义粒度',design,visual+'''
04从三种输出的不同过程切入：判别走向类别、重建走向输入、预测走向目标 token，再转双轨 JEPA。保留目标对齐，能操作正确、同品牌错、跨品牌错候选，示意值不引申残差排序。05从平坦标签到品牌分组，再通过语义缩放显露已知品牌内未知细类；正确／普通错／同品牌困难负条件有清晰可讲区别，然后两条训练监督合流。保留语义距离≠RF特征距离的示意边界。跑 npm build 与临时截图。''',
chapters('Predictive','Hierarchy'),images=[arch_image],build_env=True,browser_qa=True,timeout=2700)

add('upgrade-geometry','独立开发 互反空间与残差演进',design,visual+'''
06同一示意固定点集依次生成边界、正向原型、互反点和相对类别外区域，保留不保证完美分离/不发明 S。07保留三种设计取舍，以一对数学正确的不同符号模式同标量误差示例，生成聚合、明确标出的历史调制、最终逐元素变换、展平、共享投影、拼接到联合特征。讲清融合位置、保留信息和计算权衡，禁止性能排名。跑 npm build 与临时截图。''',
chapters('Geometry','Evolution'),images=[arch_image],build_env=True,browser_qa=True,timeout=2700)

add('upgrade-architecture','独立开发 旗舰架构与全类别流',design,visual+'''
08在现有准确完整模型上做真正可缩放平移的场景：保持同一全图到各模块局部焦点、缩回/重新定位，避免把五张详图作横向轮播。概览突出两路、联合与拒识，次级实现说明下沉局部脚注，1366可读。实际动画轨道跟随矢量流向：候选预测/残差逐生成、sigmoid 逐元素有符号变换、Flatten、所有候选经同 G_eta、按序拼接；推理联合到 r_k 评分与 argmax 后类别阈值。不加入未定义的 S 或 L_rec 公式，蓝 EMA、训练监督和特征推理流样式分离。可以用阶段嵌套子状态但架构仍约120秒、全局五步，确定性直达和稳定终态，支持重播、中断。跑 npm build 与临时截图。''',
chapters('Architecture'),images=[arch_image],build_env=True,browser_qa=True,timeout=3600)

upgrades=['upgrade-opening','upgrade-context','upgrade-motivations','upgrade-geometry','upgrade-architecture']
add('upgrade-motion-capture','独立采集与工程核验',upgrades,'''
按项目脚本生成真实稳定截图和连续动作证据：运行 node scripts/capture.mjs --scope upgrade、node scripts/capture-motion.mjs --scope upgrade、node scripts/verify.mjs --report reports/phase2-upgrade-engineering.json --scope upgrade --no-capture。生成独立概要 reports/phase2-upgrade-capture.json，记录哈希、命令结果、差异和真实失败；不得改源码或验收代码。''',
['screenshots/upgrade','reports/phase2-upgrade-capture.json','reports/phase2-upgrade-engineering.json'],
['screenshots/upgrade/contact-1366.png','screenshots/upgrade/contact-1920.png','screenshots/upgrade/contact-2560.png','screenshots/upgrade/motion/contact-1920.png','screenshots/upgrade/motion/manifest.json','reports/phase2-upgrade-capture.json','reports/phase2-upgrade-engineering.json'],build_env=True,browser_qa=True,timeout=2700)

review('upgrade-motion-review','独立科学动画与视觉复审',['upgrade-motion-capture'],'''
实看原候选与新版稳定截图、连续帧，核对三分辨率起始／中间／终态、章间过渡、原模型语义、科学对象变化及投影可读性。02/03一致性和两种离线门禁要查实际报告。针对每个重点章节记录具体前后变化及为何提升理解；颜色变化或只改文字不可单独计为改进。只有满足实质性视觉改善、稳定状态可读和准确性才通过；评分范围延续旧门禁。所有未验证项目如实记。''',
['screenshots/prototypes/contact-1920.png','screenshots/upgrade/contact-1366.png','screenshots/upgrade/motion/contact-1920.png',arch_image],
['src','screenshots/upgrade','reports/phase2-upgrade-engineering.json'],visual_required=True,minimum_scores={'visual':22.5,'interaction':13.5},repair_prompt='prompts/phase2-repair-upgrade.txt',build_env=True,browser_qa=True,timeout=2700)

add('integration','叙事／讲稿与整体整合',['upgrade-motion-review'],'''
对照实际页面、动画证据和会话审查结果，改讲稿、分镜和操作说明，逐章核对术语与步骤，研究设计120秒架构且570秒路线。保留十章的已实现构图和科学审核边界，检查过渡、关键位置及用户本地启动入口。运行生产构建和只读临时 QA。记录实际发现，禁止宣称真人计时或真实实验。''',
['src','STORYBOARD.md','TALK_SCRIPT.md','README.md','reports/integration-notes.md'],
['STORYBOARD.md','TALK_SCRIPT.md','README.md','reports/integration-notes.md'],build_env=True,browser_qa=True,timeout=2300)

for name in ['final-capture','final-academic','final-visual','final-engineering','delivery']:
    task=copy.deepcopy(old[name])
    original=(root/task['prompt']).read_text(encoding='utf-8')
    prompt=original
    if name=='final-capture':
        prompt='''最终实际采集，以当前工作树构建运行 node scripts/capture.mjs --scope final、node scripts/capture-motion.mjs --scope final，再 node scripts/verify.mjs --scope final --no-capture --report reports/phase2-engineering-actual.json。只生成允许的证据与最终快照概要 reports/final-capture.json。不得写旧 engineering-actual。检查真实结果，完整报告失败。'''
        task['outputs']=[p.replace('reports/engineering-actual.json','reports/phase2-engineering-actual.json') for p in task['outputs']]+['screenshots/final/motion/contact-1920.png','screenshots/final/motion/manifest.json']
        task['allowed']=['screenshots/final','reports/phase2-engineering-actual.json','reports/final-capture.json']
    if name=='final-visual':
        prompt+='\\n用户要求实看新版动画起始、中间、终态、章间转场和实际操作，三分辨率。打开真实序列 PNG 和连续帧联系图，核验科学动作如何改变理解，并对照旧样板留档。没有实看且未有实质性改进时不能通过。'
        task['images'] += ['screenshots/final/motion/contact-1920.png','screenshots/prototypes/contact-1920.png']
        task['visual_required']=True
    if name=='final-engineering':
        prompt+='\\n使用 reports/phase2-engineering-actual.json。重跑 node scripts/verify.mjs --scope final --no-capture --report tmp/engineering-review.json；不得覆盖已集成的任何截图。核对重播/打断、三分辨率一致性、阻断外网冷启、全资源预热后完全断网。'
    if name=='final-academic':
        prompt+='\\n重点审查新增代表方法有唯一可核实原始出处，及动效的新科学陈述（包括01 STFT同源、04条件、05标签粒度、06几何、07残差、08精确数据流）。查完整讲稿与实际动画终态。'
    if name=='delivery':
        prompt+='\\n使用第二阶段实际报告和当前候选源码快照。保留原样板94分为历史，核验连续动效确有代表性连帧，最终报告明示现场排演未经验证。根目录构建与快捷启动由调度器最终验证。'
    if name not in {'final-capture','delivery'}:
        task['repair_allowed']=[p for p in task['repair_allowed'] if p not in ['screenshots/final','reports/engineering-actual.json']]
        task['repair_prompt']='prompts/phase2-repair-final.txt'
    task['build_env']=name!='delivery'
    task['browser_qa']=name in ['final-capture','final-visual','final-engineering']
    task['prompt']=f'prompts/phase2-{name}.txt'
    (root/task['prompt']).write_text(prompt.replace('reports/engineering-actual.json','reports/phase2-engineering-actual.json').replace('\\n','\n')+'\n',encoding='utf-8')
    tasks.append(task)

(root/'prompts/phase2-repair-upgrade.txt').write_text('读取指定失败报告，只修复有证据的科学、视觉和工程问题。交付后由调度器实际运行 TypeScript、Vite、稳定截图、动效取证和全量工程测试，再交独立复审。保持键盘可达性和普通按钮原生语义。若报告记录鼠标点选后 Space 不推进，复现为第1章 step4 点第2章、焦点留在章节按钮、第2章 step0 按 Space 仍停留；F 和全屏按钮单测正常。针对 08 step0 的 Frequency Transformer 出线和核心标签字号，保留四个模块、真实端口和共享投影再改善占位与对比，别只是放大整图。01 STFT 已有可读 data-scan-state，取证脚本已改为实际等待 settled，保留现有同源计算。已有终态图像核对证明 04/08 警告源自无图像差异的公式包装盒和等效恒等变换，工程比较已保留科学几何并加上逐像素判定。使用附带源码，退回完整改动文件，不代写未实际运行的工程结果。\n',encoding='utf-8')
(root/'prompts/phase2-repair-final.txt').write_text('读取失败报告，只修复有证据的问题，保持科研依据及标准，运行本地相关验证并保存到 tmp。新版正式截图和独立报告交回前置 capture/审查任务生成，勿覆盖旧报告。',encoding='utf-8')
# Keep the official CLI sandbox. Provide a narrow text and image handoff when its shell runtime is unavailable.
def input_file(path, characters=24000, bootstrap=False):
    return dict(path=path, characters=characters, bootstrap=bootstrap)

by_id={task['id']:task for task in tasks}
phase_request=input_file('workflow/PHASE2_REQUEST.txt',20000,True)
related_work=input_file('PHASE2_RELATED_WORK.md',4500,True)
research=input_file('RESEARCH.md',21000)
for task_id in ('upgrade-design','upgrade-creative-review',*upgrades):
    task=by_id[task_id]; task['structured_delivery']=True
    inputs=[input_file('AGENTS.md',5000),phase_request,related_work,research]
    if task_id=='upgrade-design':
        task['allowed']=task['outputs']=['VISUAL_UPGRADE.md']
        inputs += [input_file('STORYBOARD.md',21000),input_file('reports/prototype-review.json',12000)]
        p=root/task['prompt']
        p.write_text(p.read_text(encoding='utf-8')+'\n有限交付仅写 VISUAL_UPGRADE.md。它作为施工规范覆盖旧 DESIGN/STORYBOARD 中的 step0 全量揭示限制；三份最终文档由 integration 同步。\n',encoding='utf-8')
    elif task_id=='upgrade-creative-review':
        task['repair_allowed']=['VISUAL_UPGRADE.md']
        inputs += [input_file('VISUAL_UPGRADE.md'),input_file('STORYBOARD.md',10000)]
    else:
        inputs += [input_file('VISUAL_UPGRADE.md'),input_file('src/types.ts',4000),input_file('src/components/Science.tsx',8000),input_file('src/styles.css',10000)]
        for name in task['allowed']:
            if name!='src/styles.css': inputs.append(input_file(name,65000))
    task['structured_inputs']=inputs
# Test execution belongs to the trusted scheduler while external reviewers inspect the real artifacts.
for name, scope, evidence in [
    ('upgrade-motion-capture','upgrade','reports/phase2-upgrade-engineering.json'),
    ('final-capture','final','reports/phase2-engineering-actual.json'),
]:
    task=by_id[name]
    task.update(structured_delivery=True,evidence_scope=scope,engineering_report=evidence,
                preflight_outputs=[path for path in task['outputs'] if path.startswith('screenshots/') or path==evidence])
    task['structured_inputs']=[input_file(evidence,18000),input_file(f'screenshots/{scope}/motion/manifest.json',6000)]
    task['images']=[f'screenshots/{scope}/contact-1920.png',f'screenshots/{scope}/motion/contact-1920.png']
    prompt_path=root/task['prompt']
    summary_file=next(p for p in task['outputs'] if p.endswith('capture.json'))
    prompt_path.write_text('浏览器命令已由 Bootstrap 调度器实际执行，静态和连续帧已采集。独立核对附图和机器报告，只在 JSON files 中交付 '+summary_file+'；其他预检产物已由调度器生成。不要运行工具或重写预检。区分实际通过、实测失败、未验证。记录动画证据的文件和摘要。',encoding='utf-8')

for name, scope, evidence in [
    ('upgrade-motion-review','upgrade','reports/phase2-upgrade-engineering.json'),
    ('final-visual','final','reports/phase2-engineering-actual.json'),
]:
    task=by_id[name]
    task['structured_delivery']=True
    task['structured_inputs']=[phase_request,research,input_file('VISUAL_UPGRADE.md',13000),input_file(evidence,20000),input_file(f'screenshots/{scope}/motion/manifest.json',6500)]
    task['images']+=[f'screenshots/{scope}/motion/contact-1366.png',f'screenshots/{scope}/motion/contact-2560.png']
    if name=='upgrade-motion-review':
        task['structured_inputs'].append(input_file('src/App.tsx',18000))
        task['images'] += ['screenshots/upgrade/chapter-08-1366-step0.png','screenshots/upgrade/chapter-08-1366-step3.png']
        task['repair_source_inputs']=[input_file(path,limit) for path,limit in [
            ('src/App.tsx',18000), ('src/styles.css',13000),
            ('src/chapters/Architecture.tsx',45000), ('src/chapters/Architecture.css',13000),
            ('src/chapters/Opening.tsx',29000), ('src/chapters/Opening.css',18000),
        ]]
        task['qa_after_repair']=dict(evidence_scope='upgrade',engineering_report=evidence)
        task['require_engineering_pass']=evidence
        with (root/task['prompt']).open('a',encoding='utf-8') as prompt:
            prompt.write('验收评分字段使用 visual（满分25，通过线22.5）和 interaction（满分15，通过线13.5），其他维度可附。请以本次新附图和机器证据判断，历史观察仅供定位。\n')
            prompt.write('核对独立浏览器复现：鼠标从第1章点第2章后，实际焦点仍为“第2章 分类与拒识”，再按 Space 实际仍为第2章 step0。该状态下单独测试 F、全屏按钮和退出按钮均成功，旧全屏用例可能被上一用例遗留的章节位置连带影响。推荐在工程修复中覆盖混合输入，同时保留普通按钮的键盘语义。\n')
            prompt.write('04/08 动态终态使用实际图像诊断：04直达与快速顺序推进截图零像素差，08有207个差异像素、全部位于共用边缘邻域（变化比例约0.01%）。04旧语义差异仅为 c_k 的 MathML/KaTeX 内联包装盒度量，08仅为等效恒等变换属性。规范化实际公式范围与恒等变换后，两章目标终态比较均为零差异。工程门禁保留独立科学几何与严格像素判定，并新增正常动效的像素比对。待独立修复真正的选章后 Space 问题再重新跑全量。\n')
    else:
        task['images'] += ['screenshots/final/chapter-08-1366-step0.png','screenshots/final/chapter-08-1366-step4.png',
                           'screenshots/final/phase1-comparison-1920.png']
        prompt_path=root/task['prompt']
        with prompt_path.open('a',encoding='utf-8') as prompt:
            prompt.write('1920 动效接触表底部附 Chromium 实际合成画面的连续采样。区分各分辨率的关键帧和高频采集，核对工程报告的连续合成帧覆盖及审阅实际图像。phase1-comparison-1920.png 是旧候选的十章实际对照，根据标注章步与本次 1920 稳定截图比较。\n')

task=by_id['integration']
task['structured_delivery']=True
task['allowed']=['STORYBOARD.md','TALK_SCRIPT.md','DESIGN.md','README.md','reports/integration-notes.md']
task['outputs']=task['allowed']
task['structured_inputs']=[phase_request,input_file('VISUAL_UPGRADE.md'),input_file('STORYBOARD.md',36000),input_file('TALK_SCRIPT.md',27000),input_file('DESIGN.md',36000),input_file('README.md',7000)]
with (root/task['prompt']).open('a',encoding='utf-8') as integration_prompt:
    integration_prompt.write('已核对的当前界面：01 中文主题与 HPRL 全称 → 同源 I/Q → 同源 Hann STFT 窗列 → 学习编码与概念表征 → 三问。03 依次 MLS、OpenMax、ARPL、Open-RFNet 与 I-JEPA、三问。04 依次判别、重建、潜在目标、类别条件、带符号差异；A1 正确、A2 同品牌困难负、B1 跨品牌普通错配，控件聚焦时 Space/Enter 操作控件。05 平坦型号、品牌分组、粗熟悉细未知、同品牌负条件、两条训练监督。06 固定点集和互反参照。08 同一张地图的五步为双流总览、层级判别、类别条件预测、全类别有符号残差、互反评分与拒识，实际标注口播时间为 8/20/30/36/26 秒。09 为实验方案及证伪条件，真实数据待填。10 逐步汇聚至联合表征并完整呈现英文结论。\n')
    integration_prompt.write('操作说明保留 Windows Start-HPRL.cmd、方向键、Space、F、R、Home、End 和 ?chapter=8&step=3 直达示例。旧 README 的 4 小时停止状态属于第一阶段；现行工作流用 python -X utf8 orchestrator/run.py --plan workflow/phase2-plan.json --state workflow/state-phase2.json --resume，历史与当前状态分别保存。以集成时已验证证据写作，最终独立验收和报告留给后置任务。\n')

for name in ('final-academic','final-engineering','delivery'):
    task=by_id[name]; task['structured_delivery']=True
    if name=='final-academic':
        chapter_sources=sorted((root/'src/chapters').glob('*.tsx'))
        task['structured_inputs']=[phase_request,related_work,research,input_file('VISUAL_UPGRADE.md',24000),
                                   input_file('TALK_SCRIPT.md',36000),input_file('STORYBOARD.md',42000),
                                   input_file('src/components/Science.tsx',22000)]
        task['structured_inputs'] += [input_file(file.relative_to(root).as_posix(),60000) for file in chapter_sources]
        task['images'] += ['screenshots/final/chapter-04-1920-step4-condition-a2.png',
                           'screenshots/final/chapter-04-1920-step4-condition-b1.png']
        task['images'] += ['screenshots/final/chapter-04-1920-step4.png','screenshots/final/chapter-08-1920-step3.png','screenshots/final/chapter-08-1920-step4.png','screenshots/final/chapter-09-1920-step3.png']
    elif name=='final-engineering':
        engineering='reports/phase2-engineering-independent.json'
        task.update(evidence_scope='final',evidence_audit_only=True,engineering_report=engineering,require_engineering_pass=engineering)
        task['allowed'].append(engineering)
        task['outputs'].append(engineering)
        task['preflight_outputs']=[engineering]
        task['structured_inputs']=[input_file(engineering,48000),input_file('reports/phase2-engineering-actual.json',48000),
                                   input_file('src/App.tsx',17000),input_file('Start-HPRL.ps1',6000),
                                   input_file('Start-HPRL.cmd',6000),input_file('scripts/serve.py',12000)]
    else:
        task['structured_inputs']=[input_file('README.md',9000),input_file('reports/final-academic.json',19000),input_file('reports/final-visual.json',19000),input_file('reports/final-engineering.json',19000)]
        with (root/task['prompt']).open('a',encoding='utf-8') as delivery_prompt:
            delivery_prompt.write('README 中旧的 node scripts/verify.mjs 是第一阶段入口。第二阶段只读复测用 node orchestrator/phase2_qa/verify.mjs --scope final --no-capture --report tmp/phase2-verify.json。正式截图目录为 screenshots/final，真实连续帧索引为 screenshots/final/motion/manifest.json，第 04 章 A2 与 B1 实拍、旧候选十章对照也在该证据目录。记录 Windows 启动脚本和实际构建产物。根目录工程校验和版本晋升由调度器在本报告通过后执行。\n')
for name in upgrades:
    by_id[name]['structured_inputs'].append(input_file('reports/upgrade-creative-review.json',22000))
for name in ('final-academic','final-visual','final-engineering'):
    task=by_id[name]
    repair_files=[file for path in task['repair_allowed'] for file in ((root/path).rglob('*') if (root/path).is_dir() else [root/path])
                  if file.is_file() and file.suffix in {'.tsx','.ts','.css','.md','.py','.cmd','.ps1'}]
    task['repair_source_inputs']=[input_file(file.relative_to(root).as_posix(),65000) for file in sorted(set(repair_files))]
by_id['final-visual']['repair_first_round_allowed']=chapters('Architecture')
by_id['final-academic']['repair_first_round_allowed']=[*chapters('Architecture','Predictive','Evidence'),'TALK_SCRIPT.md','STORYBOARD.md']
by_id['final-engineering']['repair_first_round_allowed']=['Start-HPRL.ps1','Start-HPRL.cmd','scripts/serve.py']

primary_dir='tmp/phase2-source-audit/'
check_sources=[input_file('REFERENCE_INDEX.md',33000),input_file('workflow/source-hashes.json',9000),
               input_file(primary_dir+'architecture-authoritative.txt',28000,True)]
by_id['final-academic']['structured_inputs'] += check_sources + [input_file('references/论文核心叙事.txt',70000),
    input_file(primary_dir+'history-docx.txt',65000,True)]
by_id['final-academic']['structured_inputs'] += [input_file(primary_dir+paper+'-methods.txt',32000,True)
    for paper in ('2110.06207','1511.06233','2103.00953','2508.12689','2301.08243')]
by_id['final-academic']['images'] += ['screenshots/final/contact-1920.png','screenshots/final/motion/contact-1920.png',
    'screenshots/final/chapter-08-1920-step2.png','screenshots/final/chapter-04-1920-step3.png',
    'screenshots/final/chapter-04-1920-step3-condition-a2.png','screenshots/final/chapter-04-1920-step3-condition-b1.png'] + [file.relative_to(root).as_posix() for file in sorted((root/'references').glob('*.png'))]
by_id['final-visual']['images'] += [arch_image,'screenshots/final/chapter-08-1366-step3.png',
                                  'screenshots/final/chapter-08-2560-step4.png']
if (root/(primary_dir+'final-architecture-timing.jsonl')).is_file():
    by_id['final-visual']['structured_inputs'].append(input_file(primary_dir+'final-architecture-timing.jsonl',4000,True))
by_id['final-engineering']['images'] += [arch_image]
by_id['final-engineering']['structured_inputs'] += check_sources + [
    input_file('orchestrator/phase2_qa/verify.mjs',40000,True),input_file('orchestrator/phase2_qa/capture.mjs',14000,True)]

with (root/'prompts/phase2-final-academic.txt').open('a',encoding='utf-8') as prompt:
    prompt.write('已提供 hash 对应的原 PDF 第 1 页原始文本提取、原页完整渲染（从原 PDF 重新转换后逐像素相同）、四份原始图、原 TXT、原 DOCX 全段落提取、完整的五篇论文原文方法页（各有页码和原文件 SHA），以及同版全部章步实际图和动态机制图。用原始输入独立交叉审查，区分审查了什么；不要求此前已由独立工程工作树机器核验的操作再次由学术会话执行。\n')
with (root/'prompts/phase2-final-visual.txt').open('a',encoding='utf-8') as prompt:
    prompt.write('可用的 final-architecture-timing.jsonl 是当前取证构建在三档 Chrome 中实键触发到架构 moving→settled 的实测。连帧清单 end 时刻还包含等待字体、两次浏览器绘制及截图启动开销。请基于附图时间序列与真实状态测试，独立复核约750ms时间范围、标题与图例位置和公式顺序。初审提到的 K 组实际逐像素复核：Δ行[+,-,0],[-,+,0]，其q为浅、深、中、深、浅、中，Flatten同序；本轮新增可见 q 色阶，请自行核对。\n')
with (root/'prompts/phase2-final-engineering.txt').open('a',encoding='utf-8') as prompt:
    prompt.write('正式的第二阶段 QA 实际入口在 orchestrator/phase2_qa/，以本审查专属隔离工作树的机器重跑记录 independentRun 为执行证据。记录包含明确的三个实际退出码、gitVersion、原始科研资料哈希验证及取证文件前后哈希。直接审查已附两份脚本与机器结果，勿把无文件工具误判为命令未实际执行。不得假称你自己执行了这些命令。历史 scripts/ 命令属于第一阶段。\n')
    prompt.write('Bootstrap 已在 Windows 实际通过 Start-HPRL.cmd 调用当前 Python 并获回环 HTTP 200。对同一启动脚本用进程私有 PATH 构造 py-only、旧 python + py、无支持解释器三种输入，前两种的真回环网页均返回 200，最后一种 exit 1 且明确提示 Python 3.9。替身只控制解释器发现，成功的服务由真实 Python 执行。浏览器的离线行为以你工作树内的机器报告为准。\n')
with (root/'prompts/phase2-repair-final.txt').open('a',encoding='utf-8') as prompt:
    prompt.write('若是视觉修复：候选 K 色阶误判已独立逐像素排除。Δ_K 行顺序 [+,-,0],[-,+,0]，q_K 第二行实测深、浅、中，Flatten 六格浅、深、中、深、浅、中，18格均正确。保留单一数据源与顺序，加可见的小色阶图例帮助核对。修复08 step4标题裁切、符号图例重叠，并使08的2→3和3→4关键完整路径约750ms可读，保留科学过程、交互和120秒讲稿预算。配合后续取证，优先聚焦第08章，避免为轻微所见改变全局。\n')
    prompt.write('若是学术修复：需要源码修复的是08的训练监督从候选K误读、09校准规则预承诺和真实结果状态、04的B1仅为概念对照。共同Z_T和训练条件预测（正确/同品牌困难错配）连损失，全类扇出仍服务于推理。先预定校准规则再独立拟合并锁定，盲测拒识。同步章内原句，沿用原讲稿和分镜的时间与其余内容。原件与纸本视图的取证补全由协调者完成。\n')
    prompt.write('若是工程修复：只处理实际遗留的 Windows 启动器 Python 版本兼容性。明确最低支持 Python 3.9，旧 python 应检测并尝试 py -3，错误清楚。工件复跑证据和原始资料由前置阶段补齐，勿修改原门禁或代写重跑结果。\n')
priority=['upgrade-design','upgrade-creative-review','upgrade-architecture','upgrade-opening','upgrade-motivations','upgrade-context','upgrade-geometry']
tasks.sort(key=lambda task:priority.index(task['id']) if task['id'] in priority else len(priority))
(root/'workflow/phase2-plan.json').write_text(json.dumps({'phase':'Visual & Scientific Storytelling Upgrade','delivery_gate':True,'baseline':'hprl-phase1-candidate','tasks':tasks},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('phase 2 tasks:',len(tasks))
