import type { ChapterProps } from '../types';
import FoundationStub from '../components/FoundationStub';
import './Predictive.css';

const steps = ["Discriminative Learning", "Reconstructive Learning", "Predictive Learning", "Class-Conditional Prediction", "有符号差异"] as const;

export default function Predictive({ step, replayKey }: ChapterProps) {
  return <section className="chapter chapter-predictive" aria-label="预测目标，是潜在结构">
    <FoundationStub step={step} replayKey={replayKey} title="预测目标，是潜在结构" subtitle="Class-Conditional Latent Prediction" steps={steps} />
  </section>;
}
