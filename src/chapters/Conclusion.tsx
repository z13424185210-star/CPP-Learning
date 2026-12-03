import type { ChapterProps } from '../types';
import FoundationStub from '../components/FoundationStub';
import './Conclusion.css';

const steps = ["Content", "Granularity", "Geometry", "汇聚", "完整英文收束"] as const;

export default function Conclusion({ step, replayKey }: ChapterProps) {
  return <section className="chapter chapter-conclusion" aria-label="面向未知，重新塑造表征">
    <FoundationStub step={step} replayKey={replayKey} title="面向未知，重新塑造表征" subtitle="Open-Set-Oriented Representation Shaping" steps={steps} />
  </section>;
}
