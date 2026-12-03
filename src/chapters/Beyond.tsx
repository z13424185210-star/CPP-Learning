import type { ChapterProps } from '../types';
import './Beyond.css';

// Each miniature is an artificial explanatory drawing, never an experiment.
const spectrumPalette = ['#e3eaf0', '#c8d9e7', '#9bb9d3', '#668eaf', '#3e6d99', '#2c536f'];
const spectrumCells = Array.from({ length: 28 * 14 }, (_, index) => {
  const x = index % 28;
  const y = Math.floor(index / 28);
  const band = (x < 11 && Math.abs(y - 4) < 2) || (x > 14 && Math.abs(y - 9) < 2);
  const value = band ? 3 + ((x + y) % 3) : Math.floor((Math.sin(x * 17 + y * 31) + 1) * 1.5);
  return { x: x * 5.5, y: y * 6, color: spectrumPalette[value] };
});
const focus = [
  '已有工作构成基础，继续追问表征的开集适用性。',
  '学习目标，如何塑造表征？',
  'Content：潜在结构预测能否提供额外信息？',
  'Granularity：品牌熟悉，型号仍可能未知。',
  'Geometry：怎样组织信息，支持接受与拒识？',
] as const;

function FoundationSpace() {
  return <g className="by-foundation-space" transform="translate(23 150)">
    <path d="M0 185H325M0 185V0" fill="none" stroke="#b4c1cd" strokeWidth="1.5" />
    <ellipse cx="97" cy="85" rx="78" ry="56" transform="rotate(-20 97 85)" fill="#e7eef9" />
    <ellipse cx="244" cy="118" rx="73" ry="52" transform="rotate(18 244 118)" fill="#e3f0ef" />
    {[1, 0.7].map(scale => <g key={scale} fill="none" strokeWidth="1.3">
      <ellipse cx="97" cy="85" rx={78 * scale} ry={56 * scale} transform="rotate(-20 97 85)" stroke="#aac1e6" />
      <ellipse cx="244" cy="118" rx={73 * scale} ry={52 * scale} transform="rotate(18 244 118)" stroke="#a5cece" />
    </g>)}
    {Array.from({ length: 32 }, (_, index) => {
      const angle = index * 2.4;
      const radius = Math.sqrt((index + 1) / 34);
      return <g key={index}>
        <circle cx={97 + Math.cos(angle) * 62 * radius} cy={85 + Math.sin(angle) * 39 * radius} r="3.8" fill="var(--blue)" />
        <circle cx={244 + Math.cos(angle + 1) * 59 * radius} cy={118 + Math.sin(angle + 1) * 35 * radius} r="3.8" fill="var(--teal)" />
      </g>;
    })}
    <path d="M173 2Q155 69 176 111T169 183" fill="none" stroke="#8398a9" strokeDasharray="6 6" strokeWidth="2" />
    <text x="45" y="18">A</text><text x="284" y="65">B</text>
  </g>;
}

function ContentDrawing() {
  return <g transform="translate(1445 40)" className="by-content-drawing">
    <g>{spectrumCells.map((cell, index) => <rect key={index} x={cell.x} y={cell.y} width="5.1" height="5.7" fill={cell.color} />)}</g>
    <rect width="154" height="84" fill="none" stroke="#8ca4b8" strokeWidth="1.3" />
    <rect x="39" y="13" width="44" height="42" fill="#edf1f5" stroke="#718697" strokeWidth="1.3" />
    <rect x="39" y="13" width="44" height="42" fill="url(#by-mask-hatch)" />
    <path d="M170 41H200" className="by-glyph-arrow" markerEnd="url(#by-arrow)" />
    {[0, 1, 2].map(index => <g key={index} transform={`translate(214 ${7 + index * 27})`}>
      <rect width="42" height="19" fill={['#d9e6f9', '#b4cbed', '#8cabda'][index]} stroke="#3e73ce" strokeWidth="1.2" />
      <path d="M10 3V16M21 3V16M32 3V16" stroke="#3e73ce" strokeOpacity=".25" />
    </g>)}
    <text x="2" y="119" className="by-glyph-label">遮盖谱图</text>
    <text x="195" y="119" className="by-glyph-label">潜在结构</text>
  </g>;
}

function HierarchyDrawing() {
  return <g transform="translate(1455 224)" className="by-hierarchy-drawing">
    <path d="M122 26V50M30 77V50H218V77M122 50V77" fill="none" stroke="var(--teal)" strokeWidth="2" />
    <text x="122" y="14" textAnchor="middle" className="by-glyph-label">Brand A</text>
    <circle cx="30" cy="84" r="5" fill="var(--teal)" /><circle cx="122" cy="84" r="5" fill="var(--teal)" />
    <path d="M218 75L227 84L218 93L209 84Z" fill="var(--paper)" stroke="var(--unknown)" strokeWidth="2.5" />
    <text x="30" y="121" textAnchor="middle" className="by-glyph-label">A1</text>
    <text x="122" y="121" textAnchor="middle" className="by-glyph-label">A2</text>
    <text x="218" y="121" textAnchor="middle" className="by-glyph-label by-novel">A3?</text>
  </g>;
}

function GeometryDrawing() {
  return <g transform="translate(1450 405)" className="by-geometry-drawing">
    <path d="M3 90Q26 7 90 20T164 39Q235 10 264 83L262 103H3Z" fill="url(#by-outside-hatch)" />
    <ellipse cx="63" cy="65" rx="46" ry="30" fill="#e7eef9" stroke="#a8bee1" strokeWidth="1.4" />
    <ellipse cx="216" cy="73" rx="41" ry="27" fill="#e5f1ef" stroke="#a4cdcc" strokeWidth="1.4" />
    {Array.from({ length: 15 }, (_, index) => <g key={index}>
      <circle cx={63 + Math.sin(index * 2.4) * (12 + index * 1.7)} cy={65 + Math.cos(index * 2.4) * (7 + index)} r="3.4" fill="var(--blue)" />
      <circle cx={216 + Math.sin(index * 2.4 + 1) * (9 + index * 1.5)} cy={73 + Math.cos(index * 2.4 + 1) * (6 + index * .8)} r="3.4" fill="var(--teal)" />
    </g>)}
    <path d="M137 29L148 49H126Z" fill="var(--gold)" />
    <text x="153" y="43" className="by-glyph-label">rₖ</text>
    <path d="M77 56L86 65L77 74L68 65Z" fill="var(--paper)" stroke="var(--unknown)" strokeWidth="2.5" />
    <text x="134" y="128" textAnchor="middle" className="by-glyph-label">类别外关系</text>
  </g>;
}

export default function Beyond({ step, replayKey }: ChapterProps) {
  return (
    <section className="chapter chapter-beyond" data-step={step} data-replay-key={replayKey} aria-label="从判别能力，走向表征塑造">
      <div className="by-heading">
        <h1>从判别能力，走向表征塑造</h1>
        <p>Beyond Discriminability</p>
      </div>
      <p className="by-focus" aria-live="polite" key={`${step}-${replayKey}`}>{focus[step]}</p>

      <svg className="by-map" viewBox="0 0 1760 580" role="img" aria-labelledby="by-map-title by-map-desc">
        <title id="by-map-title">从特征提取到面向开集的表征塑造</title>
        <desc id="by-map-desc">已有研究在特征提取、判别监督与未知拒识上提供基础。研究焦点连续转向表征塑造，从内容、语义粒度与空间几何三个维度递进发问，并汇入面向开集的表征塑造。图形均为原理示意，可能收益待实验检验。</desc>
        <defs>
          <marker id="by-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M1 1L9 5L1 9" fill="none" stroke="currentColor" strokeWidth="1.6" />
          </marker>
          <pattern id="by-mask-hatch" width="7" height="7" patternUnits="userSpaceOnUse">
            <path d="M-2 7L7-2M5 9L9 5" stroke="#9eafbd" strokeWidth="1" />
          </pattern>
          <pattern id="by-outside-hatch" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M0 10L10 0" stroke="#b47b36" strokeOpacity=".19" strokeWidth="1" />
          </pattern>
        </defs>

        <g className={`by-foundation${step === 0 ? ' is-active' : ''}`}>
          <text x="23" y="67" className="by-eyebrow">已有研究基础</text>
          <text x="23" y="117" className="by-feature-title">Feature Extraction</text>
          <FoundationSpace />
          <text x="23" y="378" className="by-discriminability">Discriminability</text>
          <path d="M35 430H378" className="by-foundation-line" />
          {[35, 202, 378].map(x => <circle key={x} cx={x} cy="430" r="5" className="by-foundation-node" />)}
          <text x="23" y="470" className="by-foundation-label">特征提取</text>
          <text x="160" y="470" className="by-foundation-label">判别监督</text>
          <text x="310" y="470" className="by-foundation-label">未知拒识</text>
        </g>

        <g className={`by-transition${step === 1 ? ' is-active' : ''}`}>
          <path d="M375 249H491" className="by-transition-base" markerEnd="url(#by-arrow)" />
          <path key={replayKey} d="M375 249H491" className="by-transition-trace" />
          <text x="520" y="145" className="by-eyebrow">研究重心</text>
          <text x="520" y="217" className="by-representation">Representation</text>
          <text x="517" y="278" className="by-shaping">Shaping</text>
          <path d="M520 301H879" className="by-pivot-rule" />
          <text x="520" y="344" className="by-pivot-question">学习目标如何塑造表征？</text>
        </g>

        <g className={`by-axis by-axis-content${step === 2 ? ' is-active' : ''}`}>
          <path d="M901 249C957 249 947 90 1021 90" className="by-axis-line" markerEnd="url(#by-arrow)" />
          <text x="1052" y="78" className="by-axis-title">Content</text>
          <text x="1052" y="119" className="by-axis-question">What to represent?</text>
          <text x="1052" y="158" className="by-axis-chinese">还应学习什么信息？</text>
          <ContentDrawing />
          <path d="M1715 90H1735" className="by-return-line" />
        </g>
        <g className={`by-axis by-axis-granularity${step === 3 ? ' is-active' : ''}`}>
          <path d="M901 249C951 249 963 270 1021 270" className="by-axis-line" markerEnd="url(#by-arrow)" />
          <text x="1052" y="258" className="by-axis-title">Granularity</text>
          <text x="1052" y="299" className="by-axis-question">At what granularity?</text>
          <text x="1052" y="338" className="by-axis-chinese">在哪个粒度上定义新颖？</text>
          <HierarchyDrawing />
          <path d="M1715 270H1735" className="by-return-line" />
        </g>
        <g className={`by-axis by-axis-geometry${step === 4 ? ' is-active' : ''}`}>
          <path d="M901 249C957 249 947 450 1021 450" className="by-axis-line" markerEnd="url(#by-arrow)" />
          <text x="1052" y="438" className="by-axis-title">Geometry</text>
          <text x="1052" y="479" className="by-axis-question">How to organize?</text>
          <text x="1052" y="518" className="by-axis-chinese">如何支持接受与拒识？</text>
          <GeometryDrawing />
          <path d="M1715 450H1735" className="by-return-line" />
        </g>

        <g className={`by-convergence${step === 4 ? ' is-active' : ''}`}>
          <path d="M1735 90V552H1252" className="by-convergence-line" markerEnd="url(#by-arrow)" />
          <text x="520" y="563">Open-Set-Oriented Representation Shaping</text>
        </g>
      </svg>

      <p className="by-footnote">概念框架与人工图形为原理示意，非实测输出；格数不代表模型维度，三条问题及潜在收益均待检验。</p>
    </section>
  );
}
