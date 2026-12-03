import type { ChapterProps } from '../types';
import FoundationStub from '../components/FoundationStub';
import './Beyond.css';

const steps = ["研究基础", "转向 Representation Shaping", "Content", "Granularity", "Geometry"] as const;

export default function Beyond({ step, replayKey }: ChapterProps) {
  return <section className="chapter chapter-beyond" aria-label="从判别能力，走向表征塑造">
    <FoundationStub step={step} replayKey={replayKey} title="从判别能力，走向表征塑造" subtitle="Representation Shaping" steps={steps} />
  </section>;
}
