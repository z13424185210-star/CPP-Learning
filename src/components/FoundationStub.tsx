import type { ChapterProps } from '../types';

/** Deliberately replaceable chapter placeholder, not a scientific figure or a finished slide. */
export default function FoundationStub({ step, replayKey, title, subtitle, steps }: ChapterProps & {
  title: string;
  subtitle: string;
  steps: readonly string[];
}) {
  return <div className="foundation-stub" data-foundation-stub="true" data-replay={replayKey}>
    <p className="stub-kicker">FOUNDATION / 章节预留</p>
    <h1>{title}</h1>
    <p className="stub-subtitle">{subtitle}</p>
    <div className="stub-sequence" aria-label="已审分镜的五步讲解顺序">
      {steps.map((label, index) => <div className="stub-sequence-item" key={label} data-active={step === index}>
        <span className="stub-sequence-number">0{index}</span><span>{label}</span>
      </div>)}
    </div>
    <p className="stub-focus"><span>当前讲解</span>{steps[step]}</p>
    <p className="stub-note">原理示意 / 非真实模型输出 · 本页为工程占位，科学图待章节实现</p>
  </div>;
}
