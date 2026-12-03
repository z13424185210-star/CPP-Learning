import { useId, useState } from 'react';
import type { ChapterProps } from '../types';
import { Formula } from '../components/Science';
import './Geometry.css';

const views = [
  { title: '分类边界', question: '这个位置会选哪一类？', detail: '同一平面被划成两个类别选择区。要判断赢家是否可以接受，还需要拒识规则。', caption: '原理示意。分界两侧分别选择已知类别 A 和 B。' },
  { title: '正向原型', question: '哪些表示具有类别典型性？', detail: '菱形 p_A 和 p_B 示意各自类别的典型表示。样本与本类原型相连，点集与上一幕相同。', caption: '原理示意。固定样本点与各自类别的正向原型。' },
  { title: '互反参照', question: '相对于 A，类别之外在哪里？', detail: '以 A 为观察对象，斜纹标出相对 A 的类别外空间。三角 r_A 提供类别外参照，菱形仍表示类内原型。', caption: '原理示意。斜纹表示相对类别 A 的类别外空间，三角 r_A 位于斜纹区域内。' },
  { title: '可能的未知误接受', question: '未知也可能进入接受域。', detail: '重叠未知落入示意接受域时可能被误接。远处的未知仍在域外。开集几何允许已知与未知重叠，分离程度需实测。', caption: '原理示意。固定坐标上的两个未知分别位于示意接受域内和域外。' },
  { title: '联合表征进入互反几何', question: '同一个联合特征参与逐类评分。', detail: '细判别特征与所有已知候选的残差投影先拼接，再经联合映射。每一类使用自己的互反点。', caption: '原理示意。缩小的同一概念平面保留已知、未知、正向原型与互反参照。' },
] as const;

// The known samples and unknown examples keep their world coordinates in every view.
const centers = [{ label: 'A', x: 310, y: 210 }, { label: 'B', x: 890, y: 304 }] as const;
const known = centers.flatMap(center => Array.from({ length: 27 }, (_, index) => {
  const angle = index * 2.39996;
  const radius = 25 + Math.sqrt(index / 26) * 108;
  return {
    id: `${center.label}-${index}`,
    family: center.label,
    x: Math.round(center.x + Math.cos(angle) * radius * 1.35),
    y: Math.round(center.y + Math.sin(angle) * radius * .75),
  };
}));
const unknowns = [
  { id: 'U-1', x: 339, y: 227 },
  { id: 'U-2', x: 1103, y: 105 },
  { id: 'U-3', x: 921, y: 324 },
  { id: 'U-4', x: 554, y: 432 },
];
const boundary = 'M613 0C703 110 535 208 609 316S704 442 644 510';

export default function Geometry({ step, replayKey }: ChapterProps) {
  const index = views[step] ? step : 0;
  const view = views[index];
  const [entry] = useState(() => ({ index, replayKey }));
  const animate = index === 0 || index !== entry.index || replayKey !== entry.replayKey;
  const uid = `geometry-${useId().replace(/:/g, '')}`;

  return <section className="chapter chapter-geometry" data-step={index} data-replay={replayKey} data-motion={animate} aria-labelledby={`${uid}-title`}>
    <header className="geometry-heading">
      <p>RECIPROCAL GEOMETRY</p>
      <h1 id={`${uid}-title`}>分开已知，也要描述类别之外</h1>
      <div className="geometry-subtitle">固定样本位置，依次改变分界、参照与观察区域。</div>
    </header>

    <div className="geometry-scene" key={replayKey}>
      <figure className="geometry-field">
        <svg viewBox="0 0 1760 583" role="img" aria-label={view.caption}>
          <defs>
            <pattern id={`${uid}-grid`} width="42" height="42" patternUnits="userSpaceOnUse">
              <path d="M42 0H0V42" fill="none" stroke="#dbe4eb" />
            </pattern>
            <pattern id={`${uid}-exterior`} width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
              <path d="M0 0V13" stroke="#b77836" strokeWidth="1.5" />
            </pattern>
            <clipPath id={`${uid}-plot`}>
              <rect width="1180" height="510" rx="12" />
            </clipPath>
            <mask id={`${uid}-relative-a`} maskUnits="userSpaceOnUse" x="0" y="0" width="1180" height="510">
              <rect width="1180" height="510" fill="white" />
              <ellipse cx="310" cy="210" rx="202" ry="133" fill="black" />
            </mask>
          </defs>

          <g className="geometry-world" fill="currentColor">
            <g clipPath={`url(#${uid}-plot)`}>
              <rect width="1180" height="510" fill="#eff4f7" />
              {index === 0 && <g aria-hidden="true">
                <rect width="1180" height="510" fill="#e7f1ee" />
                <path d={`${boundary}H0V0Z`} fill="#e8eff9" />
              </g>}
              <rect width="1180" height="510" fill={`url(#${uid}-grid)`} />
              {index === 2 && <g className="geometry-exterior">
                <g mask={`url(#${uid}-relative-a)`}>
                  <rect width="1180" height="510" fill="#f8eddf" fillOpacity=".84" />
                  <rect width="1180" height="510" fill={`url(#${uid}-exterior)`} fillOpacity=".46" />
                </g>
                <ellipse cx="310" cy="210" rx="202" ry="133" fill="none" stroke="#995d24" strokeWidth="2" />
              </g>}
              {index === 3 && <ellipse className="geometry-acceptance" cx="310" cy="210" rx="211" ry="147" fill="#d8e5f8" fillOpacity=".64" stroke="#305c99" strokeWidth="3" strokeDasharray="12 8" />}
              {index < 4 && <path className="geometry-boundary" d={boundary} pathLength="1" fill="none" />}
            </g>
            <rect width="1180" height="510" rx="12" fill="none" stroke="#b9c9d4" />

            {index === 0 && <g className="geometry-annotation">
              <text x="33" y="49" fill="#2a5899">选择 A 区</text>
              <text x="1147" y="49" fill="#116b6c" textAnchor="end">选择 B 区</text>
              <text x="448" y="71">分类边界</text>
              <path d="M561 63H641" fill="none" stroke="#667988" strokeWidth="1.7" />
            </g>}
            {index === 2 && <text className="geometry-annotation" x="1150" y="52" fill="#864a19" textAnchor="end">相对 A 的类别外区域</text>}
            {index === 3 && <text className="geometry-annotation" x="33" y="50" fill="#244f87">示意接受域 A</text>}

            {index === 1 && <g className="geometry-links" fill="none">
              {centers.map(center => <g key={center.label} stroke={center.label === 'A' ? '#3769af' : '#167b7c'}>
                {known.filter(point => point.family === center.label).slice(6, 10).map(point => <path key={point.id} d={`M${point.x} ${point.y}L${center.x} ${center.y}`} pathLength="1" />)}
              </g>)}
            </g>}
            <g className="geometry-known">
              {known.map(point => point.family === 'A'
                ? <circle key={point.id} data-point-id={point.id} cx={point.x} cy={point.y} r="6.6" fill="#396eb7" />
                : <rect key={point.id} data-point-id={point.id} x={point.x - 6} y={point.y - 6} width="12" height="12" rx="1" fill="#138083" />)}
              <text x="129" y="387" fill="#2a5899">已知 A</text>
              <text x="1036" y="434" fill="#116b6c">已知 B</text>
            </g>

            {index >= 1 && <g className="geometry-prototypes">
              {centers.map(center => <g key={center.label} transform={`translate(${center.x} ${center.y})`} color={center.label === 'A' ? '#285597' : '#11696c'}>
                <g className="geometry-reference">
                  <path d="M0-16 16 0 0 16-16 0Z" fill="#f7f9fb" stroke="currentColor" strokeWidth="3" />
                  <circle r="3.5" fill="currentColor" />
                </g>
                {index === 1 && <g className="geometry-annotation">
                  <path d={center.label === 'A' ? 'M0-20V-94' : 'M0 20V111'} stroke="currentColor" fill="none" />
                  <text x="0" y={center.label === 'A' ? -107 : 141} textAnchor="middle" fill="currentColor">正向原型 p<tspan baselineShift="sub" fontSize="18">{center.label}</tspan></text>
                </g>}
              </g>)}
            </g>}

            {index >= 2 && <g className="geometry-reciprocals" color="#8a501c" transform="translate(1004 181)">
              <g className="geometry-reference">
                <path d="M0-17 16 12H-16Z" fill="#b17435" stroke="#f7f9fb" strokeWidth="2" />
                <text x="26" y="10" fill="currentColor">r<tspan baselineShift="sub" fontSize="18">A</tspan></text>
              </g>
            </g>}

            {index >= 3 && <g className="geometry-unknowns" fill="none" stroke="#a93d48" strokeWidth="3">
              {unknowns.map(point => <g key={point.id} data-point-id={point.id} transform={`translate(${point.x} ${point.y})`}>
                <g className="geometry-identity">
                  <circle r="12" fill="#f7f9fb" />
                  <path d="m-4-4 8 8m0-8-8 8" strokeWidth="1.8" />
                </g>
              </g>)}
            </g>}
            {index === 3 && <g className="geometry-outcomes" fill="#94303c">
              <path d="M353 224L452 139H532M1090 103L1058 77H1035" pathLength="1" fill="none" stroke="#a93d48" strokeWidth="2" />
              <text x="544" y="132">重叠未知</text>
              <text x="544" y="168">可能误接受</text>
              <text x="1024" y="83" textAnchor="end">远处未知 · 域外</text>
            </g>}
            <g className="geometry-legend">
              <circle cx="10" cy="549" r="7" fill="#396eb7" />
              <text x="27" y="558">已知 A</text>
              <rect x="156" y="542" width="14" height="14" fill="#138083" />
              <text x="180" y="558">已知 B</text>
              {index >= 3 && <g>
                <circle cx="310" cy="549" r="10" fill="none" stroke="#a93d48" strokeWidth="2" />
                <text x="332" y="558">未知身份</text>
              </g>}
              <text x="1180" y="558" textAnchor="end">特征平面原理示意 · 非实测</text>
            </g>
          </g>
        </svg>
      </figure>

      <aside className="geometry-explanation" aria-live="polite">
        <p className="geometry-mode">{view.title}</p>
        <h2>{view.question}</h2>
        <p className="geometry-detail">{view.detail}</p>
        {index === 4 && <div className="geometry-interface">
          <div><span>联合特征</span><Formula tex="\tilde h=F_\omega([z_f;q'_1;\ldots;q'_K])" /></div>
          <svg className="geometry-interface-arrow" viewBox="0 0 42 48" aria-hidden="true">
            <path d="M21 2V43m-8-8 8 8 8-8" pathLength="1" />
          </svg>
          <div><span>与各类互反点形成兼容性</span><Formula tex="s_k=S(\tilde h,r_k)" /></div>
        </div>}
      </aside>
    </div>

    <p className="geometry-takeaway">{index === 4
      ? <>图上的距离和区域仅用于解释几何关系。<Formula tex="S" /> 与 <Formula tex="\mathcal L_{\mathrm{rec}}" /> 的具体形式待定。</>
      : index === 3 ? '虚线仅示意一次可能的接受区域。实际拒识取决于学习得到的分数和赢家类别的阈值。'
        : '各幕共用同一组示意坐标，分界和参照分别回答不同的几何问题。'}</p>
  </section>;
}
