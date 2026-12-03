import type { ChapterProps } from '../types';
import { Formula } from '../components/Science';
import './Conclusion.css';

const coreChinese = '预测学习决定表征什么，层级学习决定以什么粒度表征，互反学习决定如何组织适合开集识别的表征空间。';
const residualColors = ['#6d9ee1', '#bfd4ed', '#d2a68c', '#b97764', '#97b8df', '#d6e2ec', '#cf9580', '#afc9e8', '#d3a992', '#85acdc', '#bacbdf', '#d6e2ec'];

function SummaryDiagram({ compact }: { compact: boolean }) {
  if (compact) return <svg className="conclusion-compact-svg" viewBox="0 0 1720 170" role="img" aria-label="概念图：细特征与全部类别残差共同拼接，经联合映射得到同一特征，再进入互反几何。示意未知与已知可重叠。">
    <g className="conclusion-mini-inputs"><text x="0" y="45" fill="#69c5c0">细特征 z<tspan baselineShift="sub" fontSize="19">f</tspan></text><text x="0" y="113" fill="#9abaf1">全类残差 q′<tspan baselineShift="sub" fontSize="19">1…K</tspan></text><path d="M220 38H285V76H345M220 106H285V76" fill="none" stroke="#91aabd" strokeWidth="2" /></g>
    <text x="367" y="86">拼接 h</text><path d="M480 76H563" className="conclusion-flow" /><path d="M550 69l13 7-13 7" className="conclusion-flow" />
    <text x="590" y="86" fill="#c2b2e4">F<tspan baselineShift="sub" fontSize="19">ω</tspan></text><path d="M650 76H736" className="conclusion-flow" /><path d="M723 69l13 7-13 7" className="conclusion-flow" />
    <ellipse cx="889" cy="77" rx="132" ry="69" fill="#142f43" stroke="#69889f" strokeWidth="1.5" />
    <text x="817" y="56">同一联合表征</text><text x="876" y="107" fontSize="37">h̃</text>
    <path d="M1022 76H1120" className="conclusion-flow" /><path d="M1107 69l13 7-13 7" className="conclusion-flow" />
    <text x="1150" y="58" fill="#d5ac75">互反几何</text><text x="1150" y="102" fill="#b8c8d6">S(h̃, r<tspan baselineShift="sub" fontSize="19">k</tspan>)</text>
    <g transform="translate(1425 0)"><path d="M0 147H275M0 147V10" stroke="#355369" strokeWidth="1.3" />{[0, 1, 2, 3, 4, 5].map(i => <g key={i}><circle cx={48 + (i % 3) * 25} cy={58 + Math.floor(i / 3) * 28} r="5" fill="#8db3ed" /><circle cx={182 + (i % 3) * 25} cy={79 + Math.floor(i / 3) * 28} r="5" fill="#63beba" /></g>)}<circle cx="78" cy="59" r="10" fill="none" stroke="#e98675" strokeWidth="2" /><circle cx="249" cy="33" r="10" fill="none" stroke="#e98675" strokeWidth="2" /><text x="13" y="16" fontSize="20" fill="#b8c8d6">保留未知重叠</text></g>
  </svg>;

  return <svg className="conclusion-main-svg" viewBox="0 0 1760 460" role="img" aria-label="三种学习思想的原理示意：预测学习的全类残差、层级学习的细特征共同进入联合表征，互反学习研究其空间组织。非实测输出，格数不代表维度。">
    <g className="conclusion-content-track">
      <text x="0" y="38" className="conclusion-question">What</text><text x="0" y="77" className="conclusion-question-cn">预测学习 · 表征什么</text>
      <g transform="translate(15 120)">{[0, 1, 2, 3, 4, 5].map(i => <g key={i}><rect x={i * 34} width="25" height="31" rx="2" fill="#3e73ce" fillOpacity={.3 + (i % 3) * .15} stroke="#88b2ec" /><rect x={i * 34} y="56" width="25" height="31" rx="2" fill="#8b69c3" fillOpacity={.25 + ((i + 1) % 3) * .15} stroke="#b29bd8" /></g>)}<text x="237" y="25" fill="#a4bfeb">预测</text><text x="237" y="81" fill="#c2b2e4">目标</text><path d="M194 16H218M194 72H218" stroke="#6e8eac" /></g>
      <path d="M328 166H388" fill="none" stroke="#84ace5" strokeWidth="2" /><text x="403" y="176" fontSize="32" fill="#9abaf1">Δ<tspan baselineShift="sub" fontSize="19">k</tspan></text>
      <g transform="translate(468 124)">{residualColors.map((color, i) => <rect key={i} x={(i % 4) * 20} y={Math.floor(i / 4) * 20} width="18" height="18" fill={color} />)}</g>
      <text x="420" y="220" fill="#9abaf1">有符号 · 全类别</text>
      <path d="M570 155C680 155 660 230 743 230" fill="none" stroke="#82a9e0" strokeWidth="2.5" /><text x="582" y="101" fontSize="21" fill="#9abaf1">q → Flatten</text><text x="607" y="137" fill="#9abaf1">共享 G<tspan baselineShift="sub" fontSize="19">η</tspan></text><text x="654" y="202" fill="#9abaf1">q′<tspan baselineShift="sub" fontSize="19">1…K</tspan></text>
    </g>
    <g className="conclusion-granularity-track">
      <text x="130" y="316" className="conclusion-question">At what granularity</text><text x="130" y="355" className="conclusion-question-cn">层级学习 · 什么粒度</text>
      <path d="M153 405H258M205 405V381M153 405V427M258 405V427" fill="none" stroke="#63beba" strokeWidth="2" /><circle cx="205" cy="377" r="6" fill="#63beba" /><rect x="145" y="427" width="16" height="16" fill="#168b8e" stroke="#87d3ce" /><rect x="250" y="427" width="16" height="16" fill="#168b8e" stroke="#87d3ce" />
      <text x="291" y="404" fill="#88d4cf">品牌 → 型号</text><text x="291" y="442" fill="#b8c8d6">条件与细特征来源</text>
      <path d="M525 401C658 401 651 291 743 291" fill="none" stroke="#63beba" strokeWidth="2.5" /><text x="666" y="346" fill="#88d4cf">z<tspan baselineShift="sub" fontSize="19">f</tspan></text>
    </g>
    <g className="conclusion-joint-track">
      <path d="M743 230H792V291H743M792 260H843" fill="none" stroke="#a5bfd2" strokeWidth="2" /><text x="754" y="196" fill="#c1cfda">h</text>
      <text x="849" y="272" fontSize="35" fill="#c2b2e4">F<tspan baselineShift="sub" fontSize="22">ω</tspan></text><path d="M903 260H946M933 253l13 7-13 7" className="conclusion-flow" />
      <ellipse cx="1074" cy="260" rx="124" ry="111" fill="#142f43" stroke="#6e8ea5" strokeWidth="1.5" />
      <ellipse cx="1074" cy="260" rx="103" ry="90" fill="none" stroke="#426178" strokeWidth=".7" /><text x="1050" y="280" fontSize="64">h̃</text>
      <text x="983" y="413" fontSize="27">同一个联合表征</text><text x="922" y="449" fontSize="21" fill="#b8c8d6">Open-set-oriented representation shaping</text>
    </g>
    <g className="conclusion-geometry-track">
      <text x="1335" y="38" className="conclusion-question">How</text><text x="1335" y="77" className="conclusion-question-cn">互反学习 · 怎样组织</text>
      <path d="M1198 260H1291M1278 253l13 7-13 7" stroke="#d5ac75" strokeWidth="2" fill="none" />
      <text x="1350" y="168" fill="#d5ac75">r<tspan baselineShift="sub" fontSize="19">1</tspan></text><text x="1461" y="168" fill="#d5ac75">r<tspan baselineShift="sub" fontSize="19">2</tspan></text><text x="1573" y="168" fill="#d5ac75">r<tspan baselineShift="sub" fontSize="19">K</tspan></text>
      <path d="M1345 116l-11 20h22ZM1456 116l-11 20h22ZM1568 116l-11 20h22Z" fill="#d5ac75" />
      <path d="M1354 180V202H1465V225M1578 180V202H1465" fill="none" stroke="#d5ac75" strokeWidth="1.5" />
      <text x="1314" y="272" fontSize="35" fill="#e1bd8c">S(h̃, r<tspan baselineShift="sub" fontSize="22">k</tspan>)</text><text x="1320" y="321" fill="#b8c8d6">评分 / L<tspan baselineShift="sub" fontSize="19">rec</tspan> 具体形式待定</text>
      <g transform="translate(1455 350)"><path d="M0 100H271M0 100V0" stroke="#355369" />{Array.from({ length: 12 }, (_, i) => <circle key={i} cx={25 + (i % 4) * 28 + Math.floor(i / 4) * 8} cy={23 + Math.floor(i / 4) * 23} r="5" fill={i % 2 ? '#63beba' : '#8db3ed'} />)}<circle cx="64" cy="23" r="10" fill="none" stroke="#e98675" strokeWidth="2" /><circle cx="225" cy="63" r="10" fill="none" stroke="#e98675" strokeWidth="2" /><text x="143" y="22" fontSize="20" fill="#e98675">未知可重叠</text></g>
    </g>
  </svg>;
}

export default function Conclusion({ step, replayKey }: ChapterProps) {
  const final = step === 4;
  return <section className="chapter chapter-conclusion" data-step={step} data-replay={replayKey} aria-label="面向未知，重新塑造表征">
    <h1>面向未知，重新塑造表征</h1>
    {final ? <>
      <p className="conclusion-research">研究设计，收益待真实实验检验</p>
      <p className="conclusion-core-english" aria-label="完整英文核心句"><span>Predictive learning determines what to represent,</span>{' '}<span>hierarchical learning determines at what granularity to represent,</span>{' '}<span>and reciprocal learning determines how to organize representations</span>{' '}<span>for open-set recognition.</span></p>
      <p className="conclusion-core-chinese">{coreChinese}</p>
    </> : <>
      <p className="conclusion-subtitle">Open-Set-Oriented Representation Shaping</p>
      <p className="conclusion-research">结构已明确，收益待最终实验检验</p>
    </>}
    <figure className={`conclusion-diagram${final ? ' conclusion-diagram-compact' : ''}`}><SummaryDiagram compact={final} /></figure>
    {!final && <p className="conclusion-intent">以预测补充内容，以层级组织语义，以互反学习探索类外结构。</p>}
    <p className="conclusion-schematic">原理示意，非实测输出 · 格数不代表模型维度</p>
    {!final && <div className="conclusion-joint-formula"><Formula tex="h=[z_f;q'_1;\ldots;q'_K],\quad\tilde h=F_\omega(h)" /></div>}
  </section>;
}
