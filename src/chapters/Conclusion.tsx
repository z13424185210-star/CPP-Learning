import { useId } from 'react';
import type { ChapterProps } from '../types';
import './Conclusion.css';

const coreChinese = '预测学习决定表征什么，层级学习决定以什么粒度表征，互反学习决定如何组织适合开集识别的表征空间。';
const knownPoints = [[53, 91], [71, 78], [86, 101], [96, 82], [107, 105], [118, 72], [122, 115], [142, 90], [238, 105], [263, 112], [277, 129], [288, 108], [304, 136], [315, 114]];
const finalStep = 4;

function RepresentationPlane({ compact = false }: { compact?: boolean }) {
  return <g>
    <path d="M15 150L130 43L387 115L273 222Z" fill="#122f46" stroke="#63849a" strokeWidth="1.7" />
    <path d="M73 166L188 59M132 182L247 76M190 199L305 92M248 215L363 108M53 115L310 188M91 80L348 152" fill="none" stroke="#4b6b80" strokeWidth="1.25" />
    <g transform="translate(34 36)">
      {knownPoints.map(([x, y], index) => <circle key={x} cx={x} cy={y} r="5.8" fill={index < 8 ? '#a0c6f7' : '#79cfc6'} />)}
      <g fill="none" stroke="#f2aa92" strokeWidth="2.9"><circle cx="104" cy="97" r="10" /><circle cx="199" cy="129" r="10" /></g>
      <g className="conclusion-reference">
        <path d="M186 71l-10 17h20ZM233 157l-10 17h20Z" fill="#f1c992" />
        {!compact && <text x="200" y="84" className="conclusion-gold">r<tspan baselineShift="sub" fontSize="21">k</tspan></text>}
      </g>
    </g>
  </g>;
}

function MainDiagram({ step, arrow }: { step: number; arrow: string }) {
  return <svg viewBox="0 0 1728 550" role="img" aria-label="研究设计原理示意。潜在预测与目标形成有符号差异，各候选经共享投影。层级路径提供细特征。两路联合映射后，互反参照参与组织输出空间。">
    <g className="conclusion-content-track">
      <text x="0" y="34" className="conclusion-track-title conclusion-blue">预测学习 · 表征什么</text>
      <g transform="translate(0 74)">
        {[0, 1, 2, 3, 4].map(index => <g key={index}>
          <rect x={index * 41} width="28" height="28" rx="3" fill="#315b86" stroke="#a0c6f7" />
          <rect x={index * 41} y="42" width="28" height="28" rx="3" fill="#4f4773" stroke="#c8b9ea" />
        </g>)}
        <text x="207" y="23">潜在预测</text><text x="207" y="66">潜在目标</text>
        <path d="M323 16H351V59H323M351 38H388" className="conclusion-line conclusion-blue" markerEnd={arrow} />
      </g>
      <text x="407" y="120" className="conclusion-symbol">Δ<tspan baselineShift="sub" fontSize="21">k</tspan></text>
      <text x="405" y="159" className="conclusion-muted">预测减目标</text>
      <path d="M516 112H646" className="conclusion-line conclusion-blue" markerEnd={arrow} />
      <text x="0" y="205" className="conclusion-muted">q<tspan baselineShift="sub" fontSize="20">k</tspan> = σ(−Δ<tspan baselineShift="sub" fontSize="20">k</tspan>/T) → Flatten → 共享 G<tspan baselineShift="sub" fontSize="20">η</tspan></text>
      <text x="648" y="88" textAnchor="end" className="conclusion-blue">全类残差投影</text>
      <circle cx="654" cy="112" r="6" className="conclusion-blue" fill="currentColor" />
    </g>
    <g className="conclusion-granularity-track" aria-hidden={step < 1}>
      <text x="0" y="322" className="conclusion-track-title conclusion-teal">层级学习 · 以什么粒度</text>
      <g transform="translate(0 351)">
        <path d="M63 45H113Q135 45 140 29L151 11H181M113 45Q135 45 140 61L151 79H181" pathLength="1" className="conclusion-line conclusion-teal conclusion-grow" />
        <circle cx="63" cy="45" r="8" fill="#79cfc6" /><text x="0" y="53">品牌</text>
        <rect x="177" y="3" width="16" height="16" rx="2" fill="#274e59" stroke="#8cd7ce" strokeWidth="2" />
        <rect x="177" y="71" width="16" height="16" rx="2" fill="#274e59" stroke="#8cd7ce" strokeWidth="2" />
        <text x="207" y="53">型号</text>
      </g>
      <path d="M300 396H646" pathLength="1" className="conclusion-line conclusion-teal conclusion-grow" markerEnd={arrow} />
      <text x="431" y="371" className="conclusion-teal">型号细特征 z<tspan baselineShift="sub" fontSize="21">f</tspan></text>
      <circle cx="654" cy="396" r="6" className="conclusion-teal" fill="currentColor" />
      <text x="0" y="482" className="conclusion-muted">枝线表示品牌与型号的标签归属</text>
    </g>
    <g className="conclusion-joint-track" aria-hidden={step < 3}>
      <path d="M654 112C744 112 722 254 810 254" pathLength="1" className="conclusion-line conclusion-blue conclusion-grow" />
      <path d="M654 396C744 396 722 254 810 254" pathLength="1" className="conclusion-line conclusion-teal conclusion-grow" />
      <path d="M810 254H883M1009 254H1147" pathLength="1" className="conclusion-line conclusion-grow" markerEnd={arrow} />
      <circle cx="810" cy="254" r="7" fill="#d6e5f3" />
      <text x="809" y="215" textAnchor="middle">拼接 h</text>
      <rect x="895" y="221" width="107" height="66" rx="9" fill="#312a51" stroke="#c3b3e6" strokeWidth="2" />
      <text x="949" y="267" textAnchor="middle" className="conclusion-symbol">F<tspan baselineShift="sub" fontSize="23">ω</tspan></text>
      <text x="949" y="325" textAnchor="middle" className="conclusion-muted">联合映射</text>
      <text x="1091" y="224" textAnchor="middle" className="conclusion-symbol">h̃</text>
    </g>
    <g className="conclusion-geometry-track" aria-hidden={step < 2}>
      <text x="1155" y="34" className="conclusion-track-title conclusion-gold">互反学习 · 怎样组织</text>
      <g transform="translate(1147 54) scale(1.38)"><RepresentationPlane /></g>
      <circle cx="1170" cy="429" r="6" fill="#a0c6f7" /><text x="1190" y="438">已知</text>
      <circle cx="1318" cy="429" r="9" fill="none" stroke="#f2aa92" strokeWidth="2.6" /><text x="1338" y="438">未知，可与已知重叠</text>
      <path d="M1166 464l-9 16h18Z" fill="#f1c992" /><text x="1190" y="481" className="conclusion-gold">类别外互反参照</text>
      {step >= 3 && <text x="1156" y="530" className="conclusion-muted">兼容性 S(h̃, r<tspan baselineShift="sub" fontSize="21">k</tspan>) · 具体形式待定</text>}
    </g>
  </svg>;
}

function CompactDiagram({ arrow }: { arrow: string }) {
  return <svg viewBox="0 0 1728 176" role="img" aria-label="研究设计原理示意。全类残差投影与型号细特征全类拼接，经联合映射得到联合表征，互反参照位于输出空间。">
    <text x="0" y="52" className="conclusion-blue">预测 · 全类残差投影</text>
    <text x="0" y="132" className="conclusion-teal">层级 · 型号细特征</text>
    <path d="M317 43H349Q399 43 451 81" className="conclusion-line conclusion-blue" />
    <path d="M317 123H349Q399 123 451 81" className="conclusion-line conclusion-teal" />
    <circle cx="451" cy="81" r="6" fill="#d6e5f3" /><text x="451" y="140" textAnchor="middle">拼接 h</text>
    <path d="M451 81H603M814 81H902M1135 81H1208" className="conclusion-line" markerEnd={arrow} />
    <rect x="619" y="50" width="182" height="63" rx="6" fill="#312a51" stroke="#bfaee3" strokeWidth="1.8" />
    <text x="710" y="91" textAnchor="middle">联合映射 F<tspan baselineShift="sub" fontSize="21">ω</tspan></text>
    <text x="924" y="92">联合表征 h̃</text>
    <text x="1227" y="93" className="conclusion-gold">互反几何</text>
    <g transform="translate(1432 -20) scale(.72)"><RepresentationPlane compact /></g>
  </svg>;
}

export default function Conclusion({ step, replayKey }: ChapterProps) {
  const id = `conclusion-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const final = step === finalStep;
  const arrow = `url(#${id})`;
  return <section className="chapter chapter-conclusion" data-step={step} data-replay={replayKey} aria-label="面向开集识别的表征塑造">
    <svg className="conclusion-definitions" width="0" height="0" aria-hidden="true"><defs>
      <marker id={id} viewBox="0 0 12 12" refX="10" refY="6" markerWidth="7" markerHeight="7" orient="auto"><path d="M2 2L10 6L2 10" fill="none" stroke="#b2cadb" strokeWidth="1.6" /></marker>
    </defs></svg>
    <div className="conclusion-heading">
      <h1>面向开集识别的表征塑造</h1>
      <p>Open-Set-Oriented Representation Shaping</p>
    </div>
    <figure className="conclusion-diagram" aria-hidden={final}><MainDiagram step={step} arrow={arrow} /></figure>
    <div className="conclusion-summary" aria-hidden={!final}>
      <p className="conclusion-core-english"><span>Predictive learning determines what to represent,</span>{' '}<span>hierarchical learning determines at what granularity to represent,</span>{' '}<span>and reciprocal learning determines how to organize representations</span>{' '}<span>for open-set recognition.</span></p>
      <p className="conclusion-core-chinese">{coreChinese}</p>
      <figure className="conclusion-diagram-compact"><CompactDiagram arrow={arrow} /></figure>
    </div>
    <div className="conclusion-notes"><span>研究假设待真实实验检验</span><span>研究设计 · 原理示意 · 非实测，格数仅供示意</span></div>
  </section>;
}
