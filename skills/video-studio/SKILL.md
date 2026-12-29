---
name: video-studio
description: Storyboard-as-Code live promo video factory for developer tools, CLI apps, AI agents, and Web/PWA products. Automates real live capture (Desktop + Mobile PWA + CLI) with transparent REST/SSE privacy redaction, automatic AI-wait pacing, multi-provider TTS, responsive 16:9 & 9:16 Remotion rendering, cover PNG export, and README GIF generation. Activate when the user asks to create a product launch video, live demo video, short-form social clip, README GIF, or multi-voice audition.
---

# Video Studio — Live Promo Video SOP for DevTools & AI Agents

This Skill bundles a self-contained **Storyboard-as-Code** video engine right alongside this `SKILL.md` to take any software project from codebase discovery to privacy-safe, visually audited 16:9 + 9:16 promo videos, PNG covers, and README GIFs.

## 1. Locate Engine & First-Time Setup

Resolve the engine directory in this order:
1. **Bundled directory (default)**: the directory containing this `SKILL.md` (it includes `package.json`, `src/`, and `projects/`).
2. **Override**: `$VIDEO_STUDIO_HOME` if explicitly set in the environment.

If `node_modules/` does not exist inside the engine directory yet, run `npm install` once, then verify local tools:

```bash
# Check prerequisites (Node 20+, ffmpeg/ffprobe, uv/edge-tts, Chromium, gifsicle, vhs)
npm run doctor

# Scaffold a new project storyboard
npm run new:project -- <project> --lang zh   # or --lang en

# 3-second multi-voice audition before full render (outputs to out/<project>/auditions/)
npm run build:video -- <project> --audition

# Fast 0.5x draft preview (both 16:9 & 9:16 + high-res covers + verification contact sheets)
npm run build:video -- <project> --format both --draft --cover --skip-capture --skip-tts

# 5-second single-scene preview when tweaking copy, commands, or camera cues
npm run build:video -- <project> --scene <scene-id> --skip-capture --skip-tts

# Re-capture only selected clips
npm run build:video -- <project> --only-capture <id1,id2> --skip-tts

# Final 1080p multi-format delivery (timestamped filenames — never overwrites previous renders!)
npm run build:video -- <project> --format both --cover --skip-capture --skip-tts

# Export palette-optimized README GIF
npm run build:video -- <project> --format 16x9 --gif --skip-capture --skip-tts
```

> **Non-Destructive Rule**: Never overwrite a previously approved MP4. The CLI writes `<project>-<format>-<YYYYMMDD-HHMMSS>.mp4` and updates `latest-<format>.mp4` symlinks automatically; pass `--output <distinct-name>.mp4` only for explicit A/B variants.

---

## 2. Six-Step Production SOP

### Step 1 — Deep Product Discovery (Never Fake Static Mocks)
Before writing any storyboard, inspect the target repository's README, routes, UI components, and CLI subcommands:
- Identify **3–6 differentiated, high-impact capabilities** (e.g., streaming agent tools, write-approval gates, mobile Diff & per-file revert, multi-agent rooms, diagnostics, scoped sharing) rather than generic landing pages.
- Prefer **100% live capture** against an isolated demo sandbox workspace; avoid fake `echo` terminal scripts or static mock HTML unless the user explicitly asks for a concept teaser.

### Step 2 — Capture Live Footage with Capture Kit SDK (`src/capture/kit.ts`)
Import the built-in SDK in Playwright capture scripts:
- **Smooth cursor & click ripples**: `installSmoothCursor(context, { isMobile })`.
- **Transparent privacy guard**: `attachPrivacyGuard(context, page, { hostnameAlias: 'MacBook-Pro.local', workspaceDir, workspaceAlias: '~/workspace', redactEndpoints })` — filters both REST JSON and SSE `EventSource` streams without mocking real agent behavior.
- **Smart AI-wait pacing**: Create a `RecordingTracker`, call `tracker.mark('<event>')` around each user interaction, and run `tracker.autoPaceVideo(rawMp4, pacedMp4)` to keep action windows at `1.2x` while compressing idle LLM thinking waits to `4.0x`.
- **Pre-publish leak check**: Call `auditPrivacyLeaks([...])` on compiled timelines/logs.

#### Live Capture Pitfalls Checklist
1. **Prevent Playwright 1/4-frame bug**: `recordVideo.size` MUST match `viewport` 1:1 with `deviceScaleFactor: 1` (e.g., Desktop `1280×800`, Mobile `390×844`).
2. **Light UI on dark stage**: Pair light-mode product UIs with `frameTheme: "light"` floating on `#060913` obsidian backdrops for crisp contrast.
3. **Scope overlay clicks**: Always scope selectors inside popovers/sheets (e.g., `.popover`, `.modal`) to avoid clicking hidden elements behind backdrops.
4. **Desktop zoom bounds**: Keep `SceneDesktop` camera zoom gentle (`scale <= 1.06`, `xPct: -2..0`) so window corners never clip.

### Step 3 — Tight 45–55s Storyboard Authoring (v2 Schema)
Edit `projects/<project>/storyboard.json`:
- **Duration target**: 45–55 seconds total (Hook 3.5–4.5s + 4–6 dense live feature scenes × 5–7.5s + Outro 3.5–4.5s).
- **Narration word budget**:
  - Chinese (`rate: "+28%"`): 22–34 characters per scene (~4.5–6.5s).
  - English (`rate: "+16%"`): 18–26 words per scene (~4.5–7.0s).
- **Always enable v2 smart fields**:
  - `"videoFit": "auto"` + `"videoMaxRate": 2.2..2.6` (auto-measures clip duration via `ffprobe` to sync cleanly with TTS).
  - `"atPct": 0.0..1.0` on all `camera` keyframes and `sfx` cues so copy edits never break timing.
  - `"showProgressBar": true`, `"highlightWords": [...]`, concise per-scene `"chapterLabel"`, and `"cover"` config (copy a clean real screenshot to `public/projects/<project>/assets/cover-preview.png`).
  - Keep Outro `command` ultra-clean and memorable (e.g. `"mycli up"`).

### Step 4 — Voice Audition & TTS Providers
- Run `--audition` first so the user picks the voice before full renders.
- Proven free presets (`edge-tts`):
  - **Chinese**: `zh-CN-YunxiNeural`, `rate: "+28%"`, `pitch: "+2Hz"`, `mastering: "natural"`.
  - **English**: `en-US-AndrewNeural`, `rate: "+16%"`, `pitch: "+1Hz"`, `mastering: "natural"`.
- Commercial upgrades: switch `tts.provider` to `"openai"` (`OPENAI_API_KEY`, optional `OPENAI_BASE_URL` for MiniMax / Fish Audio / OpenAI) or `"elevenlabs"` (`ELEVENLABS_API_KEY`).

### Step 5 — Mandatory 6-Point Visual & Privacy Self-Audit
Before delivering ANY render, visually inspect all verification outputs (`frames-16x9/contact-sheet.png`, `frames-9x16/contact-sheet.png`, `cover-16x9.png`, `cover-9x16.png`) and verify:
1. **Zero privacy leaks**: No real hostname, `/Users/<user>`, private repo names, emails, tokens, or internal IPs.
2. **Zero clipping**: All four rounded corners of MacBook and iPhone frames sit cleanly inside the viewport.
3. **Zero UI overlap**: Captions never cover key buttons; top progress bar never collides with headers; Dynamic Island / Home Indicator never overlap app chrome.
4. **Real interaction progress**: Every media scene shows real outcomes (approvals, live logs/tests, colorized diffs, multi-agent replies) — never stuck on blank loaders.
5. **9:16 mobile legibility**: Centered hero frame, clean typography wrapping, captions in safe zone (`bottom >= 90px`).
6. **Accurate cover & outro**: Crisp cover titlebar/text and minimal accurate CLI command.

### Step 6 — Clean Delivery
Report output paths with duration, resolution, file size, voice preset, and a brief visual-audit confirmation.
