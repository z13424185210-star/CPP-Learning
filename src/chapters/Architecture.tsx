import { useId, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Formula } from '../components/Science';
import type { ChapterProps } from '../types';
import './Architecture.css';

const colors = {
  ink: '#182d3b', muted: '#526879', teal: '#08787b', blue: '#2c5f9e',
  purple: '#69469c', gold: '#90551f', red: '#aa4058', green: '#326b4a',
};
type Tone = keyof typeof colors;
type Point = readonly [number, number];
type Shot = { x: number; y: number; zoom: number };

const width = 1760;
const height = 640;
const shots: Shot[] = [
  { x: 880, y: 320, zoom: 1 },
  { x: 474, y: 162, zoom: 1.76 },
  { x: 480, y: 420, zoom: 1.47 },
  { x: 1115, y: 346, zoom: 1.25 },
  { x: 1260, y: 344, zoom: 1.2 },
];
const steps = ['双流总览', '层级判别', '类别条件预测', '全类别有符号残差', '互反评分与拒识'];
const speakingSeconds = [8, 20, 30, 36, 26];
const cameraEnds = [645, 645, 645, 340, 360];
const motionEnds = [740, 1040, 1340, 730, 730];
const explanations = [
  '同一完整谱图产生细判别特征与类别条件预测证据，两路汇入同一个联合表征。',
  '空间、时间和频率三路先融合。型号线性头前的细特征分流到全类拼接。',
  '完整视图定义遮盖位置的潜在目标，遮盖视图与类别、位置条件共同生成同位预测。',
  '逐候选保留有符号差异。每组差异逐元素变换、展平、共享投影，再按序并入联合特征。',
  '联合特征与各类互反点逐类评分。先取得分最高的类别，再读取该类自身的阈值。',
];
const notes = [
  '推理保留完整 Target 前向与全部已知候选。真实标签、损失和参数 EMA 属于训练路径。',
  'ResNet-18 使用卷积与残差块。时频分支各有 Self-Attention 与 FFN。品牌粗特征用于辅助监督。',
  '共同目标 Z_T 与正确及同品牌困难错配两种条件下的预测接入损失。蓝色 EMA 从 Context 指向 stop-grad Target。',
  '公式性质  q(−a) ＞ q(0) ＝ ½ ＞ q(a)，其中 a＞0、T＞0。图中按行展示 Flatten 的保序重排。',
  '示意中 s₂ 最高且低于自身阈值，落到 Unknown。等于赢家阈值时接受。S 与 L_rec 的具体形式待定。',
];

const frames = [
  { x: 8, y: 16, w: 192, h: 606, tone: 'muted' },
  { x: 236, y: 16, w: 692, h: 273, tone: 'teal' },
  { x: 236, y: 329, w: 692, h: 287, tone: 'blue' },
  { x: 974, y: 84, w: 403, h: 521, tone: 'purple' },
  { x: 1418, y: 84, w: 333, h: 521, tone: 'gold' },
] as const;

// The three slots show the first, second and last positions of the known-class order.
// Signs and picture sizes are drawing samples. They encode no model values or dimensions.
const candidates = [
  { label: '1', predictionY: 452, x: 1028, slot: 1089, signs: [-1, 0, 1, 1, -1, 0] },
  { label: '2', predictionY: 485, x: 1141, slot: 1166, signs: [0, 1, -1, 0, -1, 1] },
  { label: 'K', predictionY: 528, x: 1301, slot: 1311, signs: [1, -1, 0, -1, 1, 0] },
] as const;
type Candidate = typeof candidates[number];

const lines = {
  hierarchy: [102, 167, 232].map(y => `M180 260H214V${y}H249`),
  target: 'M180 260H224V397H249',
  masking: 'M157 298V351',
  maskedView: 'M105 392V425',
  context: 'M180 464H249',
  select: 'M442 397H482',
  targetTokens: 'M639 397H660',
  contextFeature: 'M442 481H558',
  classCondition: 'M460 555V545H600V535',
  positionCondition: 'M550 576H553V550H697V535',
  fineFeature: 'M815 207V65H961V488H985',
  fineFeaturePort: 'M985 488H996',
  targetToResidual: 'M756 397H937V150H985',
  predictionsToResidual: 'M915 485H950V174H985',
  joint: 'M1308 568H1400V274H1432',
  concept: 'M1400 274V197H1460',
  references: 'M1680 235V251',
  winner: 'M1561 384V391H1584V398',
  winnerScore: 'M1584 438V454',
  threshold: 'M1698 483H1682',
  accept: 'M1529 514V530H1508V548',
  reject: 'M1639 514V530H1658V548',
};

const sharedX = 1170;
const deltaY = 207;
const sigmoidY = 286;
const flatY = 342;
const projectedY = 439;
const predictionAt = (i: number) => 735 + i * 125;
const predictionRoute = (y: number) => `M748 481H769V${y}H812`;
const residualRoute = (y: number) => `M885 ${y}H915V485H950V174H985`;
const projectIn = (x: number) => `M${x} 350V361H${sharedX}V373`;
const projectOut = (x: number) => `M${sharedX} 411V420H${x}V430`;
const joinSlot = (c: Candidate) => `M${c.x} 449V459H${c.slot}V475`;

// Candidates overlap in time, but each result appears only when its packet arrives.
const residualTravel = { input: 100, sigmoid: 95, flatten: 95, projection: 85, concatenate: 60, fineFeature: 70, mapping: 38 };
const residualInputAt = (i: number) => 48 + i * 22;
const deltaAt = (i: number, j: number) => residualInputAt(i) + residualTravel.input + j * 4;
const sigmoidAt = (i: number, j: number) => deltaAt(i, j) + 36;
const flattenAt = (i: number, j: number) => sigmoidAt(i, j) + residualTravel.sigmoid + 22;
const projectionAt = (i: number) => 435 + i * 22;
const concatenateAt = (i: number) => projectionAt(i) + residualTravel.projection + 10;
const fineFeatureAt = 500;
const mappingAt = 635;
const mappedAt = mappingAt + residualTravel.mapping;

const conceptAt = 180;
const conceptTravel = 70;
const winnerAt = 407;
const winnerTravel = 53;
const rejectAt = 550;
const rejectTravel = 115;

function cue(step: number, at: number, duration = 0) {
  return { 'data-arch-cue': step, 'data-arch-at': at, 'data-arch-duration': duration };
}

function Text({ x, y, children, size = 26, tone = 'ink', center = false, end = false, bold = false }: {
  x: number; y: number; children: ReactNode; size?: number; tone?: Tone; center?: boolean; end?: boolean; bold?: boolean;
}) {
  return <text x={x} y={y} fontSize={size} fill={colors[tone]} textAnchor={center ? 'middle' : end ? 'end' : undefined} fontWeight={bold ? 650 : undefined}>{children}</text>;
}

function Eq({ x, y, w, h = 42, tex, size = 27, tone = 'ink' }: {
  x: number; y: number; w: number; h?: number; tex: string; size?: number; tone?: Tone;
}) {
  return <foreignObject x={x} y={y} width={w} height={h}>
    <div className='arch-math' style={{ fontSize: size, color: colors[tone] }}><Formula tex={tex} /></div>
  </foreignObject>;
}

function Box({ x, y, w, h, tone = 'muted', children }: {
  x: number; y: number; w: number; h: number; tone?: Tone; children?: ReactNode;
}) {
  return <g><rect x={x} y={y} width={w} height={h} rx='7' fill='#fafcfd' />
    <rect x={x} y={y} width={w} height={h} rx='7' fill={colors[tone]} fillOpacity='.065' stroke={colors[tone]} strokeOpacity='.48' strokeWidth='1.5' />
    {children}
  </g>;
}

function Wire({ id, d, tone = 'ink', kind = 'flow', arrow = true }: {
  id: string; d: string; tone?: Tone; kind?: 'flow' | 'training' | 'ema'; arrow?: boolean;
}) {
  const ink = kind === 'training' ? 'red' : kind === 'ema' ? 'blue' : tone;
  const dash = kind === 'training' ? '4 5' : kind === 'ema' ? '9 5' : undefined;
  return <path d={d} fill='none' stroke={colors[ink]} strokeWidth={kind === 'flow' ? 2.25 : 1.8} strokeDasharray={dash}
    strokeLinejoin='round' markerEnd={arrow ? `url(#${id}-${ink})` : undefined} />;
}

function Heading({ x, y, index, children }: { x: number; y: number; index: number; children: ReactNode }) {
  const tone = frames[index].tone;
  return <g>
    <Text x={x} y={y} size={23} tone={tone} bold>{`0${index}`}</Text>
    <Text x={x + 45} y={y} size={29} bold>{children}</Text>
  </g>;
}

const palette = ['#132b48', '#204368', '#336181', '#217d8a', '#48a399', '#9fbc89', '#e4d3a0'];
const spectrumCells = Array.from({ length: 40 * 20 }, (_, i) => {
  const x = i % 40;
  const y = Math.floor(i / 40);
  const noise = Math.abs(Math.sin(x * 73.13 + y * 17.17) * 437.11) % 1;
  const upper = Math.exp(-((y - 5 - Math.sin(x / 6)) ** 2) / 2) * (x < 15 || x > 25 ? .72 : .19);
  const lower = Math.exp(-((y - 14) ** 2) / 1.5) * (x > 11 && x < 33 ? .72 : .08);
  return { x, y, fill: palette[Math.min(6, Math.floor((.08 + noise * .22 + upper + lower) * 7))] };
});

function Spectrum({ y, masked, id }: { y: number; masked?: boolean; id: string }) {
  return <g transform={`translate(30 ${y})`} aria-label={masked ? '同一样本的遮盖谱图，原理示意' : '完整 STFT 谱图，原理示意'}>
    <use href={`#${id}-spectrum`} />
    {masked && <g fill={`url(#${id}-mask)`} stroke='#f7fafc' strokeWidth='1.3'>
      <rect x='21' y='13' width='24' height='28' /><rect x='80' y='7' width='24' height='22' /><rect x='111' y='44' width='27' height='24' />
    </g>}
    <rect width='150' height='76' fill='none' stroke='#38586e' strokeWidth='1.1' />
  </g>;
}

function Strip({ x, y, w = 70, h = 15, tone = 'blue', variant = 0 }: {
  x: number; y: number; w?: number; h?: number; tone?: Tone; variant?: number;
}) {
  const cell = w / 3;
  return <g>{[0, 1, 2].map(i => <g key={i} transform={`translate(${x + i * cell} ${y - h / 2})`}>
    <path d={`M0 0l3-3h${cell - 5}l-3 3z`} fill={colors[tone]} fillOpacity='.19' stroke={colors[tone]} strokeWidth='.8' />
    <rect width={cell - 5} height={h} rx='2' fill={colors[tone]} fillOpacity={.10 + ((i + variant) % 3) * .11} stroke={colors[tone]} strokeWidth='1.15' />
    <path d={`M4 4h${cell - 13}`} stroke={colors[tone]} strokeOpacity='.63' />
  </g>)}</g>;
}

function Tensor({ x, y }: { x: number; y: number }) {
  return <g transform={`translate(${x} ${y})`} stroke={colors.teal} strokeWidth='1.15'>
    {[2, 1, 0].map(i => <g key={i} transform={`translate(${i * 4} ${-i * 4})`}>
      <path d='M0 0l5-4h27l-5 4z' fill='#c6e4e3' /><path d='M27 0l5-4v23l-5 4z' fill='#afd2d3' />
      <rect width='27' height='23' rx='1' fill='#dfefed' /><path d='M3 7h21M3 12h21M3 17h21' opacity='.53' />
    </g>)}
  </g>;
}

function Input({ id }: { id: string }) {
  return <g>
    <Text x={30} y={54} size={29} bold>RF 观测</Text>
    <g fill='none' stroke={colors.ink} strokeWidth='1.8'>
      <path d='M89 86h20l8 7-8 7H89l-8-7zM84 89L62 77m50 12 22-12m-50 20-22 12m50-12 22 12' />
      {[[62, 77], [134, 77], [62, 109], [134, 109]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r='9' />)}
    </g>
    <path d='M29 130q6-13 12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0t12 0' fill='none' stroke={colors.blue} strokeWidth='1.9' />
    <Text x={105} y={165} size={26} center>I/Q → STFT</Text>
    <Wire id={id} d='M105 173V215' tone='muted' />
    <Text x={30} y={209} size={18} tone='muted'>原理示意</Text>
    <Spectrum id={id} y={222} />
    <Text x={35} y={327} size={26} bold>完整 X</Text>
    <Wire id={id} d={lines.masking} tone='muted' />
    <Box x={30} y={351} w={150} h={41}><Text x={105} y={379} size={24} center>块遮盖</Text></Box>
    <Wire id={id} d={lines.maskedView} tone='muted' />
    <Spectrum id={id} y={426} masked />
    <Text x={32} y={533} size={26} bold>遮盖 X<tspan baselineShift='sub' fontSize='17'>C</tspan></Text>
    <Text x={32} y={568} size={22} tone='muted'>同一 RF 样本</Text>
  </g>;
}

const lanes = [
  { name: 'ResNet-18', domain: null, detail: 'Conv + BN + ReLU · Residual block', y: 102 },
  { name: 'Time Transformer', domain: 'Time', detail: '时间 token · Self-Attention · FFN', y: 167 },
  { name: 'Frequency Transformer', domain: 'Frequency', detail: '频率 token · Self-Attention · FFN', y: 232 },
];

function Hierarchical({ id, overview }: { id: string; overview: boolean }) {
  const heads = [
    { y: 114, sub: 'c', name: '品牌', tone: 'teal' },
    { y: 207, sub: 'f', name: '型号', tone: 'purple' },
  ] as const;
  return <g>
    <Heading x={252} y={54} index={1}>层级判别</Heading>
    <Text x={910} y={53} size={24} tone='teal' end>Open-RFNet</Text>
    {lanes.map(({ name, domain, detail, y }, i) => <g key={name}>
      <Wire id={id} d={`M549 ${y}H578`} tone='teal' />
      <Box x={249} y={y - 26} w={300} h={52} tone='teal'>
        {i === 0 ? <Tensor x={261} y={y - 9} /> : <Strip x={257} y={y} w={51} h={15} tone='teal' variant={i} />}
        <g className='arch-lane-name'>
          {overview && domain ? (
            <Text x={320} y={y - 4} size={24} bold>
              <tspan>{`${domain} `}</tspan><tspan x={320} dy={23}>Transformer</tspan>
            </Text>
          ) : <Text x={314} y={y + 8} size={overview ? 26 : 21} bold>{name}</Text>}
        </g>
        <g className='arch-detail' data-detail='1'><Text x={314} y={y + 17} size={13.5} tone='muted'>{detail}</Text></g>
      </Box>
      {overview && <circle cx={549} cy={y} r='3.5' fill={colors.teal} />}
    </g>)}
    <Box x={578} y={76} w={71} h={182} tone='teal'>
      <Text x={613} y={158} size={24} center bold>融合</Text>
      <Text x={613} y={183} size={18} tone='teal' center>Fusion</Text>
    </Box>
    {heads.map(({ y, sub, name, tone }) => <g key={sub}>
      <Wire id={id} d={`M649 167H663V${y}H677`} tone={tone} />
      <Box x={677} y={y - 19} w={51} h={38} tone={tone}><Eq x={677} y={y - 21} w={51} tex={`P_${sub}`} size={26} tone={tone} /></Box>
      <Wire id={id} d={`M728 ${y}H746`} tone={tone} />
      <Eq x={744} y={y - 50} w={59} h={38} tex={`z_${sub}`} size={32} tone={tone} />
      <Strip x={747} y={y} w={60} h={16} tone={tone} />
      <Wire id={id} d={`M805 ${y}H831`} tone={tone} />
      <Box x={831} y={y - 19} w={80} h={38} tone={tone}><Text x={871} y={y + 7} size={20} center>线性头</Text></Box>
      <Text x={871} y={y - 25} size={19} tone={tone} center>{name}</Text>
      <Wire id={id} d={`M871 ${y + 19}V${y + 31}`} kind='training' />
    </g>)}
    <circle cx='815' cy='207' r='3.6' fill={colors.purple} />
    <Eq x={830} y={143} w={82} h={31} tex={String.raw`\mathcal L_c`} size={23} tone='red' />
    <Eq x={754} y={237} w={164} h={33} tex={String.raw`\mathcal L_f+\lambda_i\mathcal L_{\mathrm{intra}}`} size={22} tone='red' />
    <g className='arch-detail' data-detail='1'>
      <Text x={702} y={86} size={14} tone='teal' center>MLP</Text><Text x={702} y={178} size={14} tone='purple' center>MLP</Text>
      <Text x={663} y={276} size={17} tone='purple'>头前细特征通向 03 的拼接槽</Text>
    </g>
  </g>;
}

function Predictive({ id }: { id: string }) {
  return <g>
    <Heading x={252} y={362} index={2}>类别条件潜在预测</Heading>
    <Text x={909} y={361} size={22} tone='blue' end>推理 · 全部已知候选</Text>
    <Wire id={id} d={lines.select} tone='blue' /><Wire id={id} d={lines.targetTokens} tone='blue' />
    <Wire id={id} d={lines.contextFeature} tone='blue' />
    <Wire id={id} d='M344 454V424' kind='ema' />
    <Text x={360} y={445} size={18} tone='blue'>EMA</Text>
    <g className='arch-detail' data-detail='2'><Text x={412} y={445} size={17} tone='blue'>参数更新</Text></g>
    <Box x={249} y={374} w={193} h={50} tone='blue'>
      <Text x={345} y={397} size={24} center bold>Target Encoder</Text>
      <Text x={345} y={416} size={17} tone='muted' center>完整 X · stop-grad</Text>
    </Box>
    <Box x={249} y={454} w={193} h={57} tone='blue'>
      <Text x={345} y={484} size={22} center bold>Context Encoder</Text>
      <g className='arch-detail' data-detail='2'><Text x={345} y={503} size={15} tone='muted' center>Masked sparse CNN</Text></g>
    </Box>
    <Box x={482} y={374} w={157} h={48} tone='blue'>
      <Text x={560} y={402} size={24} center>选遮盖位置</Text>
    </Box>
    <Strip x={660} y={397} w={99} h={18} />
    <Eq x={669} y={355} w={79} h={34} tex='Z_T' size={29} tone='blue' />
    <Eq x={470} y={444} w={67} h={33} tex='F_C' size={29} tone='blue' />
    <Wire id={id} d={lines.classCondition} tone='teal' /><Wire id={id} d={lines.positionCondition} tone='teal' />
    <Box x={431} y={555} w={58} h={36} tone='teal'><Eq x={431} y={551} w={58} tex='c_k' size={24} tone='teal' /></Box>
    <Box x={492} y={555} w={58} h={36} tone='teal'><Eq x={492} y={551} w={58} tex='p_T' size={24} tone='teal' /></Box>
    <g className='arch-detail' data-detail='2'>
      <Text x={414} y={548} size={16} tone='teal'>类别与位置嵌入</Text>
      <Text x={253} y={556} size={20} bold>训练条件</Text>
      <Text x={253} y={583} size={17} tone='red'>已知型号与品牌标签</Text>
      <Wire id={id} d='M407 574H431' kind='training' />
    </g>
    <Box x={558} y={449} w={190} h={86} tone='blue'>
      <Text x={653} y={477} size={25} center bold>RF Predictor</Text>
      <g className='arch-summary'><Text x={653} y={509} size={20} tone='blue' center>条件融合</Text></g>
      <g className='arch-detail' data-detail='2'>
        <path d='M578 486H728M578 503H728M578 520H728' stroke={colors.blue} opacity='.20' />
        <Text x={653} y={499} size={13} tone='teal' center>Conditional fusion</Text>
        <Text x={653} y={516} size={13} tone='blue' center>DW Conv + BN + ReLU</Text>
        <Text x={653} y={532} size={13} tone='blue' center>MLP projection</Text>
      </g>
    </Box>
    <Eq x={810} y={397} w={81} h={44} tex={String.raw`\hat Z_T^{(k)}`} size={32} tone='blue' />
    <g className='arch-detail' data-detail='2'><Text x={642} y={433} size={16} tone='blue'>同位对齐 · 同序</Text></g>
    <Wire id={id} d='M885 452H915V528H885M885 485H915' tone='blue' arrow={false} />
    {candidates.map(({ label, predictionY }, i) => <g key={label}>
      <Wire id={id} d={predictionRoute(predictionY)} tone='blue' />
      <g {...cue(2, predictionAt(i) + 185)}>
        <Text x={800} y={predictionY - 6} size={25} tone='blue' end bold>{label}</Text>
        <Strip x={812} y={predictionY} w={75} h={16} variant={i} />
      </g>
    </g>)}
    <Text x={849} y={513} size={23} tone='blue' center>⋮</Text>
    <g className='arch-detail' data-detail='2'>
      <Wire id={id} d='M716 535V562' kind='training' />
      <Box x={562} y={562} w={172} h={43} tone='red'>
        <Text x={648} y={580} size={17} tone='red' center bold>训练条件预测</Text>
        <Text x={648} y={598} size={15} tone='red' center>正确 / 同品牌困难错配</Text>
      </Box>
      <Wire id={id} d='M734 584H752' kind='training' />
      {/* Leave a gap where the target's supervision wire crosses the inference fan-out. */}
      <Wire id={id} d='M744 406V414H761V475' kind='training' arrow={false} />
      <Wire id={id} d='M761 487V545H832V562' kind='training' />
      <Box x={752} y={562} w={160} h={43} tone='red'>
        <Eq x={752} y={562} w={160} h={43} tex={String.raw`\mathcal L_{\mathrm{pred}}+\lambda_m\mathcal L_{\mathrm{mis}}`} size={22} tone='red' />
      </Box>
    </g>
  </g>;
}

const signed = ['#8bb4df', '#eef0f3', '#e2a1ae'];
const sigmoid = ['#7954ad', '#b9a6d8', '#e7dff2'];
const signLabels = ['−', '0', '+'];
const sigmoidLabels = ['＞½', '＝½', '＜½'];

function matrixCell(x: number, y: number, index: number): Point {
  return [x + (index % 3 - 1) * 22, y + (Math.floor(index / 3) - .5) * 18];
}

function stripCell(x: number, index: number): Point {
  return [x + (index - 2.5) * 14, flatY];
}

function Tile({ sign, kind }: { sign: number; kind: 'signed' | 'sigmoid' | 'flat' }) {
  const flat = kind === 'flat';
  const w = flat ? 12 : 20;
  const h = flat ? 14 : 16;
  return <g>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx='2' fill={(kind === 'signed' ? signed : sigmoid)[sign + 1]} stroke={colors.purple} strokeOpacity='.36' strokeWidth='1' />
    {kind === 'signed' && <Text x={0} y={4} size={12} center bold>{signLabels[sign + 1]}</Text>}
  </g>;
}

function Residuals({ id }: { id: string }) {
  return <g>
    <Heading x={987} y={120} index={3}>全类别残差</Heading>
    <Text x={1360} y={118} size={19} tone='purple' end>矩阵示意</Text>
    <Box x={985} y={132} w={376} h={48} tone='purple'>
      <Eq x={986} y={132} w={371} h={46} tex={String.raw`\Delta_k=\hat Z_T^{(k)}-Z_T`} size={32} />
    </Box>
    {candidates.map((c, i) => <g key={c.label}>
      <Wire id={id} d={`M${c.x} 180V189`} tone='purple' />
      <Wire id={id} d={`M${c.x} 225V232M${c.x} 266V268`} tone='purple' arrow={false} />
      <Wire id={id} d={`M${c.x} 304V333`} tone='purple' />
      <Eq x={c.x + 33} y={186} w={43} h={40} tex={`\\Delta_${c.label}`} size={26} tone='purple' />
      <Eq x={c.x + 33} y={265} w={43} h={40} tex={`q_${c.label}`} size={26} tone='purple' />
      {c.signs.map((sign, j) => {
        const [dx, dy] = matrixCell(c.x, deltaY, j);
        const [qx, qy] = matrixCell(c.x, sigmoidY, j);
        const [fx, fy] = stripCell(c.x, j);
        return <g key={j}>
          <g {...cue(3, deltaAt(i, j))} transform={`translate(${dx} ${dy})`}><Tile sign={sign} kind='signed' /></g>
          <g {...cue(3, sigmoidAt(i, j) + residualTravel.sigmoid)} transform={`translate(${qx} ${qy})`}><Tile sign={sign} kind='sigmoid' /></g>
          <g {...cue(3, flattenAt(i, j) + residualTravel.flatten)} transform={`translate(${fx} ${fy})`}><Tile sign={sign} kind='flat' /></g>
        </g>;
      })}
      <Wire id={id} d={projectIn(c.x)} tone='purple' />
      <Wire id={id} d={projectOut(c.x)} tone='purple' />
      <g {...cue(3, projectionAt(i) + residualTravel.projection)}><Strip x={c.x - 29} y={projectedY} w={60} h={15} tone='purple' variant={i} /></g>
      <Eq x={c.x + 31} y={419} w={44} h={38} tex={`q'_${c.label}`} size={25} tone='purple' />
      <Wire id={id} d={joinSlot(c)} tone='purple' />
    </g>)}
    <Box x={985} y={232} w={376} h={34} tone='purple'>
      <Eq x={987} y={229} w={369} h={42} tex={String.raw`q_k=\sigma(-\Delta_k/T)`} size={28} />
    </Box>
    <Text x={1221} y={217} size={23} tone='purple' center>…</Text>
    <Text x={1221} y={295} size={23} tone='purple' center>…</Text>
    <Text x={1221} y={330} size={19} tone='purple' center>Flatten</Text>
    <Text x={1221} y={350} size={23} tone='purple' center>…</Text>
    <Text x={1018} y={401} size={23} tone='purple' center>共享</Text>
    <Box x={1094} y={373} w={152} h={38} tone='purple'>
      <path d='M1104 380v23m5-23v23m122-23v23m5-23v23' stroke={colors.purple} strokeOpacity='.4' />
      <Eq x={1095} y={371} w={150} tex={String.raw`G_\eta`} size={32} tone='purple' />
    </Box>
    <g className='arch-detail' data-detail='3'>
      <Text x={1358} y={399} size={17} tone='purple' end>同一组参数 η</Text>
    </g>
    <Box x={985} y={472} w={375} h={60} tone='purple'>
      <Wire id={id} d={lines.fineFeaturePort} tone='purple' />
      {[
        { x: 1020, tex: 'z_f', at: fineFeatureAt + residualTravel.fineFeature },
        { x: 1089, tex: "q'_1", at: concatenateAt(0) + residualTravel.concatenate },
        { x: 1166, tex: "q'_2", at: concatenateAt(1) + residualTravel.concatenate },
        { x: 1237, tex: String.raw`\ldots`, at: 624 },
        { x: 1311, tex: "q'_K", at: concatenateAt(2) + residualTravel.concatenate },
      ].map(({ x, tex, at }) => <g key={tex}>
        <rect x={x - 24} y='476' width='48' height='26' rx='4' fill='#fcfbfe' stroke='#ad99c9' />
        <g {...cue(3, at)}><Eq x={x - 23} y={474} w={46} h={30} tex={tex} size={23} tone='purple' /></g>
      </g>)}
      <Eq x={987} y={502} w={368} h={30} tex={String.raw`h=[z_f;q'_1;\ldots;q'_K]`} size={28} />
    </Box>
    <Wire id={id} d='M1170 532V549' tone='purple' />
    <Box x={1032} y={549} w={276} h={39} tone='purple'>
      <g {...cue(3, mappedAt)}><Eq x={1032} y={547} w={276} tex={String.raw`\tilde h=F_\omega(h)`} size={31} /></g>
    </Box>
  </g>;
}

function ConceptSpace() {
  return <g>
    <rect x='1432' y='132' width='304' height='80' rx='5' fill='#f5eee5' />
    <g className='arch-detail' data-detail='4'>
      <path d='M1437 132H1731Q1736 132 1736 137V156H1432V137Q1432 132 1437 132Z' fill='#eee2d4' />
      <path d='M1432 156H1736' stroke='#d4bfa9' />
      <path d='M1616 138l6 11h-12z' fill={colors.gold} />
      <Text x={1627} y={150} size={16} tone='muted'>互反点</Text>
      <circle cx='1687' cy='144' r='5.5' stroke={colors.red} strokeWidth='1.5' fill='none' />
      <Text x={1698} y={150} size={16} tone='muted'>未知</Text>
    </g>
    <Text x={1441} y={150} size={17} tone='gold'>概念投影 · 原理示意</Text>
    {[[1471, 174, 'teal'], [1706, 173, 'blue']] .map(([x, y, tone]) => <g key={tone} fill={colors[tone as Tone]}>
      {[[0, 0], [11, -8], [15, 8], [26, 1]].map(([dx, dy], i) => <circle key={i} cx={Number(x) + dx} cy={Number(y) + dy} r='3.4' />)}
    </g>)}
    <g fill={colors.gold}>
      <path d='M1538 169l6 11h-12zM1611 183l6 11h-12zM1665 159l6 11h-12z' />
    </g>
    <g stroke={colors.red} fill='none' strokeWidth='1.5'><circle cx='1492' cy='178' r='6.1' /><circle cx='1652' cy='195' r='6.1' /></g>
    <g {...cue(4, conceptAt + conceptTravel)}>
      <path d='M1460 191l6 6-6 6-6-6z' fill={colors.purple} />
      <Eq x={1475} y={182} w={35} h={30} tex={String.raw`\tilde h`} tone='purple' size={23} />
    </g>
  </g>;
}

const scores = [
  { label: '1', x: 1480, height: 19 },
  { label: '2', x: 1561, height: 38 },
  { label: 'K', x: 1691, height: 27 },
];

function Geometry({ id }: { id: string }) {
  return <g>
    <Heading x={1433} y={120} index={4}>互反几何与拒识</Heading>
    <ConceptSpace />
    <Eq x={1648} y={209} w={64} h={34} tex='r_k' size={25} tone='gold' />
    <Wire id={id} d={lines.references} tone='gold' />
    <Eq x={1530} y={209} w={91} h={31} tex={String.raw`\mathcal L_{\mathrm{rec}}`} size={21} tone='red' />
    <Wire id={id} d='M1575 252V239' kind='training' />
    <Box x={1432} y={252} w={304} h={45} tone='gold'>
      <Eq x={1432} y={252} w={304} h={45} tex={String.raw`s_k=S(\tilde h,r_k)`} size={31} />
    </Box>
    <Wire id={id} d='M1584 297V313' tone='gold' />
    <Text x={1439} y={320} size={18} tone='gold'>评分示意</Text>
    <path d='M1444 352H1725' stroke='#a6b5c0' />
    {scores.map(({ label, x, height: barHeight }, i) => <g key={label}>
      <g transform={`translate(${x} 352)`}><g {...cue(4, 264 + i * 18, 105)} data-arch-effect='grow'>
        <rect x='-19' y={-barHeight} width='38' height={barHeight} rx='2.5' fill={i === 1 ? colors.gold : '#9aabb8'} />
      </g></g>
      <Eq x={x - 28} y={350} w={56} h={34} tex={`s_${label}`} size={26} tone={i === 1 ? 'gold' : 'ink'} />
    </g>)}
    <Text x={1626} y={347} size={23} tone='muted' center>…</Text>
    <path d='M1480 384V391H1691V384M1561 384V391' fill='none' stroke={colors.gold} strokeWidth='1.3' />
    <Wire id={id} d='M1584 391V398' tone='gold' />
    <Box x={1460} y={398} w={248} h={40} tone='gold'>
      <g {...cue(4, winnerAt + winnerTravel)}><Eq x={1460} y={396} w={248} tex={String.raw`k^*=\arg\max_k s_k`} size={31} /></g>
    </Box>
    <Wire id={id} d={lines.winnerScore} tone='gold' />
    <path d='M1500 454H1666L1682 483L1666 514H1500L1484 483Z' fill='#faf1e6' stroke={colors.gold} strokeWidth='1.5' />
    <Eq x={1492} y={454} w={184} h={60} tex={String.raw`s_{k^*}\ge\tau_{k^*}\,?`} size={32} />
    <g {...cue(4, winnerAt + winnerTravel)}>
      <Box x={1698} y={464} w={47} h={38} tone='gold'>
        <Eq x={1698} y={464} w={47} h={38} tex={String.raw`\tau_{k^*}`} size={26} tone='gold' />
      </Box>
      <Wire id={id} d={lines.threshold} tone='gold' />
    </g>
    <Wire id={id} d={lines.accept} tone='green' /><Wire id={id} d={lines.reject} tone='red' />
    <Text x={1462} y={533} size={21} tone='green'>≥</Text>
    <Text x={1670} y={533} size={21} tone='red'>&lt;</Text>
    <Box x={1434} y={548} w={147} h={41} tone='green'><Text x={1508} y={575} size={23} tone='green' center bold>接受型号 k*</Text></Box>
    <Box x={1586} y={548} w={149} h={41} tone='red'><Text x={1660} y={575} size={22} tone='red' center bold>Unknown 拒识</Text></Box>
    <g className='arch-detail' data-detail='4' {...cue(4, rejectAt + rejectTravel)}>
      <path d='M1591 588H1730' stroke={colors.red} strokeWidth='4' strokeLinecap='round' />
    </g>
  </g>;
}

function Flight({ step, at, duration, path, tone, cell }: {
  step: number; at: number; duration: number; path: string; tone: Tone;
  cell?: { sign: number; move: 'sigmoid' | 'flatten' };
}) {
  return <g {...cue(step, at, duration)} data-arch-effect='flight' data-arch-cell={cell?.move} visibility='hidden' aria-hidden='true'>
    <path d={path} fill='none' stroke='none' />
    <g>
      {cell ? <>
        {cell.move === 'sigmoid' && <g className='arch-delta-face'><Tile sign={cell.sign} kind='signed' /></g>}
        <g className={cell.move === 'sigmoid' ? 'arch-sigmoid-face' : undefined}><Tile sign={cell.sign} kind='sigmoid' /></g>
      </> : <path d='M0-5l7 5-7 5h-7v-10z' fill={colors[tone]} stroke='#fff' strokeWidth='1.2' />}
    </g>
  </g>;
}

function Trajectories() {
  return <g className='arch-trajectories'>
    <Flight step={0} at={250} duration={340} path={lines.hierarchy[1]} tone='teal' />
    <Flight step={0} at={250} duration={340} path={lines.target} tone='blue' />
    {lanes.map(({ y, name }, i) => <g key={name}>
      <Flight step={1} at={255 + i * 42} duration={200} path={lines.hierarchy[i]} tone='teal' />
      <Flight step={1} at={455 + i * 42} duration={165} path={`M254 ${y}H578`} tone='teal' />
    </g>)}
    <Flight step={1} at={707} duration={220} path='M649 167H663V114H805' tone='teal' />
    <Flight step={1} at={707} duration={220} path='M649 167H663V207H815' tone='purple' />
    <Flight step={1} at={927} duration={108} path='M815 207V65H935' tone='purple' />
    <Flight step={2} at={300} duration={230} path={lines.target} tone='blue' />
    <Flight step={2} at={306} duration={195} path={`${lines.masking}V392V425`} tone='blue' />
    <Flight step={2} at={501} duration={125} path={lines.context} tone='blue' />
    <Flight step={2} at={530} duration={200} path='M442 397H756' tone='blue' />
    <Flight step={2} at={620} duration={115} path={lines.contextFeature} tone='blue' />
    <Flight step={2} at={590} duration={145} path={lines.classCondition} tone='teal' />
    <Flight step={2} at={590} duration={145} path={lines.positionCondition} tone='teal' />
    <Flight step={3} at={12} duration={132} path={lines.targetToResidual} tone='blue' />
    {candidates.map((c, i) => <g key={c.label}>
      <Flight step={2} at={predictionAt(i)} duration={185} path={predictionRoute(c.predictionY)} tone='blue' />
      <Flight step={3} at={residualInputAt(i)} duration={residualTravel.input} path={residualRoute(c.predictionY)} tone='blue' />
      {c.signs.map((sign, j) => {
        const [dx, dy] = matrixCell(c.x, deltaY, j);
        const [qx, qy] = matrixCell(c.x, sigmoidY, j);
        const [fx, fy] = stripCell(c.x, j);
        return <g key={j}>
          <Flight step={3} at={sigmoidAt(i, j)} duration={residualTravel.sigmoid} path={`M${dx} ${dy}L${qx} ${qy}`} tone='purple' cell={{ sign, move: 'sigmoid' }} />
          <Flight step={3} at={flattenAt(i, j)} duration={residualTravel.flatten} path={`M${qx} ${qy}C${qx} ${qy + 26} ${fx} ${fy - 19} ${fx} ${fy}`} tone='purple' cell={{ sign, move: 'flatten' }} />
        </g>;
      })}
      <Flight step={3} at={projectionAt(i)} duration={residualTravel.projection} path={`${projectIn(c.x)}V411${projectOut(c.x).replace(`M${sharedX} 411`, '')}`} tone='purple' />
      <Flight step={3} at={concatenateAt(i)} duration={residualTravel.concatenate} path={joinSlot(c)} tone='purple' />
    </g>)}
    <Flight step={3} at={fineFeatureAt} duration={residualTravel.fineFeature} path='M961 362V488H996' tone='purple' />
    <Flight step={3} at={mappingAt} duration={residualTravel.mapping} path='M1170 532V549' tone='purple' />
    <Flight step={3} at={mappedAt} duration={52} path='M1308 568H1400V532' tone='purple' />
    <Flight step={4} at={25} duration={155} path={lines.joint} tone='purple' />
    <Flight step={4} at={conceptAt} duration={conceptTravel} path={lines.concept} tone='purple' />
    <Flight step={4} at={205} duration={59} path={lines.references} tone='gold' />
    <Flight step={4} at={winnerAt} duration={winnerTravel} path={lines.winner} tone='gold' />
    <Flight step={4} at={467} duration={65} path={lines.winnerScore} tone='gold' />
    <Flight step={4} at={473} duration={65} path={lines.threshold} tone='gold' />
    <Flight step={4} at={rejectAt} duration={rejectTravel} path={lines.reject} tone='red' />
  </g>;
}

function World({ id, focus }: { id: string; focus: number }) {
  return <>
    {frames.map(({ x, y, w, h, tone }, i) => <g key={tone}>
      <rect x={x} y={y} width={w} height={h} rx='12' fill={colors[tone]} fillOpacity={focus === i ? '.055' : '.030'} stroke={colors[tone]} strokeOpacity={focus === i ? '.57' : '.26'} strokeWidth='1.65' />
      <path d={`M${x + 15} ${y}h${w - 30}`} stroke={colors[tone]} strokeOpacity={focus === i || !focus ? '.72' : '.26'} strokeWidth='3' />
    </g>)}
    <Wire id={id} d={lines.target} tone='blue' /><Wire id={id} d={lines.context} tone='blue' />
    {lines.hierarchy.map(d => <Wire key={d} id={id} d={d} tone='teal' />)}
    <circle cx='214' cy='260' r='3.7' fill={colors.teal} />
    <Wire id={id} d={lines.fineFeature} tone='purple' arrow={false} />
    <path d='M956 150h10m-10 24h10' stroke='#f7f9fb' strokeWidth='8' />
    <Wire id={id} d={lines.targetToResidual} tone='blue' />
    <Wire id={id} d={lines.predictionsToResidual} tone='blue' />
    <Wire id={id} d={lines.joint} tone='purple' />
    <g className='arch-region' data-muted={focus > 2}><Input id={id} /></g>
    <g className='arch-region' data-muted={focus !== 0 && focus !== 1}><Hierarchical id={id} overview={focus === 0} /></g>
    <g className='arch-region' data-muted={focus !== 0 && focus !== 2}><Predictive id={id} /></g>
    <g className='arch-region' data-muted={focus !== 0 && focus !== 3}><Residuals id={id} /></g>
    <g className='arch-region' data-muted={focus !== 0 && focus !== 4}><Geometry id={id} /></g>
    <g className='arch-detail' data-detail='4'>
      <Wire id={id} d={lines.concept} tone='purple' />
      <circle cx='1400' cy='274' r='3.7' fill={colors.purple} />
    </g>
    <Trajectories />
  </>;
}

function bounds(shot: Shot) {
  const w = width / shot.zoom;
  const h = height / shot.zoom;
  return { x: shot.x - w / 2, y: shot.y - h / 2, w, h };
}

function viewBox(shot: Shot) {
  const { x, y, w, h } = bounds(shot);
  return `${x} ${y} ${w} ${h}`;
}

function MiniMap({ focus, viewportRef, initial }: {
  focus: number; viewportRef: { current: SVGRectElement | null }; initial: Shot;
}) {
  const area = bounds(initial);
  return <svg className='arch-minimap' viewBox={`0 0 ${width} ${height}`} role='img' aria-label={`全图取景范围，当前焦点为${steps[focus]}`}>
    <path d='M190 250h44m-44 204h44m689-258h48m-48 246h48m401-110h44' fill='none' stroke='#8194a4' strokeWidth='9' />
    {frames.map(({ x, y, w, h, tone }, i) => <g key={tone}>
      <rect x={x} y={y} width={w} height={h} rx='24' fill={colors[tone]} fillOpacity={focus === i ? '.27' : '.11'} stroke={colors[tone]} strokeOpacity='.62' strokeWidth='9' />
      <Text x={x + w / 2} y={y + h / 2 + 32} size={95} tone={tone} center bold>{i ? `0${i}` : 'X'}</Text>
    </g>)}
    <rect ref={viewportRef} x={area.x} y={area.y} width={area.w} height={area.h} rx='20' fill='none' stroke={colors.ink} strokeWidth='13' />
  </svg>;
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

// Each track starts from a complete SVG. The elapsed time only changes the way it is revealed.
function prepareTracks(svg: SVGSVGElement, focus: number) {
  const elements = svg.querySelectorAll<SVGGElement>(`[data-arch-cue='${focus}']`);
  const tracks = Array.from(elements, element => {
    const start = Number(element.dataset.archAt);
    const duration = Number(element.dataset.archDuration);
    const effect = element.dataset.archEffect;
    if (effect === 'flight') {
      const path = element.firstElementChild as SVGPathElement;
      const packet = element.lastElementChild as SVGGElement;
      const length = path.getTotalLength();
      return (elapsed: number) => {
        const moving = elapsed >= start && elapsed < start + duration;
        element.setAttribute('visibility', moving ? 'visible' : 'hidden');
        if (!moving) return;
        const t = clamp((elapsed - start) / duration);
        const { x, y } = path.getPointAtLength(length * t);
        const flatten = element.dataset.archCell === 'flatten';
        const scale = flatten ? ` scale(${1 - .4 * t} ${1 - .125 * t})` : '';
        packet.setAttribute('transform', `translate(${x} ${y})${scale}`);
        element.toggleAttribute('data-arch-converted', t >= .55);
      };
    }
    if (effect === 'grow') {
      return (elapsed: number) => {
        const t = clamp((elapsed - start) / duration);
        element.setAttribute('transform', `scale(1 ${t})`);
      };
    }
    return (elapsed: number) => {
      if (elapsed < start) element.setAttribute('visibility', 'hidden');
      else element.removeAttribute('visibility');
    };
  });
  return (elapsed: number) => tracks.forEach(render => render(elapsed));
}

export default function Architecture({ step, replayKey }: ChapterProps) {
  const focus = Number.isFinite(step) ? Math.max(0, Math.min(4, Math.trunc(step))) : 0;
  const id = `architecture-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const section = useRef<HTMLElement>(null);
  const map = useRef<SVGSVGElement>(null);
  const locator = useRef<SVGRectElement>(null);
  const initial = useRef(shots[focus]);
  const rendered = useRef(initial.current);
  const previous = useRef({ focus, replayKey });
  const skip = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    const root = section.current;
    const svg = map.current;
    if (!root || !svg) return;
    const from = rendered.current;
    const destination = shots[focus];
    const changed = previous.current.focus !== focus || previous.current.replayKey !== replayKey;
    previous.current = { focus, replayKey };

    function place(shot: Shot) {
      rendered.current = shot;
      svg?.setAttribute('viewBox', viewBox(shot));
      const frame = locator.current;
      if (frame) {
        const next = bounds(shot);
        frame.setAttribute('x', String(next.x));
        frame.setAttribute('y', String(next.y));
        frame.setAttribute('width', String(next.w));
        frame.setAttribute('height', String(next.h));
      }
    }

    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!changed || preference.matches) {
      place(destination);
      return;
    }

    const draw = prepareTracks(svg, focus);
    const began = performance.now();
    let frame = 0;
    let live = true;

    function release() {
      if (!live) return;
      live = false;
      cancelAnimationFrame(frame);
      preference.removeEventListener('change', onPreferenceChange);
      draw(Infinity);
      root?.setAttribute('data-motion', 'settled');
      skip.current = null;
    }
    function finish() {
      place(destination);
      release();
    }
    function onPreferenceChange() {
      if (preference.matches) finish();
    }
    function advance(now: number) {
      const elapsed = now - began;
      if (elapsed >= motionEnds[focus]) {
        finish();
        return;
      }
      const t = clamp(elapsed / cameraEnds[focus]);
      const eased = t * t * (3 - 2 * t);
      place(t === 1 ? destination : {
        x: from.x + (destination.x - from.x) * eased,
        y: from.y + (destination.y - from.y) * eased,
        zoom: from.zoom * (destination.zoom / from.zoom) ** eased,
      });
      draw(elapsed);
      frame = requestAnimationFrame(advance);
    }
    root.setAttribute('data-motion', 'moving');
    skip.current = finish;
    preference.addEventListener('change', onPreferenceChange);
    draw(0);
    frame = requestAnimationFrame(advance);
    return release;
  }, [focus, replayKey]);

  return <section ref={section} className='chapter chapter-architecture' aria-label='HPRL 模型架构探索' data-focus={focus} data-motion='settled' data-replay={replayKey}>
    <div className='arch-heading'>
      <h1>HPRL 模型架构<span>{steps[focus]}</span></h1>
      <p aria-live='polite'>{explanations[focus]}</p>
    </div>
    <MiniMap focus={focus} viewportRef={locator} initial={initial.current} />
    <button className='arch-skip' type='button' onClick={() => skip.current?.()} onKeyDown={event => {
      if (event.key === ' ') event.stopPropagation();
    }}>跳过本步动效</button>
    <svg ref={map} className='arch-map' viewBox={viewBox(initial.current)} role='img' aria-labelledby={`${id}-title ${id}-desc`}>
      <title id={`${id}-title`}>{steps[focus]}，HPRL 最终架构原理示意</title>
      <desc id={`${id}-desc`}>完整 STFT 进入 Open-RFNet 和 Target，块遮盖视图进入 Context。训练时 Context 通过 EMA 更新 stop-grad Target。Target 筛选遮盖位置。RF Predictor 接收上下文、候选类别及位置嵌入。共同目标与正确及同品牌困难错配条件下的预测接入预测损失。推理遍历全部已知候选。各预测减相同目标，对有符号残差逐元素做递减 Sigmoid，各自展平后使用同一个 Gη 投影，与分类头前的细特征按序拼接并送入 Fω。联合特征与互反点逐类评分，先选最高分，再与同一类别的阈值比较，达到阈值接受，否则拒识。图形为原理示意。</desc>
      <defs>
        {Object.entries(colors).map(([key, fill]) => <marker key={key} id={`${id}-${key}`} viewBox='0 0 10 8' refX='9' refY='4' markerWidth='6.3' markerHeight='6' orient='auto'>
          <path d='M0 0 10 4 0 8z' fill={fill} />
        </marker>)}
        <g id={`${id}-spectrum`} shapeRendering='crispEdges'>
          {spectrumCells.map(({ x, y, fill }, i) => <rect key={i} x={x * 3.75} y={y * 3.8} width='3.75' height='3.8' fill={fill} />)}
        </g>
        <pattern id={`${id}-mask`} width='8' height='8' patternUnits='userSpaceOnUse'>
          <rect width='8' height='8' fill='#d9e2eb' /><path d='M-2 2l4-4M0 8l8-8M6 10l4-4' stroke='#9cb1c1' strokeWidth='1.15' />
        </pattern>
      </defs>
      <World id={id} focus={focus} />
    </svg>
    <div className='arch-legend'>
      <span><i className='arch-line' />特征与推理</span>
      <span><i className='arch-line arch-training' />训练监督</span>
      <span><i className='arch-line arch-ema' />Context → Target 参数 EMA</span>
      {focus === 3 && <span role='group' aria-label='q 色阶'>
        q 色阶
        {sigmoidLabels.map((label, i) => <span key={label}>
          <svg width='22' height='18' viewBox='-11 -9 22 18' aria-hidden='true'><Tile sign={i - 1} kind='sigmoid' /></svg>
          {label}
        </span>)}
      </span>}
      <strong>原理示意 · 非实测 · 格数仅供示意</strong>
    </div>
    <div className='arch-note'>
      <span>{notes[focus]}</span>
      {focus === 3 && <Formula tex={String.raw`q'_k=G_\eta(\operatorname{Flatten}(q_k))`} />}
      <span className='arch-budget'>讲解 {speakingSeconds[focus]} 秒</span>
    </div>
  </section>;
}
