import type { ChapterProps } from '../types';
import FoundationStub from '../components/FoundationStub';
import './OpenWorld.css';

const steps = ["已知集合中的选择", "未知身份", "有赢家仍可能出错", "接受与拒识", "充分性问题"] as const;

export default function OpenWorld({ step, replayKey }: ChapterProps) {
  return <section className="chapter chapter-openworld" aria-label="分类之后，还有一道问题">
    <FoundationStub step={step} replayKey={replayKey} title="分类之后，还有一道问题" subtitle="Which known class? · Known or Unknown?" steps={steps} />
  </section>;
}
