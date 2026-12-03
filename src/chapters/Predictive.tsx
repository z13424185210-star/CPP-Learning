import { useId, useState } from 'react';
import type { ChapterProps } from '../types';
import { Formula } from '../components/Science';
import './Predictive.css';

// Drawing samples only. These arrays and grid sizes do not specify model dimensions.
const target = [
  [0.34, 0.59, 0.42, 0.65, 0.37, 0.50],
  [0.63, 0.39, 0.55, 0.31, 0.57, 0.48],
  [0.46, 0.62, 0.33, 0.51, 0.60, 0.41],
  [0.58, 0.36, 0.64, 0.45, 0.32, 0.54],
];
// Mixed signs and zeros; even the illustrative correct condition is not smallest.
// These are NOT model outputs, distances, scores, or evidence of efficacy.
const residuals = [
  [[0.32, -0.25, 0, 0.16, -0.21, 0.08], [-0.18, 0.28, -0.31, 0, 0.12, -0.09], [0.23, 0, -0.17, 0.30, -0.26, 0.11], [0, -0.22, 0.19, -0.12, 0.27, -0.30]],
  [[-0.08, 0.10, 0.05, 0, -0.11, 0.06], [0.09, -0.06, 0, 0.12, -0.05, 0.07], [0, 0.08, -0.12, 0.06, -0.07, 0.10], [-0.10, 0, 0.07, -0.08, 0.11, -0.06]],
  [[0.15, -0.28, 0.19, 0, -0.12, 0.27], [-0.26, 0.14, 0, -0.19, 0.24, -0.11], [0.12, -0.17, 0.25, -0.22, 0, 0.16], [-0.14, 0.23, -0.10, 0.18, -0.24, 0]],
];
const candidates = ['1', '2', 'K'] as const;
const maskPatches = [{ x: 12, y: 6 }, { x: 18, y: 6 }, { x: 42, y: 16 }, { x: 48, y: 16 }];
const palette = ['#122c46', '#1c3b5a', '#244965', '#2b5b78', '#33788d', '#459d9c', '#83b9a8', '#c9d2a6', '#e1cf91'];
const spectrumCells = Array.from({ length: 64 * 28 }, (_, index) => {
  const x = index % 64;
  const y = Math.floor(index / 64);
  const noise = Math.abs(Math.sin(x * 17.17 + y * 41.73) * Math.cos(x * 3.31 - y * 7.17));
  const ridgeA = Math.exp(-((y - (8 + Math.sin(x / 9) * 1.2)) ** 2) / 1.7) * (x < 25 || x > 43 ? 0.78 : 0.13);
  const ridgeB = Math.exp(-((y - 20) ** 2) / 2.1) * (x > 15 && x < 53 ? 0.71 : 0.11);
  const pulse = x > 38 && x < 43 ? Math.exp(-((y - 13) ** 2) / 17) * 0.35 : 0;
  return { x, y, color: palette[Math.min(8, Math.floor((0.06 + noise * 0.23 + ridgeA + ridgeB + pulse) * 8))] };
});

function Spectrum({ x, y, masked, pattern }: { x: number; y: number; masked?: boolean; pattern: string }) {
  return <g transform={`translate(${x} ${y})`}>
    <rect width="272" height="128" fill="#122c46" />
    {spectrumCells.map(cell => <rect key={`${cell.x}-${cell.y}`} x={cell.x * 4.25} y={cell.y * 128 / 28} width="4.3" height="4.63" fill={cell.color} />)}
    {maskPatches.map((patch, index) => <rect key={index} className="pr-mask-patch" x={patch.x * 4.25} y={patch.y * 128 / 28} width="25.5" height="27.43"
      fill={masked ? `url(#${pattern})` : 'none'} stroke={masked ? '#f7f9fb' : '#eadbb2'} strokeWidth="2" />)}
    <path d="M0 134H272M-6 0V128" stroke="#a1b3c0" fill="none" />
  </g>;
}

function ObservationGlyph({ x = 12 }: { x?: number }) {
  return <g transform={`translate(${x} 11)`}>
    <rect width="48" height="36" fill="#dfe7ed" stroke="currentColor" />
    {Array.from({ length: 32 }, (_, index) => <rect key={index} x={(index % 8) * 6 + 1} y={Math.floor(index / 8) * 9 + 1} width="5" height="8"
      fill={['#8aa0ae', '#b6c7c9', '#8aa0ae', '#5d889a', '#c5cbb4', '#8aa0ae', '#8aa0ae', '#b6c7c9'][(index + Math.floor(index / 8) * 3) % 8]} />)}
  </g>;
}

function LatentTokens({ x, y, prediction = 0, predicted = false }: { x: number; y: number; prediction?: number; predicted?: boolean }) {
  return <g transform={`translate(${x} ${y})`} className={predicted ? 'pr-prediction-tokens' : 'pr-target-tokens'}>
    {target.map((values, position) => <g key={position} transform={`translate(${position * 55} 0)`}>
      <rect width="43" height="66" rx="3" fill="#fff" stroke={predicted ? '#3e73ce' : '#6f8fac'} strokeWidth="1.7" />
      {values.map((value, channel) => {
        const sample = predicted ? value + residuals[prediction][position][channel] : value;
        return <rect key={channel} x="5" y={6 + channel * 9} width="33" height="6" rx="1" fill="#3e73ce" opacity={0.10 + sample * 0.77} />;
      })}
      <path d="M0 74H43" stroke="#b47b36" strokeWidth="2" />
    </g>)}
  </g>;
}

function ResidualMatrix({ x, y, candidate, selected, pattern }: { x: number; y: number; candidate: number; selected: boolean; pattern: string }) {
  return <g transform={`translate(${x} ${y})`} data-selected={selected} className="pr-matrix">
    <rect x="-7" y="-7" width="103" height="82" fill="none" stroke={selected ? '#8b69c3' : '#cbd6df'} strokeWidth={selected ? 2.4 : 1} />
    {residuals[candidate].map((row, position) => row.map((value, channel) => <g key={`${position}-${channel}`}>
      <rect x={channel * 15} y={position * 17} width="13" height="15" fill={value === 0 ? '#f1f3f5' : value < 0 ? '#3e73ce' : '#d47d68'} opacity={value === 0 ? 1 : 0.22 + Math.abs(value) * 1.8} />
      {value < 0 && <rect x={channel * 15} y={position * 17} width="13" height="15" fill={`url(#${pattern})`} />}
    </g>))}
    <text x="44" y="106" textAnchor="middle" className="pr-matrix-label">Δ<tspan baselineShift="sub" fontSize="19">{candidates[candidate]}</tspan></text>
  </g>;
}

const captions = [
  ['Discriminative Learning', '判别监督指向类别标签；它仍是识别已知型号的基础。'],
  ['Reconstructive Learning', '重建目标是输入本身；结构与观测细节都可能进入学习。'],
  ['Predictive Learning', '完整视图定义潜在目标；遮盖上下文预测对应位置的 token。'],
  ['Class-Conditional Prediction', '固定上下文与目标，改变候选条件，观察潜在预测如何变化。'],
  ['Signed Differences', '保留差异的符号与位置，研究其能否补充联合表征证据。'],
] as const;

export default function Predictive({ step, replayKey }: ChapterProps) {
  const [selection, setSelection] = useState({ replay: replayKey, index: 0 });
  const candidate = selection.replay === replayKey ? selection.index : 0;
  const activeStep = Math.max(0, Math.min(4, Math.trunc(step)));
  const uid = `pr-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const arrow = `url(#${uid}-arrow)`;
  const blueArrow = `url(#${uid}-blue-arrow)`;
  const roseArrow = `url(#${uid}-rose-arrow)`;

  return <section className="chapter chapter-predictive" data-step={activeStep} data-candidate={candidate} aria-label="预测目标，是潜在结构">
    <div className="pr-title">
      <h1>预测目标，是潜在结构</h1>
      <div className="pr-title-aside"><span>CONTENT</span><p>What to represent?</p></div>
    </div>

    <div className="pr-paradigms" aria-label="三种学习目标的对比，原理示意">
      <div className="pr-paradigm" data-focus={activeStep === 0}>
        <div><strong>判别<span>看标签</span></strong><small>Discriminative</small></div>
        <svg viewBox="0 0 216 58" aria-hidden="true"><ObservationGlyph /><path d="M77 29h48m-8-5 8 5-8 5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M148 12h45v34h-45l-12-17Z" fill="#e4ebf4" stroke="currentColor" strokeWidth="1.8" /><text x="166" y="36" textAnchor="middle" fontSize="25" fill="currentColor">y</text></svg>
      </div>
      <div className="pr-paradigm" data-focus={activeStep === 1}>
        <div><strong>重建<span>看输入</span></strong><small>Reconstructive</small></div>
        <svg viewBox="0 0 216 58" aria-hidden="true"><ObservationGlyph /><path d="M77 29h48m-8-5 8 5-8 5" fill="none" stroke="currentColor" strokeWidth="2" /><ObservationGlyph x={143} /></svg>
      </div>
      <div className="pr-paradigm" data-focus={activeStep >= 2}>
        <div><strong>预测<span>看潜在结构</span></strong><small>Latent predictive</small></div>
        <svg viewBox="0 0 216 58" aria-hidden="true"><ObservationGlyph /><path d="M77 29h48m-8-5 8 5-8 5" fill="none" stroke="currentColor" strokeWidth="2" />{[0, 1, 2].map(i => <g key={i}><rect x={138 + i * 23} y="12" width="17" height="34" rx="2" fill="#e1e9f8" stroke="currentColor" strokeWidth="1.5" /><path d={`M${142 + i * 23} 20h9m-9 8h9m-9 8h9`} stroke="currentColor" strokeWidth="1.6" /></g>)}</svg>
      </div>
    </div>

    <div className="pr-science">
      <svg className="pr-map" viewBox="0 0 1760 514" role="img" aria-labelledby={`${uid}-title ${uid}-desc`}>
        <title id={`${uid}-title`}>类别条件潜在预测：完整与遮盖双轨，有符号残差</title>
        <desc id={`${uid}-desc`}>人工原理示意。完整 STFT 进入 Target，遮盖视图进入 Context。Context 向 Target 作 EMA 参数更新，Target 停止梯度。仅取遮盖位置的目标 token，与相同位置和顺序的候选预测相减，方向为预测减目标。所有示意格数均不代表模型维度。</desc>
        <defs>
          <marker id={`${uid}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5 0 10Z" fill="#708899" /></marker>
          <marker id={`${uid}-blue-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5 0 10Z" fill="#3e73ce" /></marker>
          <marker id={`${uid}-rose-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5 0 10Z" fill="#b66b81" /></marker>
          <pattern id={`${uid}-mask`} width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#d8e1e8" /><path d="M-1 1L1-1M0 7L7 0M6 8L8 6" stroke="#9dafbd" strokeWidth="1" /></pattern>
          <pattern id={`${uid}-negative`} width="5" height="5" patternUnits="userSpaceOnUse"><path d="M-1 1L1-1M0 5L5 0M4 6L6 4" stroke="#fff" strokeWidth="0.7" opacity="0.5" /></pattern>
        </defs>

        <g className="pr-view-path">
          <text x="12" y="22" className="pr-label">完整 STFT <tspan className="pr-math-label">X</tspan></text>
          <Spectrum x={12} y={39} pattern={`${uid}-mask`} />
          <text x="12" y="317" className="pr-label">遮盖视图 <tspan className="pr-math-label">X</tspan><tspan baselineShift="sub" fontSize="19">C</tspan></text>
          <Spectrum x={12} y={334} masked pattern={`${uid}-mask`} />
          <path d="M146 183V289" className="pr-flow" markerEnd={arrow} />
          <text x="165" y="225" className="pr-secondary">Block</text><text x="165" y="254" className="pr-secondary">Masking</text>
          <text x="12" y="498" className="pr-small">同一样本 · 频率 ↑ / 时间 →</text>
          <path d="M286 103H367" className="pr-flow" markerEnd={arrow} />
          <path d="M286 398H367" className="pr-flow" markerEnd={arrow} />
        </g>

        <g className="pr-encoders">
          <rect x="369" y="59" width="290" height="86" rx="4" className="pr-module pr-target" />
          <text x="514" y="97" textAnchor="middle" className="pr-module-title">Target Encoder</text>
          <text x="514" y="128" textAnchor="middle" className="pr-secondary">完整输入 · stop-grad</text>
          <rect x="369" y="354" width="290" height="86" rx="4" className="pr-module pr-context" />
          <text x="514" y="391" textAnchor="middle" className="pr-module-title">Context Encoder</text>
          <text x="514" y="422" textAnchor="middle" className="pr-secondary">Masked sparse CNN</text>
          <path d="M514 347V156" className="pr-ema" markerEnd={blueArrow} />
          <rect x="530" y="228" width="119" height="63" fill="#f7f9fb" />
          <text x="534" y="251" className="pr-ema-title">EMA</text>
          <text x="534" y="281" className="pr-small">参数更新</text>
          <path d="M659 103H729" className="pr-flow" markerEnd={arrow} />
        </g>

        <g className="pr-target-selection">
          <text x="742" y="35" className="pr-secondary">Target 全图表征</text>
          {Array.from({ length: 8 }, (_, index) => {
            const selected = [1, 2, 5, 6].includes(index);
            return <g key={index} transform={`translate(${741 + index * 37} 80)`}>
              <rect width="28" height="44" rx="2" fill={selected ? '#e5edf8' : '#ecf0f3'} stroke={selected ? '#b47b36' : '#aab9c5'} strokeWidth={selected ? 2 : 1} />
              <path d="M5 10H23M5 19H23M5 28H23" stroke={selected ? '#7394c0' : '#c7d1da'} strokeWidth="3" />
              {selected && <path d="M0 52H28" stroke="#b47b36" strokeWidth="2" />}
            </g>;
          })}
          <text x="740" y="173" className="pr-selection-label">仅选遮盖目标位置</text>
          <path d="M1036 103H1170" className="pr-flow" markerEnd={arrow} />
          <text x="1097" y="81" textAnchor="middle" className="pr-math-label">p<tspan baselineShift="sub" fontSize="19">T</tspan></text>
        </g>

        <g className="pr-predictor-path">
          <path d="M659 398H825" className="pr-flow" markerEnd={arrow} />
          <text x="738" y="376" textAnchor="middle" className="pr-math-label">F<tspan baselineShift="sub" fontSize="19">C</tspan></text>
          <rect x="827" y="346" width="244" height="106" rx="4" className="pr-module pr-predictor" />
          <text x="949" y="387" textAnchor="middle" className="pr-module-title">RF Predictor</text>
          <text x="949" y="423" textAnchor="middle" className="pr-secondary">类别条件潜在预测</text>
          <path d="M949 328V341" className="pr-condition-flow" markerEnd={blueArrow} />
          <path d="M1071 398H1170" className="pr-flow" markerEnd={arrow} />
          <text x="828" y="498" className="pr-small">推理：遍历全部已知类别 k = 1, …, K</text>
        </g>

        <g className="pr-latents">
          <text x="1183" y="38" className="pr-secondary">目标 token</text>
          <LatentTokens x={1183} y={72} />
          <text x="1183" y="337" className="pr-secondary">预测 token</text>
          <LatentTokens x={1183} y={365} prediction={candidate} predicted />
          <path d="M1288 151V212" className="pr-supervision" markerEnd={roseArrow} />
          <path d="M1288 355V313" className="pr-supervision" markerEnd={roseArrow} />
          <text x="1288" y="235" textAnchor="middle" className="pr-training-label">潜在对齐 · 训练监督</text>
          <text x="1288" y="302" textAnchor="middle" className="pr-small">具体形式待定</text>
        </g>

        <g className="pr-residual-path">
          <path d="M1401 103H1578V175" className="pr-flow" markerEnd={arrow} />
          <text x="1596" y="151" className="pr-small">目标</text>
          <path d={`M1401 398H${1461 + candidate * 112}V348`} className="pr-flow" markerEnd={arrow} />
          <text x={1479 + candidate * 112} y="377" className="pr-small">预测</text>
          <text x="1408" y="32" className="pr-residual-heading">有符号差异</text>
          <text x="1408" y="61" className="pr-small">人工示例 · 行：位置 / 列：通道</text>
          {[0, 1, 2].map(index => <ResidualMatrix key={index} x={1417 + index * 112} y={224} candidate={index} selected={candidate === index} pattern={`${uid}-negative`} />)}
          <g transform="translate(1410 433)" className="pr-legend">
            <rect width="23" height="19" fill="#7a9fd5" /><rect width="23" height="19" fill={`url(#${uid}-negative)`} /><text x="31" y="18">−</text>
            <rect x="80" width="23" height="19" fill="#f1f3f5" stroke="#c6cfd6" /><text x="111" y="18">0</text>
            <rect x="160" width="23" height="19" fill="#d89a89" /><text x="191" y="18">+</text>
          </g>
          <text x="1408" y="498" className="pr-small">候选切片示意 · 不作误差排序</text>
        </g>
      </svg>

      <Formula tex="Z_T" className="pr-formula pr-target-symbol" />
      <Formula tex={`\\hat Z_T^{(${candidate === 2 ? 'K' : candidate + 1})}`} className="pr-formula pr-prediction-symbol" />
      <Formula tex={'\\Delta_k=\\hat Z_T^{(k)}-Z_T'} className="pr-formula pr-delta-formula" />
      <Formula tex={'\\mathcal L_{\\mathrm{pred}}+\\lambda_m\\mathcal L_{\\mathrm{mis}}'} className="pr-formula pr-loss-formula" />

      <div className="pr-conditions">
        <div className="pr-condition-heading"><span>类别条件</span><Formula tex="c_k" /><i>+</i><span>位置</span><Formula tex="p_T" /></div>
        <div className="pr-candidate-buttons" role="group" aria-label="人工示例候选条件选择">
          {candidates.map((label, index) => <button key={label} type="button" aria-pressed={candidate === index} aria-label={`选择候选条件 ${label}`} onClick={() => setSelection({ replay: replayKey, index })}><Formula tex={`c_{${label}}`} /></button>)}
          <span>人工条件示例</span>
        </div>
        <p>训练例：c₁ 正确 / c₂ 同品牌困难负条件</p>
      </div>
    </div>

    <div className="pr-takeaway" aria-live="polite">
      <span className="pr-focus-index">0{activeStep + 1}</span>
      <div><span className="pr-focus-name">{captions[activeStep][0]}</span><p>{captions[activeStep][1]}</p></div>
      <div className="pr-hypothesis"><span>RESEARCH HYPOTHESIS</span><strong>差异能否提供额外信息？</strong></div>
    </div>
    <p className="pr-footnote">人工原理示意，非实测输出；格数不代表模型维度。研究假设待验证：正确条件未必残差最小，未知未必高残差。</p>
  </section>;
}
