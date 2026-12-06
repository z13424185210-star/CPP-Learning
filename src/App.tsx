import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Overview, Background, ScientificConclusion } from './chapters/Phase3Bookends';
import Phase3Related from './chapters/Phase3Related';
import Phase3Motivation from './chapters/Phase3Motivation';
import Phase3Predictive from './chapters/Phase3Predictive';
import Phase3Hierarchy from './chapters/Phase3Hierarchy';
import Phase3Reciprocal from './chapters/Phase3Reciprocal';
import FinalArchitecture, { architectureStepCount } from './chapters/FinalArchitecture';
import { ExperimentalSetup, TrainingAndExperimentalResults } from './chapters/Phase3Experiments';

const chapters = [
  { component: Overview, title: 'Overview', zh: '研究总览', steps: 1 },
  { component: Background, title: 'Background', zh: '开放集背景', steps: 5 },
  { component: Phase3Related, title: 'Related Work', zh: '相关工作', steps: 8 },
  { component: Phase3Motivation, title: 'Motivation', zh: '研究动机', steps: 5 },
  { component: Phase3Predictive, title: 'Contribution 1', zh: '预测学习', steps: 4 },
  { component: Phase3Hierarchy, title: 'Contribution 2', zh: '层级学习', steps: 4 },
  { component: Phase3Reciprocal, title: 'Contribution 3', zh: '互反学习', steps: 4 },
  { component: FinalArchitecture, title: 'Final Architecture', zh: '最终模型架构', steps: architectureStepCount },
  { component: ExperimentalSetup, title: 'Experimental Setup', zh: '实验设置', steps: 2 },
  { component: TrainingAndExperimentalResults, title: 'Training & Experimental Results', zh: '训练过程与实验结果', steps: 5 },
  { component: ScientificConclusion, title: 'Conclusion', zh: '结论', steps: 2 },
] as const;
const lastChapter = chapters.length - 1;
const total = chapters.reduce((sum, item) => sum + item.steps, 0);

interface PresentationState {
  chapter: number;
  step: number;
  replayKey: number;
}

interface ChapterTransition {
  ready: Promise<void>;
  finished: Promise<void>;
  skipTransition(): void;
}

type TransitionDocument = Document & {
  startViewTransition?: (update: () => void) => ChapterTransition;
};

function integerParam(value: string | null, fallback: number, min: number, max: number) {
  if (value === null || !/^-?\d+$/.test(value)) return fallback;
  const number = Number(value);
  return Number.isSafeInteger(number) ? Math.max(min, Math.min(max, number)) : fallback;
}

function fromUrl(): PresentationState {
  const params = new URLSearchParams(window.location.search);
  const chapter = integerParam(params.get('chapter'), 1, 1, chapters.length) - 1;
  return {
    chapter,
    step: integerParam(params.get('step'), 0, 0, chapters[chapter].steps - 1),
    replayKey: 0,
  };
}

function firstStep(chapter: number, current: PresentationState): PresentationState {
  return { chapter, step: 0, replayKey: current.replayKey + 1 };
}

export default function App() {
  const [state, setState] = useState(fromUrl);
  const requested = useRef(state);
  const runningTransition = useRef<ChapterTransition | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState(() => ({ width: innerWidth, height: innerHeight }));
  const [fullscreen, setFullscreen] = useState(false);
  const [notice, setNotice] = useState('');
  const { chapter, step, replayKey } = state;
  const scale = Math.min(viewport.width / 1920, viewport.height / 1080);
  const Chapter = chapters[chapter].component;
  const dark = chapter === 0 || chapter === lastChapter;

  const navigate = useCallback((update: (current: PresentationState) => PresentationState, animate = true) => {
    const current = requested.current;
    const next = update(current);
    if (next === current) return;
    // Input advances the requested position even while the browser captures a frame.
    requested.current = next;
    const previous = runningTransition.current;
    if (previous) {
      runningTransition.current = null;
      previous.skipTransition();
    }
    const owner = document as TransitionDocument;
    if (previous || !animate || next.chapter === current.chapter || !owner.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setState(next);
      return;
    }
    try {
      const transition = owner.startViewTransition(() => {
        if (requested.current === next) flushSync(() => setState(next));
      });
      runningTransition.current = transition;
      const release = () => {
        if (runningTransition.current === transition) runningTransition.current = null;
      };
      void transition.ready.catch(() => undefined);
      void transition.finished.then(release, release);
    } catch {
      setState(next);
    }
  }, []);

  useLayoutEffect(() => {
    const resize = () => setViewport({ width: innerWidth, height: innerHeight });
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('chapter', String(chapter + 1));
    url.searchParams.set('step', String(step));
    window.history.replaceState(null, '', url);
    document.title = `HPRL LAB · ${String(chapter + 1).padStart(2, '0')} ${chapters[chapter].title}`;
  }, [chapter, step]);

  useEffect(() => {
    const pop = () => navigate(current => ({ ...fromUrl(), replayKey: current.replayKey + 1 }), false);
    const changed = () => setFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('popstate', pop);
    document.addEventListener('fullscreenchange', changed);
    return () => {
      window.removeEventListener('popstate', pop);
      document.removeEventListener('fullscreenchange', changed);
    };
  }, [navigate]);

  const goTo = useCallback((index: number) => {
    navigate(current => index < 0 || index > lastChapter || index === current.chapter ? current : firstStep(index, current));
  }, [navigate]);

  const moveBy = useCallback((direction: number) => {
    navigate(current => {
      const index = current.chapter + direction;
      return index < 0 || index > lastChapter ? current : firstStep(index, current);
    });
  }, [navigate]);

  const toggleFullscreen = useCallback(async () => {
    runningTransition.current?.skipTransition();
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      setNotice('');
    } catch {
      setNotice('全屏未能开启，请使用浏览器全屏快捷键。');
    }
  }, []);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      const target = event.target instanceof Element ? event.target : null;
      if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      if (target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]')) return;
      const key = event.key.toLowerCase();
      if (!['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'f', 'r', 'home', 'end'].includes(key)) return;
      if (key === ' ' && target?.closest('button, summary, [role="button"], [role="switch"], [role="checkbox"]')) return;
      event.preventDefault();
      if (event.repeat) return;
      if (key === 'f') { void toggleFullscreen(); return; }
      if (key.startsWith('arrow')) {
        moveBy(key === 'arrowleft' || key === 'arrowup' ? -1 : 1);
        return;
      }
      // The camera stays mounted on replay. Return focus so Space advances the slide.
      if (key === 'r' && target?.closest('.final-arch')) stage.current?.focus({ preventScroll: true });
      navigate(current => {
        if (key === 'r') return firstStep(current.chapter, current);
        if (key === 'home' || key === 'end') {
          const index = key === 'home' ? 0 : lastChapter;
          return index === current.chapter && current.step === 0 ? current : firstStep(index, current);
        }
        if (current.step < chapters[current.chapter].steps - 1) return { ...current, step: current.step + 1 };
        return current.chapter === lastChapter ? current : firstStep(current.chapter + 1, current);
      });
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [moveBy, navigate, toggleFullscreen]);

  const progress = chapters.slice(0, chapter).reduce((sum, item) => sum + item.steps, 0) + step + 1;
  return (
    <main className={`viewport${dark ? ' viewport-dark' : ''}`} data-hprl-presentation>
      <div ref={stage} tabIndex={-1} className={`stage${dark ? ' stage-dark' : ''}`} data-testid="stage"
        data-chapter={chapter + 1} data-chapter-index={chapter} data-step={step} data-replay-key={replayKey}
        style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        <header className="presentation-header">
          <span className="lab-wordmark">HPRL <b>LAB</b></span>
          <span className="presentation-field">UAV RF / OPEN-SET RECOGNITION</span>
          <span className="chapter-heading"><b>{String(chapter + 1).padStart(2, '0')}</b> / {chapters[chapter].title}</span>
          <button className="fullscreen-button" onClick={() => void toggleFullscreen()} aria-label={fullscreen ? '退出全屏' : '进入全屏'} aria-pressed={fullscreen} title="F · 全屏">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" /></svg>
          </button>
        </header>
        <Chapter key={Chapter === FinalArchitecture ? chapter : `${chapter}-${replayKey}`} step={step} replayKey={replayKey}
          onStepChange={index => navigate(current => index < 0 || index >= chapters[current.chapter].steps || current.step === index
            ? current : { ...current, step: index })}/>
        <div className="presentation-progress" role="progressbar" aria-label="汇报进度" aria-valuemin={1} aria-valuemax={total} aria-valuenow={progress}>
          <span style={{ width: `${progress / total * 100}%` }} />
        </div>
        <footer className="presentation-footer">
          <span className="step-status">STEP <b>{step + 1}</b> / {chapters[chapter].steps}</span>
          <nav className="chapter-nav" aria-label="章节导航" onClickCapture={event => {
            // Pointer clicks hand focus to the stage before the chapter transition starts.
            if (event.detail > 0 && event.target instanceof Element && event.target.closest('button')) {
              stage.current?.focus({ preventScroll: true });
            }
          }}>
            <button onClick={() => moveBy(-1)} disabled={chapter === 0} aria-label="上一章">←</button>
            {chapters.map((item, index) => <button key={item.title} className="chapter-dot" aria-label={`第${index + 1}章 ${item.zh}`} aria-current={index === chapter ? 'step' : undefined} title={`${String(index + 1).padStart(2, '0')} · ${item.zh}`} onClick={() => goTo(index)}><span /></button>)}
            <button onClick={() => moveBy(1)} disabled={chapter === lastChapter} aria-label="下一章">→</button>
          </nav>
          <span className="keyboard-hint">← → 切章 <i>·</i> Space 推进 <i>·</i> R 重播 <i>·</i> F 全屏</span>
          <span className="page-number">{String(chapter + 1).padStart(2, '0')} <small>/ {chapters.length}</small></span>
        </footer>
        {notice && <p className="presentation-notice" role="status">{notice}</p>}
      </div>
    </main>
  );
}
