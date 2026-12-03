import { useId } from 'react';
import type { ChapterProps } from '../types';
import { Formula } from '../components/Science';
import './Hierarchy.css';

const steps = [
  { name: '平坦型号', message: '平坦标签直接回答样本属于哪个已知型号。' },
  { name: '品牌分组', message: '同一批型号标签按品牌分组，形成品牌和型号两个语义层级。' },
  { name: '从品牌看到型号', message: '品牌身份可以熟悉，型号身份仍可以是新的。' },
  { name: '同品牌困难负条件', message: 'A2 与训练样本同品牌，错配只发生在型号粒度。' },
  { name: '两条训练监督', message: '层级标签同时组织判别监督与预测条件，协同收益待验证。' },
];

const knownModels = [
  { name: 'A1', flatX: 402, treeX: 214 },
  { name: 'A2', flatX: 880, treeX: 504 },
  { name: 'B1', flatX: 1352, treeX: 1352 },
];
const conditions = [
  { name: 'A1', label: '正确条件', relation: '品牌与型号均匹配', y: 177 },
  { name: 'A2', label: '同品牌困难负条件', relation: '品牌匹配，型号错配', y: 282 },
  { name: 'B1', label: '跨品牌普通错配', relation: '品牌与型号均错配 · 概念对照', y: 387 },
];

function ModelLeaf({ name, novel = false, anchor = false }: { name: string; novel?: boolean; anchor?: boolean }) {
  return <g className="hi-model" data-unseen={novel} data-anchor={anchor}>
    <rect x="-119" y="-50" width="238" height="100" rx="13" className="hi-tag" />
    {novel ? <path d="M-86-17l10 10-10 10-10-10Z" className="hi-novel-mark" /> : <circle cx="-86" cy="-7" r="8" className="hi-known-mark" />}
    <text x="-61" y="5" className="hi-model-name">{name}</text>
    <text x="-61" y="34" className="hi-small">{novel ? '未见型号' : '已知型号'}</text>
  </g>;
}

function Brand({ name, x }: { name: string; x: number }) {
  return <g transform={`translate(${x} 115)`}>
    <g className="hi-brand">
      <rect x="-119" y="-42" width="238" height="84" rx="12" />
      <path d="M-94-2h28M-80-2v16m-14 0h28" />
      <text x="-48" y="11" className="hi-brand-name">品牌 {name}</text>
    </g>
  </g>;
}

function FocusReadout() {
  return <g className="hi-readout">
    <text x="1206" y="74" className="hi-small">品牌标签全览</text>
    <rect x="1206" y="93" width="229" height="53" rx="7" className="hi-mini-focus" />
    <rect x="1447" y="93" width="229" height="53" rx="7" className="hi-mini-other" />
    <text x="1321" y="127" textAnchor="middle" className="hi-small hi-teal-text">品牌 A · 当前取景</text>
    <text x="1562" y="127" textAnchor="middle" className="hi-small">品牌 B · 已见</text>
    <path d="M1206 177H1708" className="hi-divider" />
    <text x="1206" y="242" className="hi-readout-title hi-teal-text">品牌 A 已见</text>
    <text x="1206" y="310" className="hi-readout-title hi-novel-text">型号 A3 未见</text>
    <text x="1206" y="389" className="hi-readout-en">Coarse-Familiar</text>
    <text x="1206" y="424" className="hi-readout-en">but Fine-Novel</text>
  </g>;
}

function ConditionReadout() {
  return <g className="hi-readout">
    <rect x="1206" y="48" width="352" height="62" rx="8" className="hi-training-source" />
    <text x="1225" y="87" className="hi-label">训练样本 A1 · 品牌 A</text>
    <path d="M1233 110V282M1233 177H1279M1233 282H1279" pathLength="1" className="hi-condition-link hi-grow" />
    <path d="M1233 282V387H1279" className="hi-comparison-link" />
    {conditions.map(({ name, label, relation, y }, index) => <g key={name} transform={`translate(1280 ${y})`}>
      <g className="hi-condition-end" style={{ animationDelay: `${95 + index * 55}ms` }}>
        <rect x="0" y="-30" width="68" height="54" rx="7" className="hi-condition-tag" />
        <text x="34" y="6" textAnchor="middle" className="hi-label">{name}</text>
        <text x="88" y="0" className="hi-label">{label}</text>
        <text x="88" y="34" className="hi-small">{relation}</text>
      </g>
    </g>)}
    <path d="M1206 445H1708" className="hi-divider" />
    <text x="1206" y="478" className="hi-small">A3 保持未见身份，训练条件来自已知型号。</text>
  </g>;
}

export default function Hierarchy({ step, replayKey }: ChapterProps) {
  const active = Number.isFinite(step) ? Math.max(0, Math.min(4, Math.trunc(step))) : 0;
  const grouped = active >= 1;
  const focused = active >= 2;
  const training = active === 4;
  const id = `hi-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return <section key={replayKey} className="chapter chapter-hierarchy" data-step={active} data-replay={replayKey} aria-label="层级学习：熟悉的品牌，未见的型号">
    <header className="hi-heading">
      <h1>熟悉的品牌，未见的型号</h1>
      <div><span>GRANULARITY</span><p>以什么粒度表征？</p></div>
    </header>
    <div className="hi-deck"><strong>{steps[active].name}</strong><span>品牌—型号标签关系 · 原理示意</span></div>

    <div className="hi-figure">
      <svg className="hi-tree" viewBox="0 0 1760 535" role="img" aria-labelledby={`${id}-title ${id}-desc`}>
        <title id={`${id}-title`}>品牌与型号的语义粒度</title>
        <desc id={`${id}-desc`}>{grouped
          ? '已知 A1、A2 属于品牌 A，已知 B1 属于品牌 B。' + (focused ? '放大品牌 A 的标签分枝后，显示同品牌的未见型号 A3。枝线只表达语义归属。' : '') + (active === 3 ? '用训练样本 A1 对照正确、同品牌困难负条件和跨品牌普通错配。' : '')
          : 'A1、A2、B1 是依次排开的示意已知型号标签。'}</desc>
        <defs>
          <clipPath id={`${id}-field`}><rect className="hi-field-clip" height="535" style={{ width: focused ? 1152 : 1760 }} /></clipPath>
        </defs>

        {focused && <g>
          <rect x="13" y="27" width="1131" height="468" rx="13" className="hi-focus-frame" />
          <text x="39" y="64" className="hi-small hi-teal-text">品牌 A 的型号标签</text>
        </g>}
        <g clipPath={`url(#${id}-field)`}>
          <g className="hi-world" data-focused={focused}>
            {grouped ? <g>
              {active === 1 && <g>
                <text x="62" y="82" className="hi-small">品牌层</text>
                <text x="62" y="245" className="hi-small">型号层</text>
              </g>}
              <path d="M504 157V260M504 207H235Q214 207 214 228V260" className="hi-branch hi-grow" pathLength="1" />
              <path d="M1352 157V260" className="hi-branch hi-grow" pathLength="1" />
              <Brand name="A" x={504} />
              <Brand name="B" x={1352} />
            </g> : <g>
              <path d="M283 356V373H1471V356" className="hi-set-bracket" />
              <text x="880" y="425" textAnchor="middle" className="hi-label">已知型号集合</text>
            </g>}
            {focused && <path d="M504 207H773Q794 207 794 228V260" className="hi-novel-branch" />}
            {knownModels.map(({ name, flatX, treeX }) => <g key={name} className="hi-model-position"
              style={{ transform: `translate(${grouped ? treeX : flatX}px, ${grouped ? 310 : 247}px)` }}>
              <ModelLeaf name={name} anchor={active >= 3 && name === 'A1'} />
            </g>)}
            {focused && <g transform="translate(794 310)"><g className="hi-novel-entry"><ModelLeaf name="A3" novel /></g></g>}
          </g>
        </g>

        {active === 2 && <FocusReadout />}
        {active === 3 && <ConditionReadout />}
        {training && <g className="hi-readout">
          <rect x="1200" y="48" width="402" height="62" rx="8" className="hi-training-source" />
          <text x="1219" y="87" className="hi-label">同一训练样本 A1 的层级标签</text>
          <path d="M1219 110V304M1219 157H1249M1219 304H1249" className="hi-supervision-link" />
          <circle cx="1249" cy="157" r="4" className="hi-supervision-port" />
          <circle cx="1249" cy="304" r="4" className="hi-supervision-port" />
          <path d="M1701 204H1731V431H1701M1701 347H1731" className="hi-intent-bracket hi-grow" pathLength="1" />
        </g>}
        {focused && <text x="39" y="530" className="hi-small">枝线表示标签归属 · 语义距离 ≠ RF 特征距离</text>}
      </svg>

      {training && <div className="hi-objectives">
        <div className="hi-objective">
          <h2>层级判别监督</h2>
          <div className="hi-loss-row"><span>品牌头</span><Formula tex="\mathcal L_c" /><span>型号头</span><Formula tex="\mathcal L_f+\lambda_i\mathcal L_{\mathrm{intra}}" /></div>
        </div>
        <div className="hi-objective">
          <h2>类别条件预测监督</h2>
          <p>A1 正确条件与 A2 同品牌错配</p>
          <Formula tex="\mathcal L_{\mathrm{pred}}+\lambda_m\mathcal L_{\mathrm{mis}}" />
        </div>
        <p className="hi-intent">共同指向开集表征塑造</p>
      </div>}
    </div>

    <p className="hi-takeaway" aria-live="polite">{steps[active].message}</p>
    <p className="hi-note">原理示意 · 类别为人工示例，实际 RF 特征距离待测。{training ? '推理枚举全部已知型号。所列损失形式待定。' : ''}</p>
  </section>;
}
