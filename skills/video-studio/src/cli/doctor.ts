/**
 * Environment Diagnostics CLI (`npm run doctor`)
 * Checks local prerequisites for capturing, TTS voiceovers, rendering, and GIF optimization.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

interface CheckResult {
  name: string;
  required: boolean;
  ok: boolean;
  detail: string;
  hint?: string;
}

function probeCmd(cmd: string, args: string[]): { ok: boolean; output: string } {
  try {
    const out = execFileSync(cmd, args, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    return { ok: true, output: out.split('\n')[0] || 'ok' };
  } catch {
    return { ok: false, output: '' };
  }
}

function displayHomePath(p: string): string {
  const home = os.homedir();
  return p.startsWith(home) ? `~${p.slice(home.length)}` : p;
}

function checkUv(): { ok: boolean; output: string } {
  const candidates = [
    'uv',
    path.join(os.homedir(), '.local', 'bin', 'uv'),
    '/opt/homebrew/bin/uv',
    '/usr/local/bin/uv',
  ];
  for (const bin of candidates) {
    const res = probeCmd(bin, ['--version']);
    if (res.ok) return { ok: true, output: `${res.output} (${displayHomePath(bin)})` };
  }
  return { ok: false, output: '' };
}

function checkChromium(): { ok: boolean; output: string } {
  const cacheDirs = [
    path.join(os.homedir(), 'Library', 'Caches', 'ms-playwright'),
    path.join(os.homedir(), '.cache', 'ms-playwright'),
  ];
  for (const dir of cacheDirs) {
    if (!fs.existsSync(dir)) continue;
    const entries = fs.readdirSync(dir).filter((d) => d.startsWith('chromium'));
    if (entries.length > 0) {
      return { ok: true, output: `${entries[0]} (${displayHomePath(dir)})` };
    }
  }
  return { ok: false, output: '' };
}

const checks: CheckResult[] = [];

// 1. Node.js
checks.push({
  name: 'Node.js (>= 20)',
  required: true,
  ok: parseInt(process.versions.node.split('.')[0], 10) >= 20,
  detail: `v${process.versions.node}`,
  hint: 'Install Node.js 20+: brew install node',
});

// 2. ffmpeg & ffprobe
const ffmpeg = probeCmd('ffmpeg', ['-version']);
checks.push({
  name: 'ffmpeg',
  required: true,
  ok: ffmpeg.ok,
  detail: ffmpeg.output || 'not found',
  hint: 'brew install ffmpeg',
});

const ffprobe = probeCmd('ffprobe', ['-version']);
checks.push({
  name: 'ffprobe',
  required: true,
  ok: ffprobe.ok,
  detail: ffprobe.output || 'not found',
  hint: 'Installed alongside ffmpeg: brew install ffmpeg',
});

// 3. uv / edge-tts (default free TTS)
const edgeDirect = probeCmd('edge-tts', ['--version']);
const uv = checkUv();
checks.push({
  name: 'TTS (edge-tts or uv)',
  required: false,
  ok: edgeDirect.ok || uv.ok || Boolean(process.env.OPENAI_API_KEY || process.env.ELEVENLABS_API_KEY),
  detail: edgeDirect.ok
    ? edgeDirect.output
    : uv.ok
      ? `uvx edge-tts via ${uv.output}`
      : process.env.OPENAI_API_KEY
        ? 'OPENAI_API_KEY configured'
        : process.env.ELEVENLABS_API_KEY
          ? 'ELEVENLABS_API_KEY configured'
          : 'not found (required unless tts.provider is "none")',
  hint: 'brew install uv  (or pipx install edge-tts)',
});

// 4. Playwright Chromium (for live Web / PWA captures)
const chromium = checkChromium();
checks.push({
  name: 'Playwright Chromium',
  required: false,
  ok: chromium.ok,
  detail: chromium.ok ? chromium.output : 'not installed (needed for Web/PWA live capture)',
  hint: 'npx playwright install chromium',
});

// 5. gifsicle (for --gif README optimization)
const gifsicle = probeCmd('gifsicle', ['--version']);
checks.push({
  name: 'gifsicle',
  required: false,
  ok: gifsicle.ok,
  detail: gifsicle.ok ? gifsicle.output : 'not found (optional, needed for --gif)',
  hint: 'brew install gifsicle',
});

// 6. VHS (optional CLI terminal capture)
const vhs = probeCmd('vhs', ['--version']);
checks.push({
  name: 'vhs',
  required: false,
  ok: vhs.ok,
  detail: vhs.ok ? vhs.output : 'not found (optional, needed for .tape CLI recordings)',
  hint: 'brew install vhs',
});

console.log('\n🩺 Video Studio Doctor\n');
let hasMissingRequired = false;

for (const c of checks) {
  const icon = c.ok ? '✅' : c.required ? '❌' : '⚠️ ';
  console.log(`${icon} ${c.name.padEnd(22)} ${c.detail}`);
  if (!c.ok && c.hint) {
    console.log(`   ↳ Fix: ${c.hint}`);
  }
  if (!c.ok && c.required) hasMissingRequired = true;
}

console.log('');
if (hasMissingRequired) {
  console.error('❌ Missing required dependencies above. Install them and re-run `npm run doctor`.');
  process.exit(1);
}
console.log('🚀 Environment looks ready! Try: npm run build:video -- starter-demo --draft --cover');
