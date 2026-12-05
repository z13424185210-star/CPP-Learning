import type { ReactNode } from 'react';
import type { ChapterProps } from '../types';
import { ResearchPlate } from '../components/ResearchPlate';
import { figures } from '../data/researchPlates';
import type { Plate } from '../data/researchPlates';
import resultData from '../data/phase3-results.json';
import './Phase3Presentation.css';

type Metric = keyof (typeof resultData.rows)[number]['values'];
const metrics: [Metric,string,boolean][] = [
  ['closed','闭集 Accuracy',true], ['closedF1','闭集 Macro-F1',true],
  ['auroc','AUROC',true], ['auprOut','AUPR-Out',true], ['oscr','OSCR',true], ['fpr95','FPR95',false],
  ['kar','KAR',true], ['near','Near FAR',false], ['far','Far FAR',false],
];
const pct = (value: number) => (100 * value).toFixed(2) + '%';
const ours = resultData.rows[4].values;
const native = resultData.rows[0].values;

function ExperimentFrame({label,title,subtitle,children,note}: {
  label: string; title: string; subtitle: string; children: ReactNode; note: string;
}) {
  return <section className="chapter p3-paper ed-chapter">
    <header className="ed-heading"><p>{label}</p><h1>{title}</h1><div>{subtitle}</div></header>
    <div className="ed-body">{children}</div><p className="ed-note">{note}</p>
  </section>;
}
function Illustrated({plate, caption, children}: {plate: Plate; caption: string; children: ReactNode}) {
  return <div className="ed-illustrated"><ResearchPlate plate={plate} caption={caption}/><aside className="ed-reading">{children}</aside></div>;
}
function Finding({value,label,children}: {value?: string; label: string; children: ReactNode}) {
  return <section className="ed-finding">{value && <strong>{value}</strong>}<h2>{label}</h2><p>{children}</p></section>;
}

export function ExperimentalSetup({step}: ChapterProps) {
  if (step === 0) return <ExperimentFrame label="Experimental Setup" title="先隔离录制，再切连续窗"
    subtitle="DroneRFa · Seed 0 · 342 条录制，解包约 333.57 GiB"
    note="连续窗来自同一物理通道。Open-RFNet-Native 复用录制划分与其原生窗口构造。">
    <Illustrated plate={figures.split} caption="Fig04　·　实验协议与实际样本数">
      <Finding value="169 / 40" label="已知训练 / 已知验证">分别为 86,427 和 20,163 个连续窗。13 个粗类，20 个已知细类含背景。</Finding>
      <Finding value="69 / 64" label="已知测试 / 未知测试">分别为 34,881 和 33,264 个窗。5 个未知设备细类仅出现在测试集。</Finding>
      <Finding label="近未知与远未知">28 条近未知录制来自两款同系列型号。其余 36 条录制的系列在训练中未出现。</Finding>
    </Illustrated>
  </ExperimentFrame>;
  return <ExperimentFrame label="Experimental Setup" title="联合模型比 Native 增加约 3.80% 参数"
    subtitle="Gaussian Ours 213.91M　/　Open-RFNet-Native 206.09M　/　差约 7.83M"
    note="环境快照：PyTorch 2.7.1+cu126、CUDA runtime 12.6.77。完整环境与实际 GPU 训练小时数仍缺少可核验记录。">
    <Illustrated plate={figures.complexity} caption="Fig09　·　模型实例参数量与组成，计入训练辅助模块">
      <Finding value="RTX 4090 D" label="AutoDL 单卡训练">实验记录给出 Python 3.11、PyTorch / CUDA。前向以 BF16 autocast 为主，主要损失与互反计算使用 FP32。</Finding>
      <Finding value="205.91M" label="共享判别骨干">JEPA 共 1.43M 参数。其余来自层级分支、共享投影、融合和互反几何。</Finding>
    </Illustrated>
  </ExperimentFrame>;
}

export function TrainingProcess({step}: ChapterProps) {
  if (step === 0) return <ExperimentFrame label="Training Process" title="先学判别与预测，再训练联合空间"
    subtitle="原图逐列列出七个阶段。颜色表示更新、复用、EMA 或温度拟合。"
    note="1B 运行 6,750 步，温度校准使用 86,427 个已知训练窗。Stage 4/5 冻结 Student、Teacher 与共享预测器。">
    <Illustrated plate={figures.training} caption="Fig05　·　训练预算与参数更新范围">
      <Finding label="1A / 1B　层级判别">迁入 Native 第 30 轮骨干。冻结主干和 BN，训练独立的粗细 MLP 与分类头。</Finding>
      <Finding label="2 / 3　条件预测">复用 JEPA 的 15 + 85 轮，共 270,000 步。先预测真类，再引入同系列和跨系列错配。</Finding>
      <Finding label="校准 / 4 / 5　融合与互反">拟合 T，训练融合与几何 27,000 步。最后 30 轮、81,000 步解冻判别骨干，BN 保持 eval。</Finding>
    </Illustrated>
  </ExperimentFrame>;
  return <ExperimentFrame label="Training Process" title="第 32,400 步由已知验证集选出"
    subtitle="验证分类交叉熵与准确率选择了不同检查点。模型选择发生在查看未知测试结果之前。"
    note="四次离散验证。上下文替换与同系列错配是机制诊断，各组件独立收益仍需受控消融。">
    <Illustrated plate={figures.diagnostics} caption="Fig08　·　主检查点、敏感性对照及预测诊断">
      <Finding value="0.5332" label="第 32,400 步 · 主检查点">已知验证 ARPL 分类 CE 最低，验证准确率为 86.45%。</Finding>
      <Finding value="86.55%" label="第 72,900 步 · 敏感性对照">现存检查点中最高的验证准确率，此时 CE 为 0.9568。</Finding>
      <Finding label="同系列错配仍很接近">Gaussian 阶段真类 MSE 约 0.09030，同系列错配平均只增加约 2.10 × 10⁻⁵。</Finding>
    </Illustrated>
  </ExperimentFrame>;
}

function BenchmarkTable() {
  return <table className="ed-table"><caption>同一 Seed 0 录制划分下的已核对汇总值（%）。每行最优值加粗。</caption>
    <thead><tr><th scope="col">指标</th>{resultData.rows.map(row=><th scope="col" key={row.name}>{row.name}</th>)}</tr></thead>
    <tbody>{metrics.map(([key,label,higher]) => {
      const values = resultData.rows.map(row=>row.values[key]);
      const best = (higher ? Math.max : Math.min)(...values);
      return <tr key={key}><th scope="row">{label} {higher ? '↑' : '↓'}</th>
        {values.map((value,i)=><td key={i} className={value === best ? 'ed-best' : ''}>{pct(value)}</td>)}</tr>;
    })}</tbody></table>;
}

export function ExperimentalResults({step}: ChapterProps) {
  if (step === 0) return <ExperimentFrame label="Experimental Results" title="已知型号识别和开集排序，优势各有不同"
    subtitle="Gaussian Ours · Stage 5 第 32,400 步 · 与 Native、S3R、ARPL、MLS 同表比较"
    note="ARPL 使用训练集重估 BN。原始权重验证准确率 3.98%，重校准后 78.01%。FPR95 取自测试 ROC。">
    <Illustrated plate={figures.results} caption="Fig06　·　原表六项指标；箭头标明指标方向">
      <Finding value={pct(ours.closed)} label="已知设备闭集准确率">Macro-F1 为 {pct(ours.closedF1)}。Native 的闭集准确率为 {pct(native.closed)}。</Finding>
      <Finding value={pct(ours.auroc)} label="AUROC">ARPL 的 AUROC 为 {pct(resultData.rows[2].values.auroc)}。S3R 的 OSCR 为 {pct(resultData.rows[1].values.oscr)}，高于 Ours 的 {pct(ours.oscr)}。</Finding>
      <Finding label="FPR95 越低越好">Ours 为 {pct(ours.fpr95)}，在这五个汇总结果中最低。</Finding>
    </Illustrated>
  </ExperimentFrame>;
  if (step === 1) return <ExperimentFrame label="Experimental Results" title="远未知误接收下降，近未知仍然难拒"
    subtitle="各方法的共享阈值由各自已知验证集校准，近 / 远由产品系列关系预先定义。"
    note="Fig07(c,d) 含待核指标。UAR、GAP、H-mean 与总体开集准确率仍需逐窗预测核验。">
    <Illustrated plate={figures.tradeoffs} caption="Fig07(a,b)　·　直接取自论文原图上半部">
      <Finding value={pct(ours.far)} label="远未知 FAR ↓">Native 为 {pct(native.far)}，Ours 低 {((native.far-ours.far)*100).toFixed(2)} 个百分点。</Finding>
      <Finding value={pct(ours.near)} label="近未知 FAR ↓">Phantom 3 和 Skydroid T10 仍常被接受。Native 为 {pct(native.near)}。</Finding>
      <Finding label="正确且接收的已知样本">Ours 的 KAR 为 {pct(ours.kar)}。此处 FAR / KAR 使用验证阈值，与测试 ROC 上的 FPR95 口径不同。</Finding>
    </Illustrated>
  </ExperimentFrame>;
  return <ExperimentFrame label="Experimental Results · 数据表" title="五种方法在统一录制级划分下的汇总比较"
    subtitle="已知与未知按录制等权。Native 保留原生输入，ARPL 采用训练集 BN 重校准。"
    note="指标由 Excel 与 benchmark_source.csv 交叉核对。当前只有一次划分，未报告统计显著性。"><BenchmarkTable/></ExperimentFrame>;
}
