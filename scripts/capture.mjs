import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { argument, root, viewports, ensureBuild, startServer, launchBrowser, settle, run, buildIdentity } from './lib.mjs';

const scope = argument('--scope', 'prototypes');
if (!['prototypes', 'final'].includes(scope)) throw new Error('--scope must be prototypes or final');
const chapters = scope === 'prototypes' ? [1, 4, 8] : Array.from({ length: 10 }, (_, i) => i + 1);
const directory = path.join(root, 'screenshots', scope);
await ensureBuild(true);
await mkdir(directory, { recursive: true });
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
  page.on('pageerror', error => failures.push(error.message));
  page.on('requestfailed', request => failures.push(`${request.url()}: ${request.failure()?.errorText}`));
  page.on('response', response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
  for (const viewport of viewports) {
    await page.setViewportSize(viewport);
    for (const chapter of chapters) for (let step = 0; step < 5; step++) {
      await page.goto(`${server.url}/?chapter=${chapter}&step=${step}`, { waitUntil: 'networkidle' });
      await settle(page);
      const file = `chapter-${String(chapter).padStart(2, '0')}-${viewport.width}-step${step}.png`;
      await page.screenshot({ path: path.join(directory, file), fullPage: true, animations: 'disabled' });
      screenshots.push({ chapter, step, viewport, path: `screenshots/${scope}/${file}` });
    }
    console.log(`Captured ${scope}: ${viewport.width} × ${viewport.height}`);
  }
  if (failures.length) throw new Error(failures.join('\n'));
  await run(process.platform === 'win32' ? 'python' : 'python3', ['scripts/contact_sheets.py', '--scope', scope]);
  await writeFile(path.join(directory, 'manifest.json'), JSON.stringify({
    scope, createdAt: new Date().toISOString(), build: await buildIdentity(), browser: launched.executable,
    pageStatus: 'Actual browser captures; independent content and visual review is required. Scientific diagrams are schematic unless explicitly sourced.',
    screenshots, contactSheets: viewports.map(v => `screenshots/${scope}/contact-${v.width}.png`),
  }, null, 2));
  console.log(`${screenshots.length} screenshots and 3 contact sheets written to screenshots/${scope}`);
} finally { await browser?.close(); await server.stop(); }
