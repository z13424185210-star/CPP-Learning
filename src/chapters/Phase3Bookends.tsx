import type { ChapterProps } from '../types';
import OpenWorld from './OpenWorld';
import resultData from '../data/phase3-results.json';
import './Phase3Presentation.css';

const ideas = [
  ['预测学习', '表征什么', '从 I/Q 上下文预测候选类别的潜在结构。'],
  ['层级学习', '以何种粒度表征', '利用系列监督和同系列错配。'],
  ['互反学习', '如何组织表征', '用全类兼容度与细粒度特征支持拒识。'],
];
const routes = [
  ['观测', '同一段 3 ms 射频信号'], ['判断', '识别已知型号，拒识陌生设备'],
  ['验证', '342 条独立录制，比较 5 种方法'], ['结果', '闭集准确率 86.56%，近未知仍难'],
];
const pct = (value: number) => (100 * value).toFixed(2) + '%';

export function Overview() {
  return <section className="chapter p3-cover" aria-label="HPRL 研究总览">
    <div className="p3-cover-title">
      <p className="p3-kicker">Overview</p>
      <h1>无人机射频<br />开放集识别</h1>
      <p className="p3-cover-name">HPRL · Hierarchical Predictive Reciprocal Learning</p>
      <p className="p3-cover-sub">识别已有型号，也为从未见过的设备保留拒识空间。</p>
    </div>
    <figure className="p3-cover-map" aria-label="预测、层级与互反学习汇聚为面向开集的表征塑造">
      <svg viewBox="0 0 796 418" fill="none" aria-hidden="true">
        <path d="M37 71H280Q325 71 343 113L391 188" stroke="#8ab5ff" strokeWidth="2" />
        <path d="M37 196H390" stroke="#6cd8d1" strokeWidth="2" />
        <path d="M37 321H280Q325 321 343 279L391 204" stroke="#ffc675" strokeWidth="2" />
        <path d="M391 196H741" stroke="#c4d4e7" strokeWidth="2" />
        <circle cx="391" cy="196" r="9" fill="#edf4ff" />
        <circle cx="391" cy="196" r="19" stroke="#c4d4e7" opacity=".6" />
        <path d="m731 188 10 8-10 8" stroke="#c4d4e7" strokeWidth="2" />
      </svg>
      <ol>{ideas.map(([title], i) => <li key={title}><strong>{title}</strong><span>{['补充可预测的信号结构','区分同系列的不同型号','给类外空间建立参照'][i]}</span></li>)}</ol>
      <figcaption>面向开集识别的<br /><b>表征塑造</b><small>Open-Set-Oriented<br />Representation Shaping</small></figcaption>
    </figure>
    <ol className="p3-cover-route">{routes.map(([label, role]) => <li key={label}><strong>{label}</strong><span>{role}</span></li>)}</ol>
  </section>;
}

export function Background({ step, replayKey }: ChapterProps) {
  if (step > 0) return <OpenWorld step={step} replayKey={replayKey} />;
  return <section className="chapter p3-paper p3-background">
    <header className="p3-heading">
      <p className="p3-kicker">Background</p>
      <h1>开放集识别允许模型输出「未知」</h1>
      <p>训练只覆盖已知设备类别。部署时，模型还会遇到从未见过的型号。</p>
    </header>
    <div className="p3-background-diagram" aria-label="训练期和部署期的类别关系">
      <div className="p3-era">
        <span>训练期</span><b>已知设备与背景</b>
        <p>Phantom 4 Pro · Skydroid T12 · 无设备背景</p>
      </div>
      <span className="p3-flow-arrow" aria-hidden="true">→</span>
      <div className="p3-era">
        <span>部署期</span><b>已知与未知同时出现</b>
        <p>已有型号继续出现，也可能收到 Phantom 3 或 Skydroid T10 的信号。</p>
      </div>
    </div>
    <div className="p3-background-outcomes">
      <div><b>已知识别</b><p>样本来自已知集合时，识别其型号或背景。</p></div>
      <div><b>未知拒识</b><p>对训练中未见的设备类输出 Unknown。</p></div>
    </div>
    <p className="p3-note">在实际无线环境中，设备型号会变化。两类信号可能很像，而未知类缺少直接监督。</p>
  </section>;
}

export function ScientificConclusion({ step }: ChapterProps) {
  const ours = resultData.rows[4].values;
  return <section className="chapter p3-cover p3-finale" data-stage={step}>
    <header className="p3-heading">
      <p className="p3-kicker">Conclusion</p>
      <h1>面向开集识别的表征塑造</h1>
      <p>在识别已知设备的同时，为未见型号做出拒识决策。</p>
    </header>
    {step === 0 ? <>
      <div className="p3-finale-ideas">
        {ideas.map(([title, question, mechanism]) => <article key={title}><span>{question}</span><h2>{title}</h2><p>{mechanism}</p></article>)}
      </div>
      <div className="p3-finale-metrics">
        <span><b>{pct(ours.closed)}</b>闭集准确率</span><span><b>{pct(ours.far)}</b>远未知误接收率</span><span><b>{pct(ours.near)}</b>近未知误接收率</span>
      </div>
      <p className="p3-note">DroneRFa · Seed 0 · Gaussian Ours 主检查点。近未知仍难拒识，下一步是多划分验证与受控消融。</p>
    </> : <>
      <blockquote className="p3-finale-quote">Predictive learning determines what to represent, hierarchical learning determines at what granularity to represent, and reciprocal learning determines how to organize representations for open-set recognition.</blockquote>
      <p className="p3-finale-caption">预测学习决定表征什么，层级学习决定以什么粒度表征，互反学习决定如何组织适合开集识别的表征空间。</p>
      <p className="p3-note">研究设计 · 机制独立收益仍待受控消融</p>
    </>}
  </section>;
}
