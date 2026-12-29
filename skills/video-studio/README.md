# Video Studio — Live Promo Video Factory for DevTools & AI Agents

**Storyboard-as-Code** automated promo video engine & self-contained Agent Skill built specifically for **real live developer tools, CLI apps, and AI agents**.

Write one `storyboard.json` -> render **16:9 horizontal** (YouTube / Bilibili / GitHub README), **9:16 vertical** (Shorts / Reels / Xiaohongshu / Douyin), **high-res PNG covers**, and **palette-optimized GIFs** in a single command.

## Why Video Studio?

1. **Transparent Live Privacy Guard (`src/capture/kit.ts`)** — Intercepts REST JSON and live SSE `EventSource` streams in Playwright to mask your real hostname, `/Users/<name>` paths, and private repos while keeping 100% real product behavior, plus an automated `auditPrivacyLeaks()` pre-publish scanner.
2. **AI-Wait Auto-Pacing + Automatic Voice Sync** — `RecordingTracker.autoPaceVideo()` keeps active click/UI moments at `1.2x` while compressing 20–60s LLM thinking waits to `4.0x`. At compile time, `videoFit: "auto"` measures real clip length via `ffprobe` and syncs playback speed automatically to TTS narration; `atPct` keeps camera & SFX cues locked even when copy changes.
3. **Multi-Surface (Desktop + Mobile PWA + CLI) & True 16:9 + 9:16** — Mix Playwright macOS desktop windows, unobstructed iPhone PWA frames, and VHS terminal clips; one storyboard outputs both landscape and vertical editions plus matching 16:9 / 9:16 cover PNGs.
4. **Built for Real Iteration** — Versioned timestamped MP4s + `latest-<fmt>.mp4` symlinks (never overwrites approved renders), 3s `--audition` voice comparison, 5s `--scene <id>` single-scene preview, `--draft` 0.5x quick builds, and automatic verification contact sheets.

---

## Install

### As an AI Coding Agent Skill (Recommended)

```bash
npx skills add pandanrain/skills --skill video-studio
```

Then install Node dependencies inside the installed skill directory (for example `~/.agents/skills/video-studio` or `.agents/skills/video-studio`) and run `npm run doctor`:

```bash
npm install
npm run doctor
```

### Or Standalone via Git

```bash
git clone https://github.com/pandanrain/skills.git
cd skills/skills/video-studio
npm install
npm run doctor
```

Typical macOS prerequisites (checked automatically by `npm run doctor`):

```bash
brew install ffmpeg gifsicle uv        # required: ffmpeg/ffprobe; uv powers free edge-tts
npx playwright install chromium        # for live Web / PWA recording
brew install vhs                       # optional: for .tape CLI terminal recordings
```

---

## Quick Test (Zero External Dependencies)

```bash
npm run build:video -- starter-demo --format both --draft --cover
```

Outputs land in `out/starter-demo/`:
- `latest-16x9-draft.mp4` & `latest-9x16-draft.mp4`
- `cover-16x9.png` & `cover-9x16.png`
- `frames-16x9/contact-sheet.png` & `frames-9x16/contact-sheet.png`

---

## CLI Cheat Sheet

```bash
# Scaffold a new project storyboard (zh or en)
npm run new:project -- my-app --lang en

# Audition 3 voice presets (3s clips in out/<project>/auditions/)
npm run build:video -- my-app --audition

# Fast 0.5x draft render + dual covers
npm run build:video -- my-app --format both --draft --cover --skip-capture --skip-tts

# 5-second single-scene preview while iterating copy or camera cues
npm run build:video -- my-app --scene outro --skip-capture --skip-tts

# Re-capture only selected clips
npm run build:video -- my-app --only-capture desktop-main,mobile-flow --skip-tts

# Full 1080p dual-format delivery (never overwrites old versions)
npm run build:video -- my-app --format both --cover --skip-capture --skip-tts

# Export compact palette-optimized README GIF
npm run build:video -- my-app --format 16x9 --gif --skip-capture --skip-tts

# Open Remotion Studio visual timeline
npm run studio
```

## TTS Providers

Configure `tts.provider` in `storyboard.json`:

| Provider | Config | Notes |
| :--- | :--- | :--- |
| `edge-tts` (default) | Free, zero API key (via `uvx edge-tts`) | Presets: `zh-CN-YunxiNeural` (`+28%`, `+2Hz`), `en-US-AndrewNeural` (`+16%`, `+1Hz`), `mastering: "natural"` |
| `openai` | `OPENAI_API_KEY` (+ optional `OPENAI_BASE_URL` or `tts.baseUrl`) | Works with OpenAI TTS, MiniMax, Fish Audio, or any OpenAI-compatible TTS gateway |
| `elevenlabs` | `ELEVENLABS_API_KEY` (`tts.voice` = Voice ID) | Commercial expressive voiceovers |
| `none` | — | Silent / ambient BGM + SFX only |

## Live Capture Kit SDK (`src/capture/kit.ts`)

```ts
import {
  installSmoothCursor,
  attachPrivacyGuard,
  RecordingTracker,
  auditPrivacyLeaks,
} from '../../src/capture/kit.js';

await installSmoothCursor(context, { isMobile: false });
await attachPrivacyGuard(context, page, {
  hostnameAlias: 'MacBook-Pro.local',
  workspaceDir: '/path/to/demo-sandbox',
  workspaceAlias: '~/workspace',
  redactEndpoints: ['**/api/**'],
});

const tracker = new RecordingTracker();
tracker.mark('approve_click');
// After recording: keeps click windows at 1.2x, accelerates quiet AI waits to 4.0x
tracker.autoPaceVideo('raw.mp4', 'paced.mp4');
```

## Real-World Showcase

See `projects/airhelm-live/` and `projects/airhelm-live-en/` for full bilingual real-live dual-screen production examples built for [Airhelm](https://github.com/pandanrain/airhelm).
