import type { ChapterProps } from '../types';
import FoundationStub from '../components/FoundationStub';
import './Evidence.css';

const steps = ["当前证据状态", "数据与校准", "主结果如何比较", "三条假设怎样检验", "什么证据才能支持结论"] as const;

export default function Evidence({ step, replayKey }: ChapterProps) {
  return <section className="chapter chapter-evidence" aria-label="这些设计，是否真的帮助拒识？">
    <FoundationStub step={step} replayKey={replayKey} title="这些设计，是否真的帮助拒识？" subtitle="Experimental Questions · 最终模型真实结果待填" steps={steps} />
  </section>;
}
