import type { ChapterProps } from '../types';
import { Formula } from '../components/Science';
import { ResearchPlate } from '../components/ResearchPlate';
import { figures } from '../data/researchPlates';
import './Phase3Contributions.css';

const steps = [
  ['将预测差异转成结构化兼容度', '高斯变换随差异幅值衰减，同时保持每个位置和通道的排列。'],
  ['每个候选都提供证据', '全 20 类通过同一投影，按固定类别顺序与细粒度判别特征联合。'],
  ['联合表征进入互反几何', '对每个已知类计算差异与内积，形成逐类可比较的决策分数。'],
  ['赢家分数经过共享阈值', '先在 20 类中选得分最高的型号，再用已知验证集校准的同一阈值决定是否接受。'],
] as const;

function GaussianRelation() {
  return <div className="c3-plate-read">
    <ResearchPlate plate={figures.gaussian} caption="Fig03　·　解析函数与全类别联合表征"/>
    <article><h3>同幅反号，响应相等</h3><div className="c3-plate-eq"><Formula tex="G_k=\exp[-\tfrac12(D_k/T)^2]"/></div>
      <p>在 ±T 处兼容度都约为 0.607。变换保留每个差异发生的位置和通道，舍去残差的正负方向。</p>
      <p>已知训练集固定掩码下，真类绝对残差的中位数确定温度。左图是解析曲线。</p>
    </article></div>;
}

function JointPipeline() {
  return <figure className="c3-joint" aria-label="20 类共享投影后按固定顺序拼接，除以根号二十，与 Fine 特征合为 768 维再映射成 512 维">
    <div className="c3-joint-input"><span className="c3-micro">所有已知类别 · 固定顺序</span><div>{Array.from({length:20}, (_,i) => <i key={i} style={{animationDelay:`${i*14}ms`}} className="c3-token-build">{i + 1}</i>)}</div><p>每个候选 150×256 个兼容度元素</p></div>
    <div className="c3-joint-block c3-joint-project"><span>共享投影</span><strong>38,400 → 128 → 32</strong><p>所有候选复用同一组参数</p></div>
    <div className="c3-joint-block c3-joint-concat"><span>按类别顺序拼接</span><strong>20 × 32 = 640</strong><p>每段除以 <Formula tex="\sqrt{20}"/></p></div>
    <div className="c3-joint-block c3-joint-fine"><span>细粒度判别特征</span><strong>Fine 128 维</strong></div>
    <div className="c3-joint-block c3-joint-map"><span>联合映射</span><strong>768 → 1,024 → 512</strong><p>融合预测证据与细粒度判别信息</p></div>
    <svg className="c3-joint-flow" viewBox="0 0 1760 525" aria-hidden="true"><defs><marker id="c3-joint-arrow" markerWidth="10" markerHeight="10" refX="7" refY="4" orient="auto"><path d="M0 0l8 4-8 4z" fill="#187d79"/></marker></defs><path d="M419 175H475M842 175H900M1210 174H1238V255H1280M1210 377H1238V255" pathLength="1" className="c3-flow c3-teal c3-trace" markerEnd="url(#c3-joint-arrow)"/></svg>
  </figure>;
}

const points = [[196,183],[247,143],[272,230],[295,178],[325,199],[305,133],[249,199],[649,335],[686,289],[731,344],[763,309],[772,388],[656,369],[701,380]];

function ReciprocalMap() {
  return <figure className="c3-reciprocal-map">
    <svg viewBox="0 0 1040 505" role="img" aria-label="互反几何的二维概念投影。菱形表示互反点，圆点表示已知样本，空心圆表示未知样本。">
      <rect x="0" y="0" width="1027" height="487" rx="4" fill="#f8fafb" stroke="#cbd6df"/>
      {[109,193,277,361,445].map(y=><path key={y} d={`M60 ${y}H1004`} stroke="#e3eaf0"/>)}
      {[123,270,417,564,711,858].map(x=><path key={x} d={`M${x} 35V453`} stroke="#e3eaf0"/>)}
      <ellipse cx="258" cy="180" rx="149" ry="85" fill="#e4edf9"/><ellipse cx="706" cy="335" rx="154" ry="88" fill="#e1f0eb"/>
      {points.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="9" fill={i<7?'#315c97':'#187d79'}/>)}
      <path d="M395 346L415 326L435 346L415 366Z" fill="#f8f4ec" stroke="#a56a20" strokeWidth="4"/>
      <path d="M568 140L588 120L608 140L588 160Z" fill="#f8f4ec" stroke="#a56a20" strokeWidth="4"/>
      <text x="447" y="355" className="c3-svg-label">互反点 p₁</text><text x="620" y="149" className="c3-svg-label">互反点 p₂</text>
      <circle cx="343" cy="249" r="12" fill="white" stroke="#a56a20" strokeWidth="4"/><circle cx="879" cy="140" r="12" fill="white" stroke="#a56a20" strokeWidth="4"/>
      <text x="897" y="150" className="c3-svg-caption">未知</text>
      <circle cx="311" cy="189" r="18" fill="white" stroke="#315c97" strokeWidth="4"/><text x="306" y="199" className="c3-svg-label">f</text>
      <path d="M329 199l70 128m-72-144 237-41" pathLength="1" className="c3-flow c3-trace" strokeDasharray=".06 .04"/>
      <text x="35" y="466" className="c3-svg-caption">二维概念投影 · 坐标为示意</text>
    </svg>
    <div className="c3-score-equations"><h3>20 个可学习互反点</h3><p>每点 512 维 · 与联合特征同空间</p><div><Formula tex="a_k=\operatorname{mean}((f-p_k)^2)"/></div><div><Formula tex="s_k=a_k-f\cdot p_k"/></div><p>几何损失同时优化细类分类与真类互反距离约束。</p></div>
  </figure>;
}

function WinnerGate() {
  return <figure className="c3-winner" aria-label="用已知验证集校准的共享阈值对赢家分数进行检验">
    <div className="c3-winner-threshold"><span className="c3-micro">主检查点 · 已知验证集校准</span><strong>7.894562721252441</strong><p>所有候选共用同一个拒识阈值</p></div>
    <div className="c3-gate-line" aria-hidden="true">→</div>
    <div className="c3-winner-options"><div><span>达到或超过阈值</span><strong>接受最高分型号</strong></div><div><span>低于阈值</span><strong>输出 Unknown</strong></div></div>
    <div className="c3-winner-evidence"><strong>84.57%</strong><span>已知样本正确分类且接收率 · KAR</span><p>完整模型在录制隔离的测试集上取得该值。各机制的独立收益还需要同协议训练消融。</p></div>
  </figure>;
}

export default function Phase3Reciprocal({step}: ChapterProps) {
  const [heading, lead] = steps[step] ?? steps[0];
  return <section className="chapter c3 c3-reciprocal" data-step={step} aria-label="贡献三：全类别预测兼容度与互反表征学习">
    <header className="c3-heading"><p className="c3-kicker">Contribution III</p><h1>全类别预测兼容度与互反表征学习</h1><p className="c3-en">All-Class Predictive Compatibility and Reciprocal Representation Learning</p></header>
    <div className="c3-deck"><h2>{heading}</h2><p>{lead}</p></div>
    <div className="c3-body" key={step}>{step === 0 ? <GaussianRelation/> : step === 1 ? <JointPipeline/> : step === 2 ? <ReciprocalMap/> : <WinnerGate/>}</div>
    <p className="c3-foot">{step === 3 ? 'DroneRFa Seed 0 · Stage 5 · Step 32,400 · 验证阈值校准。' : '设计目标是让互反决策同时读到已知识别特征与全类别预测证据。'}</p>
  </section>;
}
