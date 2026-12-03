import type { ChapterProps } from '../types';
import './Evidence.css';

const questions = [
  { name: 'Content', color: 'blue', change: ['判别 / 重建 / 潜在 / 条件预测', '上下文与条件使用诊断'], output: '额外信息是否有用？' },
  { name: 'Granularity', color: 'teal', change: ['层级监督 × 同品牌困难条件', '两类未见型号分别统计'], output: '细粒度拒识有何变化？' },
  { name: 'Geometry', color: 'gold', change: ['符号 / 全类 / 联合映射 / 几何头', '每次控制单一因素并报告成本'], output: '哪些组织方式有贡献？' },
] as const;
const focus = [
  '研究设计 · 三条收益假设均待检验',
  '先冻结数据与独立校准协议，再进入测试。',
  '共同输入与测试样本，受控预算，同时报告计算成本。',
  '用受控对照回答 Content → Granularity → Geometry。',
  '来源可追溯，且保留重叠、误接、误拒与负结果。',
];

export default function Evidence({ step, replayKey }: ChapterProps) {
  return <section className="chapter chapter-evidence" data-step={step} data-replay={replayKey} aria-label="这些设计，是否真的帮助拒识？">
    <div className="evidence-heading">
      <p>EXPERIMENTAL QUESTIONS / FROM HYPOTHESES TO EVIDENCE</p>
      <h1>这些设计，是否真的帮助拒识？</h1>
      <div className="evidence-status"><span className="evidence-empty-mark" aria-hidden="true" />最终模型真实结果待填<span aria-live="polite">{focus[step] ?? focus[0]}</span></div>
    </div>

    <div className="evidence-protocol" aria-label="拟议的训练、独立校准、锁定、测试路线">
      <svg viewBox="0 0 1760 100" role="img" aria-label="拟议协议：训练到独立校准，再锁定定义与阈值，最后测试。录制级隔离、校准目标及划分均待确认。">
        <path d="M15 37H1725" stroke="#ccd6df" fill="none" strokeWidth="2" />
        {[{ x: 15, title: '训练', en: 'Train', note: '录制级隔离待确认' }, { x: 545, title: '独立校准', en: 'Calibrate', note: '校准目标待确认' }, { x: 1120, title: '锁定', en: 'Lock', note: '定义、阈值与版本' }, { x: 1570, title: '测试', en: 'Test', note: '锁定后评估' }].map((node, i) => <g key={node.en}>
          <circle cx={node.x + 10} cy="37" r="9" fill={i === 2 ? '#b47b36' : '#152735'} stroke="#f7f9fb" strokeWidth="4" />
          <text x={node.x + 30} y="44" className="evidence-route-title">{node.title}<tspan dx="14" className="evidence-route-en">{node.en}</tspan></text>
          <text x={node.x + 10} y="91" className="evidence-route-note">{node.note}</text>
          {i < 3 && <path d={`M${node.x + (i === 0 ? 470 : i === 1 ? 510 : 385)} 31l10 6-10 6`} fill="none" stroke="#607282" strokeWidth="2" />}
        </g>)}
      </svg>
    </div>
    <div className="evidence-groups">
      <p><span>Near / Far unknown</span>同品牌未见型号 / 跨品牌未见型号（划分待冻结）</p>
      <p>语义分组，不代表实测 RF 距离或拒识难度</p>
    </div>

    <div className="evidence-experiments">
      <div className="evidence-section-title"><h2>三问，三组受控验证</h2><span>输入与协议固定 → 单一因素对照</span></div>
      {questions.map((q, i) => <div key={q.name} className={`evidence-pair evidence-pair-${q.color}`} data-question={i}>
        <div className="evidence-question"><span>{String(i + 1).padStart(2, '0')}</span><h3>{q.name}</h3></div>
        <div className="evidence-change">{q.change.map(line => <p key={line}>{line}</p>)}</div>
        <div className="evidence-output"><span>→</span><p>{q.output}<strong>待真实实验</strong></p></div>
      </div>)}
    </div>

    <div className="evidence-results">
      <div className="evidence-section-title"><h2>主结果</h2><span>拟议指标 · 定义 / 版本待确认</span></div>
      <table aria-label="最终模型主结果空表，所有数值待真实实验">
        <thead><tr><th scope="col">待评估对象</th><th scope="col">已知<br />Acc.</th><th scope="col">AUROC</th><th scope="col">OSCR</th><th scope="col">未知<br />误接受</th></tr></thead>
        <tbody>{['强判别基线', '最终 HPRL'].map(name => <tr key={name}><th scope="row">{name}<small>{name === '强判别基线' ? '版本待确认' : '按唯一权威架构'}</small></th>{['acc', 'auroc', 'oscr', 'unknown'].map(metric => <td key={metric}>待真实<br />实验</td>)}</tr>)}</tbody>
      </table>
      <p className="evidence-metric-note">正负类、得分方向、统计单位与多次运行方案待冻结</p>
    </div>

    <div className="evidence-provenance">
      <p className="evidence-failures">真实分析空位<span>重叠 / 误接 / 误拒 / 负结果</span><b>待真实实验</b></p>
      <div className="evidence-source-chain" aria-label="结果需要的来源链">
        {['最终模型版本', '数据划分', 'S / 损失与校准定义', '原始分数', '评价指标'].map((item, i) => <span key={item}>{i > 0 && <i>→</i>}{item}</span>)}
      </div>
    </div>
  </section>;
}
