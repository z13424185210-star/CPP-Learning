import { mkdir, writeFile, access } from 'node:fs/promises';
import path from 'node:path';
import { argument, root, viewports, ensureBuild, startServer, launchBrowser, settle, run, buildIdentity, captureBaseline } from './lib.mjs';

const scope = argument('--scope', 'prototypes');
if (!['prototypes', 'upgrade', 'final'].includes(scope)) throw new Error('--scope must be prototypes, upgrade or final');
const chapters = scope === 'prototypes' ? [1, 4, 8] : Array.from({ length: 10 }, (_, i) => i + 1);
const directory = path.join(root, 'screenshots', scope);
await ensureBuild(true);
await mkdir(directory, { recursive: true });
const build = await buildIdentity();
const baseline = await captureBaseline(scope, path.join(directory,'manifest.json'),build);
const oldScreens = new Map(baseline.prior?.screenshots?.map(entry => [entry.path,entry]));
const server = await startServer();
let browser;
const screenshots = [];
try {
  const launched = await launchBrowser();
  browser = launched.browser;
  const context = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce' });
  const failures = [];
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) await route.continue();
    else { failures.push(`Remote request: ${url}`); await route.abort(); }
  });
  const page = await context.newPage();
  const conditionFrames = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('requestfailed', request => failures.push(`${request.url()}: ${request.failure()?.errorText}`));
  page.on('response', response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    for (const chapter of chapters) for (let step = 0; step < 5; step++) {
      const file = `chapter-${String(chapter).padStart(2, '0')}-${viewport.width}-step${step}.png`;
      const entryPath = `screenshots/${scope}/${file}`;
      const earlier = oldScreens.get(entryPath);
      if (baseline.chapters && !baseline.chapters.has(chapter) && earlier && await access(path.join(directory,file)).then(() => true,() => false)) {
        screenshots.push({ ...earlier, sourceBuild: earlier.sourceBuild ?? baseline.prior.build.sha256 });
        continue;
      }
      await page.goto(`${server.url}/?chapter=${chapter}&step=${step}`, { waitUntil: 'load' });
      await settle(page);
      await page.screenshot({ path: path.join(directory, file), fullPage: true, animations: 'disabled' });
      screenshots.push({ chapter, step, viewport, path: entryPath });
    }
    console.log(`Captured ${scope}: ${viewport.width} × ${viewport.height}`);
  }
  if (scope === 'final') {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(`${server.url}/?chapter=4&step=4`, { waitUntil: 'load' });
    for (const { name, candidate } of [{ name: 'A2', candidate: 1 }, { name: 'B1', candidate: 2 }]) {
      const file = `chapter-04-1920-step4-condition-${name.toLowerCase()}.png`;
      const previous = baseline.prior?.conditionFrames?.find(frame => frame.name === name);
      if (baseline.chapters && !baseline.chapters.has(4) && previous && await access(path.join(directory,file)).then(() => true,() => false)) {
        conditionFrames.push({ ...previous, sourceBuild: previous.sourceBuild ?? baseline.prior.build.sha256 });
        continue;
      }
      await page.getByRole('button', { name: new RegExp(`^${name}`) }).click();
      await page.locator(`.chapter-predictive[data-candidate="${candidate}"]`).waitFor();
      await settle(page);
      await page.screenshot({ path: path.join(directory, file), animations: 'disabled' });
      conditionFrames.push({ name, path: `screenshots/${scope}/${file}` });
    }
  }
  if (failures.length) throw new Error(failures.join('\n'));
  await run(process.platform === 'win32' ? 'python' : 'python3', [path.join(import.meta.dirname, 'contact_sheets.py'), '--scope', scope]);
  await writeFile(path.join(directory, 'manifest.json'), JSON.stringify({
    scope, createdAt: new Date().toISOString(), build, captureCommit: baseline.commit, browser: launched.executable,
    reuse: { screenshots: screenshots.filter(item => item.sourceBuild).length, changedChapters: baseline.chapters && [...baseline.chapters] },
    pageStatus: 'Actual browser captures; independent content and visual review is required. Scientific diagrams are schematic unless explicitly sourced.',
    screenshots, contactSheets: viewports.map(v => `screenshots/${scope}/contact-${v.width}.png`),
    ...(scope === 'final' && { baselineComparison: 'screenshots/final/phase1-comparison-1920.png', conditionFrames }),
  }, null, 2));
  console.log(`${screenshots.length} screenshots indexed (${screenshots.filter(item => item.sourceBuild).length} reused) and 3 contact sheets written to screenshots/${scope}`);
} finally { await browser?.close(); await server.stop(); }
