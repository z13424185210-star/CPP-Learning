import { useId, useLayoutEffect, useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { ChapterProps } from '../types';
import { Formula } from '../components/Science';
import './Architecture.css';

// Deterministic drawing samples only: no cell counts, geometry or heights are model data.
const C = { ink: '#152735', muted: '#607282', teal: '#168b8e', blue: '#3e73ce', purple: '#8b69c3', gold: '#b47b36', red: '#d65a49' };
const steps = ['全局', '层级判别学习', '类别条件潜在预测', '全类别有符号残差', '评分与拒识'];
const explanations = [
  '同一 RF 的两条表征路径，在全类别残差处汇合，再进入互反评分与拒识。',
  '三域融合后分出品牌与型号监督；分类头前的细特征 z_f 进入联合表征。',
  '完整视图定义目标，遮盖视图提供上下文；在相同目标位置上做类别条件预测。',
  '保留有符号差异，逐候选展平并共享投影，再按固定类别顺序联合学习。',
  '同一联合特征逐类评分；先选赢家，再用赢家自身的阈值决定接受或拒识。',
];
const masks = [{ x: 8, y: 4, w: 6, h: 9 }, { x: 25, y: 2, w: 7, h: 7 }, { x: 34, y: 13, w: 8, h: 9 }];
const signalPalette = ['#152a45', '#213a5c', '#2a4e70', '#346c88', '#259399', '#62b9a6', '#b9cf8c', '#eadba2'];
function T({ x, y, children, size = 24, fill = C.ink, anchor, weight }: { x: number; y: number; children: ReactNode; size?: number; fill?: string; anchor?: 'middle' | 'end'; weight?: number }) {
  return <text x={x} y={y} fontSize={size} fill={fill} textAnchor={anchor} fontWeight={weight}>{children}</text>;
}
function M({ x, y, w, h = 54, tex, size = 31, color = C.ink }: { x: number; y: number; w: number; h?: number; tex: string; size?: number; color?: string }) {
  return <foreignObject x={x} y={y} width={w} height={h}><div className="arch-math" style={{ fontSize: size, color }}><Formula tex={tex} /></div></foreignObject>;
}
function Box({ x, y, w, h, color = C.blue, children }: { x: number; y: number; w: number; h: number; color?: string; children?: ReactNode }) {
  return <g><rect x={x} y={y} width={w} height={h} fill={color} fillOpacity=".055" stroke={color} strokeOpacity=".65" strokeWidth="1.5" />{children}</g>;
}
function Wire({ d, color = C.ink, kind = 'flow', id }: { d: string; color?: string; kind?: 'flow' | 'train' | 'ema'; id: string }) {
  const actual = kind === 'train' ? C.red : kind === 'ema' ? C.blue : color;
  return <path d={d} fill="none" stroke={actual} strokeWidth={kind === 'flow' ? 2.5 : 2.2} strokeDasharray={kind === 'flow' ? undefined : kind === 'ema' ? '8 6' : '5 6'} markerEnd={`url(#${id}-${kind === 'flow' ? color.replace('#', '') : kind})`} />;
}
function Tokens({ x, y, w = 140, n = 6, color = C.blue, h = 28, selected = false }: { x: number; y: number; w?: number; n?: number; color?: string; h?: number; selected?: boolean }) {
  const cell = w / n;
  return <g>{Array.from({ length: n }, (_, i) => <g key={i}><path d={`M${x + i * cell + 4} ${y - 3}h${cell - 8}l4 4v${h - 3}l-4 4h-${cell - 8}z`} fill={color} fillOpacity=".09" stroke={color} strokeOpacity=".45" /><rect x={x + i * cell} y={y + 3} width={cell - 5} height={h} fill={color} fillOpacity={.1 + (i % 4) * .055} stroke={color} strokeWidth={selected && i % 2 === 0 ? 2.5 : 1.2} /><path d={`M${x + i * cell + 4} ${y + 10}h${cell - 13}`} stroke={color} strokeOpacity=".4" /></g>)}</g>;
}
function Tensor({ x, y, color = C.teal, w = 62, h = 58 }: { x: number; y: number; color?: string; w?: number; h?: number }) {
  return <g>{[2, 1, 0].map(i => <g key={i}><path d={`M${x + i * 8} ${y - i * 7}h${w}l10 -8h-${w}z`} fill={color} fillOpacity=".12" stroke={color} strokeWidth="1.2" /><rect x={x + i * 8} y={y - i * 7} width={w} height={h} fill="#f7f9fb" stroke={color} strokeWidth="1.3" /><rect x={x + i * 8} y={y - i * 7} width={w} height={h} fill={color} fillOpacity=".13" />{[1, 2, 3].map(j => <path key={j} d={`M${x + i * 8} ${y - i * 7 + h * j / 4}h${w}`} stroke={color} strokeOpacity=".25" />)}</g>)}</g>;
}
function Spectrum({ x, y, w, h, masked = false, id }: { x: number; y: number; w: number; h: number; masked?: boolean; id: string }) {
  return <g aria-label={masked ? '同一样本的 Block Masking 谱图，原理示意' : '完整 STFT 谱图，原理示意'}>
    <rect x={x} y={y} width={w} height={h} fill="#152a45" />
    {Array.from({ length: 48 * 26 }, (_, i) => {
      const a = i % 48, b = Math.floor(i / 48);
      const noise = Math.abs(Math.sin(a * 73.13 + b * 17.17) * 437.11) % 1;
      const band = (a < 19 || a > 30 ? Math.exp(-((b - 7 - Math.sin(a / 6)) ** 2) / 2.4) : 0) + (a > 13 && a < 39 ? Math.exp(-((b - 18) ** 2) / 1.6) : 0) + (a > 4 && a < 9 ? Math.exp(-((b - 14) ** 2) / 1.3) * .55 : 0);
      const p = Math.min(7, Math.floor((.055 + noise * .22 + band * .76) * 7));
      return <rect key={i} x={x + a * w / 48} y={y + b * h / 26} width={w / 48 + .12} height={h / 26 + .12} fill={signalPalette[p]} />;
    })}
    {masked && masks.map((r, i) => <rect key={i} x={x + r.x * w / 48} y={y + r.y * h / 26} width={r.w * w / 48} height={r.h * h / 26} fill={`url(#${id}-mask)`} stroke="#f7f9fb" strokeWidth="1.5" />)}
    <path d={`M${x - 5} ${y}v${h + 5}h${w + 5}`} fill="none" stroke={C.muted} strokeWidth="1.2" />
  </g>;
}
// Signed samples and their actual sigmoid transforms share the same index order.
function signedSample(index: number, candidate: number) {
  return Math.sin((index + 3) * (candidate + 2) * 1.73) * .9;
}
function transformedFill(value: number) {
  const t = 1 / (1 + Math.exp(value));
  return `rgb(${Math.round(244 - t * 130)},${Math.round(241 - t * 145)},${Math.round(250 - t * 65)})`;
}
function Matrix({ x, y, w = 126, h = 52, candidate = 0, q = false }: { x: number; y: number; w?: number; h?: number; candidate?: number; q?: boolean }) {
  return <g>{Array.from({ length: 40 }, (_, i) => {
    const v = signedSample(i, candidate);
    const fill = q ? transformedFill(v) : v < -.16 ? '#427dc1' : v > .16 ? '#ce7d84' : '#e6e7ed';
    return <rect key={i} x={x + i % 10 * w / 10} y={y + Math.floor(i / 10) * h / 4} width={w / 10 - 1.5} height={h / 4 - 1.5} fill={fill} fillOpacity={q ? 1 : .35 + Math.abs(v) * .65} />;
  })}</g>;
}
function Flattened({ x, y, candidate }: { x: number; y: number; candidate: number }) {
  // Flatten is a rearrangement, not pooling: retain every displayed cell, in order.
  return <g>{Array.from({ length: 40 }, (_, i) => <rect key={i} x={x + i * 3.65} y={y} width={3.2} height={29} fill={transformedFill(signedSample(i, candidate))} />)}</g>;
}
function ModuleTitle({ x, y, number, title, color }: { x: number; y: number; number: string; title: string; color: string }) {
  return <g><path d={`M${x} ${y + 12}h40`} stroke={color} strokeWidth="4" /><T x={x} y={y} fill={color} size={25} weight={600}>{number}</T><T x={x + 53} y={y} size={25} weight={600}>{title}</T></g>;
}
function Overview({ id }: { id: string }) {
  return <g>
    <T x={0} y={23} size={22} fill={C.muted}>RF OBSERVATIONS</T>
    <path d="M7 66q9-25 18 0t18 0t18 0t18 0t18 0t18 0t18 0" fill="none" stroke={C.blue} strokeWidth="2" />
    <T x={0} y={105} size={22}>RF → STFT</T>
    <Spectrum x={6} y={135} w={150} h={84} id={id} /><T x={78} y={250} size={23} anchor="middle">完整 X</T>
    <Wire d="M80 259V286" id={id} color={C.muted} />
    <Box x={5} y={293} w={152} h={38} color={C.muted}><T x={81} y={319} anchor="middle" size={20}>Block Masking</T></Box>
    <Wire d="M80 332V356" id={id} color={C.muted} /><Spectrum x={6} y={365} w={150} h={84} masked id={id} />
    <T x={78} y={480} size={23} anchor="middle">遮盖 X_C</T><T x={0} y={520} size={19} fill={C.muted}>时间 → / 频率 ↑</T>
    <ModuleTitle x={210} y={28} number="01" title="层级判别 · Open-RFNet" color={C.teal} />
    {[{ name: '空间 ResNet-18', y: 55 }, { name: '时间 Transformer', y: 119 }, { name: '频率 Transformer', y: 183 }].map(({ name, y }, i) => <g key={name}>
      <Box x={228} y={y} w={211} h={45} color={C.teal} />
      {i === 0 ? <Tensor x={238} y={y + 16} w={18} h={19} /> : <Tokens x={237} y={y + 10} w={36} n={3} h={17} color={C.teal} />}
      <T x={283} y={y + 29} size={19}>{name}</T><Wire d={`M439 ${y + 23}H470`} id={id} color={C.teal} />
    </g>)}
    <Wire d="M158 177H195V78H228M195 78V206H228M195 142H228" id={id} color={C.teal} />
    <Box x={474} y={55} w={43} h={174} color={C.teal}><T x={495} y={143} size={21} anchor="middle">融</T><T x={495} y={171} size={21} anchor="middle">合</T></Box>
    <Wire d="M517 141H530V78H550M530 141V188H550" id={id} color={C.teal} />
    <Box x={552} y={60} w={52} h={36} color={C.teal}><M x={552} y={58} w={52} h={40} size={23} tex="P_c" /></Box>
    <Box x={552} y={170} w={52} h={36} color={C.purple}><M x={552} y={168} w={52} h={40} size={23} tex="P_f" /></Box>
    <Wire d="M605 78H624" id={id} color={C.teal} /><Wire d="M605 188H624" id={id} color={C.purple} />
    <Tokens x={627} y={65} w={60} n={3} h={22} color={C.teal} /><M x={625} y={30} w={60} h={36} size={24} tex="z_c" />
    <Tokens x={627} y={175} w={60} n={3} h={22} color={C.purple} /><M x={625} y={139} w={60} h={36} size={24} tex="z_f" />
    <Wire d="M688 78H706" id={id} color={C.teal} /><Wire d="M688 188H706" id={id} color={C.purple} />
    <Box x={708} y={58} w={66} h={40} color={C.teal}><T x={741} y={84} size={19} anchor="middle">线性头</T></Box>
    <Box x={708} y={168} w={66} h={40} color={C.purple}><T x={741} y={194} size={19} anchor="middle">线性头</T></Box>
    <Wire d="M741 99V115" id={id} kind="train" /><M x={685} y={113} w={112} h={34} tex="\mathcal L_c" size={25} color={C.red} />
    <Wire d="M741 209V226" id={id} kind="train" /><M x={615} y={226} w={181} h={40} tex="\mathcal L_f+\lambda_i\mathcal L_{\rm intra}" size={24} color={C.red} />
    <circle cx={695} cy={188} r={4} fill={C.purple} /><Wire d="M695 188V40H1298V406H1258" id={id} color={C.purple} />
    <ModuleTitle x={210} y={301} number="02" title="类别条件潜在预测" color={C.blue} />
    <Wire d="M158 177H177V349H220" id={id} color={C.blue} /><Wire d="M158 407H183V458H220" id={id} color={C.blue} />
    <Box x={222} y={327} w={175} h={54}><T x={309} y={350} anchor="middle" size={21}>Target Encoder</T><T x={309} y={373} anchor="middle" size={19} fill={C.muted}>完整 X · stop-grad</T></Box>
    <Box x={222} y={431} w={175} h={54}><T x={309} y={455} anchor="middle" size={20}>Context Encoder</T><T x={309} y={477} anchor="middle" size={19} fill={C.muted}>Masked sparse CNN</T></Box>
    <Wire d="M280 430V384" id={id} kind="ema" /><T x={293} y={415} size={19} fill={C.blue}>EMA</T>
    <Wire d="M398 349H634" id={id} color={C.blue} /><T x={420} y={336} size={19} fill={C.muted}>仅选遮盖目标位置</T>
    <Tokens x={638} y={337} w={120} n={5} h={22} /><M x={666} y={300} w={65} h={34} tex="Z_T" size={24} />
    <Wire d="M398 458H466" id={id} color={C.blue} /><M x={403} y={419} w={62} h={36} tex="F_C" size={23} />
    <Box x={470} y={425} w={151} h={62}><T x={546} y={450} anchor="middle" size={20}>RF Predictor</T><M x={481} y={452} w={130} h={32} size={23} tex="P(F_C,c_k,p_T)" /></Box>
    <Wire d="M621 458H637" id={id} color={C.blue} /><Tokens x={640} y={446} w={118} n={5} h={22} /><M x={659} y={476} w={94} h={45} tex="\hat Z_T^{(k)}" size={26} />
    <T x={222} y={527} size={20} fill={C.muted}>同品牌训练条件</T><Wire d="M406 520H544V490" id={id} color={C.teal} /><M x={432} y={492} w={145} h={32} tex="c_k+p_T" size={22} color={C.teal} />
    <Wire d="M697 369V389M697 444V423" id={id} kind="train" /><M x={558} y={385} w={221} h={36} size={23} tex="\mathcal L_{\rm pred}+\lambda_m\mathcal L_{\rm mis}" color={C.red} />
    <Wire d="M760 349H795V75H829" id={id} color={C.blue} /><Wire d="M760 458H810V108H829" id={id} color={C.blue} />
    <ModuleTitle x={835} y={28} number="03" title="全类残差与联合表征" color={C.purple} />
    <M x={839} y={47} w={421} h={51} size={31} tex="\Delta_k=\hat Z_T^{(k)}-Z_T" />
    {[0, 1, 2].map((v, i) => <Matrix key={v} x={859 + i * 133} y={109} w={112} h={37} candidate={v} />)}
    <rect x={881} y={154} width={12} height={12} fill="#427dc1" /><T x={900} y={167} size={19}>−</T><rect x={928} y={154} width={12} height={12} fill="#e6e7ed" /><T x={947} y={167} size={19}>0</T><rect x={975} y={154} width={12} height={12} fill="#ce7d84" /><T x={994} y={167} size={19}>+</T><T x={1080} y={167} size={19} fill={C.muted}>k = 1,…,K</T><Wire d="M1046 174V188" id={id} color={C.purple} />
    <M x={844} y={189} w={415} h={49} tex="q_k=\sigma(-\Delta_k/T)" size={31} /><T x={1047} y={260} size={20} anchor="middle" fill={C.muted}>逐元素单调递减 · T &gt; 0</T>
    <Wire d="M1046 269V284" id={id} color={C.purple} /><M x={836} y={287} w={427} h={50} tex="q'_k=G_\eta(\operatorname{Flatten}(q_k))" size={28} />
    <T x={1047} y={358} size={20} anchor="middle" fill={C.purple}>每候选展平 → 同一个投影器</T><Wire d="M1046 365V379" id={id} color={C.purple} />
    <M x={838} y={383} w={428} h={50} tex="h=[z_f;q'_1;\ldots;q'_K]" size={30} /><Tokens x={884} y={439} w={325} n={10} h={22} color={C.purple} />
    <Wire d="M1046 468V478" id={id} color={C.purple} /><M x={910} y={478} w={271} h={52} tex="\tilde h=F_\omega(h)" size={33} />
    <ModuleTitle x={1332} y={28} number="04" title="互反几何与拒识" color={C.gold} />
    <ConceptSpace x={1350} y={55} w={377} h={117} compact /><T x={1538} y={193} size={20} anchor="middle" fill={C.muted}>互反点 r_k · 概念投影</T>
    <Wire d="M1184 504H1314V229H1350" id={id} color={C.purple} /><Wire d="M1538 197V211" id={id} color={C.gold} />
    <M x={1345} y={212} w={390} h={52} tex="s_k=S(\tilde h,r_k)" size={33} />
    <Wire d="M1675 262V279" id={id} kind="train" /><M x={1607} y={279} w={130} h={35} tex="\mathcal L_{\rm rec}" size={23} color={C.red} />
    <T x={1343} y={295} size={20} fill={C.muted}>S、L_rec 形式待定</T><ScoreBars x={1360} y={304} w={350} h={24} />
    <M x={1340} y={359} w={400} h={51} tex="k^*=\arg\max_k s_k" size={30} /><Wire d="M1540 410V422" id={id} color={C.gold} />
    <path d="M1540 424l175 37-175 37-175-37z" fill="#b47b36" fillOpacity=".04" stroke={C.gold} strokeWidth="1.5" />
    <M x={1410} y={432} w={260} h={50} tex="s_{k^*}\ge\tau_{k^*}\,?" size={30} />
    <Wire d="M1365 461H1340V517H1380" id={id} color={C.teal} /><Wire d="M1715 461H1740V517H1694" id={id} color={C.red} />
    <T x={1382} y={524} size={23} fill={C.teal}>Known k*</T><T x={1566} y={524} size={24} fill={C.red}>Unknown</T><T x={1350} y={498} size={19} fill={C.teal}>是</T><T x={1715} y={498} size={19} fill={C.red}>否</T>
  </g>;
}
function Hierarchical({ id }: { id: string }) {
  const lanes = [{ y: 48, name: 'ResNet-18', subtitle: 'Spatial texture / 空间纹理', a: 'Conv + BN + ReLU', b: 'Residual block' }, { y: 213, name: 'Time Transformer', subtitle: 'Temporal tokens / 时间', a: 'Self-Attention', b: 'FFN (MLP)' }, { y: 378, name: 'Frequency Transformer', subtitle: 'Spectral tokens / 频率', a: 'Self-Attention', b: 'FFN (MLP)' }];
  return <g>
    <T x={0} y={25} size={23} fill={C.teal} weight={600}>01 / OPEN-RFNET</T>
    <T x={0} y={88} size={25}>完整 STFT · X</T><Spectrum x={6} y={110} w={209} h={136} id={id} /><T x={0} y={283} size={21} fill={C.muted}>时间 → / 频率 ↑</T>
    <Wire d="M216 176H263V107H300M263 107V437H300M263 272H300" id={id} color={C.teal} />
    {lanes.map((lane, i) => <g key={lane.name}>
      <Box x={305} y={lane.y} w={643} h={122} color={C.teal} />
      {i === 0 ? <Tensor x={333} y={lane.y + 43} w={54} h={53} /> : <Tokens x={323} y={lane.y + 49} w={88} h={34} n={4} color={C.teal} />}
      {i === 2 ? <g><T x={442} y={lane.y + 36} size={28} weight={600}>Frequency</T><T x={442} y={lane.y + 70} size={28} weight={600}>Transformer</T><T x={442} y={lane.y + 106} size={24} fill={C.muted}>频率 token</T></g> : <g><T x={442} y={lane.y + 43} size={29} weight={600}>{lane.name}</T><T x={442} y={lane.y + 84} size={25} fill={C.muted}>{i === 0 ? '空间纹理' : '时间 token'}</T></g>}
      <path d={`M709 ${lane.y + 16}v91`} stroke={C.teal} strokeOpacity=".25" /><T x={730} y={lane.y + 45} size={21}>{lane.a}</T><T x={730} y={lane.y + 84} size={22}>{lane.b}</T>
      <Wire d={`M949 ${lane.y + 61}H1002`} id={id} color={C.teal} />
    </g>)}
    <Box x={1006} y={48} w={68} h={452} color={C.teal}><T x={1040} y={259} size={28} anchor="middle">融</T><T x={1040} y={299} size={28} anchor="middle">合</T></Box>
    <Wire d="M1076 274H1102V120H1132M1102 274V361H1132" id={id} color={C.teal} />
    <Box x={1135} y={90} w={78} h={63} color={C.teal}><M x={1135} y={95} w={78} tex="P_c" size={32} /></Box><Box x={1135} y={330} w={78} h={63} color={C.purple}><M x={1135} y={335} w={78} tex="P_f" size={32} /></Box>
    <T x={1174} y={74} size={21} anchor="middle" fill={C.muted}>MLP</T><T x={1174} y={315} size={21} anchor="middle" fill={C.muted}>MLP</T>
    <Wire d="M1215 121H1245" id={id} color={C.teal} /><Wire d="M1215 362H1245" id={id} color={C.purple} />
    <Tokens x={1249} y={105} w={103} h={29} n={4} color={C.teal} /><Tokens x={1249} y={345} w={103} h={29} n={4} color={C.purple} />
    <M x={1264} y={52} w={70} tex="z_c" size={35} /><M x={1264} y={291} w={70} tex="z_f" size={35} />
    <Wire d="M1354 121H1384" id={id} color={C.teal} /><Wire d="M1354 362H1384" id={id} color={C.purple} />
    <Box x={1388} y={91} w={136} h={62} color={C.teal}><T x={1456} y={130} size={24} anchor="middle">Linear head</T></Box><Box x={1388} y={331} w={136} h={62} color={C.purple}><T x={1456} y={370} size={24} anchor="middle">Linear head</T></Box>
    <Wire d="M1526 121H1570" id={id} kind="train" /><Wire d="M1526 362H1550" id={id} kind="train" />
    <M x={1577} y={93} w={140} tex="\mathcal L_c" size={36} color={C.red} /><M x={1555} y={331} w={203} h={66} tex="\mathcal L_f+\lambda_i\mathcal L_{\rm intra}" size={28} color={C.red} />
    <T x={1646} y={172} size={25} anchor="middle">品牌粗监督</T><T x={1652} y={421} size={25} anchor="middle">型号细监督</T>
    <circle cx={1368} cy={362} r={4.5} fill={C.purple} /><Wire d="M1368 362V479H1717" id={id} color={C.purple} /><T x={1440} y={465} size={25} fill={C.purple}>→ 03 全类拼接 h</T>
    <T x={2} y={407} size={27}>层级提供监督粒度</T><T x={0} y={448} size={25} fill={C.muted}>品牌 z_c：辅助监督</T><T x={0} y={489} size={25} fill={C.purple}>型号 z_f：联合表征输入</T><T x={1040} y={529} size={21} anchor="middle" fill={C.muted}>骨干融合特征</T>
  </g>;
}
function Predictive({ id }: { id: string }) {
  return <g>
    <T x={0} y={25} size={23} fill={C.blue} weight={600}>02 / CLASS-CONDITIONAL PREDICTION</T>
    <T x={0} y={74} size={25}>完整 X</T><Spectrum x={6} y={92} w={215} h={124} id={id} />
    <T x={0} y={322} size={25}>遮盖 X_C</T><Spectrum x={6} y={340} w={215} h={124} id={id} masked />
    <Wire d="M102 219V283" id={id} color={C.muted} /><T x={123} y={265} size={22} fill={C.muted}>Block Masking</T>
    <Wire d="M224 145H310" id={id} color={C.blue} /><Wire d="M224 390H310" id={id} color={C.blue} />
    <Box x={314} y={97} w={261} h={99}><Tensor x={330} y={125} w={25} h={26} color={C.blue} /><T x={382} y={137} size={24}>Target Encoder</T><T x={329} y={177} size={22} fill={C.muted}>完整 X · stop-grad</T></Box>
    <Box x={314} y={342} w={261} h={99}><Tensor x={330} y={370} w={25} h={26} color={C.blue} /><T x={382} y={382} size={22}>Context Encoder</T><T x={329} y={422} size={22} fill={C.muted}>Masked sparse CNN</T></Box>
    <Wire d="M440 340V199" id={id} kind="ema" /><T x={462} y={266} size={26} fill={C.blue}>EMA</T><T x={462} y={298} size={20} fill={C.muted}>参数更新</T>
    <Wire d="M577 145H621" id={id} color={C.blue} /><Tokens x={626} y={130} w={171} n={12} h={29} selected />
    <Wire d="M801 145H845" id={id} color={C.blue} /><Box x={849} y={97} w={236} h={99} color={C.blue}><T x={967} y={136} size={27} anchor="middle">Select p_T</T><T x={967} y={175} size={25} anchor="middle">仅遮盖目标位置</T></Box>
    <Wire d="M1087 145H1158" id={id} color={C.blue} /><Tokens x={1164} y={129} w={238} n={6} h={30} />
    <M x={1230} y={65} w={100} tex="Z_T" size={38} /><T x={1165} y={202} size={24} fill={C.muted}>同一组位置 · 同一顺序</T>
    <Wire d="M577 390H613" id={id} color={C.blue} /><Tokens x={618} y={374} w={156} n={6} h={30} /><M x={657} y={316} w={78} tex="F_C" size={34} />
    <Wire d="M778 390H791V352H838" id={id} color={C.blue} />
    <Box x={819} y={291} w={386} h={217} color={C.blue}>
      <T x={1012} y={326} size={29} anchor="middle" weight={600}>RF Predictor</T>
      <Box x={840} y={343} w={343} h={40} color={C.teal}><T x={1012} y={372} size={25} anchor="middle">Conditional fusion</T></Box>
      <Box x={847} y={394} w={329} h={40}><T x={1012} y={423} size={25} anchor="middle">DW Conv + BN + ReLU</T></Box>
      <Box x={840} y={447} w={343} h={40} color={C.gold}><T x={1012} y={476} size={25} anchor="middle">MLP projection</T></Box>
      <Wire d="M1012 384V392" id={id} color={C.blue} /><Wire d="M1012 435V445" id={id} color={C.blue} />
    </Box>
    <Wire d="M1185 467H1230V390H1295" id={id} color={C.blue} /><Tokens x={1301} y={374} w={240} n={6} h={30} /><M x={1362} y={311} w={120} tex="\hat Z_T^{(k)}" size={38} />
    <Wire d="M1403 145H1604V230H1700" id={id} color={C.blue} /><Wire d="M1544 390H1623V286H1700" id={id} color={C.blue} />
    <T x={1650} y={195} size={25} anchor="middle" fill={C.purple}>→ 03</T><T x={1650} y={327} size={22} anchor="middle">有符号残差</T>
    <Wire d="M1170 166H1135V255H1162" id={id} kind="train" /><Wire d="M1524 373V258H1518" id={id} kind="train" />
    <M x={1167} y={231} w={352} h={54} tex="\mathcal L_{\rm pred}+\lambda_m\mathcal L_{\rm mis}" size={31} color={C.red} />
    <Box x={615} y={451} w={161} h={55} color={C.teal}><M x={615} y={451} w={161} h={55} tex="c_k\ ;\ p_T" size={30} color={C.teal} /></Box><Wire d="M778 478H806V374H838" id={id} color={C.teal} />
    <T x={315} y={495} size={22} fill={C.teal}>Class + mask-position</T><T x={315} y={529} size={22}>训练：正确 c_y / 同品牌困难错配 c_k</T>
    <T x={1278} y={452} size={26} fill={C.blue}>推理：k = 1,…,K</T><T x={1278} y={493} size={24}>保留 Target 与全部候选前向</T>
  </g>;
}
function Residuals({ id }: { id: string }) {
  const ys = [150, 285, 420];
  return <g>
    <M x={0} y={0} w={425} h={60} tex="\Delta_k=\hat Z_T^{(k)}-Z_T" size={34} /><M x={427} y={0} w={239} h={60} tex="q_k=\sigma(-\Delta_k/T)" size={29} />
    <T x={744} y={40} size={27} anchor="middle">Flatten</T><M x={879} y={0} w={437} h={60} tex="q'_k=G_\eta(\operatorname{Flatten}(q_k))" size={29} color={C.purple} /><M x={1341} y={0} w={405} h={62} tex="h=[z_f;q'_1;\ldots;q'_K]" size={31} />
    <T x={0} y={90} size={23} fill={C.muted}>同一 Z_T · 相同目标位置</T><T x={524} y={90} size={23} anchor="middle" fill={C.purple}>逐元素 · (0,1)</T><T x={745} y={90} size={23} anchor="middle" fill={C.muted}>每候选完整展平</T><T x={1027} y={90} size={25} anchor="middle" fill={C.purple}>共享参数 η</T>
    <Box x={926} y={111} w={202} h={377} color={C.purple} />
    {ys.map((y, i) => <g key={y}>
      <M x={0} y={y - 8} w={202} h={66} tex={`\\hat Z_T^{(${i === 2 ? 'K' : i + 1})}-Z_T`} size={30} /><Wire d={`M205 ${y + 32}H230`} id={id} color={C.purple} /><Matrix x={236} y={y} w={143} h={64} candidate={i} /><Wire d={`M382 ${y + 32}H444`} id={id} color={C.purple} />
      <Matrix x={451} y={y} w={143} h={64} candidate={i} q /><Wire d={`M598 ${y + 32}H669`} id={id} color={C.purple} /><Flattened x={676} y={y + 18} candidate={i} />
      <Wire d={`M825 ${y + 32}H943`} id={id} color={C.purple} /><path d={`M946 ${y + 32}h162`} stroke={C.purple} strokeWidth="2" />
      {[0, 1, 2, 3, 4].map(j => <path key={j} d={`M${961 + j * 29} ${y + 9}v46`} stroke={C.purple} strokeWidth={j === 2 ? 3 : 1.5} strokeOpacity={.25 + j * .09} />)}
      <Wire d={`M1110 ${y + 32}H1183`} id={id} color={C.purple} /><Tokens x={1190} y={y + 17} w={88} h={27} n={4} color={C.purple} /><M x={1192} y={y - 34} w={85} h={40} tex={`q'_{${i === 2 ? 'K' : i + 1}}`} size={28} color={C.purple} />
      <Wire d={`M1280 ${y + 32}H${1310 + i * 17}V${206 + i * 57}H1420`} id={id} color={C.purple} />
    </g>)}
    <T x={306} y={264} size={28} anchor="middle" fill={C.muted}>⋮</T><T x={306} y={399} size={28} anchor="middle" fill={C.muted}>⋮</T>
    <Wire d="M1410 82H1557V115" id={id} color={C.purple} /><M x={1303} y={55} w={113} h={48} tex="z_f" size={33} color={C.purple} />
    {[{ y: 119, tex: 'z_f', color: C.teal }, { y: 177, tex: "q'_1", color: C.purple }, { y: 234, tex: "q'_2", color: C.purple }, { y: 291, tex: "\\ldots\\ ;\\ q'_K", color: C.purple }].map(slot => <Box key={slot.y} x={1424} y={slot.y} w={268} h={48} color={slot.color}><M x={1430} y={slot.y - 2} w={110} h={48} tex={slot.tex} size={27} /><Tokens x={1550} y={slot.y + 10} w={117} n={4} h={23} color={slot.color} /></Box>)}
    <T x={1557} y={368} size={22} anchor="middle" fill={C.muted}>固定顺序 · 全部已知类别</T><Wire d="M1557 375V395" id={id} color={C.purple} />
    <Box x={1424} y={401} w={268} h={63} color={C.purple}><M x={1424} y={405} w={268} h={55} tex="\tilde h=F_\omega(h)" size={36} /></Box>
    <Wire d="M1557 466V494H1721" id={id} color={C.purple} /><T x={1650} y={529} size={24} anchor="middle" fill={C.gold}>→ 04 互反评分</T>
    <rect x={236} y={499} width={12} height={12} fill="#427dc1" /><T x={254} y={513} size={21}>−</T><rect x={280} y={499} width={12} height={12} fill="#e6e7ed" /><T x={298} y={513} size={21}>0</T><rect x={324} y={499} width={12} height={12} fill="#ce7d84" /><T x={342} y={513} size={21}>+</T><M x={416} y={492} w={600} h={42} tex="q(-a)>\tfrac12>q(a),\quad a>0,\ T>0" size={28} /><T x={1040} y={522} size={21} fill={C.muted}>公式性质</T>
  </g>;
}
function ConceptSpace({ x, y, w, h, compact = false }: { x: number; y: number; w: number; h: number; compact?: boolean }) {
  const clusters = [[.19, .34, C.teal], [.75, .3, C.blue], [.45, .75, C.muted]] as const;
  return <g>
    <path d={`M${x} ${y + h}H${x + w}M${x} ${y + h}V${y}`} stroke="#b9c6ce" fill="none" strokeWidth="1.3" />
    {!compact && <g>{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${x + (i + 1) * w / 10} ${y}v${h}`} stroke="#d9e1e5" strokeWidth=".75" />)}{Array.from({ length: 5 }, (_, i) => <path key={i} d={`M${x} ${y + (i + 1) * h / 6}h${w}`} stroke="#d9e1e5" strokeWidth=".75" />)}</g>}
    {clusters.map(([a, b, color], c) => <g key={color}>
      {[1, 1.45, 1.9].map(s => <ellipse key={s} cx={x + a * w} cy={y + b * h} rx={w * .055 * s} ry={h * .1 * s} fill="none" stroke={color} strokeOpacity=".15" strokeWidth="1" transform={`rotate(${c * 23 - 15} ${x + a * w} ${y + b * h})`} />)}
      {Array.from({ length: compact ? 5 : 13 }, (_, i) => <circle key={i} cx={x + (a + Math.cos(i * 2.4 + c) * (.025 + i % 3 * .016)) * w} cy={y + (b + Math.sin(i * 2.4) * (.035 + i % 4 * .022)) * h} r={compact ? 3.6 : 5.3} fill={color} fillOpacity={.5 + i % 3 * .2} />)}
    </g>)}
    {[[.4, .22], [.79, .68], [.24, .78]].map(([a, b], i) => <g key={a}><path d={`M${x + a * w} ${y + b * h - (compact ? 8 : 13)}l${compact ? 8 : 13} ${compact ? 15 : 25}h-${compact ? 16 : 26}z`} fill={C.gold} />{!compact && <T x={x + a * w + 21} y={y + b * h + 10} size={25} fill={C.gold}>{i === 2 ? 'r_K' : `r_${i + 1}`}</T>}</g>)}
    {!compact && <g>{[[.2, .34], [.84, .84]].map(([a, b]) => <g key={a}><circle cx={x + a * w} cy={y + b * h} r={11} fill="none" stroke={C.red} strokeWidth="2" /><path d={`M${x + a * w - 4} ${y + b * h - 4}l8 8m0-8-8 8`} stroke={C.red} strokeWidth="2" /></g>)}<T x={x + .13 * w} y={y + .17 * h} size={23} fill={C.red}>未知可与已知重叠</T></g>}
  </g>;
}
function ScoreBars({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return <g>{[.52, .88, .47, .66].map((v, i) => <g key={i}><rect x={x + i * w / 4 + 8} y={y + h * (1 - v)} width={w / 4 - 30} height={h * v} fill={i === 1 ? C.gold : '#b7c6d2'} /><T x={x + i * w / 4 + w / 8 - 7} y={y + h + 25} size={19} anchor="middle" fill={C.muted}>{['s₁', 's₂', '…', 's_K'][i]}</T></g>)}</g>;
}
function Geometry({ id }: { id: string }) {
  return <g>
    <T x={0} y={25} size={23} fill={C.gold} weight={600}>04 / RECIPROCAL GEOMETRY</T><T x={0} y={107} size={25} fill={C.purple}>来自全类联合表征</T>
    <M x={0} y={133} w={267} h={65} tex="[z_f;q'_1;\ldots;q'_K]" size={29} /><Wire d="M131 202V236" id={id} color={C.purple} />
    <Box x={50} y={244} w={163} h={68} color={C.purple}><M x={50} y={250} w={163} tex="F_\omega" size={37} /></Box><Wire d="M131 314V352" id={id} color={C.purple} /><M x={85} y={354} w={93} h={63} tex="\tilde h" size={43} />
    <Wire d="M182 385H274V278H647" id={id} color={C.purple} /><T x={307} y={56} size={26}>类别外建模 · 概念投影</T><ConceptSpace x={310} y={83} w={671} h={374} />
    <path d="M675 278l10-10 10 10-10 10z" fill={C.purple} stroke={C.ink} strokeWidth="1.3" /><M x={700} y={249} w={80} h={55} tex="\tilde h" size={37} />
    <Wire d="M698 278H1012V112H1111" id={id} color={C.purple} /><T x={323} y={503} size={24} fill={C.muted}>三角：互反点　圆点：示意特征　⊗：未知</T>
    <T x={1120} y={28} size={23} fill={C.gold}>同一 h̃</T><Tokens x={1428} y={6} w={168} n={6} h={24} color={C.gold} /><M x={1603} y={0} w={90} h={47} tex="r_k" size={29} color={C.gold} /><Wire d="M1510 37V66" id={id} color={C.gold} />
    <Box x={1117} y={69} w={610} h={85} color={C.gold}><M x={1117} y={82} w={610} h={61} tex="s_k=S(\tilde h,r_k)" size={42} /></Box>
    <Wire d="M1685 155V175" id={id} kind="train" /><M x={1631} y={176} w={106} h={36} tex="\mathcal L_{\rm rec}" size={28} color={C.red} /><T x={1120} y={195} size={25} fill={C.muted}>S 与 L_rec 的具体形式待定</T>
    <ScoreBars x={1145} y={218} w={560} h={51} /><M x={1120} y={300} w={610} h={61} tex="k^*=\arg\max_k s_k" size={38} /><Wire d="M1420 361V378" id={id} color={C.gold} />
    <path d="M1420 379l224 47-224 47-224-47z" fill={C.gold} fillOpacity=".035" stroke={C.gold} strokeWidth="1.8" /><M x={1240} y={397} w={360} h={55} tex="s_{k^*}\ge\tau_{k^*}\,?" size={37} />
    <Wire d="M1195 426H1137V510H1180" id={id} color={C.teal} /><Wire d="M1645 426H1734V510H1696" id={id} color={C.red} /><T x={1146} y={483} size={23} fill={C.teal}>≥ · 接受</T><T x={1617} y={483} size={23} fill={C.red}>&lt; · 拒识</T><T x={1188} y={520} size={27} fill={C.teal}>Known · 型号 k*</T><T x={1496} y={520} size={27} fill={C.red}>Unknown</T>
  </g>;
}
function MiniMap({ step }: { step: number }) {
  return <svg className="arch-minimap" viewBox="0 0 300 102" aria-label={`全局定位：${steps[step]}`}>
    <g fill="none" stroke="#bac7d0" strokeWidth="1.5"><path d="M10 51h25m91-27h24m-24 53h24m66-26h25" /><rect x="35" y="8" width="91" height="35" /><rect x="35" y="60" width="91" height="35" /><rect x="150" y="8" width="66" height="87" /><rect x="241" y="8" width="56" height="87" /></g>
    {[[35, 8, 91, 35, C.teal], [35, 60, 91, 35, C.blue], [150, 8, 66, 87, C.purple], [241, 8, 56, 87, C.gold]].map(([x, y, w, h, color], i) => <g key={i}><rect x={x} y={y} width={w} height={h} fill={String(color)} fillOpacity={step === i + 1 ? .16 : .035} stroke={step === i + 1 ? String(color) : 'none'} strokeWidth="2.5" /><T x={Number(x) + Number(w) / 2} y={Number(y) + Number(h) / 2 + 7} size={19} anchor="middle" fill={step === i + 1 ? String(color) : C.muted}>{String(i + 1).padStart(2, '0')}</T></g>)}
  </svg>;
}
export default function Architecture({ step, replayKey }: ChapterProps) {
  const focus = Math.max(0, Math.min(4, Math.trunc(step)));
  const id = `architecture-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const camera = useRef<SVGSVGElement>(null);
  const cameraX = useRef(focus * 1900);
  // Semantic zoom: each atlas region expands the same scientific relationships.
  // Animate only the local SVG camera, without rerendering sampled cells per frame.
  // Direct URL entry starts at its destination; rapid steps interrupt the old move.
  useLayoutEffect(() => {
    const svg = camera.current;
    if (!svg) return;
    const from = cameraX.current, to = focus * 1900;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || from === to) {
      cameraX.current = to;
      svg.setAttribute('viewBox', `${to} 0 1760 540`);
      return;
    }
    svg.setAttribute('viewBox', `${from} 0 1760 540`);
    const start = performance.now();
    let frame = 0;
    const move = (now: number) => {
      const t = Math.min(1, (now - start) / 400);
      cameraX.current = from + (to - from) * (1 - (1 - t) ** 3);
      svg.setAttribute('viewBox', `${cameraX.current} 0 1760 540`);
      if (t < 1) frame = requestAnimationFrame(move);
    };
    frame = requestAnimationFrame(move);
    return () => cancelAnimationFrame(frame);
  }, [focus, replayKey]);
  const panels = [<Overview id={id} />, <Hierarchical id={id} />, <Predictive id={id} />, <Residuals id={id} />, <Geometry id={id} />];
  return <section className="chapter chapter-architecture" aria-label="四个模块，一条完整证据链" data-focus={focus} data-replay={replayKey}>
    <div className="arch-heading"><h1>四个模块，一条完整证据链</h1><p>Hierarchical Predictive Reciprocal Learning</p></div><MiniMap step={focus} />
    <p className="arch-explanation" aria-live="polite">{explanations[focus]}</p>
    <div className="arch-route" aria-label="方法路径与当前焦点">{['RF / STFT', '01 层级判别', '02 条件预测', '03 全类残差 → Fω', '04 互反决策'].map((label, i) => <span key={label} data-active={focus === 0 || focus === i} style={{ '--route-color': [C.muted, C.teal, C.blue, C.purple, C.gold][i] } as CSSProperties}>{label}{i < 4 && <b>→</b>}</span>)}</div>
    <svg ref={camera} className="arch-scientific-map" viewBox={`${focus * 1900} 0 1760 540`} role="img" aria-labelledby={`${id}-title ${id}-desc`}>
      <title id={`${id}-title`}>{steps[focus]}，最终架构原理示意</title>
      <desc id={`${id}-desc`}>完整 STFT 分别进入 Open-RFNet 与 Target；Block Masking 谱图进入 Context。Context 以 EMA 更新 stop-grad Target。仅选遮盖目标位置。全部已知候选预测减目标，经逐元素 Sigmoid、逐候选 Flatten、同一个共享 Gη，和分类头前 z_f 全类拼接，再经 Fω。联合特征与互反点逐类评分，先 argmax，再以赢家类别阈值判断，大于等于接受，否则拒识。评分、损失具体形式待定，图形不是实测结果。</desc>
      <defs>
        {[...Object.values(C), 'train', 'ema'].map(color => <marker key={color} id={`${id}-${color.replace('#', '')}`} viewBox="0 0 10 8" refX="9" refY="4" markerWidth="8" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 4 0 8z" fill={color === 'train' ? C.red : color === 'ema' ? C.blue : color} /></marker>)}
        <pattern id={`${id}-mask`} width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#d8e0e5" /><path d="M-2 2l4-4M0 8l8-8M6 10l4-4" stroke="#9dabb8" strokeWidth="1.2" /></pattern>
      </defs>
      <g className="arch-camera">{panels.map((panel, i) => <g key={i} transform={`translate(${i * 1900} 0)`} aria-hidden={focus !== i}>{panel}</g>)}</g>
    </svg>
    <div className="arch-legend"><span><i className="arch-line" />特征 / 推理流</span><span><i className="arch-line arch-training" />训练监督</span><span><i className="arch-line arch-ema" />Context → Target 参数 EMA</span><strong>{focus === 0 ? '架构原理示意' : `${String(focus).padStart(2, '0')} / ${steps[focus]}`}</strong></div>
    <p className="arch-footnote">原理示意，非实测输出；格数不代表模型维度。{focus === 3 ? 'q 是有符号逐元素单调递减变换，不是类别概率；不预设残差排序。' : focus === 4 ? '推理保留 Target 与全部候选；无标签输入、EMA 更新或损失反传。' : '层与投影细节、评分 S 及损失具体形式待定；设计收益仍是研究假设。'}</p>
  </section>;
}
