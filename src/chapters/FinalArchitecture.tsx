import { ResearchPlate } from '../components/ResearchPlate';
import { Formula } from '../components/Science';
import { architecture } from '../data/researchPlates';
import type { Region } from '../data/researchPlates';
import type { ChapterProps } from '../types';
import './FinalArchitecture.css';

interface Module { name: string; english: string; statement: string; region: Region; observations: [string, string][]; equation: string; note: string }
const modules: Module[] = [
  { name: '层级判别', english: 'Hierarchical Representation Learning', statement: '同一段射频信号，学到系列和型号两种粒度。',
    region: { x: 239, y: 8, width: 776, height: 371 },
    observations: [
      ['输入', '同通道、同偏移的 3 ms 连续 I/Q 窗生成 775 × 775 对数幅度谱。'],
      ['三域骨干', '窄型 ResNet-18 提取纹理，Time 与 Frequency Transformer 编码时间和频率，1152 维融合到 512 维。'],
      ['监督与去向', '独立 MLP 各输出 128 维，接 13 路粗类和 20 路细类线性头。粗类 CE 用于辅助监督，细类特征进入最终融合。'],
    ], equation: '1152\\to512,\\qquad z_f\\in\\mathbb R^{128}', note: 'Stage 1B 冻结主干，Stage 5 解冻主干并保留粗分类辅助监督。' },
  { name: '条件预测', english: 'Class-Conditional JEPA Learning', statement: '换候选类别，保持观测和目标位置一致。',
    region: { x: 239, y: 386, width: 776, height: 411 },
    observations: [
      ['两种视图', '完整 I/Q 进入 Target，遮盖 I/Q 进入 Context。两端均为 1D ShuffleNetV2-x0.5，在相同 150 个目标位置比较。'],
      ['训练条件', '共享预测器接收类别、mask 与位置 token，经三层深度可分离 Conv1D。Stage 2 用真类，Stage 3 配同系列与跨系列负条件。'],
      ['推理', '在训练阶段通过 EMA 将 Context 参数更新到 Target。Stage 4/5 冻结两端及预测器，推理时两端各编码一次，共享预测器遍历 20 类。'],
    ], equation: '\\hat Z_T^{(k)}, Z_T\\in\\mathbb R^{150\\times256}', note: '校准、融合训练和测试共享固定时块掩码。部署仍需完整输入的 Target 输出。' },
  { name: '兼容度融合', english: 'Gaussian Compatibility Integration', statement: '保留差异出现的位置，按全体候选组织结构证据。',
    region: { x: 1024, y: 8, width: 376, height: 792 },
    observations: [
      ['全类残差', '每个候选都用预测减去同一目标，得到 150 × 256 的逐元素残差。Gaussian 对零点对称，同幅反号有相同兼容度。'],
      ['共享投影', '用已知训练窗真类残差校准 T = 0.08901398。共享 MLP 将每类的 38,400 维映射为 128 再到 32 维。'],
      ['联合表征', '20 份结果各除以 √20，按固定类序拼为 640 维，与 128 维 Fine 特征合成 768 维，再经 1024 维映射为 512 维。'],
    ], equation: 'D_k=\\hat Z_T^{(k)}-Z_T,\\quad G_k=\\exp[-\\tfrac12(D_k/T)^2]', note: 'T 来自已知训练集固定掩码下真类绝对残差的中位数。' },
  { name: '互反决策', english: 'Reciprocal Geometry Learning', statement: '先比较所有候选，再判断是否接受赢家。',
    region: { x: 1405, y: 8, width: 343, height: 792 },
    observations: [
      ['类外参照', '联合表征与 20 个可学习的 512 维互反点比较。逐类评分同时使用均方距离与内积。'],
      ['几何训练', '训练联合优化分类交叉熵和边距项。真类距离受共享可学习半径 R 约束，边距项权重为 0.1。'],
      ['开集判决', '已知验证集按录制等权，用第 5 百分位校准共享阈值 τ。主检查点 τ ≈ 7.89456。最高分达到阈值即接受赢家，低于阈值输出 Unknown。'],
    ], equation: 'a_k=\\operatorname{mean}((f-p_k)^2),\\quad s_k=a_k-f^{\\mathsf T}p_k', note: 'R 是训练参数。τ 在选定检查点后校准，所有候选共用。' },
];

export default function FinalArchitecture({step, onStepChange}: ChapterProps) {
  const selected = modules[step - 1];
  return <section className="chapter final-arch" data-module={step} aria-label="最终模型架构原图与四模块讲解">
    <header className="fa-bar">
      <h1>{selected ? selected.english : '最终模型架构'}<small>{selected ? selected.name : 'Gaussian Ours'}</small></h1>
      <nav aria-label="架构模块">{['全图', ...modules.map(m => m.name)].map((name, i) =>
        <button key={name} aria-current={step === i ? 'step' : undefined} onClick={() => onStepChange?.(i)}>{name}</button>)}</nav>
    </header>
    {!selected ? <div className="fa-overview">
      <ResearchPlate plate={architecture} caption="正式架构原图全幅　·　实线为特征流，红色虚线为训练监督，蓝色虚线为 EMA 更新"/>
    </div> : <div className="fa-detail" key={step}>
      <ResearchPlate plate={architecture} region={selected.region} caption={'正式原图局部　·　' + selected.name}/>
      <article><p className="fa-index">模块 0{step} / 04</p><h2>{selected.statement}</h2>
        <dl>{selected.observations.map(([term,detail]) => <div key={term}><dt>{term}</dt><dd>{detail}</dd></div>)}</dl>
        <div className="fa-equation"><Formula tex={selected.equation}/></div><p className="fa-note">{selected.note}</p>
      </article>
    </div>}
  </section>;
}
