import type { ChapterProps } from '../types';
import './Beyond.css';

const methods = {
  mls: {
    name: 'MLS', source: 'Vaze 等 · arXiv 2110.06207', idea: '分类得分',
    claim: '取最大未归一化 logit 作为已知度，为拒识提供分类得分基线。',
  },
  openmax: {
    name: 'OpenMax', source: 'Bendale 与 Boult · arXiv 1511.06233', idea: '激活分布',
    claim: '对已知类激活向量到类参照的距离尾部做极值建模，通过重新分配得分估计未知概率。',
  },
  arpl: {
    name: 'ARPL', source: 'Chen 等 · arXiv 2103.00953', idea: '类别外参照',
    claim: '用互反点表征相对某一已知类的类别外空间，并通过对抗学习施加约束。',
  },
  rf: {
    name: 'Open-RFNet', source: 'Gao 等 · arXiv 2508.12689', idea: 'RF 多域线索',
    claim: '融合 ResNet 的纹理和 Transformer 的时频位置信息。原论文另用多域监督对比学习与 IG-OpenMax 完成开集识别。',
  },
  jepa: {
    name: 'I-JEPA', source: 'Assran 等 · arXiv 2301.08243', idea: '潜在结构预测',
    claim: '在图像域从可见上下文预测目标块的潜在表征，提供塑造表征的另一种学习目标。',
  },
} as const;

type MethodId = keyof typeof methods;

const stages: readonly (readonly MethodId[])[] = [['mls'], ['openmax'], ['arpl'], ['rf', 'jepa']];
const methodOrder = ['mls', 'openmax', 'arpl', 'rf', 'jepa'] as const;
const focus = [
  '已知类别的分类得分，已经能提供拒识线索。',
  '除了看得分，还能用已知类激活分布中的尾部信息。',
  '从相对某一类的类别外空间，也可以建立参照。',
  '先从 RF 输入提取多域线索，再追问学习目标能为表征补充什么。',
  '这些方法的切入点，怎样引出表征内容、语义粒度和空间组织三个问题？',
] as const;

function Trace({ d }: { d: string }) {
  return <path d={d} pathLength="1" className="by-trace" />;
}

function MethodGlyph({ method }: { method: MethodId }) {
  switch (method) {
    case 'mls':
      return <>
        <path d="M29 20V169H322" className="by-guide" />
        {[58, 103, 70].map((height, index) => <rect key={index} x={61 + index * 90} y={169 - height} width="48" height={height}
          className={`by-logit${index === 1 ? ' by-logit-peak' : ''}`} />)}
        <Trace d="M199 66H405l-11-7m11 7-11 7" />
        <circle cx="416" cy="66" r="5" className="by-point" />
        <text x="438" y="73">最大 logit</text>
        <text x="438" y="108" className="by-svg-note">已知度</text>
        <text x="171" y="203" textAnchor="middle" className="by-svg-note">各已知类的未归一化 logit</text>
      </>;
    case 'openmax':
      return <>
        <path d="M26 118H365l-10-6m10 6-10 6" className="by-guide" />
        <rect x="244" y="81" width="101" height="57" rx="6" className="by-tail" />
        {[46, 69, 84, 112, 126, 153, 180, 210, 256, 287, 334].map((x, index) =>
          <circle key={x} cx={x} cy="105" r="5.5" className={index >= 8 ? 'by-tail-point' : 'by-point'} />)}
        <text x="294" y="67" textAnchor="middle">距离尾部</text>
        <text x="30" y="158" className="by-svg-note">到类激活参照的距离</text>
        <Trace d="M345 105H410l-11-7m11 7-11 7" />
        <path d="M418 76V134M418 76H436M418 134H436" className="by-guide" />
        <text x="447" y="85">重分配得分</text>
        <text x="447" y="139">未知概率</text>
        <text x="276" y="196" textAnchor="middle" className="by-svg-note">对尾部进行极值建模</text>
      </>;
    case 'arpl':
      return <>
        <rect x="22" y="24" width="556" height="150" rx="12" className="by-reciprocal-space" />
        <ellipse cx="172" cy="99" rx="108" ry="59" className="by-class-island" />
        {[[124, 98], [146, 77], [158, 112], [192, 76], [197, 112], [220, 92]].map(([x, y]) =>
          <circle key={x} cx={x} cy={y} r="6" className="by-point" />)}
        <text x="172" y="147" textAnchor="middle" className="by-svg-note">已知类 k</text>
        <g className="by-reciprocal-point">
          <path d="M342 72l13 24h-26Z" />
          <text x="367" y="92">互反点 rₖ</text>
        </g>
        <text x="314" y="139" className="by-svg-note">相对类 k 的类别外参照</text>
        <text x="300" y="204" textAnchor="middle" className="by-svg-note">对抗学习约束</text>
      </>;
    case 'rf':
      return <>
        <g className="by-rf-mark">
          <rect x="27" y="25" width="25" height="25" /><rect x="33" y="19" width="25" height="25" /><rect x="39" y="13" width="25" height="25" />
          <path d="M26 85q9-20 19 0t19 0" /><path d="M29 156v-13m12 13v-25m12 25v-19m12 19v-30" />
        </g>
        <text x="86" y="37">空间纹理</text><text x="86" y="92">时间线索</text><text x="86" y="153">频率线索</text>
        <Trace d="M190 29H226Q263 29 287 84M190 84H287M190 145H226Q263 145 287 84M287 84H369l-11-7m11 7-11 7" />
        {[388, 429, 470, 511].map((x, index) => <rect key={x} x={x} y="70" width="34" height="28" rx="4" className={index === 1 ? 'by-token by-token-strong' : 'by-token'} />)}
        <text x="466" y="141" textAnchor="middle">多域表征</text>
      </>;
    case 'jepa':
      return <>
        <rect x="28" y="25" width="174" height="122" rx="8" className="by-image-context" />
        <path d="M32 127l46-46 33 31 32-36 55 44v22H32Z" className="by-image-contour" />
        <circle cx="80" cy="53" r="11" className="by-image-sun" />
        <rect x="126" y="48" width="65" height="54" className="by-image-mask" />
        <Trace d="M202 78H365l-11-7m11 7-11 7" />
        <text x="281" y="64" textAnchor="middle" className="by-svg-note">预测</text>
        <g className="by-latent-enter">
          {[385, 426, 467, 508].map((x, index) => <rect key={x} x={x} y="64" width="34" height="28" rx="4" className={index % 2 ? 'by-token by-token-strong' : 'by-token'} />)}
        </g>
        <text x="115" y="181" textAnchor="middle" className="by-svg-note">可见图像上下文</text>
        <text x="463" y="132" textAnchor="middle">目标块潜在表征</text>
      </>;
  }
}

function MethodStudy({ method }: { method: MethodId }) {
  const entry = methods[method];
  return <article className="by-study" data-method={method}>
    <header><h2>{entry.name}</h2><p>{entry.source}</p></header>
    <svg className="by-figure" viewBox="0 0 600 212" role="img" aria-label={`${entry.name}：${entry.claim} 图为原理示意。`}>
      <MethodGlyph method={method} />
    </svg>
    <p className="by-claim">{entry.claim}</p>
  </article>;
}

const anchors: readonly { label: string; idea: string; source: string }[] = [
  { label: methods.rf.name, idea: methods.rf.idea, source: 'rf' },
  { label: methods.jepa.name, idea: methods.jepa.idea, source: 'jepa' },
  { label: '本研究', idea: '品牌与型号的标签层级', source: 'hierarchy' },
  { label: methods.mls.name, idea: methods.mls.idea, source: 'mls' },
  { label: methods.openmax.name, idea: methods.openmax.idea, source: 'openmax' },
  { label: methods.arpl.name, idea: methods.arpl.idea, source: 'arpl' },
];

const questions = [
  { id: 'content', name: 'Content', question: '还应表征什么？', note: '预测潜在结构能否补充多域判别信息？' },
  { id: 'granularity', name: 'Granularity', question: '在哪个粒度定义新颖？', note: '见过品牌，仍可能没见过该型号。' },
  { id: 'geometry', name: 'Geometry', question: '怎样组织表征空间？', note: '怎样把判别证据与类别外参照用于拒识？' },
] as const;

function QuestionMap() {
  return <div className="by-map" aria-label="方法切入点与 HPRL 研究问题的联系">
    <svg className="by-map-lines" viewBox="0 0 1760 532" aria-hidden="true">
      <g className="by-content-link"><Trace d="M421 58H465Q505 58 528 94Q544 119 579 119H600M421 135H491Q514 135 528 119H579" /></g>
      <g className="by-granularity-link"><Trace d="M421 212H473Q532 212 548 253Q557 272 584 272H600" /></g>
      <g className="by-geometry-link"><Trace d="M421 289H462Q511 289 530 375Q542 425 580 425H600M421 366H488Q520 366 543 409M421 443H512Q543 443 559 420" /></g>
      <g className="by-merge"><Trace d="M1172 119H1195Q1250 119 1250 194V235Q1250 272 1279 272H1323l-12-8m12 8-12 8M1172 272H1279M1172 425H1195Q1250 425 1250 354V309Q1250 272 1279 272" /></g>
    </svg>
    <ul className="by-anchors">
      {anchors.map(anchor => <li key={anchor.source} data-method={anchor.source}><strong>{anchor.label}</strong><span>{anchor.idea}</span></li>)}
    </ul>
    <div className="by-questions">
      {questions.map(question => <article key={question.id} data-question={question.id}>
        <p>{question.name}</p><h2>{question.question}</h2><span>{question.note}</span>
      </article>)}
    </div>
    <div className="by-synthesis">
      <h2>面向开集识别的<br />表征塑造</h2>
      <p>Open-Set-Oriented<br />Representation Shaping</p>
      <span>研究假设 · 待实验检验</span>
    </div>
  </div>;
}

export default function Beyond({ step, replayKey }: ChapterProps) {
  const active = stages[step] ?? stages[0];
  const discovered = methodOrder.slice(0, step < 3 ? step + 1 : methodOrder.length);
  return (
    <section className="chapter chapter-beyond" data-step={step} data-replay-key={replayKey} aria-label="从判别能力走向表征塑造">
      <header className="by-heading">
        <h1>从判别能力，走向表征塑造</h1>
        <p>{focus[step] ?? focus[0]}</p>
      </header>
      {step === 4 ? <QuestionMap key={replayKey} /> : <div className="by-research">
        <aside className="by-index" aria-label="已出现的方法切入点">
          <h2>方法切入点</h2>
          <ul>{discovered.map(method => <li key={`${replayKey}-${method}`} className={active.includes(method) ? 'by-index-current' : undefined}>
            <strong>{methods[method].name}</strong><span>{methods[method].idea}</span>
          </li>)}</ul>
        </aside>
        <div className="by-studies">
          {active.map(method => <MethodStudy key={`${replayKey}-${method}`} method={method} />)}
        </div>
      </div>}
      <p className="by-footnote">{step === 4 ? '连线表示研究思想的联系。品牌与型号是语义标签，RF 特征距离待实测。' : '全部图形为原理示意 · 非实测。'}{step === 3 && ' 表征格数仅供示意。'}</p>
    </section>
  );
}
