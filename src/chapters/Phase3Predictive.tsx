import type { ChapterProps } from '../types';
import { ResearchPlate } from '../components/ResearchPlate';
import { figures } from '../data/researchPlates';
import './Phase3Contributions.css';

const steps = [
  ['监督目标决定表征学到什么', '分类标签、原始输入和潜在表征提供三种不同的学习目标。'],
  ['从连续 I/Q 学习潜在结构', '同一段 RF 波形，一路完整保留，一路按相同时间坐标遮盖。'],
  ['候选类别参与预测', '用可见上下文、候选嵌入与位置编码，预测各遮盖位置的目标 latent。'],
  ['上下文替换检验结构信息', '将同型号的上下文换成另一条录制，观察预测误差随之变化。'],
] as const;

const maskSegments = [2, 5, 8];
const wave = (y: number, phase: number, masked: boolean) => Array.from({ length: 138 }, (_, i) => {
  const x = 132 + 2.7 * i;
  const hidden = masked && maskSegments.includes(Math.floor(i / 12));
  const signal = (0.65 + 0.3 * Math.sin(i / 13)) * Math.sin(i * .58 + phase) + .26 * Math.sin(i * .23 + phase);
  return `${i ? 'L' : 'M'}${x.toFixed(1)} ${(y + (hidden ? 0 : signal * 17)).toFixed(1)}`;
}).join(' ');

function TargetComparison() {
  const rows = [
    { title: '判别学习', action: '预测已知型号标签', insight: '已知类别的可分性', type: 'class' },
    { title: '重建学习', action: '恢复被遮盖的输入', insight: '输入空间中的细节', type: 'raw' },
    { title: '潜在预测学习', action: '预测被遮盖位置的目标 latent', insight: '上下文可预测的结构', type: 'latent' },
  ];

  return <figure className="c3-comparison" aria-label="三种监督目标的对比">
    <div className="c3-compare-label"><span>训练方式</span><span>监督目标</span><span>表征倾向</span></div>
    {rows.map(({ title, action, insight, type }) => <div className="c3-compare-row" data-objective={type} key={type}>
      <strong>{title}</strong>
      <div className="c3-compare-center">
        <svg viewBox="0 0 154 66" aria-hidden="true">
          {type === 'class' ? <><circle cx="29" cy="33" r="10" fill="currentColor" /><path d="M46 33H80M73 26L80 33L73 40"/><rect x="93" y="18" width="50" height="31" rx="3"/><text x="118" y="41" textAnchor="middle">ID</text></>
            : type === 'raw' ? <><path d="M7 34l10-9 10 14 10-16 10 10M49 33h52M103 33l10-16 10 18 10-8 13 5"/><rect x="51" y="13" width="47" height="42" strokeDasharray="4 5"/></>
              : <><rect x="8" y="20" width="27" height="27" rx="3"/><rect x="43" y="20" width="27" height="27" rx="3"/><path d="M82 33H101M94 26L101 33L94 40"/><rect x="112" y="20" width="27" height="27" rx="3" fill="currentColor"/></>}
        </svg>
        <span>{action}</span>
      </div>
      <span>{insight}</span>
    </div>)}
  </figure>;
}

function SignalBranch({ predicted }: { predicted: boolean }) {
  return <svg className="c3-diagram c3-predictive-svg" viewBox="0 0 1760 550" role="img" aria-label="完整 I/Q 交给 Teacher 生成目标，遮盖 I/Q 交给 Student，候选类别和位置条件用于预测同位 latent">
    <defs>
      <marker id="c3-pred-blue" markerWidth="10" markerHeight="10" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="#315c97" /></marker>
      <marker id="c3-pred-teal" markerWidth="10" markerHeight="10" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="#187d79" /></marker>
    </defs>
    <text x="0" y="34" className="c3-svg-kicker">同一个 RF 窗 · 300,000 点 / 3 ms</text>
    <text x="0" y="157" className="c3-svg-label">完整 I/Q</text>
    <text x="0" y="372" className="c3-svg-label">遮盖 I/Q</text>
    {[0, 1].map(row => <g key={row} transform={`translate(0 ${row * 215})`}>
      <rect x="112" y="74" width="408" height="140" rx="5" fill={row ? '#eff6f7' : '#edf2fa'} />
      <path d="M122 128H511M122 174H511" stroke="#b6c8dc" />
      {maskSegments.map(i => <rect key={i} x={132 + 32.4 * i} y="91" rx="2" width="32.4" height="105" fill={row ? '#dce7ee' : '#f6e9cd'} className={row ? 'c3-mask' : ''} />)}
      <path d={wave(128, .7, Boolean(row))} stroke="#315c97" fill="none" strokeWidth="2"/>
      <path d={wave(174, 2.3, Boolean(row))} stroke="#187d79" fill="none" strokeWidth="2"/>
    </g>)}
    <path d="M525 143H591" className="c3-flow" markerEnd="url(#c3-pred-blue)" />
    <path d="M525 358H591" className="c3-flow c3-teal" markerEnd="url(#c3-pred-teal)" />
    <rect x="608" y="91" width="274" height="104" rx="8" className="c3-svg-node" />
    <rect x="608" y="306" width="274" height="104" rx="8" className="c3-svg-node c3-teal-node" />
    <text x="745" y="135" textAnchor="middle" className="c3-svg-head">Teacher</text>
    <text x="745" y="172" textAnchor="middle" className="c3-svg-caption">完整输入 · 停止梯度</text>
    <text x="745" y="350" textAnchor="middle" className="c3-svg-head">Student</text>
    <text x="745" y="387" textAnchor="middle" className="c3-svg-caption">只读可见上下文</text>
    <path d="M745 300V205" stroke="#74849a" strokeWidth="2" strokeDasharray="8 6" markerEnd="url(#c3-pred-blue)"/>
    <text x="765" y="259" className="c3-svg-caption">预训练期间参数 EMA</text>
    <path d="M886 143H1296" className="c3-flow" markerEnd="url(#c3-pred-blue)" />
    <text x="1081" y="118" textAnchor="middle" className="c3-svg-caption">选取同一批遮盖位置</text>
    <text x="1309" y="76" className="c3-svg-head">目标 latent</text>
    <text x="1309" y="214" className="c3-svg-caption">150 个目标位置 · 每个 256 维</text>
    {Array.from({length:6},(_,i)=><rect key={i} x={1310+i*62} y="117" width="53" height="54" rx="5" fill="#dce8FA" stroke="#315c97" strokeWidth="2"/>)}
    {predicted ? <g className="c3-appear">
      <path d="M886 358H963M1203 358H1296" pathLength="1" className="c3-flow c3-teal c3-trace" markerEnd="url(#c3-pred-teal)" />
      <rect x="981" y="304" width="207" height="108" rx="8" className="c3-svg-node c3-teal-node"/>
      <text x="1085" y="354" textAnchor="middle" className="c3-svg-head">共享 Predictor</text>
      <text x="1085" y="389" textAnchor="middle" className="c3-svg-caption">条件潜在预测</text>
      <path d="M1085 452V423" stroke="#a56a20" strokeWidth="2" strokeDasharray="5 5"/>
      <text x="1085" y="491" textAnchor="middle" className="c3-svg-label c3-amber-text">候选类别 + 位置编码</text>
      <text x="1309" y="295" className="c3-svg-head">预测 latent</text>
      {Array.from({length:6},(_,i)=><g key={i}><path d={`M${1336+i*62} 173V324`} stroke="#9ba9b4" strokeDasharray="4 5"/><rect style={{animationDelay:`${i*50}ms`}} className="c3-token-build" x={1310+i*62} y="331" width="53" height="54" rx="5" fill="#d9efe9" stroke="#187d79" strokeWidth="2"/></g>)}
      <text x="1309" y="429" className="c3-svg-caption">按相同时间位置形成差异</text>
    </g> : <g><text x="966" y="346" className="c3-svg-label">同一时间网格</text><text x="966" y="387" className="c3-svg-caption">750 个时间 token · 150 个被遮盖</text></g>}
    <text x="112" y="470" className="c3-svg-caption">I / Q 与遮盖位置为示意</text>
  </svg>;
}

function Diagnostic() {
  return <figure className="c3-diagnostic">
    <div className="c3-diagnostic-idea">
      <h2>对同型号交换上下文</h2>
      <svg viewBox="0 0 760 300" role="img" aria-label="固定录制 A 的目标和掩码，将原上下文替换为同型号录制 B 的上下文">
        <path d="M95 95H638M95 219H638" stroke="#cad5e1" strokeWidth="4"/>
        <path d="M321 95C438 95 414 219 574 219" pathLength="1" className="c3-flow c3-trace" strokeWidth="5"/>
        <path d="M321 219C438 219 414 95 574 95" pathLength="1" className="c3-flow c3-teal c3-trace" strokeWidth="5"/>
        <circle cx="88" cy="95" r="27" fill="#315c97"/><circle cx="88" cy="219" r="27" fill="#187d79"/>
        <text x="88" y="104" textAnchor="middle" fill="white" fontSize="27" fontWeight="700">A</text>
        <text x="88" y="228" textAnchor="middle" fill="white" fontSize="27" fontWeight="700">B</text>
        <text x="142" y="79" className="c3-svg-label">录制 A 上下文</text><text x="142" y="203" className="c3-svg-label">同型号录制 B</text>
        <rect x="594" y="64" width="136" height="62" rx="6" className="c3-svg-node"/><text x="662" y="103" textAnchor="middle" className="c3-svg-label">目标 A</text>
        <rect x="594" y="188" width="136" height="62" rx="6" className="c3-svg-node c3-teal-node"/><text x="662" y="227" textAnchor="middle" className="c3-svg-label">目标 B</text>
      </svg>
      <p>目标与掩码固定，比较原上下文和替换上下文。</p>
    </div>
    <div className="c3-diagnostic-readout">
      <span className="c3-micro">按录制汇总</span>
      <h2>预测 MSE 增量中位数</h2>
      <dl><div><dt>Stage 2</dt><dd>0.99594</dd></div><div><dt>Stage 3</dt><dd>1.23231</dd></div></dl>
      <p>双向 40 条录制（20 对）。替换会改变预测误差，支持上下文含有可预测信息。</p>
    </div>
  </figure>;
}

export default function Phase3Predictive({step}: ChapterProps) {
  const [heading, lead] = steps[step] ?? steps[0];
  return <section className="chapter c3 c3-predictive" aria-label="贡献一：类别条件潜在预测学习" data-step={step}>
    <header className="c3-heading"><p className="c3-kicker">Contribution I</p><h1>类别条件潜在预测学习</h1><p className="c3-en">Class-Conditional Predictive Learning</p></header>
    <div className="c3-deck"><h2>{heading}</h2><p>{lead}</p></div>
    <div className="c3-body" key={step}>{step === 0 ? <TargetComparison/> : step === 1 ? <div className="c3-plate-read">
      <ResearchPlate plate={figures.masking} region={{x:0,y:0,width:255,height:275}} caption="Fig02(a)　·　固定掩码与两种信号视图"/>
      <article><h3>同一个窗口，两种可见范围</h3><p>300,000 个复采样点对应 3 ms。750 个时间 token 中，600 个可见、150 个遮盖。</p><p>Target 编码完整 I/Q，Context 编码遮盖 I/Q。只比较相同目标位置，训练时用 EMA 更新 Target 参数。</p></article>
    </div> : step === 2 ? <SignalBranch predicted/> : <Diagnostic/>}</div>
    <p className="c3-foot">{step === 3 ? '诊断反映上下文作用；开放集收益仍需受控消融。' : '判别路保留已知型号识别，原始 I/Q 预测路补充可比较的潜在结构。'}</p>
  </section>;
}
