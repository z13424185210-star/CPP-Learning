import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import type { ChapterProps } from '../types';
import { Formula } from '../components/Science';
import './Evolution.css';

type Entry = -1 | 0 | 1;
type GridKind = 'target' | 'prediction' | 'signed' | 'square' | 'response';

// A symbolic teaching example: the two rows of candidates share the target b at every cell.
// Each residual pattern contains two entries with square a² and two with square zero.
const examples = [
  { id: 1, subscript: '₁', pattern: [1, -1, 0, 0] },
  { id: 2, subscript: '₂', pattern: [0, 0, -1, 1] },
] as const;
const target = [0, 0, 0, 0] as const;
const cells: Record<GridKind, { labels: readonly string[]; fills: readonly string[] }> = {
  target: { labels: ['b', 'b', 'b'], fills: ['#e4edf5', '#e4edf5', '#e4edf5'] },
  prediction: { labels: ['b−a', 'b', 'b+a'], fills: ['#dce8f4', '#ecf1f5', '#f3e2d9'] },
  signed: { labels: ['−a', '0', '+a'], fills: ['#c0d7ed', '#f2f5f8', '#ebc6bb'] },
  square: { labels: ['a²', '0', 'a²'], fills: ['#dbe6ee', '#f2f5f8', '#dbe6ee'] },
  response: { labels: ['>½', '=½', '<½'], fills: ['#d0b9e5', '#eadff4', '#f6f0fa'] },
};

function Matrix({ x, y, pattern, kind, size = 57, className }: {
  x: number; y: number; pattern: readonly Entry[]; kind: GridKind; size?: number; className?: string;
}) {
  const { fills, labels } = cells[kind];
  return <g transform={`translate(${x} ${y})`}>
    <g className={className}>
      {pattern.map((value, index) => <g key={index} transform={`translate(${(index % 2) * size} ${Math.floor(index / 2) * size})`}>
        <rect className="ev-cell" width={size - 5} height={size - 5} rx="4" fill={fills[value + 1]} />
        <text className="ev-cell-label" x={(size - 5) / 2} y={(size - 5) / 2} dominantBaseline="central" textAnchor="middle">{labels[value + 1]}</text>
      </g>)}
    </g>
  </g>;
}

function Flow({ d, arrow, className = '' }: { d: string; arrow: string; className?: string }) {
  return <path className={`ev-flow ${className}`} d={d} pathLength="1" markerEnd={`url(#${arrow})`} />;
}

function ArrowDefinition({ id }: { id: string }) {
  return <defs><marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto">
    <path d="M0 0L10 5 0 10Z" fill="#596d80" />
  </marker></defs>;
}

function Alignment({ arrow }: { arrow: string }) {
  return <svg className="ev-work-svg" viewBox="0 0 1760 394" role="img" aria-label="教学示意。同一目标矩阵每格为 b。按位置与通道对齐后，候选一的预测减目标得第一行正负交替，候选二得第二行负正交替。">
    <ArrowDefinition id={arrow} />
    <text className="ev-column-label" x="174" y="29">候选潜在预测</text>
    <text className="ev-column-label" x="638" y="134" textAnchor="middle">共同目标 Z<tspan baselineShift="sub" fontSize="18">T</tspan></text>
    <text className="ev-column-label" x="1063" y="29">有符号残差</text>
    <Matrix x={580} y={153} pattern={target} kind="target" size={60} />
    <path className="ev-branch" d="M702 211H771" />
    <Flow d="M771 211V150H866V140" arrow={arrow} />
    <Flow d="M771 211V269H866V280" arrow={arrow} />
    <text className="ev-secondary" x="866" y="219" textAnchor="middle">预测减目标</text>
    {examples.map((example, row) => {
      const y = row === 0 ? 112 : 307;
      return <g key={example.id}>
        <text className="ev-column-label" x="43" y={y + 8}>候选 {example.id}</text>
        <Matrix x={174} y={y - 57} pattern={example.pattern} kind="prediction" size={60} />
        <Flow d={`M306 ${y}H833`} arrow={arrow} />
        <circle cx="866" cy={y} r="27" className="ev-calc-node" />
        <text className="ev-math-label" x="866" y={y + 11} textAnchor="middle">−</text>
        <Flow d={`M901 ${y}H1042`} arrow={arrow} className="ev-draw" />
        <Matrix x={1063} y={y - 54} pattern={example.pattern} kind="signed" className="ev-extract" />
        <text className="ev-math-label" x="1212" y={y + 10}>Δ{example.subscript}</text>
      </g>;
    })}
    <path className="ev-divide" d="M1332 48V348" />
    <text className="ev-column-label" x="1380" y="112">行 ↓ 目标位置</text>
    <text className="ev-column-label" x="1380" y="160">列 → 潜在通道</text>
    <text className="ev-secondary" x="1380" y="251">a &gt; 0</text>
    <text className="ev-secondary" x="1380" y="297">b 为任意示意基准</text>
  </svg>;
}

function Scalar({ arrow }: { arrow: string }) {
  return <svg className="ev-work-svg" viewBox="0 0 1760 394" role="img" aria-label="数学示例。两种符号和位置格局各有两个平方为 a² 的元素，四格取均值均为 a² 除以二。">
    <ArrowDefinition id={arrow} />
    <text className="ev-column-label" x="143" y="36">原始差异</text>
    <text className="ev-column-label" x="490" y="36">逐格平方</text>
    <text className="ev-column-label" x="919" y="36" textAnchor="middle">四个教学格取均值</text>
    <text className="ev-column-label" x="1307" y="36" textAnchor="middle">每候选一个标量</text>
    {examples.map((example, row) => {
      const y = 119 + row * 164;
      return <g key={example.id}>
        <text className="ev-math-label" x="42" y={y + 10}>Δ{example.subscript}</text>
        <Matrix x={141} y={y - 55} pattern={example.pattern} kind="signed" />
        <Flow d={`M266 ${y}H455`} arrow={arrow} className="ev-draw" />
        <Matrix x={486} y={y - 55} pattern={example.pattern} kind="square" className="ev-square" />
        <path className="ev-funnel" d={`M734 ${y - 48}L982 ${y - 21}V${y + 21}L734 ${y + 48}Z`} />
        <Flow d={`M611 ${y}H720`} arrow={arrow} />
        {example.pattern.map((value, position) => {
          const originX = 512 + position % 2 * 57;
          const originY = y - 29 + Math.floor(position / 2) * 57;
          const motion = { '--ev-x': `${originX - 963}px`, '--ev-y': `${originY - y}px`, '--ev-delay': `${182 + position * 24}ms` } as CSSProperties;
          return <g key={position} transform={`translate(963 ${y})`}>
            <rect className="ev-mean-packet" x="-13" y="-13" width="26" height="26" rx="3" fill={cells.square.fills[value + 1]} style={motion} />
          </g>;
        })}
        <Flow d={`M990 ${y}H1135`} arrow={arrow} />
        <g transform={`translate(1160 ${y - 32})`}>
          <g className="ev-scalar-output">
            <rect width="290" height="64" rx="5" className="ev-result" />
            <text className="ev-math-label" x="145" y="43" textAnchor="middle">e{example.subscript} = a²/2</text>
          </g>
        </g>
      </g>;
    })}
    <path className="ev-branch" d="M1474 119H1504V283H1474" />
    <text className="ev-column-label" x="1524" y="208">同一个值</text>
    <text className="ev-secondary" x="141" y="381">原矩阵的符号和位置格局不同，标量摘要无法区分这对示例。</text>
  </svg>;
}

function History({ arrow }: { arrow: string }) {
  return <svg className="ev-work-svg ev-history-svg" viewBox="0 0 1760 394" role="img" aria-label="历史方案原理示意。平方聚合后生成指数权重，候选相关权重与细特征做乘法调制。">
    <ArrowDefinition id={arrow} />
    <text className="ev-column-label" x="90" y="68">候选的 Δ<tspan baselineShift="sub" fontSize="18">k</tspan></text>
    <Matrix x={97} y={92} pattern={examples[0].pattern} kind="signed" />
    <Flow d="M226 146H329" arrow={arrow} />
    <rect className="ev-history-node" x="352" y="110" width="212" height="72" rx="6" />
    <text className="ev-column-label" x="458" y="155" textAnchor="middle">平方聚合</text>
    <Flow d="M573 146H635" arrow={arrow} className="ev-draw" />
    <g transform="translate(649 110)">
      <g className="ev-history-weight">
        <rect className="ev-history-node" width="232" height="72" rx="6" />
        <text className="ev-column-label" x="116" y="45" textAnchor="middle">指数权重 w<tspan baselineShift="sub" fontSize="18">k</tspan></text>
      </g>
    </g>
    <Flow d="M890 146H1085" arrow={arrow} className="ev-history-feed" />
    <rect className="ev-feature-node" x="650" y="263" width="231" height="64" rx="6" />
    <text className="ev-column-label" x="765" y="303" textAnchor="middle">细特征 z<tspan baselineShift="sub" fontSize="18">f</tspan></text>
    <Flow d="M890 295H1124V189" arrow={arrow} className="ev-history-feed" />
    <circle cx="1124" cy="146" r="35" className="ev-history-node" />
    <text className="ev-math-label" x="1124" y="157" textAnchor="middle">⊙</text>
    <Flow d="M1168 146H1254" arrow={arrow} className="ev-history-feed" />
    <g transform="translate(1270 106)">
      <g className="ev-history-output">
        <rect className="ev-history-node" width="399" height="80" rx="6" />
        <text className="ev-column-label" x="199" y="50" textAnchor="middle">调制后的候选特征</text>
      </g>
    </g>
    <text className="ev-secondary" x="1270" y="237">融合发生在乘法调制处</text>
  </svg>;
}

function FinalRoute({ arrow }: { arrow: string }) {
  return <svg className="ev-final-svg" viewBox="0 0 1760 282" role="img" aria-label="最终路径。每个候选的有符号残差逐元素变换，按固定顺序展平，分别通过同一个共享投影，得到各自的向量。">
    <ArrowDefinition id={arrow} />
    <text className="ev-column-label" x="111" y="28">Δ<tspan baselineShift="sub" fontSize="18">k</tspan> 矩阵</text>
    <text className="ev-column-label" x="340" y="28">q<tspan baselineShift="sub" fontSize="18">k</tspan> 逐格响应</text>
    <text className="ev-column-label" x="580" y="28">Flatten · 保序展开</text>
    <text className="ev-column-label" x="1082" y="28" textAnchor="middle">全候选共享投影</text>
    <text className="ev-column-label" x="1390" y="28">各候选的投影向量</text>
    <rect className="ev-projector" x="944" y="44" width="279" height="204" rx="9" />
    {examples.map((example, row) => {
      const y = 96 + row * 105;
      return <g key={example.id}>
        <text className="ev-secondary" x="5" y={y + 8}>候选 {example.id}</text>
        <Matrix x={111} y={y - 46} pattern={example.pattern} kind="signed" size={48} />
        <Flow d={`M217 ${y}H325`} arrow={arrow} className="ev-draw" />
        <Matrix x={340} y={y - 46} pattern={example.pattern} kind="response" size={48} className="ev-response" />
        <Flow d={`M447 ${y}H555`} arrow={arrow} />
        {example.pattern.map((value, position) => {
          const x = 607 + position * 65;
          const originX = 361.5 + position % 2 * 48;
          const originY = y - 24.5 + Math.floor(position / 2) * 48;
          const motion = { '--ev-x': `${originX - x}px`, '--ev-y': `${originY - y}px`, '--ev-delay': `${147 + position * 25}ms` } as CSSProperties;
          return <g key={position} transform={`translate(${x} ${y})`}>
            <g className="ev-flatten-cell" style={motion}>
              <rect className="ev-cell" x="-27" y="-22" width="54" height="44" rx="4" fill={cells.response.fills[value + 1]} />
              <text className="ev-cell-label" y="1" dominantBaseline="central" textAnchor="middle">{cells.response.labels[value + 1]}</text>
            </g>
          </g>;
        })}
        <Flow d={`M846 ${y}H934`} arrow={arrow} />
        <path className="ev-projector-track" d={`M960 ${y}H1207`} />
        <path className="ev-projector-travel" d={`M960 ${y}H1207`} pathLength="1" />
        <Flow d={`M1233 ${y}H1380`} arrow={arrow} />
        <g transform={`translate(1394 ${y - 26})`}>
          <g className="ev-projected">
            <rect className="ev-result" width="168" height="52" rx="6" />
            <text className="ev-math-label" x="84" y="37" textAnchor="middle">q′{example.subscript}</text>
          </g>
        </g>
      </g>;
    })}
    <text className="ev-math-label" x="1024" y="158" textAnchor="middle">G<tspan baselineShift="sub" fontSize="23">η</tspan></text>
    <text className="ev-secondary" x="1124" y="154" textAnchor="middle">同一组参数</text>
    <text className="ev-secondary" x="1394" y="276">其余候选至 K 同样处理</text>
  </svg>;
}

function Joint() {
  return <div className="ev-joint" aria-label="细判别特征与所有已知候选投影按固定顺序拼接，再经联合映射得到联合特征。">
    <div className="ev-concatenation">
      <p>细特征与全部已知候选投影按固定顺序入槽</p>
      <div className="ev-slots" aria-hidden="true">
        <span>z<sub>f</sub></span><span>q′<sub>1</sub></span><span>q′<sub>2</sub></span><span>…</span><span>q′<sub>K</sub></span>
      </div>
      <Formula tex="h=[z_f;q'_1;\ldots;q'_K]" />
    </div>
    <svg className="ev-joint-arrow" viewBox="0 0 80 28" aria-hidden="true"><path d="M1 14H76m-10-10 10 10-10 10" pathLength="1" /></svg>
    <div className="ev-joint-mapping"><Formula tex="F_\omega" /><span>联合映射</span></div>
    <svg className="ev-joint-arrow" viewBox="0 0 80 28" aria-hidden="true"><path d="M1 14H76m-10-10 10 10-10 10" pathLength="1" /></svg>
    <div className="ev-joint-output"><Formula tex="\tilde h=F_\omega(h)" /><span>联合特征送入互反几何</span></div>
  </div>;
}

const moments = [
  '同一目标与各候选预测按位置和通道对齐',
  '标量摘要可以合并不同的差异结构',
  '历史方案 · 候选相关调制',
  '最终模型 · 逐元素变换与共享投影',
  '最终模型 · 全类别拼接与联合映射',
] as const;

export default function Evolution({ step, replayKey }: ChapterProps) {
  const index = moments[step] ? step : 0;
  const [entry] = useState(() => ({ index, replayKey }));
  const animate = index === 0 || index !== entry.index || replayKey !== entry.replayKey;
  const uid = `evolution-${useId().replace(/:/g, '')}`;
  const arrow = `${uid}-arrow`;

  return <section className="chapter chapter-evolution" data-step={index} data-replay={replayKey} data-motion={animate} aria-labelledby={`${uid}-title`}>
    <header className="ev-heading">
      <p>EVOLUTION OF IDEAS</p>
      <h1 id={`${uid}-title`}>预测差异，应该怎样使用？</h1>
      <div className="ev-deck">从标量压缩、历史调制，到全类别联合表征。</div>
    </header>
    <p className="ev-schematic">原理示意 · 非实测 · 格数仅供教学</p>

    <div className="ev-main" key={replayKey}>
      <div className="ev-working-title">
        <h2 aria-live="polite">{moments[index]}</h2>
        <div className="ev-working-formula">
          {index === 0 && <Formula tex="\Delta_k=\hat Z_T^{(k)}-Z_T" />}
          {index === 1 && <Formula tex="e_k=\operatorname{mean}_{m,d}(\Delta_{k,m,d}^{\,2})" />}
          {index === 2 && <Formula tex="u_k=z_f\odot w_k" />}
          {index >= 3 && <Formula tex="q_k=\sigma(-\Delta_k/T),\quad T>0" />}
        </div>
      </div>
      {index === 0 && <Alignment arrow={arrow} />}
      {index === 1 && <Scalar arrow={arrow} />}
      {index === 2 && <History arrow={arrow} />}
      {index >= 3 && <FinalRoute arrow={arrow} />}
      {index === 3 && <div className="ev-projection-note">
        <Formula tex="q'_k=G_\eta(\operatorname{Flatten}(q_k))" />
        <p>负、零、正残差分别映射到 ½ 的上方、锚点、下方。逐格响应随后作为联合表征的输入信息。</p>
      </div>}
      {index === 4 && <Joint />}
    </div>

    <aside className="ev-comparison" aria-label="三种设计的信息与计算取舍">
      <div>
        <h2>标量摘要</h2>
        {index >= 1 && <p>先按位置与通道聚合。后续接口紧凑，原有符号与位置格局被压缩。</p>}
      </div>
      <div>
        <h2>历史候选调制</h2>
        {index >= 2 && <p>先聚合，再让候选权重作用于细特征。融合发生在候选乘法调制处。</p>}
      </div>
      <div>
        <h2>最终全类联合</h2>
        {index >= 3 && <p>格局保留至投影入口，投影共享参数且逐候选计算。全类拼接后联合映射，实际开销与识别表现待测。</p>}
      </div>
    </aside>
  </section>;
}
