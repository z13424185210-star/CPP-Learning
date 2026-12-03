import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { argument, buildIdentity, ensureBuild, launchBrowser, recordedSequences, root, run, settleMotion, startServer, viewports } from './lib.mjs';

const scope = argument('--scope', 'upgrade');
assert.ok(['upgrade', 'final'].includes(scope), 'Expected upgrade or final');
const directory = path.join(root, 'screenshots', scope, 'motion');
await mkdir(directory, { recursive: true });
await ensureBuild();
const server = await startServer();
let browser;
const allSequences = [
  [1, 0, 1, 1, 'Space', 'rf-observation'],
  [1, 1, 1, 2, 'Space', 'stft-window'],
  [1, 2, 1, 3, 'Space', 'latent-representation'],
  [1, 4, 2, 0, 'ArrowRight', 'opening-to-open-world'],
  [2, 1, 2, 2, 'Space', 'forced-closed-choice'],
  [2, 2, 2, 3, 'Space', 'acceptance-and-rejection'],
  [3, 1, 3, 2, 'Space', 'representation-axes'],
  [4, 1, 4, 2, 'Space', 'prediction-target'],
  [4, 3, 4, 4, 'Space', 'signed-difference'],
  [5, 1, 5, 2, 'Space', 'semantic-zoom'],
  [5, 2, 5, 3, 'Space', 'same-brand-negative'],
  [6, 1, 6, 2, 'Space', 'reciprocal-geometry'],
  [7, 2, 7, 3, 'Space', 'residual-transform'],
  [8, 0, 8, 1, 'Space', 'overview-to-hierarchy'],
  [8, 1, 8, 2, 'Space', 'target-and-context-paths'],
  [8, 2, 8, 3, 'Space', 'all-class-shared-projection'],
  [8, 3, 8, 4, 'Space', 'matching-and-rejection'],
  [8, 4, 9, 0, 'ArrowRight', 'architecture-to-evidence'],
  [8, 4, 8, 0, 'r', 'replay-full-architecture'],
  [10, 3, 10, 4, 'Space', 'closing-thesis'],
].map(([chapter, step, nextChapter, nextStep, key, id]) => ({chapter,step,nextChapter,nextStep,key,id}));
const selected = new Set(argument('--sequence', '').split(',').filter(Boolean));
const sequences = selected.size ? allSequences.filter(sequence => selected.has(sequence.id)) : allSequences;
assert.ok(!selected.size || sequences.length === selected.size, 'Unknown motion sequence');
const architectureSampling = new Map([
  ['stft-window', [110, 340, 570]],
  ['overview-to-hierarchy', [130, 480, 800]],
  ['target-and-context-paths', [130, 650, 1080]],
  ['all-class-shared-projection', [160, 1130, 2000]],
  ['matching-and-rejection', [160, 830, 1430]],
]);
async function startFrameRecording(page, sequence) {
  const session = await page.context().newCDPSession(page);
  const captured = [];
  session.on('Page.screencastFrame', event => {
    void session.send('Page.screencastFrameAck', { sessionId: event.sessionId }).catch(() => {});
    if (event.metadata.timestamp) captured.push({ data: event.data, timestamp: event.metadata.timestamp });
  });
  await session.send('Page.startScreencast', { format: 'jpeg', quality: 72, maxWidth: 960, maxHeight: 540, everyNthFrame: 1 });
  return async () => {
    await session.send('Page.stopScreencast');
    await session.detach();
    const recordingDirectory = path.join(directory, 'recordings', sequence.id);
    await mkdir(recordingDirectory, { recursive: true });
    captured.sort((left, right) => left.timestamp - right.timestamp);
    const ordered = captured.filter(({ timestamp }, index) => index === 0 || timestamp !== captured[index - 1].timestamp);
    const frames = await Promise.all(ordered.map(async ({ data, timestamp }, index) => {
      const name = String(index).padStart(3, '0') + '.jpg';
      await writeFile(path.join(recordingDirectory, name), Buffer.from(data, 'base64'));
      return { filename: 'recordings/' + sequence.id + '/' + name, elapsedMs: Math.round((timestamp - ordered[0].timestamp) * 1000) };
    }));
    return { id: sequence.id, viewport: { width: 1920, height: 1080 }, captureWidth: 960, frames };
  };
}

async function waitState(page, chapter, step) {
  await page.waitForFunction(({ chapter, step }) => {
    const stage = document.querySelector('[data-testid="stage"]');
    return stage?.dataset.chapter === String(chapter) && stage.dataset.step === String(step);
  }, { chapter, step });
}

async function scienceFrame(page) {
  return page.evaluate(() => {
    const chapter = document.querySelector('.chapter');
    const primary = chapter?.querySelector('h1');
    const viewBoxes = Array.from(chapter?.querySelectorAll('svg[viewBox]') ?? [])
      .filter(svg => svg.getBoundingClientRect().width > 1)
      .slice(0,12).map(svg => svg.getAttribute('viewBox'));
    const animations = document.getAnimations().filter(a => a.playState === 'running').length;
    return { heading: primary?.textContent, viewBoxes, animations, chapterMotion: chapter?.dataset.motion,
      scanState: chapter?.querySelector('[data-scan-state]')?.getAttribute('data-scan-state') };
  });
}

try {
  ({ browser } = await launchBrowser());
  const context = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'no-preference', serviceWorkers: 'block' });
  const errors = [];
  await context.route('**/*', route => {
    if (new URL(route.request().url()).origin === server.url) return route.continue();
    errors.push('External request: ' + route.request().url());
    return route.abort('blockedbyclient');
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('requestfailed', request => errors.push(request.url() + ': ' + request.failure()?.errorText));
  const clips = [];
  const recordings = [];
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    for (const sequence of sequences) {
      await page.goto(server.url + '/?chapter=' + sequence.chapter + '&step=' + sequence.step, { waitUntil: 'load' });
      await waitState(page, sequence.chapter, sequence.step);
      await settleMotion(page);
      const frames = [];
      const prefix = String(viewport.width) + '-' + sequence.id;
      async function frame(label, elapsedMs) {
        const filename = prefix + '-' + label + '.jpg';
        const descriptors = await scienceFrame(page);
        await page.screenshot({ path: path.join(directory, filename), type: 'jpeg', quality: 88, animations: 'allow' });
        frames.push({ filename, label, elapsedMs, ...descriptors });
      }
      await frame('start', null);
      const stopRecording = scope === 'final' && viewport.width === 1920 && recordedSequences.has(sequence.id)
        ? await startFrameRecording(page, sequence) : null;
      const started = performance.now();
      await page.keyboard.press(sequence.key);
      await waitState(page, sequence.nextChapter, sequence.nextStep);
      const [early, middle, late] = architectureSampling.get(sequence.id) ?? [65, 210, 360];
      for (const [label, target] of [['early', early], ['middle', middle], ['late', late]]) {
        const remaining = target - (performance.now() - started);
        if (remaining > 0) await page.waitForTimeout(remaining);
        await frame(label, Math.round(performance.now() - started));
      }
      await settleMotion(page);
      await frame('end', Math.round(performance.now() - started));
      if (stopRecording) recordings.push(await stopRecording());
      clips.push({ ...sequence, viewport, frames });
    }
    console.log('Motion evidence captured at ' + viewport.width + 'px');
  }
  await writeFile(path.join(directory,'manifest.json'), JSON.stringify({
    version: 2, scope, browser: browser.version(), build: await buildIdentity(),
    input: 'Real keyboard input with normal motion, keyframe timestamps relative to input',
    recordingMethod: 'Chromium Page.startScreencast: each emitted compositor frame, with actual recording timestamps',
    clips, recordings, errors
  }, null, 2));
  await run(process.platform === 'win32' ? 'python' : 'python3',
    [path.join(import.meta.dirname,'motion_sheets.py'), directory]);
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  await server.stop();
}
