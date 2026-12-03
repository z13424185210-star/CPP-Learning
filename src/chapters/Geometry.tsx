import { useId } from 'react';
import type { ChapterProps } from '../types';
import { Formula } from '../components/Science';
import './Geometry.css';

const views = [
  { label: 'Decision boundary', title: '在已知类别之间，\n划出选择的边界。', detail: '分类支持“选哪一类”；\n接受与拒识仍需额外规则。', takeaway: '边界回答类别选择，不能单凭有赢家确认已知身份。' },
  { label: 'Positive prototypes', title: '以典型表示为参照，\n描述类别内部。', detail: '正向原型关注类别典型性，\n也可结合拒识机制。', takeaway: '正向原型与类别典型表示相关；这里不指定评分函数。' },
  { label: 'Reciprocal points', title: '以互反参照，\n探索类别之外。', detail: '互反点不等于类中心；\n引入类别外空间建模。', takeaway: '几何关注对象改变，并不自动带来更好的未知拒识。' },
  { label: 'Difficult unknowns', title: '未知可能在远处，\n也可能与已知重叠。', detail: '身份与位置始终保持；\n不预设居中、低模长或易拒识。', takeaway: '未知分散于多个区域，真实重叠与失败例必须留在分析中。' },
  { label: 'Joint representation', title: '几何的输入，\n是同一个联合特征。', detail: '信息内容、语义粒度与空间组织，\n需要共同接受实验检验。', takeaway: '回到信息：细特征与全类别残差先联合映射，再进入互反评分。' },
] as const;

// Hand-constructed coordinates. Stable IDs and positions are reused across every view.
const known = Array.from({ length: 54 }, (_, i) => {
  const family = i < 27 ? 'A' : 'B';
  const j = i % 27;
  const angle = j * 2.39996;
  const radius = 25 + Math.sqrt(j / 26) * 108;
  return { id: `${family}-${j}`, family, x: Math.round((family === 'A' ? 310 : 890) + Math.cos(angle) * radius * 1.35), y: Math.round((family === 'A' ? 210 : 304) + Math.sin(angle) * radius * .75) };
});
const unknowns = [{ id: 'U-1', x: 339, y: 227 }, { id: 'U-2', x: 1103, y: 105 }, { id: 'U-3', x: 921, y: 324 }, { id: 'U-4', x: 554, y: 432 }];

export default function Geometry({ step, replayKey }: ChapterProps) {
  const view = views[step] ?? views[0];
  const uid = `geometry-${useId().replace(/:/g, '')}`;
  return <section className="chapter chapter-geometry" data-step={step} data-replay={replayKey} aria-label="分开已知，也要描述类别之外">
    <div className="geometry-heading">
      <p>GEOMETRY / HOW TO ORGANIZE?</p>
      <h1>分开已知，也要描述类别之外</h1>
      <div className="geometry-subtitle">同一组点，三种几何关注点。<span>收益仍是研究假设。</span></div>
    </div>
    <figure className="geometry-field">
      <svg viewBox="0 0 1260 550" role="img" aria-label="分类边界、正向原型与互反点的原理示意。固定点集含远处和与已知重叠的未知，非实测输出。">
        <defs>
          <pattern id={`${uid}-hatch`} width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V14" stroke="#b47b36" strokeWidth="1" /></pattern>
          <pattern id={`${uid}-grid`} width="44" height="44" patternUnits="userSpaceOnUse"><path d="M44 0H0V44" fill="none" stroke="#d6e0e7" strokeWidth=".7" /></pattern>
          <mask id={`${uid}-outside`}><rect width="1260" height="500" fill="white" /><ellipse cx="310" cy="210" rx="215" ry="143" fill="black" /><ellipse cx="890" cy="304" rx="218" ry="144" fill="black" /></mask>
        </defs>
        <rect width="1260" height="500" fill="#f0f4f7" />
        <rect width="1260" height="500" fill={`url(#${uid}-grid)`} opacity=".8" />
        <g className="geometry-exterior"><rect width="1260" height="500" fill={`url(#${uid}-hatch)`} mask={`url(#${uid}-outside)`} opacity=".28" /><text x="749" y="47">类别外空间 · 概念区域</text></g>
        <g className="geometry-contours" fill="none">
          {[1, 1.33, 1.67].map((n, i) => <g key={n} opacity={.8 - i * .16}><ellipse cx="310" cy="210" rx={118 * n} ry={77 * n} transform="rotate(-10 310 210)" stroke="#3e73ce" /><ellipse cx="890" cy="304" rx={120 * n} ry={74 * n} transform="rotate(10 890 304)" stroke="#168b8e" /></g>)}
        </g>
        <g className="geometry-boundary"><path d="M636 0C712 115 547 208 619 316S710 449 664 500" fill="none" stroke="#6b7d8c" strokeWidth="3" strokeDasharray="10 9" /><path d="M592 65H475" fill="none" stroke="#6b7d8c" strokeWidth="1.5" /><text x="245" y="72">分类边界 / Boundary</text></g>
        <g className="geometry-known">
          {known.map(p => p.family === 'A' ? <circle key={p.id} data-point-id={p.id} cx={p.x} cy={p.y} r="6.5" fill="#3e73ce" /> : <rect key={p.id} data-point-id={p.id} x={p.x - 6} y={p.y - 6} width="12" height="12" rx="1" fill="#168b8e" />)}
          <text x="111" y="352" fill="#3265b8">已知 A</text><text x="1080" y="388" fill="#137a7d">已知 B</text>
        </g>
        <g className="geometry-prototypes">
          <g stroke="#3e73ce"><path d="M310 210L206 171M310 210L367 148M310 210L273 289" strokeWidth="1.5" strokeDasharray="4 5" /><circle cx="310" cy="210" r="17" fill="#f7f9fb" strokeWidth="3" /><circle cx="310" cy="210" r="4" fill="#3e73ce" /></g>
          <g stroke="#168b8e"><path d="M890 304L798 261M890 304L962 246M890 304L851 380" strokeWidth="1.5" strokeDasharray="4 5" /><circle cx="890" cy="304" r="17" fill="#f7f9fb" strokeWidth="3" /><circle cx="890" cy="304" r="4" fill="#168b8e" /></g>
          <text x="211" y="123">正向原型 p<tspan baselineShift="sub" fontSize="19">A</tspan></text><path d="M291 134L306 187" fill="none" stroke="#607282" />
          <text x="782" y="446">正向原型 p<tspan baselineShift="sub" fontSize="19">B</tspan></text><path d="M883 415L889 326" fill="none" stroke="#607282" />
        </g>
        <g className="geometry-reciprocals" fill="#b47b36">
          <path d="M1004 169l-13 23h26Z" /><text x="1030" y="188">r<tspan baselineShift="sub" fontSize="19">A</tspan></text><path d="M465 337l-13 23h26Z" /><text x="488" y="357">r<tspan baselineShift="sub" fontSize="19">B</tspan></text>
          <path d="M457 369L401 405H237" stroke="#b47b36" strokeWidth="1.5" fill="none" /><text x="81" y="440">互反点 ≠ 类中心</text>
        </g>
        <g className="geometry-unknowns" fill="none" stroke="#d65a49" strokeWidth="3">
          {unknowns.map(p => <g key={p.id} data-point-id={p.id}><circle cx={p.x} cy={p.y} r="12" fill="#f7f9fb" fillOpacity=".8" /><path d={`M${p.x - 4} ${p.y - 4}l8 8m0-8l-8 8`} strokeWidth="1.6" /></g>)}
          <path d="M353 234L401 270H500M1115 105H1190M935 329L1038 300H1208" strokeWidth="1.2" />
        </g>
        <g className="geometry-unknown-labels" fill="#bc4c3d"><text x="400" y="298">未知：重叠</text><text x="1049" y="78">未知：远处</text><text x="1056" y="287">未知：邻近</text><text x="575" y="455">未知：其他区域</text></g>
        <g className="geometry-legend"><circle cx="17" cy="532" r="6" fill="#3e73ce" /><text x="36" y="540">已知 A</text><rect x="168" y="526" width="12" height="12" fill="#168b8e" /><text x="194" y="540">已知 B</text><circle cx="334" cy="532" r="9" fill="none" stroke="#d65a49" strokeWidth="2" /><text x="354" y="540">未知身份</text><text x="714" y="540">原理示意，非实测输出 · 无数值坐标含义</text></g>
      </svg>
    </figure>
    <aside className="geometry-explanation" aria-live="polite">
      <p className="geometry-mode">{view.label}</p><h2>{view.title}</h2><p className="geometry-detail">{view.detail}</p>
      <div className="geometry-score">
        <div className="geometry-score-input"><Formula tex="\tilde h=F_\omega([z_f;q'_1;\ldots;q'_K])" /></div>
        <span className="geometry-score-arrow">↓ <span>同一联合特征 × 各互反点</span></span>
        <Formula tex="s_k=S(\tilde h,r_k)" /><p><Formula tex="S\text{、}\mathcal L_{\mathrm{rec}}" /> 具体形式待定</p>
      </div>
    </aside>
    <p className="geometry-takeaway"><span>{String(step + 1).padStart(2, '0')}</span>{view.takeaway}</p>
  </section>;
}
