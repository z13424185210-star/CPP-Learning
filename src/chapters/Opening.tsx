import { useId, useLayoutEffect, useRef, useState } from 'react';
import type { ChapterProps } from '../types';
import './Opening.css';

// Sampling and display settings for this synthetic demonstration.
const sampleCount = 768;
const windowSize = 64;
const hop = 16;
const waveWidth = 1280;
const spectrumTop = 211;
const spectrumHeight = 267;
const tau = 2 * Math.PI;
const palette = ['#101e34', '#152d47', '#1d405d', '#205775', '#236f89', '#2a8c99', '#47a8a7', '#76c2b6', '#afd2b2', '#e6d8a8', '#fae3ae'];
const starts = Array.from({ length: 1 + Math.floor((sampleCount - windowSize) / hop) }, (_, index) => index * hop);
const lastColumn = starts.length - 1;
const sampleX = (index: number) => waveWidth * index / (sampleCount - 1);
const centerX = (column: number) => sampleX(starts[column] + (windowSize - 1) / 2);
const columnWidth = sampleX(hop);
const spectrumLeft = centerX(0) - columnWidth / 2;
const spectrumRight = centerX(lastColumn) + columnWidth / 2;

const samples = Array.from({ length: sampleCount }, (_, index) => {
  const time = index / (sampleCount - 1);
  const chirp = tau * (57 * time + 88 * time * time);
  // The integrated phase stays continuous at both changes of frequency.
  const hopping = tau * (-141 * time + 69 * Math.max(0, time - .31) - 103 * Math.max(0, time - .63));
  const burstDistance = (time - .58) / .054;
  const burst = .38 * Math.exp(-(burstDistance * burstDistance));
  const carrier = .42 + .13 * Math.sin(tau * 2 * time);
  const tone = tau * 242 * time;
  return {
    i: carrier * Math.cos(chirp) + .27 * Math.cos(hopping) + burst * Math.cos(tone),
    q: carrier * Math.sin(chirp) + .27 * Math.sin(hopping) + burst * Math.sin(tone),
  };
});

function wavePath(channel: 'i' | 'q', baseline: number) {
  return samples.map((sample, index) => `${index ? 'L' : 'M'}${sampleX(index).toFixed(2)},${(baseline - sample[channel] * 39).toFixed(2)}`).join(' ');
}

function makeSpectrum() {
  const hann = Array.from({ length: windowSize }, (_, n) => .5 - .5 * Math.cos(tau * n / (windowSize - 1)));
  const kernels = hann.map((_, row) => {
    const bin = windowSize / 2 - 1 - row;
    return hann.map((weight, n) => {
      const angle = tau * bin * n / windowSize;
      return { cosine: weight * Math.cos(angle), sine: weight * Math.sin(angle) };
    });
  });
  let peak = 0;
  const powers = starts.map(start => kernels.map(kernel => {
    let real = 0;
    let imaginary = 0;
    kernel.forEach(({ cosine, sine }, n) => {
      const { i, q } = samples[start + n];
      real += i * cosine + q * sine;
      imaginary += q * cosine - i * sine;
    });
    const power = real * real + imaginary * imaginary;
    peak = Math.max(peak, power);
    return power;
  }));
  const paths = palette.map(() => '');
  powers.forEach((bins, column) => {
    const left = spectrumLeft + column * columnWidth;
    bins.forEach((power, row) => {
      const relative = Math.max(power / peak, 1e-8);
      const shade = Math.max(0, Math.round((1 + 10 * Math.log10(relative) / 42) * (palette.length - 1)));
      const right = left + columnWidth;
      const top = row * spectrumHeight / windowSize;
      const bottom = (row + 1) * spectrumHeight / windowSize;
      paths[shade] += `M${left.toFixed(2)} ${top.toFixed(2)}H${right.toFixed(2)}V${bottom.toFixed(2)}H${left.toFixed(2)}Z`;
    });
  });
  return paths;
}

const spectrum = makeSpectrum();
const iPath = wavePath('i', 42);
const qPath = wavePath('q', 125);
const rfPath = 'M1326 457C1416 512 1513 617 1570 735';
const rotorPositions = [{ x: -137, y: -64, angle: 12 }, { x: 125, y: -75, angle: -13 }, { x: -177, y: 62, angle: -9 }, { x: 165, y: 70, angle: 11 }];
const representationPoints = Array.from({ length: 38 }, (_, index) => {
  const group = index % 3;
  const centers = [[175, 235], [371, 173], [524, 265]];
  const angle = index * 2.39996;
  const radius = 12 + ((index * 17) % 57);
  return { x: centers[group][0] + Math.cos(angle) * radius, y: centers[group][1] + Math.sin(angle) * radius * .54, group };
});

const scenes = [
  { heading: '从无人机通信 RF 出发', diagram: '无人机发出的通信射频信号传播至接收端。', note: '通信场景 · 原理示意' },
  { heading: '从接收端到 I/Q 观测', diagram: '接收端引出两条同步时间轨迹。I 和 Q 分别是同一合成复信号的实部与虚部。', note: '原理示意 · I + jQ 为确定性合成复信号，非实测' },
  { heading: '同一段信号，逐窗看频率', diagram: '固定 Hann 窗沿合成 I/Q 滑动。当前窗中心与下方新揭示的 STFT 谱列位于同一时间坐标。', note: '原理示意 · 固定 Hann 窗等步长滑动。双边功率按全图峰值归一，经对数压缩后着色。' },
  { heading: '从时频谱图进入潜在表征', diagram: '同一示意谱图经学习编码指向潜在 token，右侧独立平面示意可用于识别和拒识的表征。', note: '原理示意 · 谱图由同一合成信号计算。token 和概念投影为手绘示意，格数仅作示意。' },
  { heading: '已知可分之后，如何面对未知？', diagram: '原理示意。RF 观测经 STFT 和学习编码进入潜在表征，目标是支持已知识别与未知拒识。', note: '原理示意 · 表征点为概念投影，非实测输出' },
] as const;

function useScanColumn(focus: number) {
  const previous = useRef(focus);
  const [column, setColumn] = useState(lastColumn);
  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = focus;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (from !== 1 || focus !== 2 || motion.matches) {
      setColumn(lastColumn);
      return;
    }
    let frame = 0;
    const started = performance.now();
    function draw(now: number) {
      const progress = Math.min(1, Math.max(0, (now - started) / 710));
      setColumn(Math.floor(progress * lastColumn));
      if (progress < 1) frame = window.requestAnimationFrame(draw);
    }
    function finishIfReduced() {
      if (!motion.matches) return;
      window.cancelAnimationFrame(frame);
      setColumn(lastColumn);
    }
    setColumn(0);
    motion.addEventListener('change', finishIfReduced);
    frame = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(frame);
      motion.removeEventListener('change', finishIfReduced);
    };
  }, [focus]);
  return focus === 2 ? column : lastColumn;
}

function Drone({ metal }: { metal: string }) {
  return <g transform="translate(1225 423) rotate(-11) scale(1.42)" strokeLinejoin="round" strokeLinecap="round">
    <path d="M-25 26L-43 57L-21 77H31L52 53L29 20" fill="#04111d" stroke="#658195" strokeWidth="3" />
    {rotorPositions.map(({ x, y }, index) => <g key={x}>
      <path d={`M${index % 2 ? 37 : -37} ${index < 2 ? -14 : 28}L${x} ${y + 11}`} stroke="#071522" strokeWidth="31" />
      <path d={`M${index % 2 ? 37 : -37} ${index < 2 ? -19 : 22}L${x} ${y}`} stroke={metal} strokeWidth="24" />
      <path d={`M${index % 2 ? 40 : -40} ${index < 2 ? -23 : 18}L${x} ${y - 4}`} stroke="#9cb7c7" strokeOpacity=".62" strokeWidth="2.6" />
    </g>)}
    <path d="M-59-16L-39-47L31-50L68-19L61 32L31 54L-39 47L-65 20Z" fill="#0b1f2d" stroke="#8ea8bb" strokeWidth="2.4" />
    <path d="M-59-16L-39-47L31-50L68-19L41 19L-37 19Z" fill={metal} stroke="#a8c0ce" strokeWidth="1.6" />
    <path d="M-37-35L25-38L46-21L28-1H-29L-44-15Z" fill="#183447" stroke="#799bb1" strokeWidth="1.5" />
    <path d="M-27-27H23M-24-20H29M-20-13H23M-39 31H40" stroke="#83a8be" strokeWidth="2" />
    <path d="M42 19L61 32L31 54H-39L-37 19Z" fill="#274359" stroke="#68899e" strokeWidth="1.5" />
    <path d="M29 54L44 65L76 62" fill="none" stroke="#70ccc0" strokeWidth="3" /><circle cx="76" cy="62" r="4.5" fill="#8bdfd0" />
    <rect x="-24" y="29" width="46" height="25" rx="6" fill="#0b1d2d" stroke="#9ab6c8" strokeWidth="2" />
    <circle cx="-2" cy="41" r="8" fill="#112c41" stroke="#77bbcf" strokeWidth="2" /><path d="M-6 39l5-3" stroke="#a3d8db" strokeWidth="2" />
    {rotorPositions.map(({ x, y, angle }) => <g key={x} transform={`translate(${x} ${y})`}>
      <path d="M-13 1V12Q0 25 13 12V1Z" fill="#17364b" stroke="#819eaf" strokeWidth="2" />
      <ellipse cy="-5" rx="75" ry="27" transform={`rotate(${angle})`} fill="#6aabbb" fillOpacity=".07" stroke="#83b1c3" strokeOpacity=".63" strokeWidth="1.2" />
      <g transform={`rotate(${angle - 10})`}>
        <path d="M0-5C-15-17-54-17-68-9C-60 0-20 4 0 3C17 15 53 15 68 7C60-1 22-7 0-5Z" fill="#547f93" fillOpacity=".73" stroke="#b5cfda" strokeWidth="1.6" />
        <path d="M-60-9L60 7" stroke="#bed6db" strokeWidth="1" />
      </g>
      <ellipse cy="-2" rx="12" ry="8" fill="#456879" stroke="#bad0da" strokeWidth="2" /><circle cy="-3" r="3" fill="#e0eaf0" />
    </g>)}
  </g>;
}

function Receiver() {
  return <g transform="translate(1570 735)" strokeLinejoin="round" strokeLinecap="round">
    <path d="M-60 89L-19 119H79L38 89Z" fill="#091a29" stroke="#45697e" strokeWidth="2" />
    <path d="M-37 75L-8 59H37L64 78L36 97H-12Z" fill="#39586c" stroke="#a2becb" strokeWidth="2" />
    <path d="M-37 75L-12 97H36L64 78V95L37 115H-14L-37 92Z" fill="#193549" stroke="#83a4b7" strokeWidth="2" />
    <path d="M0 72V-1M-24-28L0-1L24-28M-32-15L0 11L32-15" fill="none" stroke="#b3d5dd" strokeWidth="3" />
    <circle r="5" fill="#b3e6de" /><path d="M49 95h13" stroke="#84d1c2" strokeWidth="4" />
  </g>;
}

export default function Opening({ step, replayKey }: ChapterProps) {
  const focus = Math.max(0, Math.min(4, step));
  const { heading, diagram, note } = scenes[focus];
  const id = `opening-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const column = useScanColumn(focus);
  const selectedX = centerX(column);
  const windowLeft = sampleX(starts[column]);
  const windowWidth = sampleX(windowSize - 1);
  const visibleRight = selectedX + columnWidth / 2;
  return <section className="chapter chapter-opening" data-focus={focus} data-replay={replayKey} aria-label="无人机射频开集识别">
    <div className="opening-heading">
      <p className="opening-model"><strong>HPRL</strong><span>Hierarchical Predictive Reciprocal Learning</span></p>
      <h1><span>无人机射频</span><span>开集识别</span></h1>
      <p className="opening-step-title" aria-live="polite">{heading}</p>
    </div>
    <figure className="opening-figure">
      <svg className="opening-scene" viewBox="0 0 1920 1080" role="img" aria-label={diagram}>
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#183c51" /><stop offset="1" stopColor="#0a1d2c" /></linearGradient>
          <linearGradient id={`${id}-metal`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#a5c2cf" /><stop offset=".42" stopColor="#486c82" /><stop offset="1" stopColor="#1c394c" /></linearGradient>
          <linearGradient id={`${id}-power`}><stop stopColor={palette[0]} /><stop offset=".58" stopColor={palette[6]} /><stop offset="1" stopColor={palette[palette.length - 1]} /></linearGradient>
          <marker id={`${id}-arrow`} viewBox="0 0 12 12" markerWidth="7" markerHeight="7" refX="10" refY="6" orient="auto"><path d="M2 2L10 6L2 10" fill="none" stroke="#9ab9cb" strokeWidth="1.6" /></marker>
          <clipPath id={`${id}-scan`}><rect x={spectrumLeft} y="0" width={visibleRight - spectrumLeft} height={spectrumHeight} /></clipPath>
          <clipPath id={`${id}-terrain`}><path d="M705 198H1833V901H667Z" /></clipPath>
        </defs>
        <g className="opening-scene-camera">
          <g className="opening-flight" clipPath={`url(#${id}-terrain)`}>
            <path d="M700 200H1833V901H667Z" fill={`url(#${id}-sky)`} />
            <path d="M656 622L847 523L931 571L1065 487L1117 536L1202 526L1299 587L1449 513L1524 558L1637 475L1866 552V906H656Z" fill="#133247" stroke="#597f91" strokeOpacity=".62" strokeWidth="1.5" />
            <path d="M658 700L788 661L943 690L1065 621L1187 647L1320 595L1419 666L1507 626L1672 661L1863 581V910H650Z" fill="#0e293b" stroke="#365c70" strokeWidth="1.7" />
            <path d="M666 758L1133 673L1474 656L1872 674V910H666Z" fill="#0b2435" />
            <g fill="none" stroke="#43677a" strokeOpacity=".62" strokeWidth="1.4">
              {[754, 943, 1132, 1321, 1510, 1699, 1888, 2077].map(x => <path key={x} d={`M1460 650L${x} 943`} />)}
              {[702, 727, 765, 815, 880].map(y => <path key={y} d={`M690 ${y}H1833`} />)}
            </g>
            <path d="M893 750L1178 716L1398 727L1470 743L1410 767L1064 804Z" fill="#122d3e" stroke="#577a8b" strokeOpacity=".6" />
            <path d="M951 757L1231 725L1374 736L1332 746L1041 781Z" fill="none" stroke="#9fbcc6" strokeOpacity=".49" strokeWidth="2" strokeDasharray="17 13" />
            <Drone metal={`url(#${id}-metal)`} />
            <path d={rfPath} fill="none" stroke="#548892" strokeWidth="2" strokeDasharray="6 8" />
            <path d={rfPath} pathLength="1" className="opening-radio-trace" />
            <g fill="none" stroke="#86cfc5" strokeWidth="2.3" opacity=".82">
              <path d="M1374 458Q1370 489 1342 502M1406 473Q1403 513 1369 529M1441 498Q1438 541 1401 560" />
            </g>
            <path d="M1038 258H1115L1164 329M1615 809H1714" fill="none" stroke="#99b8c7" strokeWidth="1.7" />
            <text x="1034" y="253" textAnchor="end">无人机通信 RF</text><text x="1730" y="818">接收端</text>
          </g>
          <g className="opening-receiver"><Receiver /></g>
        </g>
        <g className="opening-reception-link">
          <path className="opening-flow" d="M419 657H447Q465 657 465 638V563H482" markerEnd={`url(#${id}-arrow)`} />
          <text x="321" y="723" textAnchor="middle">接收端</text>
        </g>
        <g className="opening-analysis" data-column={column} data-scan-state={focus === 2 && column < lastColumn ? 'scanning' : 'settled'}>
          <g className="opening-traces">
            <rect className="opening-plot-back" width={waveWidth} height="166" />
            <g className="opening-plot-grid">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(index => <path key={index} d={`M${index * waveWidth / 8} 0V166`} />)}
              <path d={`M0 42H${waveWidth}M0 83H${waveWidth}M0 125H${waveWidth}`} />
            </g>
            <text x="-20" y="51" textAnchor="end" className="opening-i-label">I</text><text x="-20" y="134" textAnchor="end" className="opening-q-label">Q</text>
            <path className="opening-wave-i" d={iPath} /><path className="opening-wave-q" d={qPath} />
            <text className="opening-observation-only" x={waveWidth} y="208" textAnchor="end">相对时间 →</text>
          </g>
          <g className="opening-spectrum" transform={`translate(0 ${spectrumTop})`}>
            <rect x={spectrumLeft} width={spectrumRight - spectrumLeft} height={spectrumHeight} className="opening-plot-back" />
            <g clipPath={`url(#${id}-scan)`} shapeRendering="crispEdges">
              {spectrum.map((d, index) => <path key={palette[index]} d={d} fill={palette[index]} />)}
            </g>
            <rect x={spectrumLeft} width={spectrumRight - spectrumLeft} height={spectrumHeight} className="opening-spectrum-border" />
          </g>
          <g className="opening-scan-overlay">
            <rect x={windowLeft} y="0" width={windowWidth} height="166" className="opening-window" />
            <path d={`M${selectedX} 166V${spectrumTop}`} className="opening-window-guide" />
            <rect x={selectedX - columnWidth / 2} y={spectrumTop} width={columnWidth} height={spectrumHeight} className="opening-spectrum-selection" />
            <text x={spectrumLeft} y="199" className="opening-window-label">窗中心 → 对应谱列</text>
            <text x={spectrumLeft - 61} y="344" transform={`rotate(-90 ${spectrumLeft - 61} 344)`} textAnchor="middle">相对频率</text>
            <text x={spectrumLeft - 17} y="237" textAnchor="end">+</text><text x={spectrumLeft - 17} y="350" textAnchor="end">0</text><text x={spectrumLeft - 17} y="476" textAnchor="end">−</text>
            <text x={spectrumRight} y="515" textAnchor="end">相对时间 →</text>
            <rect x={spectrumLeft} y="501" width="171" height="10" fill={`url(#${id}-power)`} />
            <text x={spectrumLeft + 188} y="515">相对功率</text>
          </g>
        </g>
        <g className="opening-encoding">
          <text x="115" y="489">STFT 谱图</text>
          <path className="opening-flow opening-grow" pathLength="1" d="M645 599H703" markerEnd={`url(#${id}-arrow)`} />
          <text x="841" y="534" textAnchor="middle">学习编码</text>
          <g className="opening-tokens" transform="translate(721 564)">
            {[0, 1, 2, 3, 4].map(index => <g key={index}><rect x={index * 48} width="37" height="68" rx="4" fill="#22465f" stroke="#98bcdf" strokeWidth="1.8" /><path d={`M${index * 48 + 8} 13h21m-21 11h13`} stroke="#8ab6e6" strokeWidth="2" /></g>)}
            <text x="115" y="106" textAnchor="middle">潜在 token</text>
          </g>
          <path className="opening-flow opening-grow" pathLength="1" d="M971 599H1080" markerEnd={`url(#${id}-arrow)`} />
        </g>
        <g className="opening-abstract-position" transform="translate(1090 338)">
          <g className="opening-abstract">
            <text x="25" y="49" className="opening-concept-title">潜在表征</text><text x="619" y="49" textAnchor="end">概念投影</text>
            <path d="M22 306L246 100L635 217L421 425Z" fill="#122f46" stroke="#62849b" strokeWidth="1.8" />
            <path d="M91 327L314 120M160 349L382 141M227 370L450 162M295 390L520 182M361 408L589 204M83 251L475 372M141 198L532 317M197 146L586 260" fill="none" stroke="#35566d" strokeWidth="1.3" />
            {representationPoints.map(({ x, y, group }, index) => <circle key={index} cx={x} cy={y} r="5" fill={['#8cb9f7', '#75cbc3', '#bcafe8'][group]} />)}
            <g fill="none" stroke="#ffba9e" strokeWidth="3"><circle cx="185" cy="224" r="11" /><circle cx="324" cy="299" r="11" /><circle cx="571" cy="179" r="11" /></g>
            <circle cx="39" cy="476" r="5" fill="#8cb9f7" /><text x="61" y="485">已知识别</text>
            <circle cx="245" cy="476" r="9" fill="none" stroke="#ffba9e" strokeWidth="2.5" /><text x="270" y="485">未知拒识</text>
          </g>
        </g>
        <g className="opening-source-reprise">
          <text x="107" y="791">STFT 谱图</text>
          <path className="opening-flow" d="M366 855H434" markerEnd={`url(#${id}-arrow)`} />
          <text x="450" y="862">学习编码</text>
          <path className="opening-flow" d="M585 855H950Q1011 855 1058 790" markerEnd={`url(#${id}-arrow)`} />
        </g>
      </svg>
      <figcaption>{note}</figcaption>
    </figure>
    {focus === 4 && <ol className="opening-questions" aria-label="三项研究问题">
      <li><span>Content</span><strong>该表征什么？</strong></li>
      <li><span>Granularity</span><strong>以什么粒度表征？</strong></li>
      <li><span>Geometry</span><strong>怎样组织表征以支持拒识？</strong></li>
    </ol>}
  </section>;
}
