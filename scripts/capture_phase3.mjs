import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { argument, root, ensureBuild, startServer, launchBrowser, settle, buildIdentity } from './lib.mjs';

const requestedScope = argument('--scope', 'all');
if (!['all', '1920', '1366'].includes(requestedScope)) throw new Error('--scope must be all, 1920, or 1366');
const viewports = requestedScope === 'all'
  ? [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }]
  : [{ width: Number(requestedScope), height: requestedScope === '1920' ? 1080 : 768 }];
const chapters = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
const steps = [1, 5, 8, 5, 4, 4, 4, 4, 5, 2, 2, 3, 2];
const directory = path.join(root, 'screenshots', 'phase3');
await ensureBuild(!process.argv.includes('--reuse-build'));
await mkdir(directory, { recursive: true });
for (const viewport of viewports) await mkdir(path.join(directory, String(viewport.width)), { recursive: true });

const server = await startServer();
let browser;
const captures = [];
const failures = [];
try {
  const launched = await launchBrowser();
  browser = launched.browser;
  const context = await browser.newContext({ deviceScaleFactor: 1, reducedMotion: 'reduce' });
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) await route.continue();
    else { failures.push(`remote request: ${url.href}`); await route.abort(); }
  });
  const page = await context.newPage();
  page.on('pageerror', error => failures.push(`pageerror: ${error.message}`));
  page.on('requestfailed', request => failures.push(`requestfailed: ${request.url()} ${request.failure()?.errorText}`));
  page.on('response', response => { if (response.status() >= 400) failures.push(`response ${response.status()}: ${response.url()}`); });
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    for (const chapter of chapters) {
      for (let step = 0; step < steps[chapter - 1]; step++) {
        await page.goto(`${server.url}/?chapter=${chapter}&step=${step}`, { waitUntil: 'networkidle' });
        await settle(page);
        const stage = page.getByTestId('stage');
        if (await stage.getAttribute('data-chapter') !== String(chapter) || await stage.getAttribute('data-step') !== String(step)) {
          throw new Error(`Unexpected state at ${chapter}:${step}`);
        }
        const loadedImages = await page.locator('img').evaluateAll(images => images.map(image => ({
          src: image.getAttribute('src'), complete: image.complete, width: image.naturalWidth, height: image.naturalHeight,
        })));
        if (loadedImages.some(image => !image.complete || image.width === 0 || image.height === 0)) {
          failures.push(`image load: chapter ${chapter} step ${step} ${JSON.stringify(loadedImages)}`);
        }
        const file = `chapter-${String(chapter).padStart(2, '0')}-step${step}.png`;
        const output = path.join(directory, String(viewport.width), file);
        await page.screenshot({ path: output, animations: 'disabled' });
        captures.push({ chapter, step, viewport, path: path.relative(root, output).replaceAll('\\', '/') });
      }
    }
  }
  await writeFile(path.join(directory, 'manifest.json'), JSON.stringify({
    scope: requestedScope, createdAt: new Date().toISOString(), build: await buildIdentity(),
    browser: launched.executable, chapters, steps, captures, failures,
  }, null, 2));
  if (failures.length) throw new Error(failures.join('\n'));
  console.log(`Captured ${captures.length} actual chapter states in ${viewports.length} viewports.`);
} finally {
  await browser?.close();
  await server.stop();
}
