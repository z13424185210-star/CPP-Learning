import type { ChapterProps } from '../types';
import FoundationStub from '../components/FoundationStub';
import './Architecture.css';

const steps = ["全局", "层级判别学习", "类别条件潜在预测", "全类别有符号残差", "评分与拒识"] as const;

export default function Architecture({ step, replayKey }: ChapterProps) {
  return <section className="chapter chapter-architecture" aria-label="四个模块，一条完整证据链">
    <FoundationStub step={step} replayKey={replayKey} title="四个模块，一条完整证据链" subtitle="Hierarchical Predictive Reciprocal Learning" steps={steps} />
  </section>;
}
