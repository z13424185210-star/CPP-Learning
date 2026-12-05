import { Formula } from '../components/Science';
import type { ChapterProps } from '../types';
import './GaussianMethod.css';

const states = [
  ['标量误差', '同一个均方误差，可以来自不同结构', '平均值把所有位置压为一个数，时序与通道格局在聚合时消失。', '数学示例 · A 与 B 的平方和均为 6。'],
  ['历史向量门控', '候选权重曾直接调制细特征', '先把预测误差信息汇成权重，再参与细特征的乘法调制。', '历史方案 · 未做同协议比较。'],
  ['历史有符号 Sigmoid', '逐格映射保留了位置与符号信息', '有符号 Sigmoid 以 0.5 为零点锚，正负误差分别落在锚点两侧。', '历史映射 · 数学示意。'],
  ['Gaussian 兼容度', '当前模型融合全类高斯兼容度', '逐格关注差异幅度：同幅反号获得相同响应，发生差异的位置仍可追踪。', 'Gaussian Ours · 曲线与矩阵为示意。'],
] as const;

const patternA = [-1, 0, 1, 0, 2, 0];
const patternB = [0, -2, 0, -1, 0, 1];
type Mapping = 'signed' | 'sigmoid' | 'gaussian';

function Example({ values, mapping = 'signed' }: { values: number[]; mapping?: Mapping }) {
  return <div className="gme-example" data-map={mapping}>
    {values.map((value, i) => {
      const mapped = mapping === 'sigmoid' ? 1 / (1 + Math.exp(value)) : Math.exp(-.5 * value ** 2);
      const color = mapping === 'signed' ? (value < 0 ? '#e3ebfa' : value > 0 ? '#f4dfd0' : '#eef3f6')
        : 'rgba(112,193,179,' + (.17 + .7 * mapped) + ')';
      return <span key={i} style={{backgroundColor:color,animationDelay:(i*68)+'ms'}}>
        {mapping === 'signed' ? value.toString().replace('-', '−') : mapped.toFixed(2)}
      </span>;
    })}
  </div>;
}

function LinkMark({ double = false }: { double?: boolean }) {
  return <span className="gme-arrow" aria-hidden="true">{double ? '⇢' : '→'}</span>;
}

function ScalarStage() {
  return <div className="gme-scalar">
    <div className="gme-matrix-panel">
      <h2>候选 A 的残差</h2><p>以 T 为单位 · 两行、三列</p>
      <Example values={patternA} />
      <p>最大幅度差异在第 2 行第 2 列。</p>
    </div>
    <div className="gme-matrix-panel">
      <h2>候选 B 的残差</h2><p>同一位置与通道排布</p>
      <Example values={patternB} />
      <p>最大幅度差异移到第 1 行第 2 列。</p>
    </div>
    <LinkMark double />
    <div className="gme-scalar-output">
      <h2>平方再平均</h2>
      <Formula tex={'\\tilde e_k=\\operatorname{mean}((D_k/T)^2)'} />
      <strong>1 = 1</strong>
      <p>归一化数学示例。Stage 2/3 的训练 MSE 直接使用未除以 T 的残差。</p>
    </div>
  </div>;
}

function GateStage() {
  return <>
    <div className="gme-gate">
      <div className="gme-matrix-panel"><h2>候选残差</h2><p>由条件预测产生</p><Example values={patternA} /></div>
      <LinkMark />
      <div className="gme-process"><h2>平方聚合</h2><p>时间位置和通道被汇总</p><Formula tex={'e_k=\\operatorname{mean}(D_k^2)'} /></div>
      <LinkMark />
      <div className="gme-process"><h2>指数候选权重</h2><p>按汇总误差计算</p><Formula tex={'w_k'} /></div>
      <LinkMark />
      <div className="gme-process gme-emphasized"><h2>乘法调制</h2><p>分别作用于同一 Fine 特征</p><Formula tex={'u_k=z_f\\odot w_k'} /></div>
    </div>
    <div className="gme-insight">预测误差改变特征权重，候选残差的空间排布在上游聚合时已经消失。</div>
  </>;
}

function MappingStage({ gaussian }: { gaussian:boolean }) {
  return <>
    <div className="gme-mapping">
      <div className="gme-matrix-panel"><h2>同一张残差子矩阵</h2><p>Dₖ / T · 归一化差异</p><Example values={patternA} /></div>
      <LinkMark />
      <div className="gme-matrix-panel gme-mapped">
        <h2>{gaussian ? '逐格兼容度' : '逐格 Sigmoid'}</h2>
        <p>{gaussian ? '同幅反号的格子给同一响应' : '正负格子分布在锚点两侧'}</p>
        <Example values={patternA} mapping={gaussian ? 'gaussian' : 'sigmoid'} />
      </div>
      <div className="gme-function">
        <Formula tex={gaussian ? 'G_k=e^{-\\frac12(D_k/T)^2}' : 'q_k=\\sigma(-D_k/T)'} />
        <Curve gaussian={gaussian} />
      </div>
    </div>
    {gaussian ? <div className="gme-join">
      <strong>20 类逐类共享投影</strong><LinkMark /><strong>按固定顺序拼接 · 640 维</strong>
      <LinkMark /><strong>与 Fine 128 维联合映射</strong>
    </div> : <div className="gme-insight">逐格变换保留位置与符号。</div>}
  </>;
}

function Curve({ gaussian }: { gaussian:boolean }) {
  const xPoint = (x: number) => 250 + x*60;
  const value = (x: number) => gaussian ? Math.exp(-.5*x*x) : 1/(1+Math.exp(x));
  const yPoint = (x: number) => 200 - 150 * value(x);
  const positions = Array.from({length:73}, (_, i) => -3+i/12);
  const d = positions.map((x,i) => (i === 0 ? 'M' : 'L') + xPoint(x).toFixed(1) + ' ' + yPoint(x).toFixed(1)).join(' ');
  return <svg viewBox="0 0 490 265" role="img" aria-label={gaussian ? 'Gaussian 曲线关于零点对称' : 'Sigmoid 随有符号残差单调下降'}>
    <path d="M70 200H430M250 215V40M70 125H430" stroke="#c0ccd4" strokeWidth="2" fill="none" />
    <path className="gme-curve" d={d} stroke="#198678" strokeWidth="4" fill="none" pathLength="1" />
    {[-1,0,1].map(x => <g key={x}>
      <path d={'M' + xPoint(x) + ' ' + yPoint(x) + 'V200'} stroke="#809bb0" strokeDasharray="5 5" />
      <circle cx={xPoint(x)} cy={yPoint(x)} r="5.5" fill="#188579" />
      <text x={xPoint(x)} y="234" textAnchor="middle" fill="#577287" fontSize="21">{x===-1 ? '−1' : x}</text>
    </g>)}
    <text x="432" y="229" fill="#365972" textAnchor="end" fontSize="21">Dₖ / T</text>
    <text x="267" y="47" fill="#577287" fontSize="20">1.0</text>
    <text x="46" y="130" fill="#577287" fontSize="20" textAnchor="end">0.5</text>
    {gaussian && <text x="430" y="114" fill="#226c60" fontSize="20" textAnchor="end">≈ 0.61</text>}
  </svg>;
}

export default function GaussianEvolution({ step, replayKey }: ChapterProps) {
  const current = Math.max(0, Math.min(states.length - 1, step));
  const [label,title,summary,note] = states[current];
  return <section className="chapter gm-chapter gme-chapter" aria-label={'研究方案演进：' + label}>
    <div className="gm-heading">
      <p>Evolution of Our Method</p><h1>{title}</h1><div className="gm-summary">{summary}</div>
    </div>
    <ol className="gm-step-map" aria-label="研究演进顺序">
      {states.map((item,i) => <li key={item[0]} aria-current={current===i ? 'step' : undefined}>{item[0]}</li>)}
    </ol>
    <div className="gme-work gm-enter" key={current + ':' + replayKey}>
      {current === 0 ? <ScalarStage /> : current === 1 ? <GateStage /> : <MappingStage gaussian={current === 3} />}
    </div>
    <p className="gm-footnote">{note}</p>
  </section>;
}
