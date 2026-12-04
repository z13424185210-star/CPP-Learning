import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { root, argument, viewports, ensureBuild, startServer, launchBrowser, settle, settleMotion, filesBelow, buildIdentity, recordedSequences, run } from './lib.mjs';

const scope = argument('--scope', 'final');
assert.ok(['upgrade', 'final'].includes(scope));
const captureDirectory = `screenshots/${scope}`;
const noCapture = process.argv.includes('--no-capture');
const reportPath = path.resolve(root, argument('--report', 'reports/engineering-actual.json'));
assert.ok(reportPath.startsWith(root + path.sep), '--report must stay inside this worktree');
const evidenceDirectory = path.resolve(root, argument('--evidence-dir', 'tmp/verification'));
assert.ok(evidenceDirectory.startsWith(root + path.sep), '--evidence-dir must stay inside this worktree');
const evidencePrefix = path.relative(root, evidenceDirectory).replaceAll('\\', '/');
const startedAt = new Date().toISOString();
const checks = [];
const report = {
  task: 'production-engineering-verification', startedAt, reportPath: path.relative(root, reportPath).replaceAll('\\', '/'),
  scope: 'Actual production-build engineering checks across ten chapters; scientific and visual acceptance is evaluated separately.',
  offlineScope: {
    warm: 'Production dist via a temporary loopback Vite preview. Every dist file is fetched over HTTP, fonts awaited, then Playwright context.setOffline(true). All 10 chapters × steps 0–4 are traversed in the same loaded document, including keyboard, replay, reentry, navigation and fullscreen. No offline reload or service-worker capability is claimed.',
    cold: 'Separate fresh context, HTTP cache disabled by routing. Every direct chapter/step URL is loaded from loopback, with every non-loopback request aborted and recorded. This verifies offline internet independence while the local static server remains running.',
    launcher: 'Already-built dist served by scripts/serve.py on 127.0.0.1; startup uses Python only, with no npm or internet operation.',
  },
  checks,
};
await mkdir(path.dirname(reportPath), { recursive: true });
await mkdir(evidenceDirectory, { recursive: true });
let page;
async function check(name, fn) {
  const start = Date.now();
  try {
    const detail = await fn();
    checks.push({ name, status: 'passed', durationMs: Date.now() - start, detail });
    console.log(`PASS ${name}`);
  } catch (error) {
    const screenshot = `${evidencePrefix}/failure-${checks.length + 1}.png`;
    if (page && !page.isClosed()) await page.screenshot({ path: path.join(root, screenshot), fullPage: true }).catch(() => {});
    checks.push({ name, status: 'failed', durationMs: Date.now() - start, error: error.stack ?? String(error), screenshot });
    console.error(`FAIL ${name}: ${error.message}`);
  }
}

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
async function scienceSignature(page) {
  return page.locator('.chapter').evaluate(chapter => {
    const base=chapter.getBoundingClientRect();
    const attrs=['x','y','cx','cy','r','rx','ry','width','height','d','x1','y1','x2','y2','points','viewBox','data-focus','data-mode','data-candidate','aria-selected','aria-pressed'];
    const rows=[];
    for (const node of chapter.querySelectorAll('h1,h2,h3,p,span,button,svg,g,path,rect,line,circle,ellipse,polyline,polygon,text')) {
      if (node.closest('defs,clipPath,mask,marker,[aria-hidden="true"]')) continue;
      const formula=node.querySelector(':scope > .katex');
      const r=(formula ?? node).getBoundingClientRect();
      const style=getComputedStyle(node);
      if (style.display==='none'||style.visibility==='hidden'||style.opacity==='0'||r.width+r.height<1) continue;
      const round=v=>Math.round(v*10)/10;
      const text=formula?.querySelector('annotation[encoding="application/x-tex"]')?.textContent
        ?? (node.children.length===0 ? node.textContent.replace(/\s+/g,' ').trim() : '');
      const transform=style.transform === 'none' || new DOMMatrixReadOnly(style.transform).isIdentity ? 'none' : style.transform;
      rows.push([node.localName,text,[round(r.x-base.x),round(r.y-base.y),round(r.width),round(r.height)],attrs.map(a=>node.getAttribute(a)),style.opacity,transform]);
    }
    return rows;
  });
}

async function state(chapter, step) {
  try {
    await page.waitForFunction(({ chapter, step }) => {
      const stage = document.querySelector('[data-testid="stage"]');
      const url = new URL(location.href);
      return stage?.getAttribute('data-chapter') === String(chapter)
        && stage?.getAttribute('data-chapter-index') === String(chapter - 1)
        && stage?.getAttribute('data-step') === String(step)
        && url.searchParams.get('chapter') === String(chapter)
        && url.searchParams.get('step') === String(step);
    }, { chapter, step }, { timeout: 5000 });
  } catch (error) {
    const observed = await page.evaluate(() => {
      const stage = document.querySelector('[data-testid="stage"]');
      return { chapter: stage?.dataset.chapter, step: stage?.dataset.step,
        search: location.search, focus: document.activeElement?.getAttribute('aria-label') };
    }).catch(() => ({}));
    throw new Error(`Expected chapter ${chapter} step ${step}; observed ${JSON.stringify(observed)}`, { cause: error });
  }
  await settle(page);
}
async function press(key, chapter, step) { await page.keyboard.press(key); await state(chapter, step); }

async function compareRaster(left, right, stem) {
  if (left.equals(right)) return { classification: 'exact', changedPixels: 0 };
  await writeFile(path.join(root, stem+'-direct.png'), left);
  await writeFile(path.join(root, stem+'-sequential.png'), right);
  const reportPath = path.join(root, stem+'-raster.json');
  await run(process.platform==='win32'?'python':'python3',[path.join(import.meta.dirname,'raster_edges.py'),path.join(root,stem+'-direct.png'),path.join(root,stem+'-sequential.png'),reportPath]);
  return JSON.parse(await readFile(reportPath,'utf8'));
}

let browser, server, pythonServer;
const consoleErrors = [], resourceErrors = [], remoteRequests = [];
function monitor(target, label) {
  target.on('pageerror', error => consoleErrors.push(`${label}: ${error.message}`));
  target.on('console', message => { if (message.type() === 'error') consoleErrors.push(`${label}: ${message.text()}`); });
  target.on('requestfailed', request => resourceErrors.push(`${label}: ${request.url()}: ${request.failure()?.errorText}`));
  target.on('response', response => { if (response.status() >= 400) resourceErrors.push(`${label}: ${response.status()} ${response.url()}`); });
}

try {
  await ensureBuild(true);
  report.build = await buildIdentity();
  server = await startServer();
  const launched = await launchBrowser();
  browser = launched.browser;
  report.browser = { executable: launched.executable, version: browser.version() };
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  page = await context.newPage();
  monitor(page, 'warm/offline');
  context.on('request', request => {
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(new URL(request.url()).hostname)) remoteRequests.push(request.url());
  });

  await check('production warm-up: every built file loads over HTTP', async () => {
    await page.goto(`${server.url}/?chapter=1&step=0`, { waitUntil: 'networkidle' });
    await state(1, 0);
    const assets = (await filesBelow(path.join(root, 'dist'))).map(file => '/' + path.relative(path.join(root, 'dist'), file).replaceAll('\\', '/'));
    const loaded = await page.evaluate(async assets => {
      const results = [];
      for (const url of assets) {
        const response = await fetch(url);
        const buffer = await response.arrayBuffer();
        results.push({ url, status: response.status, bytes: buffer.byteLength });
      }
      await Promise.all([400, 500, 600, 700].map(weight => document.fonts.load(`${weight} 32px Inter`)));
      await document.fonts.ready;
      return results;
    }, assets);
    assert.equal(loaded.length, assets.length);
    assert.ok(loaded.every(asset => asset.status === 200 && asset.bytes > 0));
    const fonts = await page.evaluate(() => [400, 500, 600, 700].map(weight => ({ weight, loaded: document.fonts.check(`${weight} 32px Inter`) })));
    assert.ok(fonts.every(font => font.loaded));
    assert.ok(assets.some(url => /inter-latin-400-normal.*\.woff2$/.test(url)));
    assert.ok(assets.some(url => /KaTeX_Main-Regular.*\.woff2$/.test(url)));
    return { resources: loaded, interWeights: fonts };
  });

  const offlineHashes = new Map();
  const offlineSemantics = new Map();
  await check('network offline: all 50 sequential chapter states', async () => {
    // Exercise browser font and image decoders before the fully disconnected run.
    for (let chapter=1; chapter<=10; chapter++) {
      if(chapter>1) await press('ArrowRight',chapter,0);
      for (let step=0; step<=4; step++) {
        if(step>0) await press('Space',chapter,step);
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all(Array.from(document.images).map(image => image.decode()));
        });
      }
    }
    await press('Home',1,0);
    await context.setOffline(true);
    const states = [];
    for (let chapter = 1; chapter <= 10; chapter++) {
      if (chapter > 1) await press('ArrowRight', chapter, 0);
      for (let step = 0; step <= 4; step++) {
        if (step > 0) await press('Space', chapter, step);
        await state(chapter, step);
        assert.equal(await page.locator('.chapter').count(), 1);
        assert.ok((await page.locator('.chapter').innerText()).trim().length > 0);
        const image=await page.locator('.chapter').screenshot({ animations: 'disabled' });
        offlineHashes.set(`${chapter}:${step}`,image);
        offlineSemantics.set(`${chapter}:${step}`,await scienceSignature(page));
        states.push({ chapter, step });
      }
    }
    await press('Space', 10, 4);
    await press('ArrowRight', 10, 4);
    await press('ArrowDown', 10, 4);
    return { count: states.length, states, terminalBoundary: 'Chapter 10 step4 remains stable' };
  });

  await check('keyboard: chapter changes, reentry, Space boundary, Home/End, replay', async () => {
    await press('Home', 1, 0);
    await press('ArrowLeft', 1, 0);
    await press('ArrowUp', 1, 0);
    for (let step = 1; step <= 4; step++) await press('Space', 1, step);
    await press('Space', 2, 0);
    await press('Space', 2, 1);
    await press('ArrowRight', 3, 0);
    await press('ArrowLeft', 2, 0);
    await press('ArrowDown', 3, 0);
    await press('ArrowUp', 2, 0);
    await press('Space', 2, 1);
    const before = Number(await page.getByTestId('stage').getAttribute('data-replay-key'));
    await press('r', 2, 0);
    const after = Number(await page.getByTestId('stage').getAttribute('data-replay-key'));
    assert.equal(after, before + 1);
    await press('R', 2, 0);
    assert.equal(Number(await page.getByTestId('stage').getAttribute('data-replay-key')), after + 1);
    await press('End', 10, 0);
    await press('Home', 1, 0);
    // Rapid input must advance synchronously without waiting for an animation queue.
    for (let i = 0; i < 4; i++) await page.keyboard.press('Space');
    await state(1, 4);
    return { replayIncremented: true, rapidSpaceResult: 'chapter1 step4', checkedKeys: ['←', '→', '↑', '↓', 'Space', 'Home', 'End', 'R'] };
  });

  await check('keyboard: editable controls, modifiers and key repeat are ignored', async () => {
    await press('Home', 1, 0);
    for (let step = 1; step <= 4; step++) await press('Space', 1, step);
    for (const kind of ['input', 'textarea', 'select', 'contenteditable']) {
      await page.evaluate(kind => {
        const control = document.createElement(kind === 'contenteditable' ? 'div' : kind);
        control.id = 'verify-editable';
        if (kind === 'contenteditable') control.contentEditable = 'true';
        document.body.append(control); control.focus();
      }, kind);
      for (const key of ['ArrowRight', 'Space', 'Home', 'End', 'r', 'f']) await page.keyboard.press(key);
      await state(1, 4);
      await page.evaluate(() => document.getElementById('verify-editable').remove());
    }
    for (const key of ['ArrowRight', ' ', 'r', 'f', 'Home', 'End']) {
      await page.evaluate(key => window.dispatchEvent(new KeyboardEvent('keydown', { key, repeat: true, bubbles: true })), key);
    }
    await page.keyboard.press('Control+ArrowRight');
    await page.keyboard.press('Alt+r');
    await state(1, 4);
    assert.equal(await page.evaluate(() => Boolean(document.fullscreenElement)), false);
    return { editableKinds: 4, repeatKeys: 6, modifierKeys: 2 };
  });

  await check('navigation buttons: all ten chapters and reentry reset', async () => {
    for (let chapter = 2; chapter <= 10; chapter++) {
      await page.getByRole('button', { name: new RegExp(`^第${chapter}章 `) }).click();
      await state(chapter, 0);
      await press('Space', chapter, 1);
    }
    await page.getByRole('button', { name: /^第1章 / }).click();
    await state(1, 0);
    await page.getByRole('button', { name: '下一章', exact: true }).click();
    await state(2, 0);
    await page.getByRole('button', { name: '上一章', exact: true }).click();
    await state(1, 0);
    await page.locator(':focus').evaluateAll(elements => elements.forEach(element => element.blur()));
    return { chapterButtons: 10, arrowButtons: 2 };
  });

  await check('fullscreen: F enters/exits, button enters/exits, resize recovers', async () => {
    await press('Home', 1, 0);
    await page.keyboard.press('f');
    await page.waitForFunction(() => Boolean(document.fullscreenElement));
    await page.getByRole('button', { name: '退出全屏' }).waitFor();
    assert.equal(await page.getByRole('button', { name: '退出全屏' }).getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('f');
    await page.waitForFunction(() => !document.fullscreenElement);
    await page.getByRole('button', { name: '进入全屏' }).click();
    await page.waitForFunction(() => Boolean(document.fullscreenElement));
    await page.getByRole('button', { name: '退出全屏' }).click();
    await page.waitForFunction(() => !document.fullscreenElement);
    await page.locator(':focus').evaluateAll(elements => elements.forEach(element => element.blur()));
    await state(1, 0);
    return { realFullscreenAPI: true, keyboardAndButton: 'passed', environment: 'headless system browser; physical projector/fullscreen UI still requires rehearsal' };
  });

  await check('uniform stage scaling: three resolutions and letterboxing', async () => {
    const measurements = [];
    for (const viewport of [...viewports, { width: 1280, height: 1024 }, { width: 2560, height: 1080 }]) {
      await page.setViewportSize(viewport);
      await settle(page);
      const rect = await page.getByTestId('stage').boundingBox();
      const scale = Math.min(viewport.width / 1920, viewport.height / 1080);
      assert.ok(Math.abs(rect.width - 1920 * scale) < 1);
      assert.ok(Math.abs(rect.height - 1080 * scale) < 1);
      assert.ok(Math.abs(rect.x - (viewport.width - rect.width) / 2) < 1);
      assert.ok(Math.abs(rect.y - (viewport.height - rect.height) / 2) < 1);
      assert.ok(rect.x > -1 && rect.y > -1 && rect.x + rect.width <= viewport.width + 1 && rect.y + rect.height <= viewport.height + 1);
      const layout = await page.evaluate(() => {
        const stage = document.querySelector('[data-testid="stage"]');
        const chapter = document.querySelector('.chapter');
        return {
          stage: { width: stage.offsetWidth, height: stage.offsetHeight },
          chapter: { width: chapter.offsetWidth, height: chapter.offsetHeight },
          headerTop: document.querySelector('.presentation-header').offsetTop,
          footerTop: document.querySelector('.presentation-footer').offsetTop,
          scroll: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
        };
      });
      assert.deepEqual(layout.stage, { width: 1920, height: 1080 });
      assert.deepEqual(layout.chapter, layout.stage);
      assert.equal(layout.headerTop, 38); assert.equal(layout.footerTop, 1000);
      assert.ok(layout.scroll[0] <= viewport.width && layout.scroll[1] <= viewport.height);
      const screenshot = `${evidencePrefix}/stage-${viewport.width}x${viewport.height}.png`;
      await page.screenshot({ path: path.join(root, screenshot), fullPage: true, animations: 'disabled' });
      measurements.push({ viewport, scale, rect, layout, screenshot });
    }
    await page.setViewportSize({ width: 1920, height: 1080 });
    return measurements;
  });

  await context.setOffline(false);
  const cold = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await cold.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) await route.continue();
    else { remoteRequests.push(url.href); await route.abort('blockedbyclient'); }
  });
  page = await cold.newPage();
  monitor(page, 'cold');
  const coldStates=[];
  await check('cold direct URLs: all 50 states, no remote dependencies', async () => {
    for (let chapter = 1; chapter <= 10; chapter++) for (let step = 0; step <= 4; step++) {
      await page.goto(`${server.url}/?chapter=${chapter}&step=${step}`, { waitUntil: 'load' });
      await state(chapter,step);
      const image=await page.locator('.chapter').screenshot({ animations: 'disabled' });
      coldStates.push({ chapter, step, image, science: await scienceSignature(page) });
    }
    assert.equal(coldStates.length,50);
    return { count: coldStates.length, cacheDisabledByRouting: true };
  });

  await check('direct and sequential: same visible scientific content, focus and geometry', async () => {
    const mismatches=coldStates.filter(({ chapter,step,science }) =>
      JSON.stringify(science)!==JSON.stringify(offlineSemantics.get(`${chapter}:${step}`))
    ).map(({ chapter,step })=>({chapter,step}));
    report.originConsistency={checked:coldStates.length,semanticMismatches:mismatches};
    assert.equal(coldStates.length,50);
    assert.deepEqual(mismatches,[]);
    return report.originConsistency;
  });

  await check('direct and sequential: exact raster match or narrowly localized edge difference', async () => {
    const comparisons=[];
    for (const {chapter,step,image} of coldStates) {
      const sequential=offlineHashes.get(`${chapter}:${step}`);
      assert.ok(sequential);
      const stem=`${evidencePrefix}/chapter-${chapter}-step-${step}`;
      const result=await compareRaster(image,sequential,stem);
      if (result.classification!=='exact') comparisons.push({chapter,step,stem,...result});
    }
    report.rasterComparisons=comparisons;
    assert.equal(coldStates.length,50);
    assert.ok(comparisons.every(item=>['strict-edge-only','edge-plus-unit-rounding'].includes(item.classification)));
    return {count:coldStates.length,edgeDifferences:comparisons.length,comparisons};
  });

  await check('URL normalization and browser back/forward', async () => {
    const cases = [
      ['', 1, 0], ['?chapter=8&step=2', 8, 2], ['?chapter=0&step=-8', 1, 0],
      ['?chapter=99&step=88', 10, 4], ['?chapter=foo&step=2.5', 1, 0], ['?chapter=3.5&step=NaN', 1, 0],
    ];
    for (const [query, chapter, step] of cases) {
      await page.goto(`${server.url}/${query}`, { waitUntil: 'networkidle' });
      await state(chapter, step);
    }
    await page.goto(`${server.url}/?chapter=4&step=3`, { waitUntil: 'networkidle' });
    await state(4, 3);
    await page.goBack({ waitUntil: 'networkidle' });
    await state(1, 0);
    await page.goForward({ waitUntil: 'networkidle' });
    await state(4, 3);
    return { cases, history: 'Back/forward restores URL state' };
  });

  await check('offline launcher: Python serves dist and rejects traversal/listing/foreign Host', async () => {
    pythonServer = await startServer('serve.py', ['--port', '0']);
    const response = await fetch(`${pythonServer.url}/?chapter=8&step=3`);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /HPRL LAB/);
    for (const [url, status] of [['/assets/', 403], ['/%2e%2e/package.json', 403], ['/missing-file.js', 404]]) {
      // http.request preserves encoded dot segments; fetch normalizes them.
      const actual = await new Promise((resolve, reject) => {
        const target = new URL(pythonServer.url);
        const request = http.get({ hostname: target.hostname, port: target.port, path: url }, result => { result.resume(); resolve(result.statusCode); });
        request.on('error', reject);
      });
      assert.equal(actual, status, url);
    }
    // Node fetch may replace Host; use the raw HTTP client to send the actual header.
    const foreignHost = await new Promise((resolve, reject) => {
      const target = new URL(pythonServer.url);
      const request = http.get({ hostname: target.hostname, port: target.port, path: '/', headers: { Host: 'outside.invalid' } }, result => { result.resume(); resolve(result.statusCode); });
      request.on('error', reject);
    });
    assert.equal(foreignHost, 403);
    await page.goto(`${pythonServer.url}/?chapter=8&step=3`, { waitUntil: 'networkidle' });
    await state(8, 3);
    const screenshot = `${evidencePrefix}/python-launcher-chapter-08-step3.png`;
    await page.screenshot({ path: path.join(root, screenshot), fullPage: true });
    await pythonServer.stop(); pythonServer = undefined;
    return { bind: '127.0.0.1', productionPage: 'chapter8 step3', negativeHttpChecks: 4, screenshot };
  });

  await check('normal motion: interrupted progression and replay settle to the direct-entry state', async () => {
    const motion = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, reducedMotion: 'no-preference' });
    try {
      page = await motion.newPage();
      monitor(page, 'motion');
      const outcomes = [];
      for (let chapter = 1; chapter <= 10; chapter++) {
        await page.goto(`${server.url}/?chapter=${chapter}&step=0`, { waitUntil: 'load' });
        await state(chapter, 0);
        await settleMotion(page);
        const startSignature = await scienceSignature(page);
        const startFrame = await page.locator('.chapter').screenshot();
        for (let step=1; step<=4; step++) await page.keyboard.press('Space');
        await state(chapter, 4);
        await settleMotion(page);
        const progressedSignature = await scienceSignature(page);
        const progressedFrame = await page.locator('.chapter').screenshot();
        await page.goto(`${server.url}/?chapter=${chapter}&step=4`, { waitUntil: 'load' });
        await state(chapter, 4);
        await settleMotion(page);
        const directSignature = await scienceSignature(page);
        const directFrame = await page.locator('.chapter').screenshot();
        await press('r', chapter, 0);
        await settleMotion(page);
        const replaySignature = await scienceSignature(page);
        const replayFrame = await page.locator('.chapter').screenshot();
        const step4Raster = await compareRaster(directFrame,progressedFrame,`${evidencePrefix}/normal-${chapter}-step4`);
        const replayRaster = await compareRaster(startFrame,replayFrame,`${evidencePrefix}/normal-${chapter}-replay`);
        outcomes.push({chapter,step4Matches:JSON.stringify(progressedSignature)===JSON.stringify(directSignature),replayMatches:JSON.stringify(startSignature)===JSON.stringify(replaySignature),step4Raster,replayRaster});
      }
      report.normalMotionConsistency=outcomes;
      assert.ok(outcomes.every(result => result.step4Matches && result.replayMatches
        && result.step4Raster.classification!=='material-raster-difference'
        && result.replayRaster.classification!=='material-raster-difference'));
      return outcomes;
    } finally {
      await motion.close();
    }
  });

  await check('console and resource health', async () => {
    assert.deepEqual(consoleErrors, []);
    assert.deepEqual(resourceErrors, []);
    assert.deepEqual(remoteRequests, []);
    return { consoleErrors, resourceErrors, remoteRequests };
  });

  if (scope === 'final') await check('scientific controls: condition selection, replay reset, and architecture skip', async () => {
    const controls = await browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'no-preference' });
    try {
      page = await controls.newPage();
      await page.goto(`${server.url}/?chapter=4&step=3`, { waitUntil: 'load' });
      await state(4,3);
      const sameBrand = page.getByRole('button', { name: /^A2/ });
      const otherBrand = page.getByRole('button', { name: /^B1/ });
      await sameBrand.focus();
      await press('Space',4,3);
      assert.equal(await sameBrand.getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('.chapter-predictive').getAttribute('data-candidate'),'1');
      assert.equal(await page.locator('.pr-loss-formula').count(),1);
      await otherBrand.focus();
      await press('Enter',4,3);
      assert.equal(await otherBrand.getAttribute('aria-pressed'),'true');
      assert.equal(await page.locator('.chapter-predictive').getAttribute('data-candidate'),'2');
      assert.equal(await page.locator('.pr-loss-formula').count(),0);
      await press('r',4,0);
      assert.equal(await page.locator('.chapter-predictive').getAttribute('data-candidate'),'0');
      await page.goto(`${server.url}/?chapter=8&step=2`, { waitUntil: 'load' });
      await state(8,2);
      await press('Space',8,3);
      await page.locator('.chapter-architecture[data-motion="moving"]').waitFor();
      await page.getByRole('button', { name: '跳过本步动效' }).click();
      await settleMotion(page);
      const skipped = await scienceSignature(page);
      await page.goto(`${server.url}/?chapter=8&step=3`, { waitUntil: 'load' });
      await state(8,3);
      await settleMotion(page);
      assert.deepEqual(skipped,await scienceSignature(page));
      return { conditionKeyboard: ['Space','Enter'], supervision: { A2: 'present', B1: 'concept only' }, replayDefault: 'A1', skipMatchesDirect: true };
    } finally {
      await controls.close();
    }
  });

  await check('final screenshot coverage: 10 chapters × 5 steps × 3 resolutions', async () => {
    const manifestFile = path.join(root, captureDirectory, 'manifest.json');
    let manifest;
    try { manifest = JSON.parse(await readFile(manifestFile, 'utf8')); } catch { /* capture below */ }
    if (manifest?.build?.sha256 !== report.build.sha256) {
      assert.ok(!noCapture, 'The captured evidence is missing or refers to a different build');
      await run(process.execPath, [path.join(import.meta.dirname, 'capture.mjs'), '--scope', scope]);
      manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
    }
    const expected = [];
    for (let chapter = 1; chapter <= 10; chapter++) for (const viewport of viewports) for (let step = 0; step <= 4; step++) {
      const screenshot = `${captureDirectory}/chapter-${String(chapter).padStart(2, '0')}-${viewport.width}-step${step}.png`;
      await access(path.join(root, screenshot));
      const bytes = await readFile(path.join(root, screenshot));
      assert.equal(bytes.readUInt32BE(16), viewport.width, screenshot);
      assert.equal(bytes.readUInt32BE(20), viewport.height, screenshot);
      expected.push(screenshot);
    }
    assert.equal(manifest.screenshots.length, 150);
    if (scope === 'final') {
      assert.deepEqual(manifest.conditionFrames.map(item => item.name),['A2','B1']);
      assert.deepEqual(manifest.supervisionFrames.map(item => item.name),['A1','A2','B1']);
      await access(path.join(root,manifest.baselineComparison));
      for (const frame of [...manifest.conditionFrames,...manifest.supervisionFrames]) await access(path.join(root,frame.path));
    }
    const motion = JSON.parse(await readFile(path.join(root,captureDirectory,'motion/manifest.json'),'utf8'));
    assert.equal(motion.build.sha256, report.build.sha256);
    assert.equal(motion.clips.length, 60);
    for (const clip of motion.clips) {
      assert.equal(clip.frames.length, 5);
      for (const frame of clip.frames) await access(path.join(root,captureDirectory,'motion',frame.filename));
      if (clip.id === 'stft-window') assert.equal(clip.frames.at(-1).scanState, 'settled', `STFT at ${clip.viewport.width}px`);
      if (clip.nextChapter === 8) assert.equal(clip.frames.at(-1).chapterMotion, 'settled', `Architecture at ${clip.viewport.width}px`);
    }
    for (const file of manifest.contactSheets) await access(path.join(root, file));
    return { count: expected.length, screenshots: expected, contactSheets: manifest.contactSheets, requiredFlagship: `${captureDirectory}/chapter-08-1920-step3.png` };
  });

  if (scope === 'final') await check('continuous compositor recordings cover representative scientific motions', async () => {
    const directory = path.join(root, captureDirectory, 'motion');
    const motion = JSON.parse(await readFile(path.join(directory, 'manifest.json'), 'utf8'));
    assert.deepEqual(new Set(motion.recordings.map(recording => recording.id)), recordedSequences);
    const coverage = [];
    for (const recording of motion.recordings) {
      assert.deepEqual(recording.viewport, { width: 1920, height: 1080 });
      const frames = recording.frames;
      assert.ok(frames.length >= 8, `${recording.id}: only ${frames.length} captured frames`);
      assert.equal(frames[0].elapsedMs, 0);
      const uniqueContent = new Set();
      for (const [index, frame] of frames.entries()) {
        assert.ok(frame.elapsedMs >= (frames[index - 1]?.elapsedMs ?? 0), recording.id);
        assert.equal(frame.filename, `recordings/${recording.id}/${String(index).padStart(3, '0')}.jpg`);
        const bytes = await readFile(path.join(directory, frame.filename));
        assert.ok(bytes.length > 100 && bytes[0] === 0xff && bytes[1] === 0xd8, frame.filename);
        uniqueContent.add(createHash('sha256').update(bytes).digest('hex'));
      }
      assert.ok(uniqueContent.size >= 8, `${recording.id}: fewer than eight distinct images`);
      coverage.push({ id: recording.id, frames: frames.length, durationMs: frames.at(-1).elapsedMs });
    }
    return coverage;
  });
} catch (error) {
  checks.push({ name: 'verification infrastructure', status: 'failed', error: error.stack ?? String(error) });
} finally {
  await browser?.close().catch(() => {});
  await pythonServer?.stop().catch(() => {});
  await server?.stop().catch(() => {});
  report.finishedAt = new Date().toISOString();
  report.status = checks.length > 0 && checks.every(item => item.status === 'passed') ? 'passed' : 'failed';
  report.summary = { passed: checks.filter(item => item.status === 'passed').length, failed: checks.filter(item => item.status === 'failed').length };
  await writeFile(reportPath, JSON.stringify(report, null, 2));
  console.log(`${report.status.toUpperCase()}: ${report.summary.passed} passed / ${report.summary.failed} failed. ${path.relative(root, reportPath)}`);
  if (report.status !== 'passed') process.exitCode = 1;
}
