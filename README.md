# pandanrain/skills

A collection of battle-tested [Agent Skills](https://agentskills.io) built from real-world developer tooling & AI agent workflows. Compatible with **Claude Code, Codex, Cursor, Antigravity**, and any `SKILL.md`-compatible coding agent.

## Quick Install

Install all skills or pick a specific one with [`skills` CLI](https://skills.sh):

```bash
# Install interactively (pick which skills to add)
npx skills add pandanrain/skills

# Or install a specific skill directly
npx skills add pandanrain/skills --skill video-studio
```

## Available Skills

| Skill | Description | Self-Contained |
| :--- | :--- | :---: |
| [`video-studio`](skills/video-studio/) | **Storyboard-as-Code live promo video factory for DevTools & AI Agents** — Desktop + Mobile PWA + CLI capture, transparent REST/SSE privacy redaction, automatic AI-wait pacing, multi-provider TTS, responsive 16:9 & 9:16 Remotion rendering, PNG covers, and README GIFs. | ✅ (Engine bundled inside `skills/video-studio/`) |

---

### Showcase: `video-studio`

Built to record real local dev tools and AI agents without leaking hostnames/private repos or boring viewers with 40-second LLM thinking waits.

![Video Studio Showcase — Airhelm Launch Cover](assets/video-studio-showcase.jpg)

See [`skills/video-studio/README.md`](skills/video-studio/README.md) for full CLI usage, TTS provider options, and the reusable Playwright Capture Kit SDK.

## License

[MIT](LICENSE)
