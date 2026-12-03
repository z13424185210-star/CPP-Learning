import type { ChapterProps } from '../types';
import './Opening.css';

// Deterministic drawings only: neither recorded RF nor model-generated features.
const WINDOW_TIME = 0.53;
const WINDOW_WIDTH = 0.12;
const WAVE_WIDTH = 270;
const SPECTRUM_WIDTH = 415;
const SPECTRUM_HEIGHT = 230;
const palette = ['#102c43', '#15354d', '#193c56', '#20465f', '#265369', '#2c6174', '#327582', '#398e95', '#43a7a9', '#65bbbc', '#98cec6', '#c6d9b2', '#e6d49b', '#f2d492', '#f8e3b3'];

function noise(x: number, y: number) {
  const value = Math.sin(x * 127.1 + y * 311.7 + 23.4) * 43758.5453;
  return value - Math.floor(value);
}

// This grid is a display resolution, never a claimed model input dimension.
function makeSpectrum() {
  const columns = 112;
  const rows = 56;
  const paths = palette.map(() => '');
  const cellWidth = SPECTRUM_WIDTH / columns;
  const cellHeight = SPECTRUM_HEIGHT / rows;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const time = column / columns;
      const frequency = row / rows;
      const envelope = Math.pow(Math.max(0, Math.sin(time * 18.7 + 0.5)), 5);
      const ridge = 0.23 + 0.018 * Math.sin(time * 20);
      const upperBand = Math.exp(-Math.pow((frequency - ridge) / 0.025, 2));
      const hopping = time < 0.25 ? 0.66 : time < 0.48 ? 0.45 : time < 0.74 ? 0.7 : 0.49;
      const lowerBand = Math.exp(-Math.pow((frequency - hopping) / 0.033, 2));
      const sideBand = Math.exp(-Math.pow((frequency - 0.87) / 0.018, 2));
      const burst = Math.exp(-Math.pow((time - 0.56) / 0.022, 2)) * Math.exp(-Math.pow((frequency - 0.47) / 0.32, 2));
      const strength = 0.055 + noise(column, row) * 0.18 + upperBand * (0.34 + envelope * 0.42) + lowerBand * (0.45 + noise(column, 3) * 0.35) + sideBand * 0.2 + burst * 0.28;
      const index = Math.min(palette.length - 1, Math.floor(strength * palette.length));
      paths[index] += `M${(column * cellWidth).toFixed(2)},${(row * cellHeight).toFixed(2)}h${cellWidth.toFixed(2)}v${cellHeight.toFixed(2)}h-${cellWidth.toFixed(2)}Z`;
    }
  }
  return paths;
}
const spectrum = makeSpectrum();

function makeWave(quadrature: boolean) {
  return Array.from({ length: 541 }, (_, index) => {
    const time = index / 540;
    const phase = 2 * Math.PI * (9 * time + 3.2 * time * time);
    const envelope = 0.48 + 0.2 * Math.sin(time * 15.2) + 0.16 * Math.cos(time * 34.3);
    const value = envelope * Math.sin(phase + (quadrature ? Math.PI / 2 : 0)) + 0.1 * Math.sin(2.4 * phase + 0.6) + 0.04 * Math.cos(7.3 * phase);
    return `${index === 0 ? 'M' : 'L'}${(time * WAVE_WIDTH).toFixed(2)},${(-value * 33).toFixed(2)}`;
  }).join(' ');
}
const inPhaseWave = makeWave(false);
const quadratureWave = makeWave(true);
const rotors = [{ x: 65, y: 79, angle: -22 }, { x: 219, y: 79, angle: 28 }, { x: 65, y: 211, angle: 29 }, { x: 219, y: 211, angle: -24 }];
const cloud = Array.from({ length: 74 }, (_, index) => {
  const cluster = index % 3;
  const angle = index * 2.39996;
  const radius = 11 + Math.sqrt(noise(index, 7)) * 43;
  const centers = [[90, 153], [228, 133], [284, 205]];
  return { x: centers[cluster][0] + Math.cos(angle) * radius, y: centers[cluster][1] + Math.sin(angle) * radius * 0.49, radius: 2.9 + noise(index, 8) * 1.7, color: ['#82b0f1', '#62c1bb', '#b8abdb'][cluster] };
});
const explanations = [
  ['通信场景', '从无人机通信 RF 出发，走向表征与决策。'],
  ['RF 观测', 'I/Q 记录射频观测，时频分析从这里开始。'],
  ['时频表示', '局部时间窗，对应谱图中的一个时间区段。'],
  ['进入表征', '表征既要支持已知识别，也要面对未知拒识。'],
  ['研究三问', '已知可分之后，如何面对未知？'],
] as const;

function Drone() {
  return <g className="opening-drone" aria-label="无人机俯视工程示意">
    {rotors.map(({ x, y }, index) => <g key={`arm-${index}`}>
      <path d={`M${index % 2 ? 162 : 122} ${index < 2 ? 125 : 165}L${x} ${y}`} stroke="#172f41" strokeWidth="23" />
      <path d={`M${index % 2 ? 162 : 122} ${index < 2 ? 125 : 165}L${x} ${y}`} stroke="#b4c5d2" strokeWidth="13" />
      <path d={`M${index % 2 ? 162 : 122} ${index < 2 ? 125 : 165}L${x} ${y}`} stroke="#5f7a8d" strokeWidth="5" />
    </g>)}
    <path d="M123 104L161 104L176 127L176 165L160 188L124 188L109 165L109 127Z" fill="url(#opening-body-metal)" stroke="#d6e2ea" strokeWidth="2.5" />
    <path d="M126 113H158L166 130V157L158 174H126L118 157V130Z" fill="#1d374a" stroke="#7792a6" strokeWidth="1.5" />
    <path d="M126 113H158L162 122H122Z" fill="#a8c1d0" />
    {Array.from({ length: 6 }, (_, index) => <path key={index} d={`M127 ${133 + index * 5}h29`} stroke="#607b8f" strokeWidth="1.7" />)}
    <path d="M131 188v12h23v-12" fill="#2a4355" stroke="#9eb4c4" strokeWidth="2" />
    <rect x="128" y="201" width="29" height="16" rx="4" fill="#152b3c" stroke="#a4bbcb" strokeWidth="2" />
    <circle cx="142.5" cy="209" r="5.5" fill="#0a2031" stroke="#78afca" strokeWidth="1.5" />
    <path d="M169 136h17m-17 18h17M115 120l-8-12m62 12l8-12" stroke="#8aa4b7" strokeWidth="2" />
    <path d="M176 146h27" stroke="#81bbb8" strokeWidth="2.5" /><circle cx="205" cy="146" r="4" fill="#88c4c0" />
    {rotors.map(({ x, y, angle }, index) => <g key={index} transform={`translate(${x} ${y})`}>
      <circle r="52" fill="none" stroke="#5b768b" strokeWidth="1.2" /><circle r="47" fill="none" stroke="#334e62" strokeDasharray="3 5" />
      <g transform={`rotate(${angle})`}>
        <path d="M-3-4C-16-13-42-12-46-5C-39 3-17 5 0 3C16 12 41 12 46 5C39-3 18-5 3-3Z" fill="#7893a5" fillOpacity=".35" stroke="#c0d0dc" strokeWidth="1.8" />
        <path d="M-43-5L42 5" stroke="#dce7ed" strokeWidth="1" />
      </g>
      <circle r="10" fill="#193246" stroke="#a6bac9" strokeWidth="2" /><circle r="3" fill="#d5e1ea" />
      {[0, 1, 2, 3].map(bolt => <circle key={bolt} cx={Math.cos(bolt * Math.PI / 2 + Math.PI / 4) * 15} cy={Math.sin(bolt * Math.PI / 2 + Math.PI / 4) * 15} r="1.6" fill="#9fb5c5" />)}
    </g>)}
  </g>;
}

export default function Opening({ step, replayKey }: ChapterProps) {
  const focus = Math.max(0, Math.min(4, step));
  const [focusName, explanation] = explanations[focus];
  const waveWindow = 405 + WAVE_WIDTH * (WINDOW_TIME - WINDOW_WIDTH / 2);
  const spectrumWindow = 790 + SPECTRUM_WIDTH * (WINDOW_TIME - WINDOW_WIDTH / 2);
  return <section className="chapter chapter-opening" data-focus={focus} data-replay={replayKey} aria-label="让射频表征面向未知：从物理观测到表征空间">
    <div className="opening-heading">
      <p className="opening-eyebrow">从信号到表征 <span>／</span> FROM SIGNAL TO REPRESENTATION</p>
      <h1><span>Beyond Closed-Set</span><span>Discriminability<span className="opening-title-period">.</span></span></h1>
      <p className="opening-subtitle">让射频表征面向未知</p>
      <p className="opening-premise">从物理观测到表征空间，什么信息值得被保留？</p>
    </div>
    <aside className="opening-question" aria-label="两种决策问题">
      <div className="opening-question-line" /><p>识别目标，还是<br />判断是否见过？</p><span>Recognition meets the unknown.</span>
    </aside>
    <figure className="opening-science" aria-label="无人机通信 RF 到 I/Q 观测、STFT 谱图和潜在表征的完整示意链">
      <svg viewBox="0 0 1760 330" className="opening-chain" role="img" aria-labelledby="opening-chain-title opening-chain-desc">
        <title id="opening-chain-title">从无人机通信 RF 进入表征空间</title>
        <desc id="opening-chain-desc">完整路径常驻。人工 I/Q 波形的时间窗对应 STFT 谱图的时间区段，谱图经编码进入抽象表征。所有波形、谱图和空间点均为原理示意，非实测输出。</desc>
        <defs>
          <linearGradient id="opening-body-metal" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#5f7b8d" /><stop offset=".46" stopColor="#314d61" /><stop offset="1" stopColor="#142c3f" /></linearGradient>
          <marker id="opening-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1L8 5L1 9" fill="none" stroke="context-stroke" strokeWidth="1.4" /></marker>
          <clipPath id="opening-spectrum-clip"><rect width={SPECTRUM_WIDTH} height={SPECTRUM_HEIGHT} /></clipPath>
          <pattern id="opening-spectrum-grid" width={SPECTRUM_WIDTH / 28} height={SPECTRUM_HEIGHT / 14} patternUnits="userSpaceOnUse"><path d={`M${SPECTRUM_WIDTH / 28} 0H0V${SPECTRUM_HEIGHT / 14}`} fill="none" stroke="#a5c8d7" strokeOpacity=".11" strokeWidth=".6" /></pattern>
        </defs>
        <g className="opening-object opening-source">
          <Drone /><text x="142" y="306" textAnchor="middle" className="opening-object-label">UAV communication RF</text><path className="opening-focus-rule" d="M30 324H254" />
        </g>
        <g className="opening-object opening-observation">
          <g className="opening-wavefronts" fill="none" stroke="#7aafb8" strokeWidth="2">
            {[0, 1, 2, 3].map(index => <path key={index} d={`M${280 + index * 18} ${109 - index * 9}Q${303 + index * 22} 146 ${280 + index * 18} ${183 + index * 9}`} opacity={0.95 - index * 0.15} />)}
          </g>
          <g stroke="#8fb8c8" fill="none" strokeWidth="2"><path d="M358 131v40m-13-51l13 13 13-13m-13 51l-12 16h24Z" /><path d="M371 147H389" markerEnd="url(#opening-arrow)" /></g>
          <g className="opening-wave-grid" stroke="#385165" strokeWidth="1">
            {[75, 115, 155, 185, 225].map(y => <path key={y} d={`M405 ${y}H675`} />)}
            {[405, 450, 495, 540, 585, 630, 675].map(x => <path key={x} d={`M${x} 75V225`} />)}
          </g>
          <path d="M405 115H675M405 185H675" fill="none" stroke="#6b879c" strokeWidth="1" />
          <text x="383" y="123" className="opening-i-label">I</text><text x="378" y="193" className="opening-q-label">Q</text>
          <path d={inPhaseWave} transform="translate(405 115)" className="opening-wave-i" /><path d={quadratureWave} transform="translate(405 185)" className="opening-wave-q" />
          <g className="opening-analysis-window"><rect x={waveWindow} y="72" width={WAVE_WIDTH * WINDOW_WIDTH} height="158" /><path d={`M${waveWindow} 237v7h${WAVE_WIDTH * WINDOW_WIDTH}v-7`} /></g>
          <text x="535" y="306" textAnchor="middle" className="opening-object-label">RF observation · I/Q</text><path className="opening-focus-rule" d="M414 324H655" />
        </g>
        <g className="opening-time-correspondence"><path d={`M${405 + WAVE_WIDTH * WINDOW_TIME} 72V1H${790 + SPECTRUM_WIDTH * WINDOW_TIME}V20`} /><text x="807" y="-10" textAnchor="middle">同一时间位置</text></g>
        <g className="opening-stft-edge"><path className="opening-flow-line" d="M701 146H764" markerEnd="url(#opening-arrow)" /><text x="730" y="116" textAnchor="middle" className="opening-edge-label">STFT</text></g>
        <g className="opening-object opening-time-frequency">
          <g transform="translate(790 20)">
            <g clipPath="url(#opening-spectrum-clip)" shapeRendering="crispEdges">{spectrum.map((d, index) => <path key={palette[index]} d={d} fill={palette[index]} />)}<rect width={SPECTRUM_WIDTH} height={SPECTRUM_HEIGHT} fill="url(#opening-spectrum-grid)" /></g>
            <rect width={SPECTRUM_WIDTH} height={SPECTRUM_HEIGHT} fill="none" stroke="#8aa9bf" strokeWidth="1.6" />
          </g>
          <g className="opening-spectrum-window"><rect x={spectrumWindow} y="20" width={SPECTRUM_WIDTH * WINDOW_WIDTH} height={SPECTRUM_HEIGHT} /><path d={`M${spectrumWindow} 14v-5h${SPECTRUM_WIDTH * WINDOW_WIDTH}v5`} /></g>
          <g className="opening-spectrum-axes"><path d="M778 250V20M790 262H1205" markerEnd="url(#opening-arrow)" /><text x="754" y="220" transform="rotate(-90 754 220)" textAnchor="middle">频率</text><text x="1205" y="291" textAnchor="end">时间</text></g>
          <text x="791" y="306" className="opening-object-label">STFT spectrogram</text><path className="opening-focus-rule" d="M790 324H1058" />
        </g>
        <g className="opening-encoding-edge"><path className="opening-flow-line" d="M1230 146H1317" markerEnd="url(#opening-arrow)" /><path key={`encoding-${focus}-${replayKey}`} className="opening-encoding-trace" d="M1230 146H1317" /><text x="1273" y="116" textAnchor="middle" className="opening-edge-label">编码</text></g>
        <g className="opening-object opening-representation" transform="translate(1340 0)">
          <g className="opening-token-strip">{Array.from({ length: 14 }, (_, index) => <g key={index}><rect x={index * 28.5} y="45" width="23" height="42" rx="2" fill={['#29475d', '#385c77', '#416b87', '#477b94', '#50778d'][index % 5]} stroke="#8aaabd" strokeWidth="1.1" /><path d={`M${index * 28.5 + 4} 51h15`} stroke="#b3cad7" strokeOpacity=".55" /></g>)}</g>
          {/* A conceptual projection, never a claimed t-SNE/UMAP result. */}
          <g fill="none" stroke="#3a566c" strokeWidth="1">
            <path d="M12 216L135 121L393 203L269 283ZM56 230L179 135M100 244L223 149M144 258L267 163M188 272L311 177M53 184L310 266M94 153L352 235" />
            <path d="M45 155C42 126 93 109 132 124C173 140 155 175 112 181C81 184 48 175 45 155Z" />
            <path d="M177 133C188 105 231 95 266 113C300 131 281 156 248 161C215 168 179 157 177 133Z" />
            <path d="M239 208C230 182 268 168 301 182C340 193 344 223 309 235C281 245 247 232 239 208Z" />
          </g>
          <g stroke="#7c9bb3" strokeWidth="1.2" strokeOpacity=".55">{cloud.filter((_, index) => index % 5 === 0).map((point, index) => <path key={index} d={`M${point.x - 4} ${point.y + 4}l10-3`} />)}</g>
          {cloud.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r={point.radius} fill={point.color} />)}
          <g fill="#081c2b" stroke="#e69a82" strokeWidth="2.3"><circle cx="107" cy="155" r="5.5" /><circle cx="201" cy="217" r="5.5" /><circle cx="331" cy="143" r="5.5" /></g>
          <text x="398" y="284" textAnchor="end" className="opening-projection-note">概念投影</text><text x="0" y="23" className="opening-object-label">Latent representation</text><path className="opening-focus-rule" d="M0 324H396" />
        </g>
      </svg>
      <div className="opening-dual-task"><span>已知识别</span><i>／</i><span>未知拒识</span></div>
      <figcaption>原理示意 · 人工波形、谱图与潜在表征，非实测输出；点数与格数不代表模型维度。</figcaption>
    </figure>
    <div className="opening-inquiry" aria-label="Content 到 Granularity 到 Geometry 三个研究问题">
      <div><strong>Content</strong><span>学什么</span></div><svg viewBox="0 0 138 16" aria-hidden="true"><path d="M1 8H135m-8-7l8 7-8 7" /></svg>
      <div><strong>Granularity</strong><span>什么粒度</span></div><svg viewBox="0 0 138 16" aria-hidden="true"><path d="M1 8H135m-8-7l8 7-8 7" /></svg>
      <div><strong>Geometry</strong><span>怎样组织</span></div>
    </div>
    <p className="opening-explanation" aria-live="polite"><span>{focusName}</span>{explanation}</p>
  </section>;
}
