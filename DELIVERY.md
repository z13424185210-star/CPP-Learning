# HPRL LAB 第四轮交付与复验

`candidate` 分支通过 `.github/workflows/deploy.yml` 自动构建并发布 `dist/`。推送该分支后，GitHub Actions 执行 `npm ci`、`npm run build`，再上传 Pages Artifact 并部署。Windows 本地观看可双击 `Start-HPRL.cmd`。[观看与部署](README.md)

## 版本定位

| 项目 | 记录 |
| --- | --- |
| 源码 | 分支 candidate 上的第四轮工作树快照。Git 基线 d60a8853d003f55f3255ca8c0d87e895f550fd2e |
| 生产构建 SHA-256 | 206b10c945c6658fa128da3beae8981602a9afbbb12af8fdd41d9db22aed37c3 |
| 构建规模 | 91 个生产文件。构建时主 JS 约 576 kB，gzip 约 180 kB，Vite 提示该块超过 500 kB |
| 正式架构 PDF SHA-256 | b11fc0aa7f91421cce70eafa06370224e2807766cfd0324c812ac22cc6e9a25a |
| 版本核验 | 本地 Pages 发布前检查使用同一生产构建标识，架构 PDF 保持原始 SHA-256 |

当前模型依据见 `RESEARCH.md` 与 `AGENTS.md`。当前演示入口与十三章选择由 `src/App.tsx` 决定，正式架构原图位于 `src/assets/public/research/HiPR_RF_architecture_clean.pdf`。

## 可复现检查

从完整项目根目录运行。开发机需要 Node、npm、本机 Chromium 系浏览器；Python 和 Pillow 用于截图联系表。仅观看网页时按 README 说明操作。

```powershell
npm ci
npm run build
npm test -- --reuse-build
python -X utf8 scripts/audit_phase3.py
npm run capture -- --scope all --reuse-build
python scripts/contact_sheets_phase3.py
node scripts/phase3_release_check.mjs
```

`npm test` 默认先构建。已有生产目录时，`--reuse-build` 用于围绕同一份产物检查与采集。Windows 启动器使用本地静态服务，网页不依赖运行时网络或远程资源。GitHub Pages 发布由 Actions 工作流执行。

## 检查结果

本地 Pages 发布前检查覆盖 13 个章节、49 个演示状态、六张论文图版、最终架构阅图器、键盘导航、全屏、缩放和 Windows 启动器。生产构建包含 91 个本地文件，浏览器回归记录为无远程请求。

原始工作簿中的派生指标冲突按源文件保留，未作为结论使用。训练耗时没有可核验的 GPU 日志，因此没有写入估算值。[完整讲稿](TALK_SCRIPT.md)
