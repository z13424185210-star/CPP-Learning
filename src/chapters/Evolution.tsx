import type { ChapterProps } from '../types';
import FoundationStub from '../components/FoundationStub';
import './Evolution.css';

const steps = ["从有预测到用预测", "标量评分", "历史候选调制", "最终全类别路线", "联合学习的取舍"] as const;

export default function Evolution({ step, replayKey }: ChapterProps) {
  return <section className="chapter chapter-evolution" aria-label="保留差异，再学习如何联合">
    <FoundationStub step={step} replayKey={replayKey} title="保留差异，再学习如何联合" subtitle="From Scalar Summary to Joint Representation" steps={steps} />
  </section>;
}
