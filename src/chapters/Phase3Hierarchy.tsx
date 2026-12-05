import type { ChapterProps } from '../types';
import { Formula } from '../components/Science';
import { ResearchPlate } from '../components/ResearchPlate';
import { figures } from '../data/researchPlates';
import './Phase3Contributions.css';

const families = [
  { series: 'Phantom', known: ['Phantom 4 Pro', 'Phantom 4 Pro RTK'], novel: 'Phantom 3' },
  { series: 'Skydroid', known: ['Skydroid T12'], novel: 'Skydroid T10' },
];
const steps = [
  ['产品系列熟悉，设备型号仍可能未知', '同一个系列标签下，已知型号和被留作未知测试的型号可以同时存在。'],
  ['粗细两级分类监督', '共享谱图骨干之上，两套独立 MLP 分别学习产品系列与设备型号。'],
  ['同系列错配提供困难负条件', '以已知训练样本 Phantom 4 Pro 为例，每窗抽取两个已知错误候选。'],
  ['同系列未知仍是拒识难点', '标签关系用于设计训练条件。其独立收益需要在同一协议上做受控消融。'],
] as const;

function FamilyLines() {
  return <figure className="c3-families" aria-label="DroneRFa 的两个同系列未知实例">
    <div className="c3-family-key"><span><b/> 训练已知</span><span><b/> 留作未知测试</span></div>
    {families.map(({series, known, novel}) => <div className="c3-family-row" key={series}>
      <div className="c3-family-name">{series}<small>同一产品系列</small></div>
      <div className="c3-family-known">{known.map(name => <div key={name}><i/>{name}</div>)}</div>
      <div className="c3-family-novel c3-appear"><i/>{novel}</div>
    </div>)}
    <figcaption>DroneRFa · Seed 0 · 系列邻近性按设备标签定义。</figcaption>
  </figure>;
}

function HierarchyHeads() {
  return <svg className="c3-diagram c3-hierarchy-svg" viewBox="0 0 1760 530" role="img" aria-label="谱图骨干共享特征，分别进入粗分类 MLP 与细分类 MLP。Stage 5 的细特征进入融合，粗头辅助监督，不门控候选">
    <defs><marker id="c3-hier-arrow" markerWidth="10" markerHeight="10" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="#315c97"/></marker></defs>
    <text x="28" y="46" className="c3-svg-kicker">Stage 1B · 两套并行分类监督</text>
    <text x="1230" y="46" className="c3-svg-kicker">Stage 5 · 粗头继续提供辅助监督</text>
    <path d="M1175 18V489" stroke="#c8d3dc" strokeDasharray="4 7" strokeWidth="2"/>
    <rect x="30" y="187" width="270" height="130" rx="9" className="c3-svg-node"/>
    <text x="165" y="239" textAnchor="middle" className="c3-svg-head">谱图共享骨干</text>
    <text x="165" y="281" textAnchor="middle" className="c3-svg-caption">512 维共享特征</text>
    <path d="M300 252H380V146H444M380 252V357H444" pathLength="1" className="c3-flow c3-trace" markerEnd="url(#c3-hier-arrow)"/>
    <rect x="465" y="83" width="297" height="125" rx="9" className="c3-svg-node c3-teal-node"/>
    <rect x="465" y="294" width="297" height="125" rx="9" className="c3-svg-node"/>
    <text x="613" y="135" textAnchor="middle" className="c3-svg-head">Coarse MLP</text>
    <text x="613" y="177" textAnchor="middle" className="c3-svg-caption">13 个系列或组别</text>
    <text x="613" y="347" textAnchor="middle" className="c3-svg-head">Fine MLP</text>
    <text x="613" y="389" textAnchor="middle" className="c3-svg-caption">20 个已知细类</text>
    <path d="M765 146H846M765 357H846" pathLength="1" className="c3-flow c3-trace" markerEnd="url(#c3-hier-arrow)"/>
    <text x="868" y="139" className="c3-svg-label">粗分类 CE</text>
    <text x="868" y="184" className="c3-svg-caption">Phantom</text>
    <text x="868" y="350" className="c3-svg-label">细分类 CE</text>
    <text x="868" y="395" className="c3-svg-caption">Phantom 4 Pro</text>
    <path d="M1235 199H1656" stroke="#c6d9d7" strokeWidth="2"/>
    <text x="1235" y="137" className="c3-svg-head">粗类头</text>
    <text x="1235" y="177" className="c3-svg-caption">训练辅助，不门控候选</text>
    <text x="1235" y="298" className="c3-svg-head">Fine 128 维</text>
    <text x="1235" y="338" className="c3-svg-caption">进入联合表征与互反分类</text>
    <path d="M1235 383H1656" pathLength="1" className="c3-flow c3-trace" markerEnd="url(#c3-hier-arrow)"/>
  </svg>;
}

function CandidateConditions() {
  return <div className="c3-plate-read">
    <ResearchPlate plate={figures.masking} region={{x:254,y:0,width:261.52,height:275.76}} caption="Fig02(b)　·　行是真类，列是候选类别"/>
    <article><h3>固定观测，只改条件</h3><p>以 Phantom 4 Pro 为真类，Phantom 4 Pro RTK 提供同系列困难负条件，Skydroid T12 提供跨系列负条件。</p>
      <p>没有同系列异型号时，采两个不同的跨系列错误候选。对错误候选求平均，约束它们的预测误差高于真类。</p>
      <div className="c3-plate-eq"><Formula tex="e_y+\lambda\,\overline{\operatorname{ReLU}(m+e_y-e_k)}"/></div>
    </article></div>;
}

function NearResult() {
  return <figure className="c3-near-result">
    <div className="c3-near-measure">
      <span className="c3-micro">Gaussian Ours · 主检查点</span>
      <strong>78.56<small>%</small></strong>
      <h2>近未知误接收率</h2>
      <p>指标越低越好。Phantom 3 与 Skydroid T10 构成该未知组。</p>
    </div>
    <div className="c3-near-reading">
      <h2>对比条件按型号组织</h2>
      <p>粗粒度监督提供系列结构，训练对同系列错误条件施加预测误差排序约束。近未知仍可能与已知型号难分。</p>
      <p>分组属于产品标签关系。近未知误接收率来自全模型，不能分离层级监督与困难负条件的收益。</p>
    </div>
  </figure>;
}

export default function Phase3Hierarchy({step}: ChapterProps) {
  const [heading, lead] = steps[step] ?? steps[0];
  return <section className="chapter c3 c3-hier" data-step={step} aria-label="贡献二：层级语义监督与困难负条件学习">
    <header className="c3-heading"><p className="c3-kicker">Contribution II</p><h1>层级语义监督与困难负条件学习</h1><p className="c3-en">Hierarchical Semantic Learning with Hard Negative Conditioning</p></header>
    <div className="c3-deck"><h2>{heading}</h2><p>{lead}</p></div>
    <div className="c3-body" key={step}>{step === 0 ? <FamilyLines/> : step === 1 ? <HierarchyHeads/> : step === 2 ? <CandidateConditions/> : <NearResult/>}</div>
    <p className="c3-foot">{step === 3 ? 'DroneRFa Seed 0 · 单次录制级划分。' : 'Stage 1B 冻结共享骨干，训练两套独立 MLP。Stage 5 的粗分类监督经共享骨干影响细特征。'}</p>
  </section>;
}
