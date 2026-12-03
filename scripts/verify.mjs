import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import http from 'node:http';
import path from 'node:path';
import { root, argument, viewports, ensureBuild, startServer, launchBrowser, settle, filesBelow, buildIdentity, run } from './lib.mjs';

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
    warm: 'Production dist via temporary Vite preview. Every dist file is fetched over HTTP, fonts awaited, then Playwright context.setOffline(true). All 10 chapters × steps 0–4 are traversed in the same loaded document, including keyboard, replay, reentry, navigation and fullscreen. No offline reload or service-worker capability is claimed.',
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
async function state(chapter, step) {
  await page.waitForFunction(({ chapter, step }) => {
    const stage = document.querySelector('[data-testid="stage"]');
    const url = new URL(location.href);
    return stage?.getAttribute('data-chapter') === String(chapter)
      && stage?.getAttribute('data-chapter-index') === String(chapter - 1)
      && stage?.getAttribute('data-step') === String(step)
      && url.searchParams.get('chapter') === String(chapter)
      && url.searchParams.get('step') === String(step);
  }, { chapter, step }, { timeout: 5000 });
  await settle(page);
}
async function press(key, chapter, step) { await page.keyboard.press(key); await state(chapter, step); }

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
  await check('network offline: all 50 sequential chapter states', async () => {
    await context.setOffline(true);
    const states = [];
    for (let chapter = 1; chapter <= 10; chapter++) {
      if (chapter > 1) await press('ArrowRight', chapter, 0);
      for (let step = 0; step <= 4; step++) {
        if (step > 0) await press('Space', chapter, step);
        await state(chapter, step);
        assert.equal(await page.locator('.chapter').count(), 1);
        assert.ok((await page.locator('.chapter').innerText()).trim().length > 0);
        offlineHashes.set(`${chapter}:${step}`, digest(await page.locator('.chapter').screenshot({ animations: 'disabled' })));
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
  await check('cold direct URLs: all 50 states, no remote dependencies, matches sequential rendering', async () => {
    const states = [];
    for (let chapter = 1; chapter <= 10; chapter++) for (let step = 0; step <= 4; step++) {
      await page.goto(`${server.url}/?chapter=${chapter}&step=${step}`, { waitUntil: 'networkidle' });
      await state(chapter, step);
      const hash = digest(await page.locator('.chapter').screenshot({ animations: 'disabled' }));
      assert.equal(hash, offlineHashes.get(`${chapter}:${step}`), `Direct/sequential visual mismatch at ${chapter}/${step}`);
      states.push({ chapter, step, renderingSha256: hash });
    }
    return { count: states.length, cacheDisabledByRouting: true, states };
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

  await check('console and resource health', async () => {
    assert.deepEqual(consoleErrors, []);
    assert.deepEqual(resourceErrors, []);
    assert.deepEqual(remoteRequests, []);
    return { consoleErrors, resourceErrors, remoteRequests };
  });

  await check('final screenshot coverage: 10 chapters × 5 steps × 3 resolutions', async () => {
    const manifestFile = path.join(root, 'screenshots/final/manifest.json');
    let manifest;
    try { manifest = JSON.parse(await readFile(manifestFile, 'utf8')); } catch { /* capture below */ }
    if (manifest?.build?.sha256 !== report.build.sha256) {
      await run(process.execPath, ['scripts/capture.mjs', '--scope', 'final']);
      manifest = JSON.parse(await readFile(manifestFile, 'utf8'));
    }
    const expected = [];
    for (let chapter = 1; chapter <= 10; chapter++) for (const viewport of viewports) for (let step = 0; step <= 4; step++) {
      const screenshot = `screenshots/final/chapter-${String(chapter).padStart(2, '0')}-${viewport.width}-step${step}.png`;
      await access(path.join(root, screenshot));
      const bytes = await readFile(path.join(root, screenshot));
      assert.equal(bytes.readUInt32BE(16), viewport.width, screenshot);
      assert.equal(bytes.readUInt32BE(20), viewport.height, screenshot);
      expected.push(screenshot);
    }
    assert.equal(manifest.screenshots.length, 150);
    for (const file of manifest.contactSheets) await access(path.join(root, file));
    return { count: expected.length, screenshots: expected, contactSheets: manifest.contactSheets, requiredFlagship: 'screenshots/final/chapter-08-1920-step3.png' };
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
