import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { argument, root, ensureBuild, startServer, launchBrowser, settle, filesBelow, buildIdentity } from './lib.mjs';

const reportPath = path.resolve(root, argument('--report', 'reports/phase3-browser-review.json'));
assert.ok(reportPath.startsWith(root + path.sep), '--report must stay inside the project');
const startedAt = new Date().toISOString();
const checks = [];
const failures = [];
const steps = [1, 5, 8, 5, 4, 4, 4, 4, 5, 2, 2, 3, 2];
const stateCount = steps.reduce((sum, count) => sum + count, 0);
const record = async (name, fn) => {
  const start = Date.now();
  const previousErrors = failures.length;
  try {
    const detail = await fn();
    assert.equal(failures.length, previousErrors, failures.slice(previousErrors).join('\n'));
    checks.push({ name, status: 'passed', durationMs: Date.now() - start, detail });
    console.log(`PASS ${name}`);
  } catch (error) {
    checks.push({ name, status: 'failed', durationMs: Date.now() - start, error: error.stack ?? String(error) });
    console.error(`FAIL ${name}: ${error.message}`);
  }
};
const state = async (page, chapter, step) => {
  await page.waitForFunction(({ chapter, step }) => {
    const stage = document.querySelector('[data-testid="stage"]');
    return stage?.getAttribute('data-chapter') === String(chapter)
      && stage?.getAttribute('data-step') === String(step)
      && new URL(location.href).searchParams.get('chapter') === String(chapter)
      && new URL(location.href).searchParams.get('step') === String(step);
  }, { chapter, step }, { timeout: 5000 });
  await settle(page);
};
const monitor = (page, label) => {
  page.on('pageerror', error => failures.push(`${label} pageerror: ${error.message}`));
  page.on('console', message => { if (message.type() === 'error') failures.push(`${label} console: ${message.text()}`); });
  page.on('requestfailed', request => failures.push(`${label} requestfailed: ${request.url()} ${request.failure()?.errorText}`));
  page.on('response', response => { if (response.status() >= 400) failures.push(`${label} response ${response.status()}: ${response.url()}`); });
};

await ensureBuild(!process.argv.includes('--reuse-build'));
await mkdir(path.dirname(reportPath), { recursive: true });
let browser;
let server;
try {
  server = await startServer();
  const launched = await launchBrowser();
  browser = launched.browser;
  const report = {
    task: 'phase3-production-browser-review', startedAt, build: await buildIdentity(),
    browser: { executable: launched.executable, version: browser.version() },
    stateCount, viewports: [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }], checks,
    scope: '13 chapters and 49 actual states, including local paper figures and final architecture viewer.',
  };

  await record('built files load with local HTTP and no remote request', async () => {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    monitor(page, 'asset');
    const remote = [];
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) await route.continue();
      else { remote.push(url.href); await route.abort(); }
    });
    await page.goto(`${server.url}/?chapter=1&step=0`, { waitUntil: 'networkidle' });
    await state(page, 1, 0);
    const assets = (await filesBelow(path.join(root, 'dist'))).map(file => '/' + path.relative(path.join(root, 'dist'), file).replaceAll('\\', '/'));
    const loaded = await page.evaluate(async urls => Promise.all(urls.map(async url => {
      const response = await fetch(url); const bytes = (await response.arrayBuffer()).byteLength;
      return { url, status: response.status, bytes };
    })), assets);
    assert.equal(remote.length, 0);
    assert.ok(loaded.every(file => file.status === 200 && file.bytes > 0));
    await context.close();
    return { files: loaded.length, remoteRequests: remote.length };
  });

  await record('cold direct navigation covers every chapter state offline', async () => {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    monitor(page, 'cold');
    const remote = [];
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) await route.continue();
      else { remote.push(url.href); await route.abort(); }
    });
    const visited = [];
    for (let chapter = 1; chapter <= steps.length; chapter++) {
      for (let step = 0; step < steps[chapter - 1]; step++) {
        await page.goto(`${server.url}/?chapter=${chapter}&step=${step}`, { waitUntil: 'networkidle' });
        await state(page, chapter, step);
        assert.equal(await page.locator('.chapter').count(), 1);
        assert.ok((await page.locator('.chapter').innerText()).trim().length > 0);
        const images = await page.locator('img').evaluateAll(items => items.map(image => ({ complete: image.complete, width: image.naturalWidth })));
        assert.ok(images.every(image => image.complete && image.width > 0));
        visited.push(`${chapter}:${step}`);
      }
    }
    assert.equal(visited.length, stateCount);
    assert.equal(remote.length, 0);
    await context.close();
    return { visited: visited.length, remoteRequests: remote.length };
  });

  await record('keyboard navigation, replay, direct links and final boundaries', async () => {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    monitor(page, 'keyboard');
    await page.goto(`${server.url}/?chapter=1&step=0`, { waitUntil: 'networkidle' });
    await state(page, 1, 0);
    await page.keyboard.press('f');
    await page.waitForFunction(() => document.fullscreenElement === document.documentElement);
    await page.keyboard.press('f');
    await page.waitForFunction(() => document.fullscreenElement === null);
    for (let step = 1; step < steps[0]; step++) { await page.keyboard.press('Space'); await state(page, 1, step); }
    await page.keyboard.press('ArrowRight'); await state(page, 2, 0);
    await page.keyboard.press('Home'); await state(page, 1, 0);
    await page.keyboard.press('End'); await state(page, 13, 0);
    await page.keyboard.press('Space'); await state(page, 13, 1);
    await page.keyboard.press('Space'); await state(page, 13, 1);
    await page.keyboard.press('r'); await state(page, 13, 0);
    await page.goto(`${server.url}/?chapter=9&step=3`, { waitUntil: 'networkidle' }); await state(page, 9, 3);
    assert.match(await page.title(), /Final Architecture/);
    await context.close();
    return { keys: ['Space', 'ArrowRight', 'Home', 'End', 'R', 'F'], fullscreenEnteredAndExited: true, terminal: 'chapter 13 step 1' };
  });

  await record('final architecture viewer zoom, pan and return', async () => {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    monitor(page, 'viewer');
    await page.goto(`${server.url}/?chapter=9&step=0`, { waitUntil: 'networkidle' }); await state(page, 9, 0);
    await page.getByRole('button', { name: /放大查看/ }).first().click();
    await page.getByRole('dialog').waitFor({ state: 'visible' });
    const output = page.getByRole('dialog').getByRole('button', { name: '放大原图' });
    await output.click();
    assert.equal(await page.getByRole('dialog').locator('output').innerText(), '150%');
    const frame = page.getByRole('dialog').locator('.rv-frame');
    const before = await frame.evaluate(node => node.scrollLeft);
    await frame.press('ArrowRight');
    await page.waitForFunction(start => document.querySelector('.rv-frame').scrollLeft > start, before);
    const afterKey = await frame.evaluate(node => node.scrollLeft);
    const bounds = await frame.boundingBox();
    await page.mouse.move(bounds.x + 400, bounds.y + 200);
    await page.mouse.down();
    await page.mouse.move(bounds.x + 470, bounds.y + 200, {steps: 4});
    await page.mouse.up();
    const afterDrag = await frame.evaluate(node => node.scrollLeft);
    assert.ok(afterDrag < afterKey);
    await frame.press('f');
    await page.waitForFunction(() => !!document.fullscreenElement);
    await frame.press('f');
    await page.waitForFunction(() => !document.fullscreenElement);
    await frame.press('Escape');
    await page.getByRole('dialog').waitFor({state: 'hidden'});
    await state(page, 9, 0);
    assert.equal(await page.locator('dialog[open]').count(), 0);
    await context.close();
    return { zoom: '150%', scrollLeft: { before, afterKey, afterDrag }, viewerFullscreen: true, escapeReturnedTo: '9:0' };
  });

  await record('paper plates open, zoom and return at laptop resolution', async () => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    monitor(page, 'papers');
    const plateNames = [];
    for (const step of [1, 2, 3, 5, 6, 7]) {
      await page.goto(`${server.url}/?chapter=3&step=${step}`, {waitUntil: 'networkidle'});
      await state(page, 3, step);
      await page.locator('.rp-enlarge').click();
      const dialog = page.getByRole('dialog');
      await dialog.getByRole('button', {name: '放大原图'}).click();
      assert.equal(await dialog.locator('output').innerText(), '150%');
      plateNames.push(await dialog.locator('img').evaluate(async img => { await img.decode(); return img.src.split('/').pop(); }));
      await page.keyboard.press('Escape');
      await dialog.waitFor({state: 'hidden'});
      await state(page, 3, step);
    }
    await page.getByRole('button', {name: '第4章 研究动机'}).click();
    await state(page, 4, 0);
    await context.close();
    return { plateNames, chapterNav: '3:7 -> 4:0' };
  });

  await record('all 49 states advance in one warmed document with the browser offline', async () => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
    const page = await context.newPage();
    monitor(page, 'warm');
    await page.goto(server.url, {waitUntil: 'networkidle'});
    const urls = (await filesBelow(path.join(root, 'dist'))).map(file => '/' + path.relative(path.join(root, 'dist'), file).split(path.sep).join('/'));
    const fonts = await page.evaluate(async urls => {
      await Promise.all(urls.map(async url => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(url);
        await response.arrayBuffer();
      }));
      // Fonts use their own request mode and may only be selected in later chapters.
      const faces = [...document.fonts];
      await Promise.all(faces.map(face => face.load()));
      await document.fonts.ready;
      return faces.filter(face => face.status === 'loaded').length;
    }, urls);
    await context.setOffline(true);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    let visited = 0;
    for (let chapter = 1; chapter <= steps.length; chapter++) {
      for (let step = 0; step < steps[chapter - 1]; step++) {
        if (visited) await page.keyboard.press('Space');
        await state(page, chapter, step);
        await page.locator('.chapter img').evaluateAll(images => Promise.all(images.map(img => img.decode())));
        visited++;
      }
    }
    await context.close();
    return { warmedFiles: urls.length, loadedFontFaces: fonts, visited, navigatorOnline: false };
  });

  await record('Windows one-click launcher and package entrypoints exist', async () => {
    for (const file of ['Start-HPRL.cmd', 'Start-HPRL.ps1', 'scripts/serve.py', 'dist/index.html']) {
      const stat = await import('node:fs/promises').then(fs => fs.stat(path.join(root, file)));
      assert.ok(stat.isFile() && stat.size > 0, file);
    }
    return { present: ['Start-HPRL.cmd', 'Start-HPRL.ps1', 'scripts/serve.py', 'dist/index.html'] };
  });
  report.finishedAt = new Date().toISOString();
  report.failures = failures;
  report.status = checks.every(check => check.status === 'passed') && failures.length === 0 ? 'passed' : 'failed';
  await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n', 'utf8');
  if (report.status !== 'passed') process.exitCode = 1;
  console.log(`Phase 3 browser review ${report.status}: ${checks.filter(check => check.status === 'passed').length}/${checks.length} checks.`);
} finally {
  await browser?.close();
  await server?.stop();
}
