# HPRL LAB · 无人机射频开放集识别

这是一场约 10 分钟的互动科研汇报。观众从一个实际问题出发：当无线信号来自训练中从未出现的设备型号，识别器依据什么接受或拒绝它？十三章贯穿三项动机、三项方法贡献、Gaussian Ours 的实际推理流程，以及 DroneRFa 的录制级测试结果。[现场讲稿](TALK_SCRIPT.md) · [章节分镜](STORYBOARD.md)

## 观看与发布

**Windows 离线演示**　在解压后的完整交付包中双击 `Start-HPRL.cmd`。电脑需要 Python 3.9 或更高版本和浏览器，包内附有生产目录 `dist/`。启动器在本机回环地址打开首页，演示时保留服务窗口，结束后按 Ctrl+C。

**GitHub Pages**　`candidate` 分支已配置 GitHub Actions 发布工作流。推送到该分支或在 Actions 页面手动运行 `Deploy HPRL LAB to GitHub Pages`，工作流会执行 `npm ci`、`npm run build`，再将 `dist/` 发布到 Pages。论文和架构的署名、图版及字体均从本站读取。[GitHub Pages 文档](https://docs.github.com/en/pages)

## 演示操作

| 操作 | 效果 |
| --- | --- |
| Space | 推进当前步骤。章末进入下一章，最后一页停留 |
| ←／→ 或底部圆点 | 按章导航 |
| F、R、Home／End | 切换全屏、从本章开头重播、跳至首章／末章 |
| 放大查看 | 打开图版。＋／− 缩放，拖动或方向键平移，0 适应全图，Esc 回到原步骤 |
| `?chapter=9&step=3` | 在演示网址末尾附上查询串，直达 Gaussian 兼容度模块 |

按钮获得键盘焦点时可用 Enter 或 Space 激活。点按主舞台空白处后，Space 继续沿讲稿推进。在线和本地使用同一套路由。

## 源码与证据

React、TypeScript 与 Vite 构成演示。当前构建使用 Node 24.16.0 和 npm 11.13.0。运行 `npm ci` 后可用 `npm run dev` 开发、`npm run build` 生成网页、`npm test` 检查生产版。公开页面的图片、Inter 和 KaTeX 字体均从本站读取。

- **科学内容**　已知测试闭集准确率 86.56%，AUROC 81.40%。Near FAR 为 78.56%，比 Native 高 0.92 个百分点。结论限定于 Seed 0 这次录制级划分。[科研依据](RESEARCH.md) · [指标审计](reports/phase3-metric-audit.md)
- **图版与状态**　架构使用正式 PDF 的全幅渲染。十三章共 49 个演示状态，页面内包含六张论文图版和最终架构图。
- **交付版本**　第四轮正式版本位于 `candidate` 分支，源码基线为 `d60a8853d003`。完整构建、启动和发布命令见 [交付说明](DELIVERY.md)。
