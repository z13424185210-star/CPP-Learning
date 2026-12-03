import { useState } from 'react';
import type { ChapterProps } from '../types';
import './OpenWorld.css';

type DecisionMode = 'closed' | 'open';
type SampleId = 'overlap' | 'far' | 'edge';

// Fixed drawing coordinates, not embeddings, measurements or model outputs.
function cluster(cx: number, cy: number, rx: number, ry: number, phase: number) {
  return Array.from({ length: 53 }, (_, index) => {
    const angle = index * 2.399963 + phase;
    const radius = Math.sqrt((index + 0.6) / 54);
    return {
      x: cx + Math.cos(angle) * rx * radius + Math.sin(index * 1.9) * 7,
      y: cy + Math.sin(angle) * ry * radius + Math.cos(index * 1.3) * 6,
      r: index % 7 === 0 ? 5.7 : 4.4,
    };
  });
}

const knownA = cluster(305, 252, 153, 99, 0.2);
const knownB = cluster(785, 284, 158, 109, 1.4);
const samples = {
  overlap: { x: 325, y: 218, identity: '未知 U₁', winner: 'A', description: '未知也可能落在已知簇内', shape: 'diamond' },
  far: { x: 1005, y: 108, identity: '未知 U₂', winner: 'B', description: '远处未知，仍会被闭集规则分配', shape: 'diamond' },
  edge: { x: 849, y: 399, identity: '已知 B', winner: 'B', description: '已知边缘样本也可能被误拒', shape: 'circle' },
} as const;

const focus = [
  '闭集选择：在给定的已知类别集合中作答。',
  '未知可能远离已知，也可能与已知表征重叠。',
  '有赢家，并不能确认样本属于已知类别。',
  '未知误接受与已知误拒绝，需要同时检验。',
  '闭集判别性是否充分？',
] as const;

export default function OpenWorld({ step, replayKey }: ChapterProps) {
  const [override, setOverride] = useState<DecisionMode | null>(null);
  const [selected, setSelected] = useState<SampleId>('overlap');
  const mode = override ?? (step >= 3 ? 'open' : 'closed');
  const sample = samples[selected];
  const isUnknown = sample.shape === 'diamond';
  const closedFocus = mode === 'closed';

  return (
    <section className="chapter chapter-openworld" data-step={step} data-replay-key={replayKey} data-mode={mode} aria-label="分类之后，还有一道问题">
      <div className="ow-heading">
        <h1>分类之后，还有一道问题</h1>
        <p>选择一个已知类，是否就意味着应该接受？</p>
      </div>

      <div className="ow-mode" role="group" aria-label="决策任务解释">
        <span>同一空间 · 切换问题</span>
        <button type="button" aria-pressed={closedFocus} onClick={() => setOverride('closed')}>闭集选择</button>
        <button type="button" aria-pressed={!closedFocus} onClick={() => setOverride('open')}>开集判断</button>
      </div>

      <svg className="ow-space" viewBox="0 0 1140 550" role="group" aria-labelledby="ow-space-title ow-space-desc">
        <title id="ow-space-title">已知与未知共存的概念分类空间</title>
        <desc id="ow-space-desc">蓝色和青色圆点表示已知类 A、B。菱形未知位于已知簇内、边界附近与远处。点选轮廓样本可解释闭集强制选择与开集接受拒识的差别。所有位置和分界均为原理示意，非实测输出。</desc>
        <defs>
          <pattern id="ow-grid" width="42" height="42" patternUnits="userSpaceOnUse">
            <path d="M42 0H0V42" fill="none" stroke="#dfe6ec" strokeWidth="1" />
          </pattern>
          <pattern id="ow-a-texture" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
            <path d="M0 0V7" stroke="#3e73ce" strokeOpacity=".15" strokeWidth="1.4" />
          </pattern>
          <pattern id="ow-b-texture" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(20)">
            <path d="M0 0V7" stroke="#168b8e" strokeOpacity=".17" strokeWidth="1.4" />
          </pattern>
          <marker id="ow-selection-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M1 1L9 5L1 9" fill="none" stroke="#b95a4c" strokeWidth="1.6" />
          </marker>
        </defs>

        <text x="20" y="28" className="ow-plot-meta">概念投影</text>
        <g className="ow-legend" transform="translate(195 21)">
          <circle r="6" fill="var(--blue)" /><text x="15" y="7">已知</text>
          <path d="M113-8L121 0L113 8L105 0Z" fill="var(--paper)" stroke="var(--unknown)" strokeWidth="2.5" /><text x="132" y="7">未知</text>
        </g>
        <text x="1115" y="28" textAnchor="end" className="ow-plot-hint">点选轮廓样本</text>
        <path d="M20 55H1115V470H20Z" fill="url(#ow-grid)" />
        <path d="M20 470H1115M20 470V55" fill="none" stroke="#b9c7d2" strokeWidth="1.7" />

        <g className="ow-cluster-a">
          <ellipse cx="305" cy="252" rx="205" ry="143" transform="rotate(-14 305 252)" fill="#eaf0fa" />
          <ellipse cx="305" cy="252" rx="205" ry="143" transform="rotate(-14 305 252)" fill="url(#ow-a-texture)" />
          {[1, 0.76, 0.51].map(scale => <ellipse key={scale} cx="305" cy="252" rx={205 * scale} ry={143 * scale} transform="rotate(-14 305 252)" fill="none" stroke="#3e73ce" strokeOpacity={0.17 + scale * 0.08} strokeWidth="1.5" />)}
          {knownA.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r={point.r} fill="var(--blue)" opacity={0.58 + (index % 4) * 0.1} />)}
          <text x="135" y="107" className="ow-class-name">Known A</text>
          <path d="M226 111L246 128" stroke="var(--blue)" strokeWidth="1.6" />
        </g>
        <g className="ow-cluster-b">
          <ellipse cx="785" cy="284" rx="214" ry="151" transform="rotate(13 785 284)" fill="#e5f1f0" />
          <ellipse cx="785" cy="284" rx="214" ry="151" transform="rotate(13 785 284)" fill="url(#ow-b-texture)" />
          {[1, 0.76, 0.51].map(scale => <ellipse key={scale} cx="785" cy="284" rx={214 * scale} ry={151 * scale} transform="rotate(13 785 284)" fill="none" stroke="#168b8e" strokeOpacity={0.17 + scale * 0.08} strokeWidth="1.5" />)}
          {knownB.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r={point.r} fill="var(--teal)" opacity={0.58 + (index % 4) * 0.1} />)}
          <text x="790" y="138" className="ow-class-name">Known B</text>
          <path d="M836 147L828 163" stroke="var(--teal)" strokeWidth="1.6" />
        </g>

        <path className={`ow-class-boundary${closedFocus ? ' is-emphasized' : ''}`} d="M587 57C560 138 609 201 581 280S600 410 571 469" />
        <text x="592" y="83" className="ow-boundary-label">分类分界</text>

        <g className={`ow-unknowns${step === 1 || step === 2 ? ' is-emphasized' : ''}`}>
          <path d="M578 352L589 363L578 374L567 363Z" fill="var(--paper)" stroke="var(--unknown)" strokeWidth="3" />
          <text x="598" y="392" className="ow-unknown-label">未知 U₃</text>
        </g>

        <g className={`ow-selection-arrow${closedFocus && step === 2 ? ' is-emphasized' : ''}`}>
          <path key={`${selected}-${replayKey}`} d={selected === 'overlap' ? 'M337 211Q397 170 452 183' : selected === 'far' ? 'M995 119Q967 160 940 204' : 'M842 389Q810 356 778 350'} markerEnd="url(#ow-selection-head)" />
          <text x={selected === 'overlap' ? 463 : selected === 'far' ? 918 : 735} y={selected === 'overlap' ? 191 : selected === 'far' ? 236 : 340} className="ow-winner">{sample.winner}</text>
        </g>

        {(Object.keys(samples) as SampleId[]).map(id => {
          const item = samples[id];
          const active = selected === id;
          return <g key={id} className={`ow-sample ow-sample-${id}${active ? ' is-selected' : ''}`} role="button" tabIndex={0} aria-label={`查看${item.identity}：${item.description}`} aria-pressed={active} onClick={() => setSelected(id)} onKeyDown={event => { if (event.key === 'Enter') setSelected(id); }}>
            <circle cx={item.x} cy={item.y} r="25" className="ow-sample-halo" />
            <circle cx={item.x} cy={item.y} r="31" fill="transparent" />
            {item.shape === 'diamond'
              ? <path d={`M${item.x} ${item.y - 11}l11 11-11 11-11-11Z`} className="ow-unknown-mark" />
              : <circle cx={item.x} cy={item.y} r="8" className="ow-known-mark" />}
            {id === 'overlap' && <><path d="M313 211L264 173H208" className="ow-callout-line" /><text x="190" y="162" className="ow-sample-label">重叠未知 U₁</text></>}
            {id === 'far' && <><path d="M1017 108H1060" className="ow-callout-line" /><text x="1040" y="151" textAnchor="middle" className="ow-sample-label">远处 U₂</text></>}
            {id === 'edge' && <><path d="M860 403L907 440H1028" className="ow-known-callout" /><text x="930" y="432" className="ow-sample-label">边缘已知 B</text></>}
          </g>;
        })}

        <g className="ow-sample-readout" aria-live="polite">
          <path d="M20 498H1115" stroke="#d6e0e7" strokeWidth="1.5" />
          <text x="20" y="533" className={isUnknown ? 'ow-readout-unknown' : 'ow-readout-known'}>{sample.identity}</text>
          <text x="170" y="533">{closedFocus ? `强制选择 → ${sample.winner} 类` : isUnknown ? '仍需判断是否接受 · 未知可能误接受' : '仍需判断是否接受 · 已知可能被误拒'}</text>
          {closedFocus && <text x="1115" y="533" textAnchor="end" className="ow-readout-detail">{step === 2 && isUnknown ? '可能误接受 · 原理示意' : '选择不等于身份确认'}</text>}
        </g>
      </svg>

      <aside className="ow-questions" aria-label="分类与拒识的两个问题">
        <div className={`ow-question ow-question-closed${closedFocus || step === 4 ? ' is-active' : ''}`}>
          <span className="ow-question-kicker">CLASS SELECTION</span>
          <h2>Which known class?</h2>
          <p>在已知集合内，选一个赢家</p>
          <div className="ow-choice"><span>{sample.identity}</span><span className="ow-inline-arrow" aria-hidden="true" /><strong>{sample.winner}</strong></div>
          <span className="ow-selection-warning">有赢家 ≠ 已知身份</span>
        </div>
        <div className={`ow-question ow-question-open${!closedFocus || step === 4 ? ' is-active' : ''}`}>
          <span className="ow-question-kicker">ACCEPTANCE DECISION</span>
          <h2>Known or Unknown?</h2>
          <p>还需要一道接受 / 拒识判断</p>
          <svg className="ow-decision" viewBox="0 0 520 100" role="img" aria-label="接受为已知型号，或拒识为未知；两种错误仍需权衡">
            <path d="M260 5V33M104 58V33H416V58" fill="none" stroke="currentColor" strokeWidth="2.3" />
            <path d="M99 51L104 59L109 51M411 51L416 59L421 51" fill="none" stroke="currentColor" strokeWidth="2.3" />
            <text x="104" y="94" textAnchor="middle" className="ow-accept">接受 · 型号 k</text>
            <text x="416" y="94" textAnchor="middle" className="ow-reject">拒识 · 未知</text>
          </svg>
          <span className="ow-decision-caveat">误接受 / 误拒绝仍需权衡</span>
        </div>
      </aside>

      <p className={`ow-focus${step === 4 ? ' ow-focus-question' : ''}`} key={`${step}-${replayKey}`} aria-live="polite">{focus[step]}</p>
      <p className="ow-footnote">空间点与分界为原理示意，非实测输出；切换只解释决策任务，不证明拒识性能。</p>
    </section>
  );
}
