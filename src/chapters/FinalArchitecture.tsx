import { useId, useLayoutEffect, useRef } from 'react';
import { ResearchPlate } from '../components/ResearchPlate';
import { architecture, researchUrl } from '../data/researchPlates';
import type { Region } from '../data/researchPlates';
import type { ChapterProps } from '../types';
import './FinalArchitecture.css';

const { width, height } = architecture;
const full: Region = { x: 0, y: 0, width, height };
const overview = {
  region: full, module: 0, title: '全图',
  caption: '正式架构原图全幅　·　实线为特征流，红色虚线为训练监督，蓝色虚线为 EMA 更新',
};

// Every view samples the same original PNG in its 1760 × 834 coordinate system.
const details = [
  { region: { x: 232, y: 3, width: 791, height: 383 }, module: 1, title: '层级判别',
    caption: '层级判别　·　多域特征提取 → 粗、细粒度表征' },
  { region: { x: 232, y: 382, width: 791, height: 423 }, module: 2, title: '条件预测',
    caption: '条件预测　·　完整与遮盖 I/Q → 条件预测 → 同位目标' },
  { region: { x: 1023, y: 130, width: 370, height: 425 }, module: 3, title: 'Gaussian 兼容度',
    caption: 'Gaussian 兼容度　·　全类潜在残差 → 逐元素 Gaussian 变换 → 共享投影' },
  { region: { x: 1019, y: 422, width: 730, height: 378 }, module: 4, title: '融合与互反决策',
    caption: '融合与互反决策　·　全类融合 → 各类兼容度得分 → 已知 / 未知' },
];
const views = [overview, ...details, overview];
export const architectureStepCount = views.length;

const mapRegions = [
  { x: 26, y: 6, width: 83, height: 27, color: '#18767a' },
  { x: 26, y: 39, width: 83, height: 27, color: '#356bbb' },
  { x: 117, y: 6, width: 39, height: 60, color: '#7854a5' },
  { x: 164, y: 6, width: 39, height: 60, color: '#975c21' },
];

function Locator({ active, title }: { active: number; title: string }) {
  return <svg className="fa-locator" viewBox="0 0 208 72" role="img" aria-label={'全图定位 · ' + title}>
    <path d="M3 36H15V19H26 M15 36V53H26 M109 19H117 M109 53H117 M156 36H164"
      fill="none" stroke="#b0c0ca" strokeWidth="1.5" />
    {mapRegions.map((region, index) => {
      const selected = active === index + 1;
      return <g key={region.x + '-' + region.y} data-current={selected}>
        <rect x={region.x} y={region.y} width={region.width} height={region.height}
          fill={region.color} fillOpacity={selected ? 0.16 : 0.035}
          stroke={selected ? region.color : '#bbc9d2'} strokeWidth={selected ? 2.5 : 1} />
        <text x={region.x + region.width / 2} y={region.y + region.height / 2}
          fill={selected ? region.color : '#637789'} textAnchor="middle" dominantBaseline="central">0{index + 1}</text>
      </g>;
    })}
  </svg>;
}

function viewBox(region: Region) {
  return [region.x, region.y, region.width, region.height].join(' ');
}

function outside(region: Region) {
  return `M0 0H${width}V${height}H0Z M${region.x} ${region.y}h${region.width}v${region.height}h-${region.width}Z`;
}

// The first and last details zoom on the original image. At both ends the
// camera lands on exactly the same unshaded overview.
function frameDetail(panel: SVGSVGElement, region: Region, fraction: number) {
  const box = {
    x: region.x * fraction, y: region.y * fraction,
    width: width + (region.width - width) * fraction,
    height: height + (region.height - height) * fraction,
  };
  panel.setAttribute('viewBox', viewBox(box));
  panel.lastElementChild?.setAttribute('opacity', String(0.86 * fraction));
}

export default function FinalArchitecture({ step }: ChapterProps) {
  const view = views[step];
  const pictureId = useId();
  const strip = useRef<SVGGElement>(null);
  const position = useRef(step);
  useLayoutEffect(() => {
    const track = strip.current;
    if (!track) return;
    const firstPanel = track.firstElementChild as SVGSVGElement;
    const lastPanel = track.lastElementChild as SVGSVGElement;
    const from = position.current;
    const last = views.length - 1;
    const destination = view.module === 0 ? (from > last / 2 ? last : 0) : step;
    function place(at: number) {
      position.current = at;
      const offset = Math.max(0, Math.min(details.length - 1, at - 1));
      track?.setAttribute('transform', 'translate(' + (-offset * width) + ' 0)');
      frameDetail(firstPanel, details[0].region, Math.min(1, at));
      frameDetail(lastPanel, details[details.length - 1].region, Math.min(1, last - at));
    }
    let frame = 0;
    function finish() {
      cancelAnimationFrame(frame);
      place(step);
    }
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (from === destination || motion.matches) {
      finish();
      return;
    }
    // Phase I's 400 ms cubic ease-out. Interrupting a move keeps the visible offset.
    const start = performance.now();
    function advance(now: number) {
      const t = Math.max(0, Math.min(1, (now - start) / 400));
      if (t === 1) { finish(); return; }
      place(from + (destination - from) * (1 - (1 - t) ** 3));
      frame = requestAnimationFrame(advance);
    }
    const onPreferenceChange = () => { if (motion.matches) finish(); };
    motion.addEventListener('change', onPreferenceChange);
    frame = requestAnimationFrame(advance);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', onPreferenceChange);
    };
  }, [step, view]);

  return <section className="chapter final-arch" aria-label="最终模型架构原图">
    <header className="fa-bar">
      <h1>最终模型架构<small>Gaussian Ours</small></h1>
      <Locator active={view.module} title={view.title}/>
    </header>
    <div className="fa-overview">
      <ResearchPlate plate={architecture} caption={view.caption} region={view.module ? view.region : undefined}>
        <svg viewBox={viewBox(full)} role="img" aria-label={architecture.title + ' · ' + view.title}>
          <defs><image id={pictureId} href={researchUrl(architecture.file)} width={width} height={height}/></defs>
          <svg width={width} height={height} overflow="hidden">
            <g ref={strip} className="fa-strip">
              {details.map(({region, title}, index) => <svg key={title} x={index * width} width={width} height={height}
                viewBox={viewBox(region)} preserveAspectRatio="xMidYMid meet" overflow="hidden">
                <use href={'#' + pictureId}/>
                <path d={outside(region)} fill="white" fillRule="evenodd" opacity="0.86"/>
              </svg>)}
            </g>
          </svg>
        </svg>
      </ResearchPlate>
    </div>
  </section>;
}
