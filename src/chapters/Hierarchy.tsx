import type { ChapterProps } from '../types';
import { Formula } from '../components/Science';
import './Hierarchy.css';

const moments = [
  ['Flat classification', '平坦型号分类，直接回答“属于哪个已知型号”。'],
  ['Brand → Model', '品牌与型号，提供两个不同的语义观察粒度。'],
  ['Coarse-familiar · Fine-novel', 'A3 可以属于熟悉品牌，同时是未见过的型号。'],
  ['Same-brand hard negatives', '用 A1 的正确条件与同品牌 A2 错配条件组织预测训练。'],
  ['A hypothesis to test', '层级同时组织判别监督与预测条件，协同收益待验证。'],
] as const;

function ModelLeaf({ x, y, name, unknown = false, active }: {
  x: number; y: number; name: string; unknown?: boolean; active: boolean;
}) {
  return <g className={`hi-leaf${unknown ? ' hi-unseen' : ''}`} data-focus={active} transform={`translate(${x} ${y})`}>
    {unknown ? <path className="hi-leaf-symbol" d="M0-12 12 0 0 12-12 0Z" /> : <circle className="hi-leaf-symbol" r="10" />}
    <text className="hi-model" x="27" y="10">{name}</text>
    <text className="hi-minor" x="100" y="8">{unknown ? '未知型号' : '已知型号'}</text>
    <path className="hi-leaf-underline" d="M23 22H210" />
  </g>;
}

function HierarchyTree({ step }: { step: number }) {
  return <svg className="hi-tree" viewBox="0 0 1070 414" role="img" aria-label="品牌型号标签树，原理示意：已知 A1、A2、B1；同品牌未知 A3；跨品牌未知 C1。树枝长度不是 RF 距离。">
    <text className="hi-figure-kicker" x="0" y="22">LABEL HIERARCHY</text>
    <text className="hi-minor" x="282" y="22">品牌 / Brand</text>
    <text className="hi-minor" x="758" y="22">型号 / Model</text>
    <path className="hi-tree-trunk" d="M67 215H125C190 215 181 114 249 114M125 215C190 215 181 302 249 302" />
    <path className="hi-tree-trunk hi-dashed" d="M125 215C181 215 176 387 249 387" />
    <circle cx="67" cy="215" r="9" fill="#152735" />
    <text className="hi-minor" x="0" y="251">语义标签</text>
    <g className="hi-brands" data-focus={step === 1 || step === 4}>
      <circle cx="254" cy="114" r="9" /><text className="hi-brand" x="279" y="111">Brand A</text><text className="hi-minor" x="281" y="140">已知品牌</text>
      <circle cx="254" cy="302" r="9" /><text className="hi-brand" x="279" y="300">Brand B</text><text className="hi-minor" x="281" y="329">已知品牌</text>
      <path className="hi-brand-branch" d="M463 114H533Q564 114 581 88T630 62H735M533 114Q562 114 580 144T630 159H735M463 302H735" />
    </g>
    <path className="hi-unknown-branch" data-focus={step === 2} d="M533 114C585 114 570 242 635 242H735" />
    <g className="hi-unseen hi-cross-brand">
      <path className="hi-leaf-symbol" d="M254 377 264 387 254 397 244 387Z" />
      <text className="hi-brand" x="279" y="385">Brand C</text><text className="hi-minor" x="281" y="413">未知品牌</text>
      <path className="hi-unknown-branch" d="M463 387H735" />
    </g>
    <ModelLeaf x={757} y={62} name="A1" active={step === 0 || step === 3} />
    <ModelLeaf x={757} y={159} name="A2" active={step === 0 || step === 3} />
    <ModelLeaf x={757} y={242} name="A3" unknown active={step === 2} />
    <ModelLeaf x={757} y={302} name="B1" active={step === 0} />
    <ModelLeaf x={757} y={387} name="C1" unknown active={false} />
    <g className="hi-training-brace" data-focus={step === 3}>
      <path d="M1000 57h15v107h-15M1015 111h20" />
      <text x="1048" y="112" transform="rotate(-90 1048 112)" textAnchor="middle">同品牌条件</text>
    </g>
  </svg>;
}

function SemanticZoom({ step }: { step: number }) {
  return <svg className="hi-zoom" viewBox="0 0 650 414" role="img" aria-label="标签包含关系的语义缩放，非 RF 特征空间：Brand A 内包括已知 A1、A2 与未知 A3。">
    <defs>
      <pattern id="hierarchy-semantic-texture" width="17" height="17" patternUnits="userSpaceOnUse"><path d="M2 12l4-3M11 4l3-2" stroke="#168b8e" strokeWidth="1" opacity=".14" /></pattern>
      <pattern id="hierarchy-novel-texture" width="11" height="11" patternUnits="userSpaceOnUse"><path d="M-2 2 2-2M0 11 11 0M9 13l4-4" stroke="#d65a49" strokeWidth="1" opacity=".14" /></pattern>
    </defs>
    <path className="hi-semantic-region" data-focus={step === 1 || step === 2 || step === 4} d="M86 136C115 65 260 56 390 74S603 144 600 244 536 374 374 387 118 357 70 284 61 192 86 136Z" />
    <path d="M86 136C115 65 260 56 390 74S603 144 600 244 536 374 374 387 118 357 70 284 61 192 86 136Z" fill="url(#hierarchy-semantic-texture)" />
    <text className="hi-figure-kicker" x="30" y="22">SEMANTIC ZOOM</text><text className="hi-minor" x="344" y="22">标签集合 · 非 RF 距离</text>
    <text className="hi-coarse" x="137" y="115">Coarse-Familiar</text><text className="hi-minor hi-teal-text" x="139" y="146">Brand A · 熟悉的品牌</text>
    <g className="hi-semantic-model" data-focus={step === 0 || step === 1}>
      <path d="M139 190C167 164 244 170 263 204S252 267 199 267 116 232 139 190Z" /><path d="M387 179C429 161 508 186 520 221S486 279 432 267 354 204 387 179Z" />
      <text x="171" y="226">A1</text><text x="416" y="226">A2</text>
      {[[152,206],[219,193],[237,235],[151,242],[396,207],[477,208],[485,247],[405,245]].map(([x,y], i) => <circle key={i} cx={x} cy={y} r="3.5" />)}
    </g>
    <g className="hi-semantic-novel" data-focus={step === 2}>
      <path d="M273 284C294 256 356 256 381 291S355 357 310 349 254 314 273 284Z" /><path className="hi-novel-diamond" d="M289 300l8 8-8 8-8-8Z" />
      <text className="hi-model" x="309" y="319">A3</text><path className="hi-novel-leader" d="M382 315h27" />
      <text className="hi-fine" x="422" y="321">Fine-Novel</text><text className="hi-minor" x="422" y="350">未见过的型号</text>
    </g>
  </svg>;
}

export default function Hierarchy({ step, replayKey }: ChapterProps) {
  const moment = moments[Math.max(0, Math.min(4, step))];
  return <section className="chapter chapter-hierarchy" data-step={step} data-replay={replayKey} aria-label="同一品牌，也可能是未知型号">
    <div className="hi-heading"><h1>熟悉的品牌，未见的型号</h1><div className="hi-heading-aside"><span>GRANULARITY</span><p>At What Granularity?</p></div></div>
    <p className="hi-deck">同一个样本，可以在两个语义粒度上拥有不同的新颖性。</p>
    <div className="hi-main" key={replayKey}><HierarchyTree step={step} /><svg className="hi-zoom-bridge" viewBox="0 0 70 414" aria-hidden="true"><path d="M0 114C38 114 26 181 69 181M0 242C38 242 26 301 69 301" /></svg><SemanticZoom step={step} /></div>
    <div className="hi-learning">
      <div className="hi-conditions" data-focus={step === 3}><span className="hi-strip-label">TRAINING CONDITIONS · 训练条件</span><div className="hi-condition-map"><strong>样本 A1</strong><svg viewBox="0 0 100 86" aria-hidden="true"><path d="M0 43h22Q45 43 45 20H95M22 43Q45 43 45 70H95" /><path d="m88 14 8 6-8 6m0 38 8 6-8 6" /></svg><div><p><Formula tex="c_{A1}" /><span>正确条件</span></p><p><Formula tex="c_{A2}" /><span>同品牌困难错配</span></p></div></div></div>
      <div className="hi-supervision" data-focus={step === 4}><span className="hi-strip-label">HIERARCHICAL SUPERVISION · 层级判别</span><div><p><span>品牌</span><Formula tex="\mathcal{L}_c" /></p><p><span>型号</span><Formula tex="\mathcal{L}_f+\lambda_i\mathcal{L}_{\mathrm{intra}}" /></p></div></div>
      <div className="hi-prediction" data-focus={step === 4}><span className="hi-strip-label">CONDITIONAL PREDICTION · 潜在预测</span><Formula className="hi-pred-loss" tex="\mathcal{L}_{\mathrm{pred}}+\lambda_m\mathcal{L}_{\mathrm{mis}}" /><p>类别 + 掩码位置 embedding</p></div>
    </div>
    <div className="hi-takeaway" aria-live="polite"><span className="hi-moment-number">0{step + 1}</span><div><span className="hi-moment-name">{moment[0]}</span><p>{moment[1]}</p></div><div className="hi-hypothesis"><span>RESEARCH HYPOTHESIS</span><strong>协同收益待验证</strong></div></div>
    <p className="hi-note">类别与空间为原理示意，非真实划分或 RF 嵌入；品牌不保证 RF 相似性，也不用于候选预筛；“困难”为设计动机，损失具体形式待定。</p>
  </section>;
}
