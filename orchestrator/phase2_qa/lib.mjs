import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';

export const root = process.env.HPRL_QA_ROOT
  ? path.resolve(process.env.HPRL_QA_ROOT)
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const viewports = [{ width: 1366, height: 768 }, { width: 1920, height: 1080 }, { width: 2560, height: 1440 }];
export const recordedSequences = new Set([
  'stft-window', 'opening-to-open-world', 'representation-axes', 'prediction-target',
  'semantic-zoom', 'reciprocal-geometry', 'residual-transform', 'all-class-shared-projection',
  'matching-and-rejection',
]);

export function argument(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index === -1) return fallback;
  if (!process.argv[index + 1] || process.argv[index + 1].startsWith('--')) throw new Error(`${name} requires a value`);
  return process.argv[index + 1];
}

export function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, stdio: 'inherit', windowsHide: true, ...options });
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve() : reject(new Error(`${command} exited ${code}`)));
  });
}

export async function ensureBuild(force = false) {
  if (force || !existsSync(path.join(root, 'dist/index.html'))) {
    await run(process.execPath, ['node_modules/typescript/bin/tsc', '-b']);
    await run(process.execPath, ['node_modules/vite/bin/vite.js', 'build']);
  }
}

export async function startServer(script = 'preview.mjs', args = []) {
  const python = script.endsWith('.py');
  const command = python ? (process.platform === 'win32' ? 'python' : 'python3') : process.execPath;
  const child = spawn(command, [path.join(root, 'scripts', script), ...args], {
    cwd: root, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true,
    env: { ...process.env, PYTHONUNBUFFERED: '1' },
  });
  let log = '';
  let stopping = false;
  const stop = async () => {
    if (stopping || child.exitCode !== null) return;
    stopping = true;
    child.kill();
    await new Promise(resolve => { child.once('exit', resolve); setTimeout(resolve, 3000).unref(); });
  };
  const interrupt = () => { void stop().finally(() => process.exit(130)); };
  process.once('SIGINT', interrupt);
  process.once('SIGTERM', interrupt);
  const cleanup = async () => {
    process.removeListener('SIGINT', interrupt);
    process.removeListener('SIGTERM', interrupt);
    await stop();
  };
  try {
    const url = await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error(`Server readiness timed out: ${log}`)), 30000);
      const finish = (error, value) => { clearTimeout(timeout); error ? reject(error) : resolve(value); };
      child.once('error', error => finish(error));
      child.once('exit', code => finish(new Error(`Server exited ${code}: ${log}`)));
      child.stdout.on('data', chunk => {
        log += chunk.toString();
        const match = /HPRL_READY (\{[^\r\n]+\})/.exec(log);
        if (match) finish(null, JSON.parse(match[1]).url);
      });
      child.stderr.on('data', chunk => { log += chunk.toString(); });
    });
    return { url, stop: cleanup };
  } catch (error) { await cleanup(); throw error; }
}

export async function launchBrowser() {
  const candidates = [process.env.HPRL_BROWSER,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ].filter(Boolean);
  const executablePath = candidates.find(candidate => existsSync(candidate));
  if (!executablePath && !existsSync(chromium.executablePath())) {
    await run(process.execPath, ['node_modules/@playwright/test/cli.js', 'install', 'chromium']);
  }
  return { browser: await chromium.launch({ executablePath, headless: true }), executable: executablePath ?? chromium.executablePath() };
}

export async function settle(page) {
  await page.locator('[data-testid="stage"]').waitFor({ state: 'visible' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

export async function settleMotion(page) {
  await settle(page);
  await page.waitForFunction(() => {
    if (document.querySelector('.chapter[data-motion="moving"],.chapter [data-scan-state="scanning"]')) return false;
    return document.getAnimations().every(animation => {
      const endTime = animation.effect?.getComputedTiming().endTime;
      return !Number.isFinite(endTime) || (!animation.pending && animation.playState !== 'running');
    });
  }, undefined, { timeout: 7000 });
  await settle(page);
}

export async function filesBelow(directory) {
  const output = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) output.push(...await filesBelow(full));
    else output.push(full);
  }
  return output;
}

export async function buildIdentity() {
  const { createHash } = await import('node:crypto');
  const hash = createHash('sha256');
  const files = (await filesBelow(path.join(root, 'dist'))).sort();
  for (const file of files) { hash.update(path.relative(root, file)); hash.update(await readFile(file)); }
  return { sha256: hash.digest('hex'), fileCount: files.length };
}

export async function captureBaseline(scope, manifestPath, build) {
  if (scope !== 'final') return { chapters: null };
  const chapterOrder = ['Opening','OpenWorld','Beyond','Predictive','Hierarchy','Geometry','Evolution','Architecture','Evidence','Conclusion'];
  try {
    const prior = JSON.parse(await readFile(manifestPath,'utf8'));
    if (prior.scope !== scope || !prior.build) return { chapters: null };
    const git = promisify(execFile);
    const { stdout } = await git('git',['rev-parse','HEAD'],{cwd:root,windowsHide:true});
    const commit = stdout.trim();
    if (prior.build.sha256 === build.sha256) return { chapters: new Set(), prior, commit };
    const summary = JSON.parse(await readFile(path.join(root,'reports/final-capture.json'),'utf8'));
    const from = prior.captureCommit ?? summary.git_version;
    if (!/^[0-9a-f]{40}$/.test(from)) return { chapters: null, commit };
    const { stdout: diff } = await git('git',['diff','--name-only','-z',from,commit],{cwd:root,windowsHide:true});
    const files = diff.split('\0').filter(file => /^(src\/|public\/|assets\/|index\.html$|package|tsconfig|vite\.config)/.test(file));
    const chapters = new Set();
    for (const file of files) {
      const filename = /^src\/chapters\/([^/]+)\.(tsx|css)$/.exec(file)?.[1];
      const chapter = chapterOrder.indexOf(filename) + 1;
      if (!chapter) return { chapters: null, commit };
      chapters.add(chapter);
    }
    return { chapters: chapters.size ? chapters : null, prior, commit };
  } catch {
    return { chapters: null };
  }
}
