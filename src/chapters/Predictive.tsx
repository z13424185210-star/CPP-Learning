import { useId, useState } from 'react';
import type { ChapterProps } from '../types';
import { Formula } from '../components/Science';
import './Predictive.css';

const goals = [
  { name: '判别学习', output: '已知类别标签' },
  { name: '重建学习', output: '输入像素' },
  { name: '预测学习', output: '潜在目标 token' },
];

const takeaways = [
  '判别监督让谱图表征支持已知型号区分。',
  '重建输出回到输入空间，可以逐位置与原谱图比较。',
  '完整视图给出潜在目标，上下两轨共用目标位置和顺序。',
  '固定上下文和掩码位置，切换类别条件以观察预测变化。',
  '保留同位差异的正负与排列，供后续全类别联合表征使用。',
];

// The texture, patch positions and token values are teaching examples.
const colors = ['#152d48', '#203e60', '#295374', '#36788e', '#4ca096', '#96c3a4', '#dfd394'];
const shade = Array.from({ length: 64 * 28 }, (_, cell) => {
  const x = cell % 64;
  const y = Math.floor(cell / 64);
  const texture = Math.abs(Math.sin(x * 17.17 + y * 41.73) * Math.cos(x * 3.31 - y * 7.17));
  const upper = Math.exp(-((y - 8 - Math.sin(x / 9)) ** 2) / 1.9) * (x < 25 || x > 43 ? .73 : .14);
  const lower = Math.exp(-((y - 20) ** 2) / 2.6) * (x > 15 && x < 53 ? .69 : .12);
  return Math.min(colors.length - 1, Math.floor((.09 + texture * .24 + upper + lower) * colors.length));
});

function texturePaths(reconstructed: boolean) {
  const paths = colors.map(() => '');
  shade.forEach((value, index) => {
    const x = index % 64;
    const y = Math.floor(index / 64);
    const color = reconstructed ? shade[(y - y % 2) * 64 + x - x % 2] : value;
    paths[color] += `M${x * 5} ${y * 5}h5v5h-5Z`;
  });
  return paths;
}

const observation = texturePaths(false);
const reconstruction = texturePaths(true);
const positions = [
  { x: 50, y: 24, column: 1 },
  { x: 104, y: 55, column: 2 },
  { x: 194, y: 34, column: 4 },
  { x: 248, y: 91, column: 5 },
];
const target = [[4, 7, 6, 5], [7, 4, 5, 6], [5, 7, 4, 6], [6, 5, 7, 4]];
const candidates = [
  { name: 'A1', label: '正确条件', relation: '训练样本的真实型号', supervision: '潜在目标对齐监督', residual: [[2, -1, 0, 1], [-2, 2, -1, 0], [1, 0, -1, 2], [0, -2, 1, -1]] },
  { name: 'A2', label: '同品牌困难负条件', relation: '与 A1 同品牌，型号不同', supervision: '同品牌困难错配监督', residual: [[-1, 0, 1, -1], [0, 1, -1, 1], [-1, 1, 0, 1], [1, -1, 1, 0]] },
  { name: 'B1', label: '跨品牌概念对照', relation: '品牌和型号均不同', supervision: null, residual: [[0, -2, 1, -1], [-1, 2, 0, -2], [2, -1, 1, 0], [-2, 0, -1, 2]] },
];

function MaskPositions({ pattern, masked }: { pattern: string; masked?: boolean }) {
  return <g className={masked ? 'pr-mask-fill' : undefined}>
    {positions.map(({ x, y }, index) => <g key={index}>
      <rect x={x} y={y} width="34" height="31" rx="2" fill={masked ? pattern : 'none'} stroke="#f1ce80" strokeWidth="2.5" />
      <text x={x + 17} y={y + 22} className="pr-mask-index" textAnchor="middle">{index + 1}</text>
    </g>)}
  </g>;
}

const slotStart = 1095;
const slotSpacing = 72;

function Tokens({ prediction, pending = false }: { prediction?: number; pending?: boolean }) {
  const predicted = prediction !== undefined;
  return <g>
    {target.map((values, position) => {
      const x = slotStart + position * slotSpacing;
      const fullColumnX = 670 + positions[position].column * 39;
      return <g key={position} transform={`translate(${x} ${predicted || pending ? 351 : 99})`}>
        <g className={pending ? 'pr-slot' : predicted ? 'pr-predicted-token' : 'pr-target-token'} style={{ animationDelay: `${position * 26}ms` }}>
          <g className={predicted || pending ? undefined : 'pr-token-origin'} style={predicted || pending ? undefined : { transform: `translateX(${fullColumnX - x}px)` }}>
            <rect width="56" height="64" rx="6" className="pr-token-shell" />
            {pending ? <path d="M19 32h18" className="pr-empty-mark" /> : values.map((value, channel) => {
              const sample = prediction === undefined ? value : value + candidates[prediction].residual[position][channel];
              return <g key={channel} transform={`translate(0 ${12 + channel * 13})`}>
                <path d="M9 0H47" className="pr-channel" />
                <circle r="3.5" className="pr-channel-mark" style={{ transform: `translateX(${9 + sample * 4}px)` }} />
              </g>;
            })}
          </g>
        </g>
        <text x="28" y="91" textAnchor="middle" className="pr-position-index">{position + 1}</text>
      </g>;
    })}
  </g>;
}

function ResidualMatrix({ index, selected }: { index: number; selected: boolean }) {
  const candidate = candidates[index];
  return <g transform={`translate(${1440 + index * 107} 298)`} className="pr-matrix" data-selected={selected}>
    <rect x="-5" y="-5" width="96" height="96" rx="5" className="pr-matrix-frame" />
    {candidate.residual.map((row, position) => row.map((value, channel) => {
      const sign = Math.sign(value);
      return <g key={`${position}-${channel}`} transform={`translate(${channel * 22} ${position * 22})`}>
        <g className="pr-sign-cell" data-sign={sign} style={{ animationDelay: `${80 + position * 36 + channel * 18}ms` }}>
          <rect width="20" height="20" rx="2" />
          <text x="10" y="15" textAnchor="middle">{sign < 0 ? '−' : sign > 0 ? '+' : '0'}</text>
        </g>
      </g>;
    }))}
    <text x="43" y="120" textAnchor="middle" className="pr-caption">{candidate.name}</text>
  </g>;
}

export default function Predictive({ step, replayKey }: ChapterProps) {
  const active = Number.isFinite(step) ? Math.max(0, Math.min(4, Math.trunc(step))) : 0;
  const [selection, setSelection] = useState({ replayKey, index: 0 });
  const index = selection.replayKey === replayKey ? selection.index : 0;
  const candidate = candidates[index];
  const dual = active >= 2;
  const conditioned = active >= 3;
  const differences = active === 4;
  const showSupervision = active === 3 && candidate.supervision !== null;
  const id = `pr-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const arrow = `url(#${id}-arrow)`;
  const blueArrow = `url(#${id}-blue-arrow)`;

  return <section key={replayKey} className="chapter chapter-predictive" data-step={active} data-candidate={index} aria-label="预测学习：同一个谱图，三种学习目标">
    <header className="pr-heading">
      <h1>同一个谱图，三种学习目标</h1>
      <div><span>CONTENT</span><p>表征什么？</p></div>
    </header>
    <ol className="pr-goals" aria-label="学习目标及输出">
      {goals.slice(0, Math.min(active + 1, goals.length)).map(({ name, output }, goal) => <li key={name} aria-current={goal === Math.min(active, 2) ? 'step' : undefined}>
        <strong>{name}</strong><span aria-hidden="true">→</span><span>{output}</span>
      </li>)}
    </ol>

    <div className="pr-figure">
      <svg className="pr-map" viewBox="0 0 1760 553" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
        <title id={`${id}-title`}>{dual ? '类别条件潜在预测的双轨示意' : goals[active].name + '的输出示意'}</title>
        <desc id={`${id}-desc`}>{dual
          ? '同一谱图分成完整和遮盖两视图。完整视图经 Target Encoder 后选出掩码对应位置。遮盖视图经 Context Encoder 产生上下文特征。' + (conditioned ? '预测器接收上下文特征、类别和掩码位置条件，产生与同一目标对齐的潜在预测。A1 和 A2 分别示意正确训练条件与同品牌困难负条件，B1 仅作跨品牌概念对照。' : '下轨的虚线槽表示待预测位置。') + (differences ? '每个候选在同位格保留预测减目标的有符号差异。' : '')
          : '人造谱图示例。' + (active === 0 ? '谱图的判别表征指向已知型号标签。' : '重建输出与同一输入在像素空间比较。')}</desc>
        <defs>
          <g id={`${id}-observation`}>{observation.map((d, i) => <path key={i} d={d} fill={colors[i]} />)}</g>
          <g id={`${id}-reconstruction`}>{reconstruction.map((d, i) => <path key={i} d={d} fill={colors[i]} />)}</g>
          <clipPath id={`${id}-reveal`}><rect className="pr-pixel-window" width="320" height="140" /></clipPath>
          <marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 10 5 0 10Z" fill="#566f84" /></marker>
          <marker id={`${id}-blue-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 10 5 0 10Z" fill="#3264ad" /></marker>
          <pattern id={`${id}-mask`} width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#dde5eb" /><path d="M-2 2 2-2M0 8 8 0M6 10 10 6" stroke="#a4b5c4" /></pattern>
        </defs>

        <g className="pr-source" style={{ transform: dual ? 'translate(18px, 72px) scale(.85)' : 'translate(56px, 151px) scale(1.5)' }}>
          <use href={`#${id}-observation`} />
          {dual && <MaskPositions pattern={`url(#${id}-mask)`} />}
        </g>
        {!dual && <g>
          <text x="56" y="120" className="pr-label">同一个输入谱图 X</text>
          <text x="56" y="399" className="pr-caption">频率 ↑　时间 →</text>
          <path d="M549 256H681" className="pr-flow" markerEnd={arrow} />
        </g>}

        {active === 0 && <g>
          <text x="690" y="183" className="pr-label">判别表征</text>
          <rect x="690" y="214" width="320" height="84" rx="9" className="pr-unit" />
          {[28, 38, 24, 45, 32, 39].map((height, item) => <rect key={item} x={716 + item * 44} y={256 - height / 2} width="31" height={height} rx="4" className="pr-feature-mark" />)}
          <path d="M1016 256H1082Q1122 256 1122 226T1162 196H1235" className="pr-flow pr-trace" pathLength="1" markerEnd={arrow} />
          <circle cx="1209" cy="196" r="8" className="pr-class-packet" />
          <path d="M1280 151H1684V241H1280L1244 196Z" className="pr-class-tag" />
          <text x="1313" y="209" className="pr-output-name">A1</text><text x="1425" y="206" className="pr-label">示例的类别标签</text>
          <path d="M1280 282H1684V372H1280L1244 327Z" className="pr-class-alt" />
          <text x="1313" y="340" className="pr-output-name">A2</text><text x="1425" y="337" className="pr-caption">另一个已知标签</text>
          <text x="1244" y="423" className="pr-caption">标签提供训练监督</text>
        </g>}

        {active === 1 && <g>
          <rect x="690" y="213" width="320" height="86" rx="9" className="pr-unit" />
          <text x="850" y="266" textAnchor="middle" className="pr-label">编码与重建</text>
          <path d="M1017 256H1150" className="pr-flow" markerEnd={arrow} />
          <text x="1164" y="120" className="pr-label">示意重建输出</text>
          <g transform="translate(1164 151) scale(1.5)">
            <rect width="320" height="140" fill="#e5ecf3" />
            <use href={`#${id}-reconstruction`} clipPath={`url(#${id}-reveal)`} />
            <rect width="320" height="140" className="pr-pixel-outline" />
          </g>
          <path d="M296 411V444H1404V379" className="pr-comparison pr-trace" pathLength="1" />
          <text x="850" y="483" textAnchor="middle" className="pr-label">在相同时间和频率坐标比较像素</text>
        </g>}

        {dual && <g>
          <text x="18" y="48" className="pr-label">完整 STFT 谱图 X</text>
          <text x="18" y="298" className="pr-label">遮盖视图 X<tspan baselineShift="sub" fontSize="19">C</tspan></text>
          <g transform="translate(18 322)"><g className="pr-context-copy"><g transform="scale(.85)">
            <use href={`#${id}-observation`} />
            <MaskPositions pattern={`url(#${id}-mask)`} masked />
          </g></g></g>
          <path d="M139 202V266" className="pr-flow" markerEnd={arrow} />
          <text x="157" y="241" className="pr-caption">块遮盖</text>
          <text x="18" y="482" className="pr-caption">同一样本 · 标号对应掩码位置</text>
          <path d="M294 130H356M294 383H356" className="pr-flow" markerEnd={arrow} />

          <rect x="364" y="85" width="251" height="90" rx="8" className="pr-unit" />
          <text x="489" y="124" textAnchor="middle" className="pr-label">Target Encoder</text>
          <text x="489" y="153" textAnchor="middle" className="pr-caption">完整输入 · stop-grad</text>
          <rect x="364" y="337" width="251" height="90" rx="8" className="pr-unit" />
          <text x="489" y="376" textAnchor="middle" className="pr-label">Context Encoder</text>
          <text x="489" y="405" textAnchor="middle" className="pr-caption">Masked sparse CNN</text>
          <path d="M489 329V183" className="pr-ema" markerEnd={blueArrow} />
          <text x="509" y="260" className="pr-caption pr-blue-text">EMA 参数更新</text>
          <path d="M615 130H660" className="pr-flow" markerEnd={arrow} />
          <text x="670" y="83" className="pr-caption">Target 全图表征</text>
          {Array.from({ length: 7 }, (_, column) => {
            const position = positions.findIndex(patch => patch.column === column);
            return <g key={column} transform={`translate(${670 + column * 39} 105)`} className="pr-full-column" data-target-position={position >= 0}>
              <rect width="32" height="50" rx="4" />
              <path d="M7 12h18M7 24h18M7 36h18" />
              {position >= 0 && <text x="16" y="75" textAnchor="middle" className="pr-position-index">{position + 1}</text>}
            </g>;
          })}
          <path d="M942 130H1081" className="pr-flow pr-trace" pathLength="1" markerEnd={arrow} />
          <text x="1012" y="106" textAnchor="middle" className="pr-caption">仅选掩码位置</text>
          <text x="1095" y="78" className="pr-label">目标 token</text>
          <Tokens />
          {positions.map(({ column }, position) => <path key={column} d={`M${slotStart + position * slotSpacing + 28} 201V343`} className="pr-alignment" />)}
          <rect x="1092" y="229" width="279" height="48" rx="6" className="pr-alignment-label" />
          <text x="1232" y="260" textAnchor="middle" className="pr-caption">共享位置索引与顺序</text>
          <text x="1095" y="330" className="pr-label">{conditioned ? '预测 token' : '待预测位置槽'}</text>
          {conditioned ? <Tokens prediction={index} /> : <Tokens pending />}
        </g>}

        {active === 2 && <g>
          <path d="M615 383H708" className="pr-flow" markerEnd={arrow} />
          <text x="724" y="391" className="pr-label">上下文特征 F<tspan baselineShift="sub" fontSize="19">C</tspan></text>
          <path d="M1424 86V443" className="pr-divider" />
          <text x="1450" y="138" className="pr-label">潜在预测的目标</text>
          <text x="1450" y="195" className="pr-caption">上轨给出所选位置的表征</text>
          <text x="1450" y="391" className="pr-caption">下轨等待预测器填入同位 token</text>
        </g>}

        {conditioned && <g>
          <path d="M615 383H799" className="pr-flow" markerEnd={arrow} />
          <text x="702" y="363" textAnchor="middle" className="pr-label">F<tspan baselineShift="sub" fontSize="19">C</tspan></text>
          <g className="pr-predictor-entry">
            <rect x="807" y="337" width="219" height="90" rx="8" className="pr-predictor" />
            <text x="917" y="376" textAnchor="middle" className="pr-label">RF Predictor</text>
            <text x="917" y="405" textAnchor="middle" className="pr-caption">潜在预测</text>
          </g>
          <rect x="801" y="229" width="232" height="52" rx="6" className="pr-position-input" />
          <text x="917" y="262" textAnchor="middle" className="pr-caption">掩码位置 p<tspan baselineShift="sub" fontSize="17">T</tspan></text>
          <path d="M917 281V329" className="pr-condition-flow" markerEnd={blueArrow} />
          <path d={`M${627 + index * 232} 469V452H917V434`} className="pr-condition-flow" markerEnd={blueArrow} />
          <path d="M1026 383H1081" className="pr-flow pr-trace" pathLength="1" markerEnd={arrow} />
          <text x="364" y="550" className="pr-caption">推理为所有已知型号生成预测，并沿用同一个目标 Z<tspan baselineShift="sub" fontSize="17">T</tspan></text>
        </g>}

        {active === 3 && <g>
          <path d="M1424 86V443" className="pr-divider" />
          <text x="1450" y="124" className="pr-caption">示例样本 A1</text>
          <text x="1450" y="173" className="pr-label">{candidate.label}</text>
          <text x="1450" y="215" className="pr-caption">{candidate.relation}</text>
          {showSupervision && <>
            <text x="1450" y="332" className="pr-caption pr-training-text">{candidate.supervision}</text>
            <text x="1450" y="409" className="pr-caption">损失形式待定</text>
          </>}
        </g>}

        {differences && <g>
          <text x="1440" y="56" className="pr-label pr-purple-text">有符号差异</text>
          <path d="M1371 130H1402V178H1430M1371 383H1402V230H1430" className="pr-flow pr-trace" pathLength="1" markerEnd={arrow} />
          <text x="1440" y="185" className="pr-caption">共同目标</text>
          <text x="1440" y="237" className="pr-caption">当前预测 {candidate.name}</text>
          <text x="1440" y="278" className="pr-caption">行对应位置 · 列对应通道</text>
          {candidates.map(({ name }, item) => <ResidualMatrix key={name} index={item} selected={item === index} />)}
          <text x="1440" y="469" className="pr-caption">− 负差异　0 零差异　+ 正差异</text>
        </g>}
      </svg>

      {dual && <Formula tex="Z_T" className="pr-formula pr-target-formula" />}
      {conditioned && <>
        <Formula tex="\hat Z_T^{(k)}" className="pr-formula pr-prediction-formula" />
        <div className="pr-controls" role="group" aria-label="示例样本 A1 的候选类别条件">
          <span className="pr-control-label">类别条件 <Formula tex="c_k" /></span>
          {candidates.map(({ name, label }, item) => <button key={name} type="button" aria-pressed={index === item}
            onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') event.stopPropagation(); }}
            onClick={() => setSelection({ replayKey, index: item })}>
            <strong>{name}</strong><span>{label}</span>
          </button>)}
        </div>
      </>}
      {showSupervision && <Formula tex="\mathcal L_{\mathrm{pred}}+\lambda_m\mathcal L_{\mathrm{mis}}" className="pr-formula pr-loss-formula" />}
      {differences && <Formula tex="\Delta_k=\hat Z_T^{(k)}-Z_T" className="pr-formula pr-residual-formula" />}
    </div>

    <p className="pr-takeaway" aria-live="polite">{takeaways[active]}</p>
    <p className="pr-note">原理示意 · 非实测。{dual ? '谱图、位置与格数仅供示意。' : '谱图与类别均为人工示例。'}{differences ? '这些差异仅用于说明结构。条件关系与未知身份均不保证残差大小。' : ''}</p>
  </section>;
}
