import type { ChapterProps } from '../types';
import { Formula } from '../components/Science';
import './Evolution.css';

// Fixed drawing samples only; these patterns do not rank class conditions.
const signedPattern = [-2, 1, 0, 2, -1, 1, 0, -1, 2, 1, -2, 0, 1, 2, -1, 0, 1, -2];
const signedPalette = ['#6c94c5', '#b6cce4', '#f2f3f5', '#e5b9b0', '#c97668'];
const responsePalette = ['#d6c6e6', '#c2abd9', '#a88bc8', '#8c6aad', '#6f4d92'];

function Matrix({ x, y, response = false, offset = 0, cell = 13 }: {
  x: number; y: number; response?: boolean; offset?: number; cell?: number;
}) {
  return <g transform={`translate(${x} ${y})`}>
    {signedPattern.map((_, index) => {
      const value = signedPattern[(index + offset) % signedPattern.length];
      return <rect key={index} x={(index % 6) * cell} y={Math.floor(index / 6) * cell} width={cell - 1} height={cell - 1}
        fill={response ? responsePalette[2 - value] : signedPalette[value + 2]} />;
    })}
  </g>;
}

function Routes({ step }: { step: number }) {
  return <svg className="ev-route-map" viewBox="0 0 1760 365" role="img" aria-label="设计对比原理示意：标量聚合、历史候选指数调制、最终全类别有符号残差。三条路线独立，非性能排名。">
    <defs><marker id="evolution-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="m1 1 8 4-8 4Z" fill="#7d8d9e" /></marker></defs>
    <rect className="ev-history-wash" x="455" y="0" width="477" height="365" />
    <path className="ev-separator" d="M438 0V365M950 0V365" />
    <g className="ev-scalar-route" data-focus={step === 1}>
      <path className="ev-focus-rule" d="M0 0H417" />
      <text className="ev-route-identity" x="0" y="28">DESIGN COMPARISON · 对照</text><text className="ev-route-title" x="0" y="76">标量摘要</text>
      <Matrix x={20} y={133} cell={21} /><path className="ev-flow" d="M160 162H201" markerEnd="url(#evolution-arrow)" /><path className="ev-funnel" d="M215 116 278 148V178L215 209Z" />
      <path className="ev-flow" d="M282 162H323" markerEnd="url(#evolution-arrow)" /><text className="ev-math" x="342" y="175">e<tspan dy="7" fontSize="21">k</tspan></text>
      <g className="ev-sign-legend"><rect x="20" y="222" width="13" height="13" fill="#6c94c5" /><text className="ev-minor" x="39" y="235">−</text><rect x="72" y="222" width="13" height="13" fill="#f2f3f5" stroke="#b9c3cc" /><text className="ev-minor" x="91" y="235">0</text><rect x="124" y="222" width="13" height="13" fill="#c97668" /><text className="ev-minor" x="143" y="235">+</text></g><text className="ev-minor" x="210" y="245">聚合 → 一个数</text>
      <text className="ev-route-copy" x="2" y="302">便于解释与校准</text><text className="ev-route-copy ev-muted" x="2" y="342">压缩符号、位置与通道结构</text>
    </g>
    <g className="ev-history-route" data-focus={step === 2}>
      <path className="ev-focus-rule" d="M478 0H910" /><text className="ev-historical-label" x="482" y="28">历史方案 · 非最终模型</text><text className="ev-route-title" x="482" y="76">候选向量调制</text>
      <text className="ev-route-copy" x="482" y="127">平方聚合</text><path className="ev-flow" d="M603 119H642" markerEnd="url(#evolution-arrow)" /><text className="ev-route-copy" x="662" y="127">指数权重</text><path className="ev-flow" d="M781 119H834V159" markerEnd="url(#evolution-arrow)" />
      <text className="ev-math" x="493" y="196">z<tspan dy="7" fontSize="21">f</tspan></text><text className="ev-math" x="493" y="254">w<tspan dy="7" fontSize="21">k</tspan></text>
      {Array.from({ length: 8 }, (_, index) => <g key={index}><rect x={550 + index * 25} y="174" width="21" height="21" fill={index % 3 === 0 ? '#b0bdca' : '#d4dde5'} stroke="#97a8b8" /><rect x={550 + index * 25} y="232" width="21" height="21" fill={index % 3 === 0 ? '#c9b69f' : '#e0d4c4'} stroke="#b49c80" /></g>)}
      <path className="ev-flow" d="M766 185H797V208H819M766 242H797V226H819" /><text className="ev-multiply" x="826" y="230">⊙</text>
      <text className="ev-route-copy" x="482" y="302">按候选调整特征</text><text className="ev-route-copy ev-muted" x="482" y="342">差异结构先被聚合</text>
    </g>
    <g className="ev-final-route" data-focus={step === 3 || step === 4}>
      <path className="ev-focus-rule" d="M982 0H1760" /><text className="ev-final-label" x="982" y="28">FINAL MODEL · 最终模型</text><text className="ev-route-title" x="982" y="76">全类别有符号残差</text>
      <text className="ev-minor" x="1010" y="164">Δ</text><text className="ev-minor" x="1136" y="164">q ∈ (0,1)</text><text className="ev-minor" x="1253" y="164">Flatten</text><text className="ev-minor" x="1425" y="164">共享投影</text><text className="ev-minor" x="1630" y="164">候选槽位</text>
      {[0, 1, 2].map((index) => {
        const y = 186 + index * 62;
        const label = index === 2 ? 'K' : String(index + 1);
        return <g key={label}>
          <text className="ev-candidate-index" x="983" y={y + 25}>{label}</text><Matrix x={1010} y={y} offset={index * 5} />
          <path className="ev-flow" d={`M1094 ${y + 19}H1122`} markerEnd="url(#evolution-arrow)" /><Matrix x={1136} y={y} offset={index * 5} response />
          <path className="ev-flow" d={`M1219 ${y + 19}H1244`} markerEnd="url(#evolution-arrow)" />
          {signedPattern.map((_, j) => <rect key={j} x={1256 + j * 6} y={y + 13} width="5" height="13" fill={responsePalette[2 - signedPattern[(j + index * 5) % signedPattern.length]]} />)}
          <path className="ev-flow ev-final-flow" d={`M1373 ${y + 19}H1411M1564 ${y + 19}H1603`} markerEnd="url(#evolution-arrow)" />
          <text className="ev-output" x="1620" y={y + 28}>q′<tspan dy="7" fontSize="21">{label}</tspan></text><path className="ev-slot" d={`M1690 ${y + 3}h45v32h-45Z`} />
        </g>;
      })}
      <text className="ev-candidate-index" x="983" y="303">⋮</text>
      <rect className="ev-shared-projector" x="1416" y="180" width="148" height="171" rx="3" /><text className="ev-projector-symbol" x="1490" y="254" textAnchor="middle">G<tspan dy="8" fontSize="24">η</tspan></text><text className="ev-projector-note" x="1490" y="303" textAnchor="middle">同一组参数</text>
    </g>
  </svg>;
}

const moments = [
  ['From prediction to representation', '相同的预测差异，可以形成不同的信息接口。'],
  ['Compression', '聚合易于解释与校准，也会压缩差异模式。'],
  ['Historical modulation', '历史思路先聚合，再按候选调整特征。'],
  ['All-class signed residuals', '保留符号和候选索引，再由共享投影学习取舍。'],
  ['A tradeoff to evaluate', '信息利用、联合建模与额外成本，需要一起评估。'],
] as const;

export default function Evolution({ step, replayKey }: ChapterProps) {
  const moment = moments[Math.max(0, Math.min(4, step))];
  return <section className="chapter chapter-evolution" data-step={step} data-replay={replayKey} aria-label="预测差异的三种设计取舍">
    <div className="ev-heading"><h1>预测差异，应该怎样使用？</h1><div className="ev-heading-aside"><span>EVOLUTION OF IDEAS</span><p>Compression · Modulation · Joint Learning</p></div></div>
    <p className="ev-deck">从一个数，到候选调制，再到全类别联合表征。</p>
    <div className="ev-source" data-focus={step === 0}><div className="ev-source-name"><span>共同起点</span><strong>有符号预测差异</strong></div><Formula className="ev-delta" tex="\Delta_k=\hat Z_T^{(k)}-Z_T" /><svg className="ev-source-tensor" viewBox="0 0 170 74" role="img" aria-label="候选残差矩阵原理示意"><Matrix x={72} y={3} offset={7} /><Matrix x={45} y={16} offset={4} /><Matrix x={18} y={29} /></svg><div className="ev-source-axes"><strong>候选 × 目标位置 × 通道</strong><span>同一目标位置与通道顺序对齐</span></div><span className="ev-schematic">原理示意，非实测输出</span></div>
    <div className="ev-main" key={replayKey}><Routes step={step} /><Formula className="ev-q-formula" tex="q_k=\sigma(-\Delta_k/T)" /><span className="ev-q-description">逐元素递减 · T &gt; 0</span></div>
    <div className="ev-joint" data-focus={step === 4}><div className="ev-joint-label"><strong>最终路线</strong><span>ALL CLASSES</span></div><Formula className="ev-project-formula" tex="q'_k=G_\eta(\operatorname{Flatten}(q_k))" /><span className="ev-joint-divider" /><div className="ev-concatenation"><Formula tex="h=[z_f;q'_1;\ldots;q'_K]" /><span>细特征 + 全部候选，固定顺序拼接</span></div><svg className="ev-joint-arrow" viewBox="0 0 65 30" aria-hidden="true"><path d="M0 15h60m-9-8 9 8-9 8" /></svg><Formula className="ev-joint-map" tex="\tilde h=F_\omega(h)" /><div className="ev-geometry-end"><svg viewBox="0 0 50 32" aria-hidden="true"><path d="M0 16h24m-7-6 7 6-7 6" /><path className="ev-reciprocal" d="m40 3 9 22H31Z" /></svg><div><strong>互反几何</strong><span>联合特征进入评分</span></div></div></div>
    <div className="ev-takeaway" aria-live="polite"><span className="ev-moment-number">0{step + 1}</span><div><span className="ev-moment-name">{moment[0]}</span><p>{moment[1]}</p></div><div className="ev-tradeoff"><span>RESEARCH HYPOTHESIS</span><strong>设计对比 ≠ 性能排序</strong></div></div>
    <p className="ev-note">矩阵与条带为原理示意，格数不代表模型维度；q 不是类别概率或最终分数；共享投影与联合映射会学习取舍，收益与成本待验证。</p>
  </section>;
}
