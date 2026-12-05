import { useId } from 'react';
import type { ReactNode } from 'react';
import type { ChapterProps } from '../types';
import { ResearchPlate } from '../components/ResearchPlate';
import { researchUrl } from '../data/researchPlates';
import './Phase3Narrative.css';

const research = [
  {
    id: 'openmax', name: 'OpenMax', date: '2015.11', cite: 'Bendale & Boult · CVPR 2016',
    url: 'https://arxiv.org/abs/1511.06233', short: '重估未知概率',
    problem: '已知类的 Softmax 分数往往仍会给陌生样本一个赢家。',
    plate: { file: 'papers/OpenMax-fig1.png', width: 1497, height: 696, title: '原论文图 1 · 输入样本及其激活向量' },
    mechanism: '拟合激活到类均值距离的尾部，再把一部分已知激活重新分配给未知类。',
    insight: '从“分到哪一类”单独抽出“是否已知”的决策。',
  },
  {
    id: 'arpl', name: 'ARPL', date: '2021.03', cite: 'Chen 等 · IEEE TPAMI',
    url: 'https://arxiv.org/abs/2103.00953', short: '学习类外参照',
    problem: '只让已知类彼此可分，仍可能留下难以约束的类外空间。',
    mechanism: '为各类学习互反点作为类外参照，引入对抗边距约束。原论文还研究混淆样本增强。',
    insight: '用适合拒识的几何结构组织联合表征。',
    plate: { file: 'papers/ARPL-overview.jpg', width: 6650, height: 1864, title: '作者仓库总览图 · 类外参照与混淆样本' },
  },
  {
    id: 'mls', name: 'MLS', date: '2021.10', cite: 'Vaze 等 · ICLR 2022',
    url: 'https://arxiv.org/abs/2110.06207', short: '最大 logit 作为已知度',
    problem: '在闭集分类器训练充分时，开集比较需要一个有竞争力的简单基线。',
    mechanism: '取最大未归一化 logit 作为已知度。论文在其受测设置中观察到闭集表现与开集表现相关。',
    insight: '以强判别基线检验附加结构证据的实际价值。',
    plate: { file: 'papers/MLS-fig2.png', width: 1407, height: 952, title: '原论文图 2 · 视觉基准中闭集准确率与 AUROC 的关系' },
  },
  {
    id: 's3r', name: 'S3R', date: '2024.09', cite: 'Yu 等 · IEEE TIFS',
    url: 'https://doi.org/10.1109/TIFS.2024.3463535', short: '信号语义与离群边界',
    problem: '如何让无人机射频谱图特征既支持已知识别，也支持未知检测？',
    mechanism: '融合谱图纹理和位置信息，以已知类离群样本确定判断边界，并研究对拒识样本的后续聚类。',
    insight: '构建 RF 表征时同时考虑信号结构和拒识几何。',
  },
  {
    id: 'rf', name: 'Open-RFNet', date: '2025.08', cite: 'Gao 等 · arXiv 首发',
    url: 'https://arxiv.org/abs/2508.12689', short: '多域表征与 IG-OpenMax',
    problem: '纹理、时间和频率信息各自提供不同的 RF 识别线索。',
    mechanism: '融合 ResNet 纹理和时频 Transformer 特征，使用多域监督对比学习及 IG-OpenMax。',
    insight: 'HPRL 复用多域骨干思路，将拒识交给联合表征与互反几何。',
    plate: { file: 'papers/OpenRFNet-fig2.png', width: 2025, height: 1202, title: '原论文图 2 · 多域骨干与训练流程' },
  },
  {
    id: 'ijepa', name: 'I-JEPA', date: '2023.01', cite: 'Assran 等 · CVPR 2023',
    url: 'https://arxiv.org/abs/2301.08243', short: '由可见图像预测潜在块',
    problem: '如何通过自监督学习获得可迁移的图像表征？',
    mechanism: '从同一图像的可见上下文预测目标块在编码空间中的表示。',
    insight: '让预测目标落在潜在空间，为表征增加结构化学习信号。',
    plate: { file: 'papers/IJEPA-fig3.png', width: 1440, height: 1440, title: '原论文图 3 · 可见上下文预测目标块的潜在表征' },
  },
  {
    id: 'wjepa', name: 'WirelessJEPA', date: '2026.01', cite: 'Chu 等 · arXiv 首发',
    url: 'https://arxiv.org/abs/2601.20190', short: '对多天线 I/Q 做时空预测',
    problem: '无线 I/Q 的跨天线与时间结构如何成为自监督训练信号？',
    mechanism: '将多天线 I/Q 组织成天线×时间网格，遮盖局部后预测其潜在结构。',
    insight: '回到原始 I/Q，引出本研究加入类别条件、利用预测兼容度的设计。',
    plate: { file: 'papers/WirelessJEPA-fig1.png', width: 2032, height: 836, title: '原论文图 1 · 多天线 I/Q 预训练与下游任务' },
  },
] as const;

type Work = (typeof research)[number];
const osr = research.slice(0, 5);
const prediction = research.slice(5);

function Panel({ x, y, width, height, children, accent = false }: { x: number; y: number; width: number; height: number; children: ReactNode; accent?: boolean }) {
  return <g><rect x={x} y={y} width={width} height={height} rx="8" className={accent ? 'p3-nv-fill' : 'p3-nv-panel'} />
    <text x={x + width / 2} y={y + height / 2} textAnchor="middle" dominantBaseline="middle">{children}</text></g>;
}

function Illustration({ work, compact = false }: { work: Work; compact?: boolean }) {
  const marker = `p3-work-${useId().replace(/[^\w-]/g, '')}`;
  const arrow = (d: string) => <path className="p3-nv-arrow" d={d} markerEnd={`url(#${marker})`} />;
  const dots = [[56, 78], [63, 94], [78, 70], [83, 94], [96, 79], [103, 99], [115, 82]];
  let graphic: ReactNode;
  switch (work.id) {
    case 'openmax':
      graphic = <>
        <path d="M12 115H174M20 119V46" className="p3-nv-line" />
        <path d="M31 113Q56 111 66 90Q82 53 98 73Q112 105 153 113" className="p3-nv-line p3-nv-curve" />
        <path d="M106 90Q120 109 153 113H106Z" className="p3-nv-warm" />
        <text x="135" y="70" textAnchor="middle">距离尾部</text>
        <text className="p3-nv-muted" x="98" y="139" textAnchor="middle">到类均值的距离</text>
        {arrow('M160 91H211')}
        <Panel x={212} y={53} width={100} height={34}>已知得分</Panel>
        <Panel x={212} y={94} width={100} height={34} accent>未知概率</Panel>
      </>;
      break;
    case 'arpl':
      graphic = <>
        <rect x="20" y="34" width="280" height="94" rx="10" className="p3-nv-panel" />
        <ellipse cx="86" cy="85" rx="49" ry="32" className="p3-nv-fill" />
        {dots.map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.5" className="p3-nv-dot" />)}
        <path d="M175 76H241" className="p3-nv-dash" />
        <path className="p3-nv-warm" d="M244 68l9 16h-18Z" />
        <text x="86" y="29" textAnchor="middle">已知类 k</text>
        <text x="245" y="108" textAnchor="middle">互反点</text>
        <text className="p3-nv-muted" x="160" y="149" textAnchor="middle">相对类 k 的类外参照</text>
      </>;
      break;
    case 'mls':
      graphic = <>
        <path d="M20 120H161M20 124V40" className="p3-nv-line" />
        {[37, 68, 44].map((height, index) => <rect key={height} x={35 + index * 41} y={120 - height} width="23" height={height} className={index === 1 ? 'p3-nv-dot p3-nv-bar' : 'p3-nv-fill p3-nv-bar'} />)}
        <text x="89" y="43" textAnchor="middle">max</text>
        <text className="p3-nv-muted" x="89" y="142" textAnchor="middle">各类原始 logits</text>
        {arrow('M108 52H233')}
        <Panel x={218} y={67} width={88} height={48} accent>已知度</Panel>
      </>;
      break;
    case 's3r':
      graphic = <>
        <Panel x={8} y={48} width={80} height={30}>纹理</Panel>
        <Panel x={8} y={91} width={80} height={30}>位置</Panel>
        {arrow('M90 64L121 83H165')}
        <path d="M90 106L121 83" className="p3-nv-line" />
        <ellipse cx="228" cy="85" rx="50" ry="36" className="p3-nv-fill p3-nv-dotted" />
        {dots.map(([x, y]) => <circle key={x} cx={x + 144} cy={y} r="3" className="p3-nv-dot" />)}
        <circle cx="287" cy="63" r="5" className="p3-nv-warm" />
        <text x="227" y="37" textAnchor="middle">语义空间</text>
        <text className="p3-nv-muted" x="229" y="145" textAnchor="middle">离群阈值</text>
      </>;
      break;
    case 'rf':
      graphic = <>
        <Panel x={12} y={31} width={91} height={29}>纹理</Panel>
        <Panel x={12} y={66} width={91} height={29}>时间</Panel>
        <Panel x={12} y={101} width={91} height={29}>频率</Panel>
        <path d="M103 45L145 80M103 115L145 80" className="p3-nv-line" />
        {arrow('M103 80H165')}
        <Panel x={166} y={56} width={82} height={49} accent>融合</Panel>
        {arrow('M248 80H307')}
        <text className="p3-nv-muted" x="240" y="130" textAnchor="middle">IG-OpenMax</text>
      </>;
      break;
    case 'ijepa':
    case 'wjepa': {
      const wireless = work.id === 'wjepa';
      graphic = <>
        <rect x="16" y="35" width="104" height="81" rx="7" className="p3-nv-panel" />
        {wireless ? <g className="p3-nv-line"><path d="M21 52q8-15 16 0t16 0t16 0t16 0t16 0t16 0M21 72q8-9 16 0t16 0t16 0t16 0t16 0t16 0M21 93q8-12 16 0t16 0t16 0t16 0t16 0t16 0" /></g> :
          <><path className="p3-nv-fill" d="M18 111L45 73L65 91L95 59L118 95V113Z" /><circle cx="47" cy="55" r="8" className="p3-nv-warm" /></>}
        <rect x="77" y="53" width="30" height={wireless ? 44 : 29} className="p3-nv-mask" />
        {arrow('M126 78H223')}
        <text className="p3-nv-muted" x="173" y="65" textAnchor="middle">预测</text>
        {[0, 1, 2].map(i => <rect key={i} x={232 + i * 25} y="61" width="20" height="35" rx="4" className="p3-nv-fill p3-nv-token" />)}
        <text className="p3-nv-muted" x="69" y="140" textAnchor="middle">{wireless ? '多天线 I/Q 上下文' : '可见图像上下文'}</text>
        <text className="p3-nv-muted" x="266" y="119" textAnchor="middle">潜在目标</text>
      </>;
      break;
    }
  }
  return <svg className={`p3-nv-svg${compact ? ' p3-nv-compact' : ''}`} viewBox="0 0 320 166" role="img" aria-label={`${work.name}，${work.short}。`}>
    <defs><marker id={marker} markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="var(--p3-line)" /></marker></defs>
    {graphic}
  </svg>;
}

function Timeline({ works, predictive = false }: { works: readonly Work[]; predictive?: boolean }) {
  return <div className={`p3-rw-track${predictive ? ' p3-rw-predictive' : ''}`}>
    <div className="p3-rw-track-label"><strong>{predictive ? '预测表征学习' : '开放集识别'}</strong><span>{predictive ? 'Predictive learning' : 'Open-set recognition'}</span></div>
    <div className="p3-rw-stations">
      {works.map(work => <div key={work.id} className="p3-rw-station">
        <span className="p3-rw-date">{work.date}</span>
        <h2>{work.name}</h2>
        {'plate' in work ? <img className="p3-rw-thumb" src={researchUrl(work.plate.file)} alt={work.plate.title}/> : <Illustration work={work} compact />}
        <p>{work.short}</p>
      </div>)}
    </div>
  </div>;
}

function WorkFocus({ work }: { work: Work }) {
  const plate = 'plate' in work ? work.plate : undefined;
  return <div className="p3-rw-detail" key={work.id}>
    <div className="p3-rw-detail-trail" aria-label="正在讲解的文献">
      {research.map((entry, index) => <span key={entry.id} aria-current={entry.id === work.id ? 'step' : undefined} className={index === 5 ? 'p3-rw-first-predictive' : undefined}>{entry.name}</span>)}
    </div>
    <div className="p3-rw-detail-layout">
      {plate ? <ResearchPlate plate={plate} caption={plate.title} className="p3-rw-paper"/> :
        <figure className="p3-rw-figure">
          <Illustration work={work} /><figcaption>S3R · 论文机制示意</figcaption>
        </figure>}
      <div className="p3-rw-notes">
        <h2>{work.name}</h2>
        <dl><div><dt>研究问题</dt><dd>{work.problem}</dd></div><div><dt>方法机制</dt><dd>{work.mechanism}</dd></div><div><dt>对 HPRL 的启发</dt><dd>{work.insight}</dd></div></dl>
      </div>
    </div>
    <p className="p3-nv-footer">{work.date}　{work.cite} · <a href={work.url} target="_blank" rel="noopener noreferrer">{work.name} 原论文</a></p>
    {work.id === 'wjepa' && <p className="p3-rw-transition">潜在结构、型号粒度、类外参照如何共同支持拒识？</p>}
  </div>;
}

export default function Phase3Related({ step }: ChapterProps) {
  const active = research[step - 1];
  return <section className="chapter p3-nv p3-related" aria-labelledby="p3-related-title">
    <header className="p3-nv-header"><p>Related Work</p><h1 id="p3-related-title">开放集识别与预测表征学习</h1></header>
    {active ? <WorkFocus work={active} /> : <>
      <p className="p3-rw-lead">拒识需要空间与分数，潜在预测提供另一种学习信号。</p>
      <div className="p3-rw-overview"><Timeline works={osr} /><Timeline works={prediction} predictive /></div>
      <p className="p3-nv-footer">按各脉络首次公开或发表时间排列 · 论文与作者原图，S3R 为机制示意</p>
    </>}
  </section>;
}
