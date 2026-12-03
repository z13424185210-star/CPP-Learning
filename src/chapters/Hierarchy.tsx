import type { ChapterProps } from '../types';
import FoundationStub from '../components/FoundationStub';
import './Hierarchy.css';

const steps = ["平坦型号标签", "品牌与型号", "Coarse-Familiar but Fine-Novel", "同品牌困难负条件", "层级贯穿两条学习路径"] as const;

export default function Hierarchy({ step, replayKey }: ChapterProps) {
  return <section className="chapter chapter-hierarchy" aria-label="同一品牌，也可能是未知型号">
    <FoundationStub step={step} replayKey={replayKey} title="同一品牌，也可能是未知型号" subtitle="Coarse-Familiar but Fine-Novel" steps={steps} />
  </section>;
}
