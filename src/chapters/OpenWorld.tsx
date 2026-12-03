import { useId, useState } from 'react';
import type { ChapterProps } from '../types';
import './OpenWorld.css';

type Winner = 'A' | 'B';
type SampleId = 'overlap' | 'far' | 'edge';

// Fixed drawing coordinates for a qualitative example of two different decisions.
const domains = {
  A: { x: 307, y: 263, rx: 171, ry: 112, color: '#315fae' },
  B: { x: 765, y: 268, rx: 171, ry: 109, color: '#146f73' },
};

function cluster(winner: Winner, phase: number) {
  const { x, y, rx, ry } = domains[winner];
  return Array.from({ length: 37 }, (_, index) => {
    const angle = index * 2.399963 + phase;
    const radius = Math.sqrt((index + 0.5) / 37) * 0.81;
    return {
      x: x + Math.cos(angle) * rx * radius + 12 * Math.sin(angle * 1.7),
      y: y + Math.sin(angle) * ry * radius,
    };
  });
}

const knownA = cluster('A', 0.2);
const knownB = cluster('B', 1.4);
const sampleOrder = ['overlap', 'far', 'edge'] as const;
const samples = {
  overlap: {
    x: 360, y: 247, identity: '重叠未知 U₁', unknown: true, winner: 'A',
    detail: '落在已知 A 的点簇内。', labelX: 402, labelY: 180, align: 'start',
    leader: 'M369 237L394 191', route: 'M372 250Q430 270 470 218', head: 'M455 224L470 218L467 234', winnerX: 481, winnerY: 222,
  },
  far: {
    x: 1021, y: 136, identity: '远处未知 U₂', unknown: true, winner: 'B',
    detail: '位于 B 侧，远离已知点簇。', labelX: 1091, labelY: 188, align: 'end',
    leader: 'M1030 143L1046 165H1091', route: 'M1009 133Q957 128 918 211', head: 'M930 200L918 211L916 195', winnerX: 905, winnerY: 242,
  },
  edge: {
    x: 825, y: 414, identity: '边缘已知 B', unknown: false, winner: 'B',
    detail: '真实身份为 B，位于点簇边缘。', labelX: 912, labelY: 419, align: 'start',
    leader: 'M837 414H900', route: 'M820 400Q809 365 758 341', head: 'M775 341L758 341L768 354', winnerX: 730, winnerY: 346,
  },
} as const;

type Sample = (typeof samples)[SampleId];
type Selection = { id: SampleId; step: number; replayKey: number };

function openDecision(sample: Sample) {
  const domain = domains[sample.winner];
  const x = (sample.x - domain.x) / domain.rx;
  const y = (sample.y - domain.y) / domain.ry;
  const accepted = x * x + y * y <= 1;
  return {
    accepted,
    action: accepted ? `接受为 ${sample.winner}` : '拒识为未知',
    outcome: sample.unknown
      ? (accepted ? '误接受' : '正确拒识')
      : (accepted ? '正确接受' : '误拒绝'),
  };
}

const focus = [
  '已知类别先定义了模型能够选择的答案。',
  '未知既可能远离已知，也可能与已知表征重叠。',
  '闭集规则给每个样本一个赢家。把赢家直接当成身份，就可能误接。',
  '接受域增加了第二道判断，误接受与误拒绝仍然可能发生。',
  '闭集判别性是否充分？',
] as const;

export default function OpenWorld({ step, replayKey }: ChapterProps) {
  const id = `ow-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const [selection, setSelection] = useState<Selection | null>(null);
  // A sample choice belongs to one visit to a step. Navigation and replay share the same defaults as direct entry.
  const currentSelection = selection?.step === step && selection.replayKey === replayKey ? selection : null;
  if (selection && !currentSelection) setSelection(null);

  const selected = currentSelection?.id ?? (step === 0 ? 'edge' : 'overlap');
  const sample = samples[selected];
  const decision = openDecision(sample);
  const visibleSamples = step === 0 ? sampleOrder.slice(2) : sampleOrder;
  const showRegions = step >= 2;
  const showAcceptance = step >= 3;
  const showOutcomes = step === 4;

  return (
    <section className="chapter chapter-openworld" data-step={step} data-replay-key={replayKey} aria-label="分类之后，还有一道问题">
      <header className="ow-heading">
        <h1>分类之后，还有一道问题</h1>
        <p>从已知类别里选出赢家后，是否应该接受它？</p>
      </header>

      <div className="ow-plot">
        <svg className="ow-space" viewBox="0 0 1120 550" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
          <title id={`${id}-title`}>固定样本空间中的闭集选择与开集判断</title>
          <desc id={`${id}-desc`}>已知 A 为实心圆，已知 B 为实心方块，未知为轮廓菱形。分类分界划分赢家，接受域限定哪些赢家被接受。全部位置和区域均为原理示意。</desc>
          <defs>
            <pattern id={`${id}-grid`} width="42" height="42" patternUnits="userSpaceOnUse">
              <path d="M42 0H0V42" fill="none" stroke="#dce5eb" />
            </pattern>
            <clipPath id={`${id}-reveal`}>
              <rect x="18" y="60" width="1084" height="414" className={step === 2 ? 'ow-region-wipe' : undefined} />
            </clipPath>
          </defs>
          <text x="18" y="31" className="ow-meta">概念投影 · 原理示意 / 非实测</text>
          <g transform="translate(482 23)" className="ow-legend">
            <circle r="6" fill={domains.A.color} /><text x="15" y="7">已知 A</text>
            <rect x="108" y="-6" width="12" height="12" fill={domains.B.color} /><text x="130" y="7">已知 B</text>
            {step >= 1 && <><path d="M232-8l8 8-8 8-8-8Z" className="ow-unknown-mark" /><text x="249" y="7">未知</text></>}
          </g>
          <text x="1102" y="31" textAnchor="end" className="ow-meta">点选带标注的样本</text>
          <rect x="18" y="60" width="1084" height="414" fill={`url(#${id}-grid)`} stroke="#bdcbd5" />

          {showRegions && <g clipPath={`url(#${id}-reveal)`}>
            <path d="M18 60H544C520 148 565 243 542 327Q523 403 548 474H18Z" fill="#315fae" fillOpacity=".07" />
            <path d="M544 60H1102V474H548Q523 403 542 327C565 243 520 148 544 60Z" fill="#146f73" fillOpacity=".07" />
          </g>}
          {showAcceptance && <g>
            {(['A', 'B'] as const).map(winner => {
              const domain = domains[winner];
              return <ellipse key={winner} cx={domain.x} cy={domain.y} rx={domain.rx} ry={domain.ry} stroke={domain.color} fill={domain.color}
                className={`ow-domain${step === 3 ? ' ow-domain-enter' : ''}`} />;
            })}
            <text x="140" y="394" className="ow-domain-label">A 接受域</text>
            <text x="635" y="395" className="ow-domain-label">B 接受域</text>
          </g>}
          <g key={replayKey} className={step === 0 ? 'ow-clouds-enter' : undefined}>
            <g className="ow-cloud ow-cloud-a" fill={domains.A.color}>
              {knownA.map((point, index) => <circle key={index} cx={point.x} cy={point.y} r="5.2" />)}
            </g>
            <g className="ow-cloud ow-cloud-b" fill={domains.B.color}>
              {knownB.map((point, index) => <rect key={index} x={point.x - 4.6} y={point.y - 4.6} width="9.2" height="9.2" />)}
            </g>
          </g>
          <text x="176" y="141" className="ow-class-label ow-a-label">已知 A</text>
          <text x="674" y="144" className="ow-class-label ow-b-label">已知 B</text>

          {showRegions && <g>
            <path d="M544 60C520 148 565 243 542 327Q523 403 548 474" pathLength="1" className={`ow-boundary${step === 2 ? ' ow-draw' : ''}`} />
            <text x="559" y="94" className="ow-boundary-label">分类分界</text>
            <text x="35" y="94" className="ow-region-label">A 赢家区</text>
            <text x="1087" y="94" textAnchor="end" className="ow-region-label">B 赢家区</text>
          </g>}
          {step === 2 && <g key={selected} className="ow-route">
            <path d={sample.route} pathLength="1" className="ow-draw" />
            <g className="ow-route-end"><path d={sample.head} /><text x={sample.winnerX} y={sample.winnerY}>{sample.winner}</text></g>
          </g>}

          {visibleSamples.map(sampleId => {
            const item = samples[sampleId];
            const outcome = openDecision(item);
            return <g key={sampleId} className={step === 1 && item.unknown ? 'ow-unknown-enter' : undefined}>
              {sampleId === selected && <circle cx={item.x} cy={item.y} r="21" className="ow-selected-ring" />}
              {item.unknown
                ? <path d={`M${item.x} ${item.y - 11}l11 11-11 11-11-11Z`} className="ow-unknown-mark" />
                : <rect x={item.x - 8} y={item.y - 8} width="16" height="16" className="ow-known-mark" />}
              <path d={item.leader} pathLength="1" className={`ow-leader${showOutcomes ? ' ow-draw' : ''}`} />
              <text x={item.labelX} y={item.labelY} textAnchor={item.align} className="ow-sample-label">{item.identity}</text>
              {showOutcomes && <text x={item.labelX} y={item.labelY + 27} textAnchor={item.align} className="ow-outcome-label">{outcome.outcome}</text>}
            </g>;
          })}
          <path d="M18 496H1102" className="ow-plot-rule" />
          <text x="18" y="532" className="ow-plot-caption">
            {showAcceptance ? '示意规则：赢家区内再用该类接受域区分接受与拒识。' : showRegions ? '分界两侧始终有赢家，连线追踪所选样本得到的标签。' : '样本进入后保持固定坐标。'}
          </text>
        </svg>
        {visibleSamples.map(sampleId => {
          const item = samples[sampleId];
          return <button key={sampleId} type="button" className="ow-sample-button"
            style={{ left: item.x, top: item.y }} aria-label={`查看${item.identity}`} aria-pressed={selected === sampleId}
            onClick={() => setSelection({ id: sampleId, step, replayKey })}
            onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') event.stopPropagation(); }} />;
        })}
      </div>

      <aside className="ow-panel" aria-live="polite" aria-atomic="true">
        {step === 0 && <><h2>先建立已知空间</h2><p>已知集合给出两个候选型号。</p><div className="ow-candidates"><b>A</b><b>B</b></div></>}
        {step === 1 && <><h2>未知进入同一空间</h2><p>U₁ 与已知 A 的点簇重叠，U₂ 出现在较远处。</p></>}
        {step === 2 && <><h2>闭集必须选一个赢家</h2><p>模型把空间划给已知候选，每个位置都有一个已知类标签。</p></>}
        {showAcceptance && <><h2>{showOutcomes ? '两类错误可以同时出现' : '有赢家之后，再判断是否接受'}</h2><p>落在赢家的示意接受域内就接受，落在域外就拒识。</p></>}
        {!showOutcomes && <div className="ow-readout">
          <h3>{sample.identity}</h3>
          {step < 2 ? <p>{sample.detail}</p> : <>
            <p className="ow-result">赢家 {sample.winner}{showAcceptance ? ` → ${decision.action}` : ''}</p>
            <p>{showAcceptance ? decision.outcome : sample.unknown ? '若直接接受该标签，就会误接受。' : '赢家与该样本的真实标签一致。'}</p>
          </>}
        </div>}
        {showOutcomes && <>
          <ul className="ow-outcome-list" aria-label="三个示意样本的结果">
            {sampleOrder.map(sampleId => {
              const item = samples[sampleId];
              const result = openDecision(item);
              return <li key={sampleId} data-selected={sampleId === selected}>
                <span>{item.identity}</span><strong>{result.outcome}</strong>
              </li>;
            })}
          </ul>
          <p className="ow-result">所选样本 · 赢家 {sample.winner} → {decision.action}</p>
        </>}
      </aside>

      <p className="ow-focus">{focus[step] ?? focus[0]}</p>
    </section>
  );
}
