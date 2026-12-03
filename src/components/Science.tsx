import { useId, useMemo } from 'react';
import katex from 'katex';

export function Formula({ tex, className }: { tex: string; className?: string }) {
  const html = useMemo(() => katex.renderToString(tex, {
    throwOnError: false, strict: 'warn', trust: false, output: 'htmlAndMathml',
  }), [tex]);
  return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}

// Artificial texture only. Grid counts below are drawing samples, never model dimensions.
export function Spectrogram({ masked = false, className, seed = 1 }: { masked?: boolean; className?: string; seed?: number }) {
  const id = `science-spectrum-${useId().replace(/:/g, '')}`;
  const cells = useMemo(() => {
    const result = [];
    const palette = ['#152b46', '#203a5d', '#294e79', '#376b91', '#258b9a', '#50ada4', '#a5c994', '#e4d4a0'];
    const s = Number.isFinite(seed) ? seed : 1;
    for (let y = 0; y < 36; y++) for (let x = 0; x < 80; x++) {
      const noise = (Math.sin((x + s * 11) * 12.9898 + y * 78.233) * 43758.5453) % 1;
      const bands = Math.exp(-((y - (9 + 2 * Math.sin(x / 12))) ** 2) / 2) * (x < 27 || x > 47 ? .68 : .16)
        + Math.exp(-((y - 23) ** 2) / 2.6) * (x > 16 && x < 63 ? .7 : .07);
      const value = Math.max(0, Math.min(7, Math.floor((.12 + Math.abs(noise) * .2 + bands) * 7)));
      result.push(<rect key={`${x}-${y}`} x={36 + x * 7} y={18 + y * 6} width="7" height="6" fill={palette[value]} />);
    }
    return result;
  }, [seed]);
  return <svg className={className} viewBox="0 0 620 300" role="img" aria-label={masked ? '遮盖谱图，原理示意，非实测输出' : '时频谱图，原理示意，非实测输出'}>
    <defs><pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#d5dde4" /><path d="M-2 2L2-2M0 10L10 0M8 12L12 8" stroke="#a7b6c2" strokeWidth="1" /></pattern></defs>
    {cells}
    {masked && <g fill={`url(#${id})`} stroke="#f7f9fb" strokeWidth="2"><rect x="120" y="54" width="70" height="72" /><rect x="309" y="24" width="84" height="60" /><rect x="414" y="138" width="70" height="84" /></g>}
    <g fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M35 18V235H596" /></g>
    <g fill="currentColor" fontSize="20"><text x="310" y="261" textAnchor="middle">时间</text><text x="23" y="130" transform="rotate(-90 23 130)" textAnchor="middle">频率</text><text x="36" y="291" fontSize="18">原理示意 / 非真实模型输出</text></g>
  </svg>;
}

export function TokenStrip({ color = '#3e73ce', count = 8, className }: { color?: string; count?: number; className?: string }) {
  const n = Number.isFinite(count) ? Math.max(1, Math.min(128, Math.trunc(count))) : 8;
  return <svg className={className} viewBox={`0 0 ${n * 38} 42`} role="img" aria-label="潜在 token 原理示意，格数不代表模型维度">
    {Array.from({ length: n }, (_, i) => <g key={i}><rect x={i * 38 + 1} y="3" width="30" height="33" rx="3" fill={color} fillOpacity={.12 + (i % 4) * .045} stroke={color} strokeWidth="1.5" /><path d={`M${i * 38 + 5} 10h22`} stroke={color} strokeWidth="2" opacity=".45" /></g>)}
  </svg>;
}
