<div align="center">

# pandanrain/skills

**Battle-tested Agent Skills for developer tools, AI coding agents, and live product engineering.**

One-line install for **Claude Code, Codex, Cursor, Antigravity**, and any [`SKILL.md`](https://agentskills.io)-compatible coding agent.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Agent Skills](https://img.shields.io/badge/Agent%20Skills-Open%20Standard-38bdf8.svg)](https://agentskills.io)
[![Release](https://img.shields.io/badge/Release-v0.2.0-34d399.svg)](https://github.com/pandanrain/skills/releases/tag/v0.2.0)

**English** | [简体中文](README.zh-CN.md)

[Promo Preview](#homepage-promo-preview) · [Quick Install](#quick-install) · [Skills Catalog](#skills-catalog) · [Why `video-studio`](#why-video-studio) · [Architecture](#architecture) · [Contributing](#adding-new-skills)

</div>

---

## Homepage Promo Preview

> Generated end-to-end **by `video-studio` itself** (`projects/skills-promo/`) — combining a live VHS CLI recording, live Desktop & Mobile PWA captures, automatic voice sync, chapter progress bar, and keyword-highlighted captions.

<p align="center">
  <img src="assets/skills-promo-preview.gif" alt="pandanrain/skills — Video Studio Live Promo Preview" width="820" />
</p>

<p align="center">
  <strong>Full 1080p MP4 with Voiceover &amp; Auto-Ducked BGM:</strong>
  <a href="https://github.com/pandanrain/skills/releases/download/v0.2.0/skills-promo-16x9.mp4">▶ 16:9 Landscape (1080p)</a> ·
  <a href="https://github.com/pandanrain/skills/releases/download/v0.2.0/skills-promo-9x16.mp4">📱 9:16 Vertical (1080×1920)</a> ·
  <a href="https://github.com/pandanrain/skills/releases/download/v0.2.0/cover-16x9.png">🖼️ 16:9 Cover</a> ·
  <a href="https://github.com/pandanrain/skills/releases/download/v0.2.0/cover-9x16.png">🖼️ 9:16 Cover</a>
</p>

---

## Quick Install

Install via the open [`skills` CLI](https://skills.sh) (auto-detects Claude Code, Codex, Cursor, Antigravity, etc.):

```bash
# Interactive install (choose which skills to add)
npx skills add pandanrain/skills

# Or install a single skill directly
npx skills add pandanrain/skills --skill video-studio
```

For **`video-studio`**, the entire Storyboard-as-Code engine is bundled right inside `skills/video-studio/` — no second repository clone needed. After installing the skill, run once inside the installed skill folder:

```bash
npm install
npm run doctor
```

Then ask your coding agent inside **any** project repository:

> *"Use the `video-studio` skill to create a 50-second live promo video (16:9 + 9:16 + covers + README GIF) for this repo."*

---

## Skills Catalog

| Skill | What It Does | Bundled Runtime | Docs |
| :--- | :--- | :---: | :--- |
| **`video-studio`** | Storyboard-as-Code live promo video factory for DevTools, CLIs & AI Agents — Desktop + Mobile PWA + VHS CLI capture, REST/SSE privacy guard, AI-wait auto-pacing, multi-provider TTS, responsive 16:9 & 9:16 Remotion rendering, PNG covers & README GIFs. | ✅ Self-contained (`package.json` + `src/`) | [README](skills/video-studio/README.md) · [SKILL.md](skills/video-studio/SKILL.md) |

*(More engineering & workflow skills will be added cleanly under `skills/<name>/` over time.)*

---

## Why `video-studio`?

Most automated demo tools assume static web pages or fake mock scripts. Recording **real local dev tools and AI agents** hits four hard problems — `video-studio` solves them out of the box:

| Recording Real DevTools / AI Agents | Generic Demo Scripts | `video-studio` |
| :--- | :--- | :--- |
| **Private local info leaks** (hostname, `/Users/<name>`, private repos) | Naked screen capture or manual fake mocks | **Transparent REST + SSE Privacy Guard** (`attachPrivacyGuard`) + pre-publish `auditPrivacyLeaks()` |
| **20–60s LLM thinking waits** | Boring dead air or manual timeline slicing | **Event-driven Auto-Pacing** (`1.2x` active clicks + `4.0x` idle waits) + `ffprobe` `videoFit: "auto"` voice sync |
| **Desktop + Mobile PWA + CLI** | Single desktop browser tab only | **macOS Window + Unobstructed iPhone Bezel + VHS Terminal** in one unified `16:9` & `9:16` storyboard |
| **Iterative polish & voice swaps** | Overwrites old renders, slow full re-runs | **Versioned non-overwriting MP4s**, 3s `--audition`, 5s `--scene <id>`, `0.5x` `--draft`, PNG covers & 6-point visual self-audit |

---

## Architecture

```text
projects/<name>/storyboard.json
  ├── [1] Studio Audio       -> Royalty-free SFX (whoosh/click/chime/pop/riser) + ambient BGM with voice ducking
  ├── [2] Pluggable TTS      -> edge-tts (free) / OpenAI-compatible (MiniMax, Fish Audio) / ElevenLabs + word timestamps
  ├── [3] Live Capture Kit   -> Playwright (smooth cursor + REST/SSE Privacy Guard + 4x AI-wait pacing) + VHS CLI
  ├── [4] Timeline Compiler  -> ffprobe auto-fit playbackRate + relative atPct camera/SFX resolution
  └── [5] Remotion Renderer  -> Responsive 16:9 & 9:16 MP4s + Chapter Progress Bar + Highlighted Captions + Covers + GIF + Contact Sheets
```

### Real-World Cover Output

<p align="center">
  <img src="assets/video-studio-showcase.jpg" alt="Video Studio Generated 16:9 Launch Cover" width="820" />
</p>

---

## Adding New Skills

This repository follows the open [Agent Skills](https://agentskills.io) layout:

```text
skills/
└── <skill-name>/
    ├── SKILL.md          # Required: YAML frontmatter (name + description) & Agent SOP
    ├── README.md         # Optional: human-facing documentation
    └── ...               # Optional: self-contained scripts, references, or runtime
```

## License

[MIT](LICENSE)
