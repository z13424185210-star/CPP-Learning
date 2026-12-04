import type { ChapterProps } from '../types';
import './Evidence.css';

const protocol = [
  { title: '预定规则', detail: '预先约定已知接受目标、小样本规则及指标。' },
  { title: '独立拟合', detail: '用单独留出的已知录制，按赢家类别拟合各类阈值。' },
  { title: '锁定阈值', detail: '拟合完成后锁定各类阈值，盲测沿用。' },
  { title: '盲测拒识', detail: '用独立已知录制及整类留出的未见型号评估拒识。' },
] as const;

const questions = [
  {
    id: 'content', name: 'Content', hypothesis: '预测提供互补信息',
    compare: '对照判别、重建、无类别条件潜在预测与类别条件预测。另做上下文遮换与条件置换。',
    against: '已知分类能力相近时，拒识收益达不到预设目标，或干预后仍无可重复的变化。',
  },
  {
    id: 'granularity', name: 'Granularity', hypothesis: '层级与困难条件有助拒识同品牌未见型号',
    compare: '分别去掉层级监督和同品牌困难负条件。对同品牌、跨品牌未见型号分层报告。',
    against: '同品牌未见组缺少稳定收益，或去掉相应训练机制后收益仍然保留。',
  },
  {
    id: 'geometry', name: 'Geometry', hypothesis: '联合表征与几何有贡献',
    compare: '固定几何头对照细特征与全类残差联合表征，再固定表征对照几何头。',
    against: '受控对照的收益达不到预设目标，或降低误接的同时，已知误拒超过预设容许范围。',
  },
] as const;

const metrics = [
  { name: '已知识别', detail: '型号准确率与误拒率' },
  { name: '未知拒识', detail: '误接率、AUROC、OSCR 与得分分布' },
  { name: '计算成本', detail: '推理耗时与计算量' },
] as const;

export default function Evidence({ step, replayKey }: ChapterProps) {
  return <section className="chapter chapter-evidence" data-step={step} data-replay={replayKey} aria-label="这些设计，是否真的帮助拒识？">
    <header className="evidence-heading">
      <h1>这些设计，是否真的帮助拒识？</h1>
      <p className="evidence-status">最终模型真实结果待填</p>
    </header>

    {step === 0 ? <div className="evidence-measures">
      <h2>拟报告的证据</h2>
      <dl>{metrics.map(metric => <div key={metric.name}><dt>{metric.name}</dt><dd>{metric.detail}</dd></div>)}</dl>
    </div> : <>
      <div className="evidence-protocol" aria-label="拟议的校准与盲测协议">
        <ol key={replayKey}>
          {protocol.map(node => <li key={node.title}><h2>{node.title}</h2><p>{node.detail}</p></li>)}
        </ol>
        <p className="evidence-controls">仅用已知型号训练。切窗按录制会话分组，训练、校准与盲测会话互斥。各方法共用输入、测试样本和校准目标。划分与校准细则待冻结。</p>
      </div>
      {step >= 2 && <table className="evidence-tests" aria-label="三条研究假设的受控对照与反证条件">
        <colgroup><col className="evidence-topic-column" /><col className="evidence-compare-column" /><col /></colgroup>
        <thead><tr><th scope="col">研究假设</th><th scope="col">怎么做对照</th><th scope="col">什么结果会削弱假设</th></tr></thead>
        <tbody>{questions.slice(0, step - 1).map((question, index) => <tr key={question.id} data-question={question.id} data-entering={index === step - 2}>
          <th scope="row"><strong>{question.name}</strong><span>{question.hypothesis}</span></th>
          <td>{question.compare}</td>
          <td>{question.against}</td>
        </tr>)}</tbody>
      </table>}
      {step === 1 && <p className="evidence-split">对未见型号按品牌归属分层，分别统计同品牌和跨品牌的拒识结果。</p>}
    </>}

    <footer className="evidence-foot">
      {step === 4 ? <>
        <p>发布证据需关联模型版本、数据划分、锁定协议、原始得分与指标。</p>
        <p>同时报告已知误拒、未知误接、计算成本及负结果。</p>
      </> : step >= 2 ? <p>训练预算对齐，预先定义有意义的收益与不确定性估计，据此判断对照结果。</p> : null}
    </footer>
  </section>;
}
