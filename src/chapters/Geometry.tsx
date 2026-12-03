import type { ChapterProps } from '../types';
import FoundationStub from '../components/FoundationStub';
import './Geometry.css';

const steps = ["分类边界", "正向原型", "Reciprocal Points", "保留困难未知", "从几何回到信息"] as const;

export default function Geometry({ step, replayKey }: ChapterProps) {
  return <section className="chapter chapter-geometry" aria-label="分开已知，也要描述类别之外">
    <FoundationStub step={step} replayKey={replayKey} title="分开已知，也要描述类别之外" subtitle="Reciprocal Geometry" steps={steps} />
  </section>;
}
