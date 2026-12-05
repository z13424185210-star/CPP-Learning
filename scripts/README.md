# 第三阶段工程入口

当前十三章演示使用 `npm test` 和 `npm run capture -- --scope all`。已构建时可附加 `--reuse-build`。交付目录的 Windows 启动和 Pages 子路径由 `node scripts/phase3_release_check.mjs` 实测。完整操作与实际报告见 [DELIVERY.md](../DELIVERY.md)。

## 历史记录 · HPRL foundation

以下对应早期十章项目，保留当时的复验口径。

Work only in this worktree. The ten chapter components are intentional stubs. Their five labels come from the reviewed STORYBOARD.md; they do not constitute the chapter visuals or scientific results.

## Preparation

```powershell
npm ci
npm run dev
npm run build
npm test
npm run capture -- --scope prototypes
npm run capture -- --scope final
```

`npm test` builds the project, then tests **dist**, not the Vite development server. It regenerates the final capture set if its build digest is stale. `npm run capture` also builds first. Both direct Node entry points always typecheck and rebuild first, so review and capture cannot silently test stale source.

```powershell
node scripts/verify.mjs --report tmp/engineering-review.json
node scripts/capture.mjs --scope final
```

The review report option changes only the JSON destination. It must stay inside this worktree. Scripts always clean up their own temporary preview/Python child servers, including failure paths. They never stop unrelated processes or use a fixed occupied port.

System Chrome is preferred, then Edge. A local bundled Playwright Chromium is used if available; only if neither exists does the helper install Chromium using the local Playwright CLI. `HPRL_BROWSER` may specify an explicit executable. Pillow and Python 3 are needed for contact sheets and the offline server.

## Offline presentation

After building, double-click **Start-HPRL.cmd**. It starts the already-built dist through Python on **127.0.0.1** and opens the default browser. Keep the server window open; Ctrl+C stops it. Neither launcher invokes npm, installs anything, or requests internet access. Python must already be installed. The presentation uses a local HTTP server, not the file:// protocol.

- Stage: 1920×1080 design coordinates, uniformly scaled and centered without crop.
- URL: `?chapter=8&step=2` (chapter is 1-based, step is 0-based).
- Space advances 0→4, then enters the next chapter at step0. Final chapter step4 stays fixed.
- Left/Up and Right/Down change chapters, always entering step0. At boundaries they stay in place.
- Home/End enter the first/last chapter at step0. R resets step0 and increments replayKey. F toggles fullscreen. Enter activates focused buttons; Space remains the presentation advance key.
- Input, textarea, select, editable text, composition, Ctrl/Alt/Meta modifiers and repeated keydowns are ignored.

## Evidence and limits

`screenshots/prototypes/` contains chapters 01/04/08 × all five steps × three viewports (45 PNGs). `screenshots/final/` contains all ten chapters × all five steps × three viewports (150 PNGs), including `chapter-08-1920-step3.png`. Widths/heights are 1366×768, 1920×1080 and 2560×1440. Each scope has three Pillow contact sheets with actual screenshots, chapter names and step labels, plus a build/browser manifest.

`reports/engineering-actual.json` records actual check results, build digest, browser, screenshots and failure details. Its offline claim has two distinct scopes:

1. HTTP-warm every built resource, then set the browser context offline and traverse all 50 states in the same loaded document. This does **not** claim cold reload with the server stopped or service-worker support.
2. Cold HTTP navigation to all 50 direct URLs in a new context with routing disabling HTTP caching and blocking every non-loopback request. Local HTTP remains available. Direct and sequential chapter renders are compared as actual PNG hashes with reduced motion.

Fullscreen tests exercise the actual API in the headless system browser. Physical projector readability, OS fullscreen chrome, live timing and finished scientific visuals require their own rehearsal/review after chapter implementation. Screenshots of the foundation remain explicitly labeled stubs.
