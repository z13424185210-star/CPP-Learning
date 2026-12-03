import type { ChapterProps } from '../types';
import FoundationStub from '../components/FoundationStub';
import './Opening.css';

const steps = ["通信场景", "RF 观测", "STFT", "进入表征", "研究三问"] as const;

export default function Opening({ step, replayKey }: ChapterProps) {
  return <section className="chapter chapter-opening" aria-label="让射频表征面向未知">
    <FoundationStub step={step} replayKey={replayKey} title="让射频表征面向未知" subtitle="Beyond Closed-Set Discriminability" steps={steps} />
  </section>;
}
