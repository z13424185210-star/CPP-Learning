import assert from 'node:assert/strict';
import { spawn, execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';
import { argument, root, filesBelow, launchBrowser, buildIdentity } from './lib.mjs';

const delivery = path.resolve(argument('--delivery', root));
const pages = path.resolve(argument('--pages', path.join(root, 'dist')));
const output = path.resolve(argument('--report', path.join(root, 'reports/phase3-runtime.json')));
const photo = argument('--viewer-image', '');
const production = path.join(root, 'dist');
const tmp = path.join(root, 'tmp');
await mkdir(tmp, { recursive: true });
const work = await mkdtemp(path.join(tmp, 'phase3-launch-'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const files = new Map();
for (const file of await filesBelow(production)) {
  files.set(path.relative(production, file).split(path.sep).join('/'), sha(await readFile(file)));
}
const pdfHash = sha(await readFile(path.join(root, 'HiPR_RF_architecture_clean.pdf')));
const mime = {'.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.svg':'image/svg+xml',
  '.png':'image/png', '.jpg':'image/jpeg', '.pdf':'application/pdf', '.woff2':'font/woff2', '.woff':'font/woff', '.ttf':'font/ttf'};
const mount = '/HPRL-LAB/';
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const name = decodeURIComponent(pathname.slice(mount.length)) || 'index.html';
  if (!pathname.startsWith(mount) || !files.has(name)) { response.writeHead(404).end(); return; }
  try {
    const bytes = await readFile(path.join(pages, name));
    response.writeHead(200, {'Content-Type': mime[path.extname(name)] || 'text/plain', 'X-Content-Type-Options': 'nosniff'}).end(bytes);
  } catch { response.writeHead(404).end(); }
});

async function inspect(browser, firstUrl, label) {
  const base = new URL('./', firstUrl);
  const failures = [];
  const context = await browser.newContext({viewport:{width:1366,height:768}, reducedMotion:'reduce'});
  try {
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin === base.origin && url.pathname.startsWith(base.pathname)) await route.continue();
      else { failures.push(url.href); await route.abort(); }
    });
    const page = await context.newPage();
    page.on('pageerror', error => failures.push(error.message));
    page.on('console', message => { if (message.type() === 'error') failures.push(message.text()); });
    page.on('requestfailed', req => failures.push(req.url()));
    page.on('response', res => { if (res.status() >= 400) failures.push(res.url()); });
    assert.equal((await page.goto(firstUrl, {waitUntil:'networkidle'})).status(), 200);
    const stage = page.getByTestId('stage');
    await stage.waitFor();
    assert.equal(await stage.getAttribute('data-chapter'), '1');
    const actual = await page.evaluate(async names => Promise.all(names.map(async name => {
      const res = await fetch('./' + name);
      if (!res.ok) throw new Error(name + ' ' + res.status);
      const digest = await crypto.subtle.digest('SHA-256', await res.arrayBuffer());
      return [name, Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('')];
    })), [...files.keys()]);
    for (const [name, digest] of actual) assert.equal(digest, files.get(name), name);
    await page.getByRole('button', {name:'第3章 相关工作'}).click();
    const figures = page.locator('.p3-rw-station img');
    await figures.first().waitFor();
    assert.equal(await figures.count(), 6);
    await figures.evaluateAll(imgs => Promise.all(imgs.map(img => img.decode())));
    await page.getByRole('button', {name:'第9章 最终模型架构'}).click();
    const plate = page.locator('.fa-overview .rp-surface img');
    await plate.waitFor();
    const size = await plate.evaluate(async img => {await img.decode(); return [img.naturalWidth, img.naturalHeight];});
    assert.deepEqual(size, [5280,2502]);
    const pdfUrl = await page.getByRole('link',{name:'原始 PDF ↗'}).evaluate(a => a.href);
    const pdf = await context.request.get(pdfUrl);
    assert.equal(pdf.status(), 200);
    assert.match(pdf.headers()['content-type'], /application\/pdf/i);
    assert.equal(pdfUrl, new URL('research/HiPR_RF_architecture_clean.pdf',base).href);
    assert.equal(sha(await pdf.body()), pdfHash);
    await page.getByRole('button', {name:'兼容度融合',exact:true}).click();
    await page.locator('.rp-enlarge').click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', {name:'放大原图'}).click();
    assert.equal(await dialog.locator('output').innerText(), '300%');
    await dialog.locator('img').evaluate(img => img.decode());
    if (label === 'pages' && photo) await page.screenshot({path:photo, animations:'disabled'});
    await page.keyboard.press('Escape');
    await dialog.waitFor({state:'hidden'});
    assert.equal(await stage.getAttribute('data-step'), '3');
    await page.getByRole('button', {name:'第12章 实验结果'}).click();
    await page.keyboard.press('Space');
    await page.keyboard.press('Space');
    const table = page.getByRole('table');
    await table.waitFor();
    assert.equal(await table.locator('tbody tr').count(), 9);
    assert.match(await table.innerText(), /86\.56%/);
    assert.deepEqual(failures, []);
    return { mount:base.pathname, matchedProductionFiles:actual.length, start:'1:0', paperImages:6,
      architecturePixels:size, pdfSha256:pdfHash, viewerZoom:'300%', returnedTo:'9:3', resultsRows:9, failures };
  } finally { await context.close(); }
}

assert.equal(process.platform, 'win32', 'The .cmd launch check needs Windows.');
const {browser} = await launchBrowser();
let launcher;
try {
  const py = execFileSync('python',['-c','import sys; print(sys.executable)'],{encoding:'utf8',windowsHide:true}).trim();
  const receiver = path.join(work,'receive.py');
  const receipt = path.join(work,'url.txt');
  await writeFile(receiver, 'import sys\nfrom pathlib import Path\nPath(sys.argv[1]).write_text(sys.argv[2], encoding="utf-8")\n');
  // Receive the actual OS browser handoff so the automated browser visits that exact URL.
  const command = [py,receiver,receipt].map(p => '"' + p.replaceAll('\\','/') + '"').join(' ') + ' %s';
  launcher = spawn(process.env.ComSpec || 'cmd.exe', ['/d','/c','Start-HPRL.cmd'], {cwd:delivery,
    stdio:'ignore', windowsHide:true, env:{...process.env, BROWSER:command, PYTHONUNBUFFERED:'1'}});
  let url = '';
  for (let n=0; n<200 && !url; n++) {
    if (launcher.exitCode !== null) throw new Error('Start-HPRL.cmd exited before its browser handoff.');
    try { url = (await readFile(receipt,'utf8')).trim(); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (!url) await delay(100);
  }
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+\/\?chapter=1&step=0$/);
  const windows = await inspect(browser,url,'windows');
  await new Promise((resolve,reject) => { server.once('error',reject); server.listen(0,'127.0.0.1',resolve); });
  const pagesCheck = await inspect(browser, 'http://127.0.0.1:' + server.address().port + mount,'pages');
  await mkdir(path.dirname(output),{recursive:true});
  await writeFile(output, JSON.stringify({status:'passed', build:await buildIdentity(), browser:browser.version(),
    windows:{...windows, os:os.release(), launcher:'Start-HPRL.cmd -> Start-HPRL.ps1 -> scripts/serve.py --open',
      browserHandoffObserved:true, routePolicy:'loopback origin only'}, pages:{...pagesCheck, host:'local, case-sensitive path test'},
    observedAt:new Date().toISOString()}, null, 2) + '\n');
  console.log('Passed Windows CMD launch and /HPRL-LAB/ static deployment. Verified ' + files.size + ' served files at each entry.');
} finally {
  if (launcher?.pid && launcher.exitCode === null) {
    await promisify(execFile)('taskkill.exe',['/PID',String(launcher.pid),'/T','/F'],{windowsHide:true}).catch(() => {});
  }
  if (server.listening) { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
  await browser.close();
}
