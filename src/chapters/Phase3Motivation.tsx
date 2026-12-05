import type { ChapterProps } from '../types';
import './Phase3Narrative.css';

const argumentsByStep = [
  {
    label: 'Representation Content', title: '判别特征可能忽略可预测的结构', color: 'content',
    steps: [
      ['现有机制', '闭集标签监督会奖励能够区分已知型号的线索。'],
      ['潜在局限', '能分开训练中的型号，未必能解释一个新信号为何与已知型号兼容。'],
      ['具体例子', '两个信号片段都出现短时尖峰，前后上下文却可能呈现不同的时序结构。'],
      ['核心思考', '局部相似时，上下文能否预测共同的潜在结构？'],
      ['方法依据', '用原始 I/Q 上下文预测遮盖位置的潜在结构，补充类别判别证据。'],
    ],
  },
  {
    label: 'Semantic Granularity', title: '系列熟悉，具体型号仍可能未知', color: 'granularity',
    steps: [
      ['现有机制', '只用型号层标签，模型没有显式监督去组织型号所属系列。'],
      ['潜在局限', '同系列的未知型号可能具有与已知型号相似的语义线索。'],
      ['具体例子', '测试中的 Phantom 3 和 Skydroid T10 属于训练已见系列，二者的型号均未见。'],
      ['核心思考', '识别出系列后，什么证据还能辨别未见型号？'],
      ['方法依据', '并行学习粗细粒度标签，训练预测器区分同系列困难错配。'],
    ],
  },
  {
    label: 'Representation Geometry', title: '分开已知类别，还要组织类别外空间', color: 'geometry',
    steps: [
      ['现有机制', '判别边界在已知类别间分配标签，正向原型描述各类典型位置。'],
      ['潜在局限', '边界两侧仍包含训练未覆盖的位置，未知也可能落在已知簇附近。'],
      ['具体例子', '同一个未知可落入某一侧的决策区域，却缺乏接受该标签所需的证据。'],
      ['核心思考', '模型能否为每个已知类建立一个类外参照？'],
      ['方法依据', '联合判别和预测证据，再以相对各已知类的互反参照组织几何。'],
    ],
  },
] as const;

function ContentDiagram() {
  const signal = (mode: 0 | 1) => Array.from({ length: 228 }, (_, index) => {
    const x = index * 3.3;
    const envelope = index < 70 ? 0.35 : index < 150 ? 1 : mode ? 0.65 : 0.37;
    const period = mode && index > 144 ? 0.73 : 0.33;
    return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${(Math.sin(index * period) * 22 * envelope + Math.sin(index * 1.03) * 4).toFixed(1)}`;
  }).join(' ');
  return <svg viewBox="0 0 1010 575" role="img" aria-label="两段信号共享尖峰示意，前后可见上下文证据不同。虚线区域表示预测目标。">
    <text x="25" y="56" className="p3-mo-svg-primary">相似局部，仍要看前后结构</text>
    <path d="M31 102H951" className="p3-nv-line p3-nv-muted-line" />
    <rect x="463" y="124" width="151" height="350" rx="7" className="p3-nv-mask" />
    <text x="538" y="158" textAnchor="middle" className="p3-mo-svg-support">遮盖目标</text>
    {[0, 1].map((mode, index) => {
      const y = 245 + index * 151;
      return <g key={mode}>
        <text x="26" y={y + 8} className="p3-mo-svg-support">窗口 {index + 1}</text>
        <path d={`M154 ${y}H935`} className="p3-nv-line p3-nv-muted-line" />
        <path d={signal(mode as 0 | 1)} transform={`translate(163 ${y})`} className="p3-nv-line p3-nv-curve p3-mo-signal" />
        <path d={`M456 ${y}H467L483 ${y - 35}L494 ${y + 29}L504 ${y}H517`} className="p3-nv-line p3-mo-burst" />
      </g>;
    })}
    <path d="M171 502H934M924 493L934 502L924 511" className="p3-nv-line" />
    <text x="928" y="541" textAnchor="end" className="p3-mo-svg-support">时间</text>
    <text x="172" y="541" className="p3-mo-svg-support">从 I/Q 上下文提取结构证据</text>
  </svg>;
}

function FamilyDiagram() {
  const families = [
    { name: 'Phantom', known: ['Phantom 4 Pro', 'Phantom 4 Pro RTK'], unknown: 'Phantom 3' },
    { name: 'Skydroid', known: ['Skydroid T12'], unknown: 'Skydroid T10' },
  ];
  return <svg viewBox="0 0 1010 575" role="img" aria-label="DroneRFa 中 Phantom 3 和 Skydroid T10 为近未知，属于对应已知系列。">
    <text x="25" y="56" className="p3-mo-svg-primary">DroneRFa 的真标签关系</text>
    <text x="30" y="116" className="p3-mo-svg-support">已知系列</text>
    <text x="391" y="116" className="p3-mo-svg-support">训练已见型号</text>
    <text x="774" y="116" className="p3-mo-svg-support">测试 · 近未知</text>
    <path d="M23 136H955" className="p3-nv-line p3-nv-muted-line" />
    {families.map((family, index) => {
      const y = index ? 417 : 244;
      return <g key={family.name}>
        <path d={`M236 ${y}H${family.known.length === 1 ? 371 : 334}`} className="p3-nv-line" />
        {family.known.length === 2 && <path d={`M334 ${y}V${y - 35}H371M334 ${y}V${y + 35}H371`} className="p3-nv-line" />}
        <path d={`M236 ${y - 16}Q470 ${y - 160} 754 ${y - 18}`} className="p3-nv-dash p3-mo-family-link" />
        <rect x="24" y={y - 29} width="213" height="58" rx="10" className="p3-nv-fill" />
        <text x="130" y={y + 9} textAnchor="middle" className="p3-mo-svg-label">{family.name}</text>
        {family.known.map((name, item) => {
          const center = family.known.length === 1 ? y : y - 35 + 70 * item;
          return <g key={name}><rect x="371" y={center - 27} width="292" height="54" rx="8" className="p3-nv-panel" />
            <text x="517" y={center + 8} textAnchor="middle" className="p3-mo-svg-label">{name}</text></g>;
        })}
        <g className="p3-mo-unknown-label"><rect x="754" y={y - 29} width="229" height="58" rx="10" className="p3-nv-warm" />
          <text x="868" y={y + 9} textAnchor="middle" className="p3-mo-svg-label">{family.unknown}</text></g>
      </g>;
    })}
    <text x="25" y="542" className="p3-mo-svg-support">同系列表示标签邻近性，RF 距离仍需实测。</text>
  </svg>;
}

function GeometryDiagram() {
  const left = [[240, 210], [275, 244], [235, 275], [301, 281], [328, 249], [269, 302], [342, 302]];
  const right = [[650, 208], [697, 240], [742, 207], [664, 269], [720, 293], [743, 248], [769, 281]];
  return <svg viewBox="0 0 1010 575" role="img" aria-label="已知类 A、B 有判别边界。未知点可能落入 A 的决策区，互反点是相对 A 的类别外参照。">
    <text x="25" y="56" className="p3-mo-svg-primary">判别边界之外，仍需已知证据</text>
    <rect x="25" y="99" width="952" height="372" rx="12" className="p3-nv-panel" />
    <ellipse cx="285" cy="258" rx="119" ry="84" className="p3-nv-fill" />
    <ellipse cx="711" cy="253" rx="115" ry="82" className="p3-mo-teal-area" />
    <path d="M483 103Q515 236 479 320T479 467" className="p3-nv-dash p3-mo-boundary" />
    {left.map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" className="p3-nv-dot" />)}
    {right.map(([x, y]) => <rect key={x} x={x - 7} y={y - 7} width="14" height="14" rx="3" className="p3-mo-teal-point" />)}
    <path d="M289 239l17 17l-17 17l-17-17Z" className="p3-mo-proto" />
    <path d="M700 238l17 17l-17 17l-17-17Z" className="p3-mo-proto" />
    <text x="284" y="168" textAnchor="middle" className="p3-mo-svg-label">已知类 A</text>
    <text x="707" y="167" textAnchor="middle" className="p3-mo-svg-label">已知类 B</text>
    <text x="500" y="132" textAnchor="middle" className="p3-mo-svg-support">分类边界</text>
    <g className="p3-mo-unknown-label">
      <path d="M401 281L436 319" className="p3-mo-alert-line" />
      <circle cx="401" cy="281" r="11" className="p3-mo-unknown-point" />
      <text x="449" y="327" textAnchor="end" className="p3-mo-svg-support">未知样本</text>
      <path d="M604 320l15 27h-30Z" className="p3-nv-warm" />
      <text x="624" y="346" className="p3-mo-svg-support">相对 A 的互反点</text>
    </g>
    <circle cx="43" cy="515" r="7" className="p3-nv-dot" /><text x="62" y="523" className="p3-mo-svg-support">已知样本</text>
    <path d="M280 503l12 12l-12 12l-12-12Z" className="p3-mo-proto" /><text x="307" y="523" className="p3-mo-svg-support">正向原型</text>
    <circle cx="537" cy="515" r="9" className="p3-mo-unknown-point" /><text x="557" y="523" className="p3-mo-svg-support">可能与已知簇邻近的陌生样本</text>
  </svg>;
}

const questions = [
  { number: 'I', name: '表征内容', hint: '预测潜在结构', question: '为识别保存什么证据？', color: 'content' },
  { number: 'II', name: '语义粒度', hint: '联合粗细监督', question: '在什么尺度上区分？', color: 'granularity' },
  { number: 'III', name: '表征几何', hint: '学习互反参照', question: '怎样组织类别外空间？', color: 'geometry' },
] as const;

function MotivationMap({ closing }: { closing: boolean }) {
  return <div className={`p3-mo-bridge${closing ? ' p3-mo-closing' : ''}`}>
    <div className="p3-mo-spokes">
      {questions.map(question => <div key={question.number} className={`p3-mo-spoke p3-mo-${question.color}`}>
        <span>{question.number}</span><div><h2>{question.name}</h2><p>{closing ? question.hint : question.question}</p></div>
      </div>)}
    </div>
    {closing && <>
      <svg className="p3-mo-merge" viewBox="0 0 410 420" aria-hidden="true">
        <path d="M0 60H80C160 60 175 210 309 210H394M0 210H394M0 360H80C160 360 175 210 309 210M377 194L395 210L377 226" className="p3-nv-line p3-nv-curve" />
      </svg>
      <div className="p3-mo-endpoint"><div>统一研究思想</div><h2>面向开集识别的<br />表征塑造</h2><p>Open-Set-Oriented<br />Representation Shaping</p></div>
    </>}
  </div>;
}

export default function Phase3Motivation({ step }: ChapterProps) {
  const argument = argumentsByStep[step - 1];
  return <section className="chapter p3-nv p3-motivation" aria-labelledby="p3-motivation-title">
    <header className="p3-nv-header"><p>Motivation {argument ? ['I', 'II', 'III'][step - 1] : ''}</p>
      <h1 id="p3-motivation-title">{argument?.title ?? (step === 0 ? '能分开已知类，仍需判断未知' : '让表征服务于开放集决策')}</h1>
    </header>
    {argument ? <div key={step} className={`p3-mo-body p3-mo-${argument.color}`}>
      <div className="p3-mo-argument">
        <p className="p3-mo-discriminator">{argument.label}</p>
        <dl>{argument.steps.map(([label, description]) => <div key={label}><dt>{label}</dt><dd>{description}</dd></div>)}</dl>
      </div>
      <figure className="p3-mo-diagram">
        {step === 1 ? <ContentDiagram /> : step === 2 ? <FamilyDiagram /> : <GeometryDiagram />}
        {step === 2 && <figcaption>类别关系 · DroneRFa Seed 0 录制级划分</figcaption>}
      </figure>
    </div> : step === 0 ? <>
      <blockquote className="p3-mo-proposition">Closed-set discriminability does not<br />necessarily imply open-set reliability.</blockquote>
      <MotivationMap closing={false} />
    </> : <MotivationMap closing />}
  </section>;
}
