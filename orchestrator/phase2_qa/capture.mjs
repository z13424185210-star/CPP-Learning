import { mkdir, writeFile, access, readFile } from 'node:fs/promises';
import path from 'node:path';
import { argument, root, viewports, ensureBuild, startServer, launchBrowser, settle, run, buildIdentity, captureBaseline } from './lib.mjs';

const scope = argument('--scope', 'prototypes');
if (!['prototypes', 'upgrade', 'final'].includes(scope)) throw new Error('--scope must be prototypes, upgrade or final');
const supervisionOnly=process.argv.includes('--supervision-only');
if (supervisionOnly && scope!=='final') throw new Error('Supervision evidence requires final scope');
const chapters = scope === 'prototypes' ? [1, 4, 8] : Array.from({ length: 10 }, (_, i) => i + 1);
const directory = path.join(root, 'screenshots', scope);
await ensureBuild(!supervisionOnly);
await mkdir(directory, { recursive: true });
const build = await buildIdentity();
const manifestPath=path.join(directory,'manifest.json');
const baseline = await captureBaseline(scope,manifestPath,build);
const oldScreens = new Map(baseline.prior?.screenshots?.map(entry => [entry.path,entry]));

async function captureConditions(page,step) {
  const frames=[];
  await page.setViewportSize({width:1920,height:1080});
  await page.goto(`${server.url}/?chapter=4&step=${step}`,{waitUntil:'load'});
  for (const [name,candidate] of [['A2',1],['B1',2]]) {
    await page.getByRole('button',{name:new RegExp(`^${name}`)}).click();
    await page.locator(`.chapter-predictive[data-candidate="${candidate}"]`).waitFor();
    await settle(page);
    const file=`chapter-04-1920-step${step}-condition-${name.toLowerCase()}.png`;
    await page.screenshot({path:path.join(directory,file),animations:'disabled'});
    frames.push({name,path:`screenshots/${scope}/${file}`});
  }
  return frames;
}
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
  if (supervisionOnly) {
    const manifest=JSON.parse(await readFile(manifestPath,'utf8'));
    if (manifest.build.sha256!==build.sha256) throw new Error('Supervision evidence build is different from final evidence');
    manifest.supervisionFrames=[{name:'A1',path:'screenshots/final/chapter-04-1920-step3.png'},...await captureConditions(page,3)];
    if (failures.length) throw new Error(failures.join('\n'));
    await writeFile(manifestPath,JSON.stringify(manifest,null,2));
    console.log('Three actual step3 candidate supervision states indexed');
  } else {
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
      if (baseline.chapters && !baseline.chapters.has(4) && baseline.prior?.conditionFrames?.length===2
          && (await Promise.all(baseline.prior.conditionFrames.map(frame=>access(path.join(root,frame.path)).then(()=>true,()=>false)))).every(Boolean)) {
        conditionFrames.push(...baseline.prior.conditionFrames.map(frame=>({ ...frame,sourceBuild:frame.sourceBuild ?? baseline.prior.build.sha256 })));
      } else conditionFrames.push(...await captureConditions(page,4));
    }
    let supervisionFrames;
    if (scope==='final') {
      if (baseline.chapters && !baseline.chapters.has(4) && baseline.prior?.supervisionFrames?.length===3
          && (await Promise.all(baseline.prior.supervisionFrames.map(frame=>access(path.join(root,frame.path)).then(()=>true,()=>false)))).every(Boolean)) {
        supervisionFrames=baseline.prior.supervisionFrames.map(frame=>({ ...frame,sourceBuild:frame.sourceBuild ?? baseline.prior.build.sha256 }));
      } else supervisionFrames=[{name:'A1',path:'screenshots/final/chapter-04-1920-step3.png'},...await captureConditions(page,3)];
    }
    if (failures.length) throw new Error(failures.join('\n'));
    await run(process.platform === 'win32' ? 'python' : 'python3', [path.join(import.meta.dirname, 'contact_sheets.py'), '--scope', scope]);
    await writeFile(path.join(directory, 'manifest.json'), JSON.stringify({
      scope, createdAt: new Date().toISOString(), build, captureCommit: baseline.commit, browser: launched.executable,
      reuse: { screenshots: screenshots.filter(item => item.sourceBuild).length, changedChapters: baseline.chapters && [...baseline.chapters] },
      pageStatus: 'Actual browser captures; independent content and visual review is required. Scientific diagrams are schematic unless explicitly sourced.',
      screenshots, contactSheets: viewports.map(v => `screenshots/${scope}/contact-${v.width}.png`),
      ...(scope === 'final' && { baselineComparison: 'screenshots/final/phase1-comparison-1920.png', conditionFrames, supervisionFrames }),
    }, null, 2));
    console.log(`${screenshots.length} screenshots indexed (${screenshots.filter(item => item.sourceBuild).length} reused) and 3 contact sheets written to screenshots/${scope}`);
  }
} finally { await browser?.close(); await server.stop(); }
