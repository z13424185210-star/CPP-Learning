import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent, ReactNode, WheelEvent } from 'react';
import { createPortal } from 'react-dom';
import { researchUrl } from '../data/researchPlates';
import type { Plate, Region } from '../data/researchPlates';
import './ResearchPlate.css';

function Magnifier() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg>;
}

const zoomLevels = [0.8, 0.9, 1, 1.1, 1.25, 1.5, 2, 3, 4, 6];
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const middle = { x: 0.5, y: 0.5 };

function ImageViewer({ plate, region, close }: { plate: Plate; region?: Region; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; left: number; top: number } | null>(null);
  const center = useRef(region ? {
    x: (region.x + region.width / 2) / plate.width,
    y: (region.y + region.height / 2) / plate.height,
  } : middle);
  const anchor = useRef<{ x: number; y: number; u: number; v: number } | null>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(region ? clamp(Math.min(plate.width / region.width, plate.height / region.height), 2, 6) : 1);
  const [fullscreen, setFullscreen] = useState(Boolean(document.fullscreenElement));
  const [message, setMessage] = useState('');
  const ownedFullscreen = useRef(false);
  const fit = Math.min(size.width / plate.width, size.height / plate.height);
  const width = plate.width * fit * zoom;
  const height = plate.height * fit * zoom;

  useLayoutEffect(() => {
    const element = dialog.current!;
    const host = frame.current!;
    element.showModal();
    const measure = () => {
      const width = host.clientWidth, height = host.clientHeight;
      setSize(previous => previous.width === width && previous.height === height ? previous : { width, height });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);
    return () => { observer.disconnect(); element.close(); };
  }, []);

  function rememberCenter(host: HTMLDivElement) {
    const viewport = host.getBoundingClientRect();
    const image = picture.current!.getBoundingClientRect();
    if (image.width && image.height) {
      center.current = {
        x: clamp((viewport.left + viewport.width / 2 - image.left) / image.width, 0, 1),
        y: clamp((viewport.top + viewport.height / 2 - image.top) / image.height, 0, 1),
      };
    }
  }

  // Zoom and genuine viewport resizes consume one anchor. Panning only changes native scroll offsets.
  useLayoutEffect(() => {
    const host = frame.current!;
    if (!width || !height) return;
    const focus = anchor.current ?? { ...center.current, u: 0.5, v: 0.5 };
    anchor.current = null;
    host.scrollTo(
      Math.max(0, (size.width - width) / 2) + focus.x * width - focus.u * size.width,
      Math.max(0, (size.height - height) / 2) + focus.y * height - focus.v * size.height,
    );
    rememberCenter(host);
  }, [width, height, size.width, size.height]);

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', update);
    return () => {
      document.removeEventListener('fullscreenchange', update);
      if (ownedFullscreen.current && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    };
  }, []);

  function scaleTo(value: number, point?: { clientX: number; clientY: number }) {
    const next = clamp(value, 0.8, 6);
    if (zoom === next) return;
    const viewport = frame.current!.getBoundingClientRect();
    const image = picture.current!.getBoundingClientRect();
    if (!image.width || !image.height) return;
    const x = point ? clamp(point.clientX, image.left, image.right) : viewport.left + viewport.width / 2;
    const y = point ? clamp(point.clientY, image.top, image.bottom) : viewport.top + viewport.height / 2;
    anchor.current = {
      x: (x - image.left) / image.width, y: (y - image.top) / image.height,
      u: (x - viewport.left) / viewport.width, v: (y - viewport.top) / viewport.height,
    };
    setZoom(next);
  }

  function wheel(event: WheelEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!event.deltaY) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? size.height : 1;
    scaleTo(zoom * Math.exp(-clamp(event.deltaY * unit, -120, 120) * 0.002), event);
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) { ownedFullscreen.current = false; await document.exitFullscreen(); }
      else { await document.documentElement.requestFullscreen(); ownedFullscreen.current = true; }
    } catch { setMessage('当前浏览器限制了全屏，可以使用浏览器的全屏快捷键。'); }
  }
  function keys(event: KeyboardEvent) {
    event.stopPropagation();
    if (event.key === 'Escape' || event.target instanceof HTMLSelectElement) return;
    const key = event.key.toLowerCase();
    if (['+', '=', '-', '0', 'f'].includes(key)) {
      event.preventDefault();
      if (key === 'f') void toggleFullscreen();
      else scaleTo(key === '0' ? 1 : key === '-' ? zoom / 1.5 : zoom * 1.5);
    } else if (key.startsWith('arrow')) {
      event.preventDefault();
      frame.current?.scrollBy({ left: key === 'arrowright' ? 100 : key === 'arrowleft' ? -100 : 0,
        top: key === 'arrowdown' ? 100 : key === 'arrowup' ? -100 : 0 });
    }
  }
  function pan(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || zoom <= 1) return;
    const host = event.currentTarget;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: host.scrollLeft, top: host.scrollTop };
    host.setPointerCapture(event.pointerId);
  }
  return createPortal(<dialog ref={dialog} className="research-viewer" aria-label={plate.title} onKeyDown={keys}
    onCancel={event => { event.preventDefault(); close(); }}>
    <header className="rv-tools">
      <strong>{plate.title}</strong>
      <button onClick={() => scaleTo(zoom / 1.5)} disabled={zoom <= 0.8} aria-label="缩小原图">−</button>
      <label className="rv-zoom">
        <output aria-hidden="true">{Math.round(zoom * 100)}%</output><span aria-hidden="true">⌄</span>
        <select aria-label="缩放比例（相对于适应全图）" value={zoom} onChange={event => scaleTo(Number(event.target.value))}>
          {!zoomLevels.includes(zoom) && <option value={zoom}>{Math.round(zoom * 100)}%</option>}
          {zoomLevels.map(level => <option key={level} value={level}>{Math.round(level * 100)}%</option>)}
        </select>
      </label>
      <button onClick={() => scaleTo(zoom * 1.5)} disabled={zoom >= 6} aria-label="放大原图">＋</button>
      <button onClick={() => scaleTo(1)}>适应全图</button>
      <button onClick={() => void toggleFullscreen()}>{fullscreen ? '退出全屏' : '全屏查看'}</button>
      {plate.pdf && <a href={researchUrl(plate.pdf)} target="_blank" rel="noopener noreferrer">原始 PDF ↗</a>}
      <button autoFocus onClick={close} aria-label="关闭阅图">关闭 ×</button>
    </header>
    <div ref={frame} className="rv-frame" data-zoomed={zoom > 1} tabIndex={0} aria-label="阅图区域，放大后拖动或使用方向键平移"
      onScroll={event => rememberCenter(event.currentTarget)}
      onPointerDown={pan} onDoubleClick={event => scaleTo(zoom > 1 ? 1 : 2, event)} onWheel={wheel} onPointerMove={event => {
        if (drag.current?.id !== event.pointerId) return;
        event.currentTarget.scrollLeft = drag.current.left - event.clientX + drag.current.x;
        event.currentTarget.scrollTop = drag.current.top - event.clientY + drag.current.y;
      }} onLostPointerCapture={() => { drag.current = null; }}>
      <div className="rv-sheet" style={{width: Math.max(width, size.width), height: Math.max(height, size.height)}}>
        <img ref={picture} src={researchUrl(plate.file)} style={{width, height}} alt={plate.title} draggable={false}/>
      </div>
    </div>
    <p className="rv-hint" aria-live="polite">{message || '滚轮 / ＋ / − 缩放　·　双击切换　·　拖动或方向键平移　·　0 适应全图　·　Esc 返回'}</p>
  </dialog>, document.body);
}

export function ResearchPlate({ plate, region, caption, className = '', children }: {
  plate: Plate; region?: Region; caption?: string; className?: string; children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const clipId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  return <figure className={'research-plate ' + className}>
    <button type="button" ref={trigger} className="rp-surface" onClick={() => setOpen(true)} aria-label={'放大查看' + plate.title}>
      {children ?? (region ? <svg role="img" aria-label={plate.title + ' · 原图局部'}
        viewBox={[region.x,region.y,region.width,region.height].join(' ')}>
        <defs><clipPath id={clipId}><rect x={region.x} y={region.y} width={region.width} height={region.height}/></clipPath></defs>
        <image href={researchUrl(plate.file)} x="0" y="0" width={plate.width} height={plate.height} clipPath={`url(#${clipId})`}/>
      </svg> : <img src={researchUrl(plate.file)} alt={plate.title} draggable={false}/>)}
    </button>
    <figcaption><span>{caption || plate.title}</span><button className="rp-enlarge" onClick={() => setOpen(true)}><Magnifier/> 放大查看</button>
      {plate.pdf && <a href={researchUrl(plate.pdf)} target="_blank" rel="noopener noreferrer">原始 PDF ↗</a>}
    </figcaption>
    {open && <ImageViewer plate={plate} region={region} close={() => {setOpen(false); trigger.current?.focus({preventScroll:true});}}/>}
  </figure>;
}
