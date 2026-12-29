<div align="center">

# pandanrain/skills

**源自真实工程实战的 AI Agent Skills 集合，专注开发者工具与 AI Agent 工作流提效。**

一行命令安装到 **Claude Code、Codex、Cursor、Antigravity** 及任何兼容 [`SKILL.md`](https://agentskills.io) 开放标准的编程 Agent。

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Agent Skills](https://img.shields.io/badge/Agent%20Skills-Open%20Standard-38bdf8.svg)](https://agentskills.io)
[![Release](https://img.shields.io/badge/Release-v0.2.0-34d399.svg)](https://github.com/pandanrain/skills/releases/tag/v0.2.0)

[English](README.md) | **简体中文**

[首页宣传片预览](#首页宣传片预览) · [快速安装](#快速安装) · [Skill 清单](#skill-清单) · [为什么做 `video-studio`](#为什么做-video-studio) · [流水线架构](#流水线架构)

</div>

---

## 首页宣传片预览

> 本宣传片由 **`video-studio` 自身端到端生成**（分镜见 `skills/video-studio/projects/skills-promo/`）：融合真实 VHS 终端实录、真实桌面与手机 PWA 交互画面、自动视音对拍、顶部章节进度条与关键词高亮字幕。

<p align="center">
  <img src="assets/skills-promo-preview.gif" alt="pandanrain/skills — Video Studio 宣传短片预览" width="820" />
</p>

<p align="center">
  <strong>完整 1080p 有声成片（含口播配音 + BGM 自动闪避）与高清封面：</strong>
  <a href="https://github.com/pandanrain/skills/releases/download/v0.2.0/skills-promo-16x9.mp4">▶ 16:9 横屏版 (1080p)</a> ·
  <a href="https://github.com/pandanrain/skills/releases/download/v0.2.0/skills-promo-9x16.mp4">📱 9:16 竖屏版 (1080×1920)</a> ·
  <a href="https://github.com/pandanrain/skills/releases/download/v0.2.0/cover-16x9.png">🖼️ 16:9 封面</a> ·
  <a href="https://github.com/pandanrain/skills/releases/download/v0.2.0/cover-9x16.png">🖼️ 9:16 封面</a>
</p>

---

## 快速安装

通过开放的 [`skills` CLI](https://skills.sh) 一键安装（自动识别 Claude Code / Codex / Cursor / Antigravity 等）：

```bash
# 交互式安装（自由勾选需要的 Skill）
npx skills add pandanrain/skills

# 或直接单装 video-studio
npx skills add pandanrain/skills --skill video-studio
```

**`video-studio`** 已经把完整的 Storyboard-as-Code 视频工厂引擎直接打包在 `skills/video-studio/` 内部，**无需额外 `git clone` 第二个仓库**。安装完成后，在已安装的 skill 目录里执行一次即可：

```bash
npm install
npm run doctor
```

随后在**任意代码仓库**中直接对你的 AI Agent 说：

> 「使用 `video-studio` skill，给这个项目制作一条 50 秒的真机宣传短视频（同时出 16:9 + 9:16 + 双封面 + README GIF）。」

---

## Skill 清单

| Skill | 能力说明 | 自包含引擎 | 文档 |
| :--- | :--- | :---: | :--- |
| **`video-studio`** | 面向开发者工具 / CLI / AI Agent 的 Storyboard-as-Code 真机宣传片工厂：桌面 + 手机 PWA + VHS 终端多端实录、REST/SSE 透明隐私脱敏、AI 长等待 4x 自动变速、多 TTS 引擎、原生 16:9 & 9:16 渲染、高清封面 PNG 与 README 压缩 GIF。 | ✅ 内置完整引擎（`package.json` + `src/`） | [使用文档](skills/video-studio/README.md) · [SKILL.md](skills/video-studio/SKILL.md) |

*（后续新沉淀的通用工程 Skill 会陆续沉淀到 `skills/<name>/` 下。）*

---

## 为什么做 `video-studio`？

市面上大多数自动录屏工具默认面对静态网页或假数据，真正去录**本机运行的开发工具和 AI Agent** 时会撞上 4 个痛点——`video-studio` 专门针对它们做了工程闭环：

| 录真实开发工具 / AI Agent 的痛点 | 传统 Demo 脚本 | `video-studio` |
| :--- | :--- | :--- |
| **本机隐私泄漏**（主机名、`/Users/xxx`、私密业务仓） | 裸录容易露馅，或者被迫写假数据 Mock | **REST + SSE 透明隐私脱敏层**（`attachPrivacyGuard`）+ 发布前 `auditPrivacyLeaks()` 自动扫描 |
| **AI 思考等待 20–60 秒** | 大段静默冷场，或纯手工切剪时间轴 | **操作事件自动变速**（点击窗口 `1.2x` + 空窗等待 `4.0x`）+ `ffprobe` `videoFit: "auto"` 自动贴合配音时长 |
| **桌面 + 手机 PWA + CLI 多端混合** | 只能录单一桌面浏览器窗口 | **macOS 窗口 + 无遮挡 iPhone 外框 + VHS 终端**，一套分镜同步输出 `16:9` 横屏与 `9:16` 竖屏 |
| **反复改稿、试音与验收繁琐** | 每次重渲覆盖旧成片、耗时久 | **时间戳防覆盖输出**、3 秒 `--audition` 试音、5 秒 `--scene` 单幕快渲、0.5x `--draft`、高清双封面与 6 项强制拼图视觉自检 |

---

## 流水线架构

```text
projects/<name>/storyboard.json
  ├── [1] Studio Audio       -> 无版权音效 (whoosh/click/chime/pop/riser) + 语音自动闪避环境 BGM
  ├── [2] Pluggable TTS      -> edge-tts (免费) / OpenAI 兼容 (MiniMax、Fish Audio) / ElevenLabs + 精确字幕时间戳
  ├── [3] Live Capture Kit   -> Playwright (平滑光标 + REST/SSE 隐私脱敏 + 4x 空窗压缩) + VHS 终端实录
  ├── [4] Timeline Compiler  -> ffprobe 自动对拍 playbackRate + atPct 相对进度镜头/音效解析
  └── [5] Remotion Renderer  -> 响应式 16:9 & 9:16 成片 + 章节进度条 + 关键词高亮字幕 + 双封面 + GIF + 抽帧拼图验收
```

### 一键导出的高清封面示例

<p align="center">
  <img src="assets/video-studio-showcase.jpg" alt="Video Studio 自动导出的 16:9 高清封面" width="820" />
</p>

## 开源协议

[MIT](LICENSE)
