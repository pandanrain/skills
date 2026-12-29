/**
 * Real Live Dual-Screen Airhelm Footage Recorder (6 Clips, ZERO Fake Mocks)
 *
 * Captures 100% genuine interactions against a real isolated `airhelm v1.5.9` instance:
 *   01-desktop-workbench.mp4        - Desktop multi-engine workbench + effort slider + task dispatch + ask gate
 *   02-mobile-takeover-live.mp4     - Seamless mobile takeover + approval + real streaming tools + mid-run queue
 *   03-mobile-diff-and-revert.mp4   - Mobile native Diff on limiter.go + soft wrap + real single-file revert
 *   04-mobile-doctor-stats.mp4      - Mobile Doctor health check + Worktrees + real 7d Token Usage Stats
 *   05-desktop-settings-pair.mp4    - Desktop phone pairing QR + multi-client devices + scoped Share modal + workspace config
 *   06-desktop-rooms-multi-agent.mp4 - Real Rooms multi-agent group chat (@all parallel code review + management drawer)
 *
 * Privacy guard:
 *   Only strips unrelated private user repos/sessions from list responses and redacts
 *   local hostname / absolute home path / local git username in display payloads.
 *   All agent execution, SSE streaming, approvals, diffs, reverts, rooms, and stats are 100% REAL.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawn } from 'node:child_process';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..', '..');
const SANDBOX_DIR = path.join(ROOT_DIR, 'demo-sandbox');
const WORKSPACE_DIR = path.join(SANDBOX_DIR, 'workspace');
const AIRHELM_DIR = path.join(SANDBOX_DIR, 'airhelm-dir');
const OUT_DIR = path.join(ROOT_DIR, 'out', 'airhelm-live');
const RAW_DIR = path.join(OUT_DIR, 'raw');
const FRAMES_DIR = path.join(OUT_DIR, 'frames');

const PORT = 6799;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const DEMO_REPOS = new Set(['rate-limiter', 'order-service', 'checkout-api']);
const REAL_HOSTNAME = os.hostname();
const REAL_HOME = os.homedir();
const REAL_USER = os.userInfo().username;

let REAL_GIT_USER = '';
try {
  REAL_GIT_USER = execFileSync('git', ['config', '--global', 'user.name'], { encoding: 'utf-8' }).trim();
} catch {}

const DEMO_ENGINE = process.env.LIVE_ENGINE || 'codebuddy';
const DEMO_MODEL = process.env.LIVE_MODEL || 'deepseek-v4.1-flash';

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function resetDemoWorkspace() {
  for (const repo of DEMO_REPOS) {
    const repoPath = path.join(WORKSPACE_DIR, repo);
    if (!fs.existsSync(path.join(repoPath, '.git'))) continue;
    execFileSync('git', ['checkout', '-q', 'main'], { cwd: repoPath });
    execFileSync('git', ['reset', '-q', '--hard', 'HEAD'], { cwd: repoPath });
    execFileSync('git', ['clean', '-q', '-fd'], { cwd: repoPath });
    const branches = execFileSync('git', ['branch', '--list', 'task/*'], {
      cwd: repoPath,
      encoding: 'utf-8',
    })
      .split('\n')
      .map((b) => b.trim().replace(/^\*\s*/, ''))
      .filter(Boolean);
    for (const b of branches) {
      try {
        execFileSync('git', ['branch', '-D', b], { cwd: repoPath, stdio: 'ignore' });
      } catch {}
    }
  }
}

async function startRealAirhelm() {
  fs.rmSync(AIRHELM_DIR, { recursive: true, force: true });
  fs.mkdirSync(AIRHELM_DIR, { recursive: true });
  fs.mkdirSync(RAW_DIR, { recursive: true });
  fs.mkdirSync(FRAMES_DIR, { recursive: true });

  const logStream = fs.createWriteStream(path.join(OUT_DIR, 'airhelm-live.log'));
  const proc = spawn(
    'airhelm',
    [
      'up',
      '--local-only',
      '--addr',
      `127.0.0.1:${PORT}`,
      '--workspace',
      WORKSPACE_DIR,
      '--engine',
      DEMO_ENGINE,
      '--mode',
      'ask',
      '--no-pair',
    ],
    {
      env: { ...process.env, AIRHELM_DIR },
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );
  proc.stdout.pipe(logStream);
  proc.stderr.pipe(logStream);

  let ready = false;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`${BASE_URL}/api/agent/status`);
      if (res.ok) {
        ready = true;
        break;
      }
    } catch {}
    await sleep(400);
  }
  if (!ready) {
    proc.kill('SIGTERM');
    throw new Error('airhelm up did not become ready in time');
  }
  await sleep(1800);
  return { proc, logStream };
}

async function pairClient(label) {
  const out = execFileSync(
    'airhelm',
    ['pair', '--server', BASE_URL, '--json'],
    {
      env: { ...process.env, AIRHELM_DIR },
      encoding: 'utf-8',
    }
  );
  const match = out.match(/\{[\s\S]*\}/);
  if (!match) throw new Error(`Failed to parse airhelm pair --json output: ${out}`);
  const pairInfo = JSON.parse(match[0]);
  const res = await fetch(`${BASE_URL}/api/agent/pair/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: pairInfo.code, label }),
  });
  const json = await res.json();
  if (json.code !== 0 || !json.data?.sessionToken) {
    throw new Error(`Pair confirm failed: ${JSON.stringify(json)}`);
  }
  return {
    token: json.data.sessionToken,
    sessionId: json.data.sessionId,
    deviceId: json.data.device.deviceId,
  };
}

function redactText(str) {
  if (typeof str !== 'string') return str;
  let out = str
    .replaceAll(REAL_HOSTNAME, 'MacBook-Pro.local')
    .replaceAll(WORKSPACE_DIR, '~/workspace')
    .replaceAll(AIRHELM_DIR, '~/.airhelm')
    .replaceAll(REAL_HOME, '~');
  if (REAL_USER) {
    out = out.replaceAll(`/Users/${REAL_USER}`, '~');
    out = out.replaceAll(REAL_USER, 'dev');
  }
  if (REAL_GIT_USER && REAL_GIT_USER.length >= 2) {
    out = out.replaceAll(`user.name: ${REAL_GIT_USER}`, 'user.name: Airhelm Dev');
  }
  return out;
}

function redactDeep(val) {
  if (typeof val === 'string') return redactText(val);
  if (Array.isArray(val)) return val.map(redactDeep);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      // Preserve real IDs so backend RPC calls always route accurately
      if (k === 'deviceId' || k === 'id' || k === 'sessionId' || k === 'roomId' || k === 'senderSessionId' || k === 'ownerSessionId') {
        out[k] = v;
      } else {
        out[k] = redactDeep(v);
      }
    }
    return out;
  }
  return val;
}

async function attachPrivacyFilter(page, allowedTaskIds) {
  await page.route('**/api/agent/tasks**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/agent/tasks') {
      const resp = await route.fetch();
      const text = await resp.text();
      try {
        const json = JSON.parse(text);
        if (json.code === 0 && json.data) {
          if (Array.isArray(json.data.tasks)) {
            json.data.tasks = json.data.tasks
              .filter((t) => allowedTaskIds.has(t.id))
              .map((t) => redactDeep({ ...t, clientHostname: 'MacBook-Pro.local' }));
            json.data.total = json.data.tasks.length;
          }
          json.data.availableRepos = ['rate-limiter', 'order-service', 'checkout-api'];
          if (json.data.repoDetails) {
            const cleanDetails = {};
            for (const repo of DEMO_REPOS) {
              if (json.data.repoDetails[repo]) {
                cleanDetails[repo] = {
                  ...json.data.repoDetails[repo],
                  path: `~/workspace/${repo}`,
                };
              }
            }
            json.data.repoDetails = cleanDetails;
          }
          if (json.data.clientHostname) {
            json.data.clientHostname = 'MacBook-Pro.local';
          }
        }
        return route.fulfill({
          status: resp.status(),
          headers: resp.headers(),
          body: JSON.stringify(json),
        });
      } catch {
        return route.fulfill({ status: resp.status(), headers: resp.headers(), body: text });
      }
    }
    if (url.pathname === '/api/agent/tasks/detail') {
      const resp = await route.fetch();
      const text = await resp.text();
      try {
        const json = JSON.parse(text);
        if (json.code === 0 && json.data) {
          json.data = redactDeep(json.data);
          json.data.clientHostname = 'MacBook-Pro.local';
        }
        return route.fulfill({
          status: resp.status(),
          headers: resp.headers(),
          body: JSON.stringify(json),
        });
      } catch {
        return route.fulfill({ status: resp.status(), headers: resp.headers(), body: text });
      }
    }
    return route.continue();
  });

  await page.route('**/api/agent/stats/weekly**', async (route) => {
    const resp = await route.fetch();
    const text = await resp.text();
    try {
      const json = JSON.parse(text);
      if (json.code === 0 && json.data) {
        const publicProjects = new Set([...DEMO_REPOS, 'airhelm']);
        if (Array.isArray(json.data.byProject)) {
          json.data.byProject = json.data.byProject.filter((b) => publicProjects.has(b.key) || publicProjects.has(b.label));
        }
        // Recalculate summary counters from visible demo buckets so figures stay 100% consistent
        if (Array.isArray(json.data.byProject) && json.data.byProject.length > 0) {
          json.data.totalTasks = json.data.byProject.reduce((s, b) => s + (b.tasks || 0), 0);
          json.data.totalTurns = json.data.byProject.reduce((s, b) => s + (b.turns || 0), 0);
          json.data.totalDurationSec = json.data.byProject.reduce((s, b) => s + (b.durationSec || 0), 0);
          json.data.totalInputTokens = json.data.byProject.reduce((s, b) => s + (b.inputTokens || 0), 0);
          json.data.totalOutputTokens = json.data.byProject.reduce((s, b) => s + (b.outputTokens || 0), 0);
          json.data.totalCacheReadTokens = json.data.byProject.reduce((s, b) => s + (b.cacheReadTokens || 0), 0);
          json.data.totalTokens = json.data.byProject.reduce((s, b) => s + (b.totalTokens || 0), 0);
        }
      }
      return route.fulfill({
        status: resp.status(),
        headers: resp.headers(),
        body: JSON.stringify(json),
      });
    } catch {
      return route.fulfill({ status: resp.status(), headers: resp.headers(), body: text });
    }
  });

  const simpleRedactEndpoints = [
    '**/api/agent/doctor**',
    '**/api/agent/worktrees**',
    '**/api/agent/config**',
    '**/api/agent/status**',
    '**/api/agent/session**',
  ];

  for (const pattern of simpleRedactEndpoints) {
    await page.route(pattern, async (route) => {
      if (route.request().method() !== 'GET') return route.continue();
      const resp = await route.fetch();
      const text = await resp.text();
      try {
        const json = JSON.parse(text);
        if (json.code === 0 && json.data) {
          json.data = redactDeep(json.data);
          if (Array.isArray(json.data.devices)) {
            json.data.devices = json.data.devices.map((d) => ({
              ...d,
              hostname: 'MacBook-Pro.local',
              name: d.name || 'MacBook Pro',
            }));
          }
        }
        return route.fulfill({
          status: resp.status(),
          headers: resp.headers(),
          body: JSON.stringify(json),
        });
      } catch {
        return route.fulfill({ status: resp.status(), headers: resp.headers(), body: text });
      }
    });
  }
}

async function createRecordingContext(browser, opts) {
  const { width, height, isMobile, auth, tmpDir } = opts;
  fs.mkdirSync(tmpDir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    isMobile,
    hasTouch: isMobile,
    colorScheme: 'light',
    locale: 'zh-CN',
    recordVideo: {
      dir: tmpDir,
      size: { width, height },
    },
  });

  await context.addInitScript(
    ({ token, sessionId, engine, model, realHostname, workspaceDir, airhelmDir, realHome, realUser }) => {
      try {
        localStorage.setItem('airhelm_theme', 'light');
        localStorage.setItem('airhelm_locale', 'zh');
        localStorage.setItem('airhelm_session_token', token);
        localStorage.setItem('airhelm_last_session_id', sessionId);
        localStorage.setItem('airhelm_platform_filter', engine);
        localStorage.setItem('airhelm_preferred_engine', engine);
        localStorage.setItem(`airhelm_preferred_model_${engine}`, model);
        localStorage.setItem('airhelm_pwa_install_dismissed', '1');
      } catch {}

      // Transparent SSE display-only redaction wrapper (keeps 100% real SSE stream intact!)
      const redactStr = (s) => {
        if (typeof s !== 'string') return s;
        let r = s
          .split(realHostname).join('MacBook-Pro.local')
          .split(workspaceDir).join('~/workspace')
          .split(airhelmDir).join('~/.airhelm')
          .split(realHome).join('~');
        if (realUser) {
          r = r.split(`/Users/${realUser}`).join('~');
        }
        return r;
      };
      const OrigES = window.EventSource;
      if (OrigES) {
        window.EventSource = class RedactingEventSource extends OrigES {
          addEventListener(type, listener, options) {
            if (typeof listener === 'function') {
              const wrapped = (ev) => {
                if (ev && typeof ev.data === 'string') {
                  const cleanEv = new MessageEvent(ev.type, {
                    data: redactStr(ev.data),
                    origin: ev.origin,
                    lastEventId: ev.lastEventId,
                  });
                  return listener.call(this, cleanEv);
                }
                return listener.call(this, ev);
              };
              return super.addEventListener(type, wrapped, options);
            }
            return super.addEventListener(type, listener, options);
          }
          set onmessage(fn) {
            if (typeof fn === 'function') {
              super.onmessage = (ev) => {
                if (ev && typeof ev.data === 'string') {
                  const cleanEv = new MessageEvent(ev.type, {
                    data: redactStr(ev.data),
                    origin: ev.origin,
                    lastEventId: ev.lastEventId,
                  });
                  return fn.call(this, cleanEv);
                }
                return fn.call(this, ev);
              };
            } else {
              super.onmessage = fn;
            }
          }
          get onmessage() {
            return super.onmessage;
          }
        };
      }

      // Subtle glossy touch/click feedback ripple
      document.addEventListener(
        'pointerdown',
        (e) => {
          const dot = document.createElement('div');
          Object.assign(dot.style, {
            position: 'fixed',
            left: `${e.clientX - 18}px`,
            top: `${e.clientY - 18}px`,
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            background: 'rgba(37, 99, 235, 0.28)',
            border: '2px solid #2563eb',
            boxShadow: '0 0 14px rgba(37, 99, 235, 0.45)',
            pointerEvents: 'none',
            zIndex: '999999',
            transform: 'scale(0.65)',
            transition: 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.36s ease-out',
          });
          document.body.appendChild(dot);
          requestAnimationFrame(() => {
            dot.style.transform = 'scale(1.75)';
            dot.style.opacity = '0';
          });
          setTimeout(() => dot.remove(), 400);
        },
        true
      );
    },
    {
      token: auth.token,
      sessionId: auth.sessionId,
      engine: DEMO_ENGINE,
      model: DEMO_MODEL,
      realHostname: REAL_HOSTNAME,
      workspaceDir: WORKSPACE_DIR,
      airhelmDir: AIRHELM_DIR,
      realHome: REAL_HOME,
      realUser: REAL_USER,
    }
  );

  return context;
}

function finalizeWebmToMp4(webmPath, outMp4Path) {
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-i',
      webmPath,
      '-r',
      '30',
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-crf',
      '17',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      '-an',
      outMp4Path,
    ],
    { stdio: 'inherit' }
  );
}

function extractClipThumbnails(mp4Path, prefix, count = 4) {
  const durStr = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', mp4Path],
    { encoding: 'utf-8' }
  ).trim();
  const dur = Math.max(1, parseFloat(durStr) || 1);
  const fracs = count === 6 ? [0.06, 0.22, 0.4, 0.58, 0.78, 0.94] : [0.15, 0.42, 0.7, 0.92];
  const stamps = fracs.map((p) => Number((dur * p).toFixed(2)));
  const imgs = [];
  for (let i = 0; i < stamps.length; i++) {
    const outPng = path.join(FRAMES_DIR, `${prefix}-${i + 1}.png`);
    execFileSync(
      'ffmpeg',
      ['-y', '-loglevel', 'error', '-ss', String(stamps[i]), '-i', mp4Path, '-frames:v', '1', outPng],
      { stdio: 'inherit' }
    );
    imgs.push(outPng);
  }
  const stripPath = path.join(FRAMES_DIR, `${prefix}-strip.png`);
  const inputs = imgs.flatMap((img) => ['-i', img]);
  const scales = imgs.map((_, i) => `[${i}:v]scale=-1:420[v${i}]`).join(';');
  const stack = imgs.map((_, i) => `[v${i}]`).join('');
  execFileSync(
    'ffmpeg',
    ['-y', '-loglevel', 'error', ...inputs, '-filter_complex', `${scales};${stack}hstack=inputs=${imgs.length}`, stripPath],
    { stdio: 'inherit' }
  );
  return { dur, stripPath };
}

async function run() {
  console.log('🧹 Resetting clean demo git repos...');
  resetDemoWorkspace();

  console.log(`🚀 Starting real isolated airhelm v1.5.9 on ${BASE_URL} (engine=${DEMO_ENGINE}, model=${DEMO_MODEL}, mode=ask)...`);
  const { proc, logStream } = await startRealAirhelm();

  const browser = await chromium.launch({ headless: true });
  const allowedTaskIds = new Set();
  const clipsMeta = [];

  try {
    // Pair two real clients (Desktop + Mobile) & rename device cleanly
    const desktopAuth = await pairClient('Mac 桌面工作台');
    const mobileAuth = await pairClient('iPhone 随身伴侣');
    await fetch(`${BASE_URL}/api/agent/pair/rename`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${desktopAuth.token}`,
      },
      body: JSON.stringify({ deviceId: desktopAuth.deviceId, name: 'MacBook Pro' }),
    });
    // Pre-warm live engine models & doctor cache
    await fetch(`${BASE_URL}/api/agent/engines?refresh=true&deviceId=${desktopAuth.deviceId}`, {
      headers: { Authorization: `Bearer ${desktopAuth.token}` },
    });
    await fetch(`${BASE_URL}/api/agent/doctor?deviceId=${desktopAuth.deviceId}`, {
      headers: { Authorization: `Bearer ${desktopAuth.token}` },
    });

    // =========================================================================
    // CLIP 1: Desktop Multi-Engine Local Workbench -> Dispatch Real Task -> Ask Gate
    // =========================================================================
    console.log('\n🎬 [Clip 1/6] Recording Desktop Multi-Engine Workbench...');
    const tmp1 = path.join(RAW_DIR, '.tmp-1');
    const ctxDesktop1 = await createRecordingContext(browser, {
      width: 1280,
      height: 800,
      isMobile: false,
      auth: desktopAuth,
      tmpDir: tmp1,
    });
    const pageD1 = await ctxDesktop1.newPage();
    await attachPrivacyFilter(pageD1, allowedTaskIds);

    await pageD1.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await pageD1.waitForSelector('.chat-compose-textarea', { timeout: 10000 });
    await sleep(1200);

    // 1a. Open Engine & Model Selector Sheet -> show real 4 live engines + Effort slider + switch to CodeBuddy DeepSeek-V4.1-Flash
    const engineBtn = pageD1.locator('[title="选择引擎与模型"]').first();
    if (await engineBtn.isVisible()) {
      await engineBtn.click();
      const popover = pageD1.locator('.model-picker-popover');
      await popover.waitFor({ state: 'visible', timeout: 5000 });
      await sleep(1600);

      // Peek into Codex models, then return
      const codexTitle = popover.locator('.engine-card-item .engine-title', { hasText: 'Codex' }).first();
      if (await codexTitle.isVisible().catch(() => false)) {
        await codexTitle.click();
        await sleep(1000);
        const backBtn = popover.locator('.btn-popover-back').first();
        if (await backBtn.isVisible().catch(() => false)) {
          await backBtn.click();
          await sleep(600);
        }
      }

      // Select CodeBuddy -> DeepSeek-V4.1-Flash
      const cbTitle = popover.locator('.engine-card-item .engine-title', { hasText: 'CodeBuddy' }).first();
      if (await cbTitle.isVisible().catch(() => false)) {
        await cbTitle.click();
        await sleep(900);
        const fastModel = popover.getByText('DeepSeek-V4.1-Flash', { exact: false }).first();
        if (await fastModel.isVisible().catch(() => false)) {
          await fastModel.click();
          await sleep(700);
        } else {
          const fallbackModel = popover.getByText(/flash/i).first();
          if (await fallbackModel.isVisible().catch(() => false)) {
            await fallbackModel.click();
            await sleep(700);
          }
        }
      }
      if (await popover.isVisible().catch(() => false)) {
        const closeBtn = popover.locator('.btn-popover-close').first();
        if (await closeBtn.isVisible().catch(() => false)) {
          await closeBtn.click();
        } else {
          await pageD1.keyboard.press('Escape');
        }
        await sleep(400);
      }
    }

    // 1b. Select `rate-limiter` repository cleanly
    const repoBtn = pageD1.locator('.compose-repo-badge').first();
    if (await repoBtn.isVisible().catch(() => false)) {
      await repoBtn.click();
      const repoSheet = pageD1.locator('.repo-sheet-content');
      await repoSheet.waitFor({ state: 'visible', timeout: 5000 });
      await sleep(800);
      await repoSheet.locator('.repo-option-row').filter({ hasText: 'rate-limiter' }).first().click();
      await sleep(600);
    }

    // Ensure Ask safety mode
    const safetyBtn = pageD1.locator('[title*="安全模式"]').first();
    if (await safetyBtn.isVisible().catch(() => false)) {
      for (let k = 0; k < 3; k++) {
        const txt = (await safetyBtn.innerText()).trim();
        if (/Ask/i.test(txt)) break;
        await safetyBtn.click();
        await sleep(450);
      }
    }

    // 1c. Type the real task & submit
    const textarea = pageD1.locator('.chat-compose-textarea').first();
    await textarea.click();
    await pageD1.keyboard.type(
      '阅读 limiter/limiter.go，重构为 sync.Mutex 并发安全的令牌桶算法，补齐 limiter/limiter_test.go 并运行 go test ./... 验证，简洁中文汇报。',
      { delay: 20 }
    );
    await sleep(600);
    await pageD1.keyboard.press('Enter');

    await pageD1.waitForURL(/\/tasks\//, { timeout: 15000 });
    const liveTaskId = pageD1.url().split('/tasks/')[1].split('?')[0];
    allowedTaskIds.add(liveTaskId);
    console.log(`   -> Real task dispatched: ${liveTaskId}`);

    await pageD1.waitForSelector('.btn-approval-approve', { state: 'visible', timeout: 25000 });
    await sleep(2000);

    const webm1 = await pageD1.video().path();
    await ctxDesktop1.close();
    const mp4_1 = path.join(RAW_DIR, '01-desktop-workbench.mp4');
    finalizeWebmToMp4(webm1, mp4_1);
    fs.rmSync(tmp1, { recursive: true, force: true });
    clipsMeta.push({ name: '01-desktop-workbench.mp4', ...extractClipThumbnails(mp4_1, '01-desktop-workbench') });
    console.log(`   ✅ Saved ${mp4_1}`);

    // =========================================================================
    // CLIP 2: Mobile Seamless Takeover -> Live Approval -> Real Streaming & Mid-Run Queue
    // =========================================================================
    console.log('\n🎬 [Clip 2/6] Recording Mobile Seamless Takeover + Real Streaming Agent Interaction...');
    const tmp2 = path.join(RAW_DIR, '.tmp-2');
    const ctxMobile2 = await createRecordingContext(browser, {
      width: 390,
      height: 844,
      isMobile: true,
      auth: mobileAuth,
      tmpDir: tmp2,
    });
    const pageM2 = await ctxMobile2.newPage();
    await attachPrivacyFilter(pageM2, allowedTaskIds);

    await pageM2.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await sleep(1400);

    const syncedRow = pageM2.getByText('limiter/limiter.go', { exact: false }).first();
    await syncedRow.waitFor({ state: 'visible', timeout: 10000 });
    await syncedRow.click();
    await pageM2.waitForSelector('.btn-approval-approve', { state: 'visible', timeout: 12000 });
    await sleep(1600);

    // Tap real "Approve & Run" button on phone
    const approveBtn = pageM2.locator('.btn-approval-approve').first();
    await approveBtn.scrollIntoViewIfNeeded();
    await sleep(450);
    await approveBtn.click();
    console.log('   -> Real mobile Approval Gate tapped! Watching live streaming execution...');

    let queuedSent = false;
    let completed = false;
    const startWait = Date.now();
    while (Date.now() - startWait < 110_000) {
      await sleep(1300);
      const elapsed = (Date.now() - startWait) / 1000;

      await pageM2.evaluate(() => {
        const scroller = document.querySelector('.detail-chat-scroll, .chat-messages-scroll, .messages-scroll');
        if (scroller) scroller.scrollTop = scroller.scrollHeight;
      });

      if (!queuedSent && elapsed >= 6.5) {
        const detailRes = await fetch(
          `${BASE_URL}/api/agent/tasks/detail?id=${liveTaskId}&deviceId=${mobileAuth.deviceId}`,
          { headers: { Authorization: `Bearer ${mobileAuth.token}` } }
        );
        const detailJson = await detailRes.json();
        if (detailJson.data?.status === 'RUNNING') {
          const mobInput = pageM2.locator('.chat-compose-textarea').first();
          if (await mobInput.isVisible().catch(() => false)) {
            await mobInput.click();
            await pageM2.keyboard.type('顺便在 README.md 补一段 3 行 Go 使用示例', { delay: 28 });
            await sleep(450);
            await pageM2.keyboard.press('Enter');
            queuedSent = true;
            console.log('   -> Sent real mid-run queued follow-up prompt from phone!');
          }
        }
      }

      const secondApprove = pageM2.locator('.btn-approval-approve').first();
      if (await secondApprove.isVisible().catch(() => false)) {
        await sleep(1100);
        await secondApprove.click();
        console.log('   -> Approved subsequent runtime tool gate!');
      }

      const statusRes = await fetch(
        `${BASE_URL}/api/agent/tasks/detail?id=${liveTaskId}&deviceId=${mobileAuth.deviceId}`,
        { headers: { Authorization: `Bearer ${mobileAuth.token}` } }
      );
      const statusJson = await statusRes.json();
      const d = statusJson.data || {};
      const qLen = (d.queuedPrompts || []).length;
      const diffLen = (d.diffSummary || '').length;
      console.log(`   [${elapsed.toFixed(0)}s] status=${d.status} stage="${d.currentStage || ''}" queued=${qLen} diff=${diffLen}`);

      if ((d.status === 'FINISHED' || d.status === 'COMPLETED' || d.status === 'FAILED') && qLen === 0) {
        completed = true;
        break;
      }
    }

    await sleep(2400);
    const webm2 = await pageM2.video().path();
    await ctxMobile2.close();
    const mp4_2 = path.join(RAW_DIR, '02-mobile-takeover-live.mp4');
    finalizeWebmToMp4(webm2, mp4_2);
    fs.rmSync(tmp2, { recursive: true, force: true });
    clipsMeta.push({ name: '02-mobile-takeover-live.mp4', ...extractClipThumbnails(mp4_2, '02-mobile-takeover', 6) });
    console.log(`   ✅ Saved ${mp4_2} (completed=${completed})`);

    // =========================================================================
    // CLIP 3: Mobile Native Diff Review on limiter.go + Soft Wrap + Real Single-File Revert
    // =========================================================================
    console.log('\n🎬 [Clip 3/6] Recording Mobile Native Diff Review (limiter.go) & Single-File Revert...');
    const tmp3 = path.join(RAW_DIR, '.tmp-3');
    const ctxMobile3 = await createRecordingContext(browser, {
      width: 390,
      height: 844,
      isMobile: true,
      auth: mobileAuth,
      tmpDir: tmp3,
    });
    const pageM3 = await ctxMobile3.newPage();
    await attachPrivacyFilter(pageM3, allowedTaskIds);

    await pageM3.goto(`${BASE_URL}/tasks/${liveTaskId}`, { waitUntil: 'networkidle' });
    // Wait briefly so task status settles to FINISHED and SSE connects cleanly (enabling single-file revert buttons)
    await sleep(2200);

    const diffBtn = pageM3.locator('.input-top-diff-strip button').first();
    if (await diffBtn.isVisible({ timeout: 6000 }).catch(() => false)) {
      await diffBtn.click();
      const diffOverlay = pageM3.locator('.diff-sheet-overlay');
      await diffOverlay.waitFor({ state: 'visible', timeout: 6000 });
      await sleep(1000);

      // Collapse README.md if expanded, then expand limiter.go so the Go token-bucket diff is front and center!
      const readmeCard = diffOverlay.locator('.codex-file-card').filter({ hasText: 'README.md' }).first();
      if (await readmeCard.evaluate((el) => el.classList.contains('is-expanded')).catch(() => false)) {
        await readmeCard.locator('.file-card-header').click();
        await sleep(500);
      }
      const limiterCard = diffOverlay.locator('.codex-file-card').filter({ hasText: 'limiter.go' }).first();
      if (await limiterCard.isVisible().catch(() => false)) {
        const isExp = await limiterCard.evaluate((el) => el.classList.contains('is-expanded')).catch(() => false);
        if (!isExp) {
          await limiterCard.locator('.file-card-header').click();
          await sleep(900);
        }
        await limiterCard.locator('.file-card-header').scrollIntoViewIfNeeded();
      }

      // Toggle soft wrap to showcase mobile ergonomics
      const wrapBtn = diffOverlay.getByRole('button', { name: /折行/ }).first();
      if (await wrapBtn.isVisible().catch(() => false)) {
        await wrapBtn.click();
        await sleep(1000);
      }

      // Smoothly scroll through real Go token-bucket diff
      await pageM3.evaluate(async () => {
        const modalScroll = document.querySelector('.codex-diff-body');
        if (!modalScroll) return;
        for (let i = 0; i < 24; i++) {
          modalScroll.scrollTop += 18;
          await new Promise((r) => setTimeout(r, 42));
        }
      });
      await sleep(1200);

      // Switch to "全部文件" tab then back
      const allFilesTab = diffOverlay.getByRole('button', { name: /全部文件/ }).first();
      if (await allFilesTab.isVisible().catch(() => false)) {
        await allFilesTab.click();
        await sleep(1200);
        const modTab = diffOverlay.getByRole('button', { name: /已修改/ }).first();
        if (await modTab.isVisible().catch(() => false)) {
          await modTab.click();
          await sleep(800);
        }
      }

      // Revert ONLY README.md (keeping core limiter.go + limiter_test.go intact for the Rooms review clip!)
      const readmeRevert = readmeCard.locator('.btn-file-revert').first();
      const targetRevert = (await readmeRevert.isVisible().catch(() => false))
        ? readmeRevert
        : diffOverlay.locator('.btn-file-revert').last();
      if (await targetRevert.isVisible().catch(() => false)) {
        await targetRevert.scrollIntoViewIfNeeded();
        await sleep(500);
        await targetRevert.click(); // Arm "确认还原?"
        await sleep(1200);
        await targetRevert.click(); // Execute real single-file git revert
        await sleep(1800);
      }
    }

    const webm3 = await pageM3.video().path();
    await ctxMobile3.close();
    const mp4_3 = path.join(RAW_DIR, '03-mobile-diff-and-revert.mp4');
    finalizeWebmToMp4(webm3, mp4_3);
    fs.rmSync(tmp3, { recursive: true, force: true });
    clipsMeta.push({ name: '03-mobile-diff-and-revert.mp4', ...extractClipThumbnails(mp4_3, '03-mobile-diff') });
    console.log(`   ✅ Saved ${mp4_3}`);

    // =========================================================================
    // CLIP 4: Mobile Doctor Health Check + Worktrees + Real 7d Token Usage Stats
    // =========================================================================
    console.log('\n🎬 [Clip 4/6] Recording Mobile Doctor + Worktrees + Real Token Usage Stats...');
    const tmp4 = path.join(RAW_DIR, '.tmp-4');
    const ctxMobile4 = await createRecordingContext(browser, {
      width: 390,
      height: 844,
      isMobile: true,
      auth: mobileAuth,
      tmpDir: tmp4,
    });
    const pageM4 = await ctxMobile4.newPage();
    await attachPrivacyFilter(pageM4, allowedTaskIds);

    await pageM4.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await sleep(1000);

    // Tap green device health dot -> opens Settings -> Environment Diagnostics / Doctor
    const doctorDot = pageM4.locator('.btn-device-status-icon').first();
    await doctorDot.waitFor({ state: 'visible', timeout: 8000 });
    await doctorDot.click();
    await pageM4.waitForSelector('.doctor-drawer-card', { state: 'visible', timeout: 8000 });
    await sleep(1900);

    // Switch to Worktrees tab
    const wtTab = pageM4.locator('.doctor-view-tab').filter({ hasText: 'Worktrees' }).first();
    if (await wtTab.isVisible().catch(() => false)) {
      await wtTab.click();
      await sleep(1700);
    }

    // Switch to Settings -> 用量统计 tab (real 7d token/cost/duration stats!)
    const usageTab = pageM4.locator('button').filter({ hasText: '用量统计' }).first();
    if (await usageTab.isVisible().catch(() => false)) {
      await usageTab.scrollIntoViewIfNeeded();
      await usageTab.click();
      await sleep(2200);
      const byProj = pageM4.getByRole('button', { name: '按项目' }).first();
      if (await byProj.isVisible().catch(() => false)) {
        await byProj.click();
        await sleep(1800);
      }
    }

    const webm4 = await pageM4.video().path();
    await ctxMobile4.close();
    const mp4_4 = path.join(RAW_DIR, '04-mobile-doctor-stats.mp4');
    finalizeWebmToMp4(webm4, mp4_4);
    fs.rmSync(tmp4, { recursive: true, force: true });
    clipsMeta.push({ name: '04-mobile-doctor-stats.mp4', ...extractClipThumbnails(mp4_4, '04-mobile-doctor') });
    console.log(`   ✅ Saved ${mp4_4}`);

    // =========================================================================
    // CLIP 5: Desktop Settings — Phone Pairing QR + Devices + Scoped Share Modal + Workspace Config
    // =========================================================================
    console.log('\n🎬 [Clip 5/6] Recording Desktop Settings (Pairing QR + Devices + Scoped Share + Workspace)...');
    const tmp5 = path.join(RAW_DIR, '.tmp-5');
    const ctxDesktop5 = await createRecordingContext(browser, {
      width: 1280,
      height: 800,
      isMobile: false,
      auth: desktopAuth,
      tmpDir: tmp5,
    });
    const pageD5 = await ctxDesktop5.newPage();
    await attachPrivacyFilter(pageD5, allowedTaskIds);

    await pageD5.goto(`${BASE_URL}/settings`, { waitUntil: 'networkidle' });
    await sleep(1000);

    // 5a. Phone Pairing QR
    const pairTab = pageD5.getByRole('button', { name: '手机配对' }).first();
    if (await pairTab.isVisible().catch(() => false)) {
      await pairTab.click();
      await sleep(700);
      const genBtn = pageD5.getByRole('button', { name: /生成配对码/ }).first();
      if (await genBtn.isVisible().catch(() => false)) {
        await genBtn.click();
        await sleep(2200);
      }
    }

    // 5b. Devices tab -> show both connected terminals + open Scoped Share modal!
    const devTab = pageD5.getByRole('button', { name: '设备管理' }).first();
    if (await devTab.isVisible().catch(() => false)) {
      await devTab.click();
      await sleep(1800);
      const shareBtn = pageD5.getByRole('button', { name: '分享', exact: true }).first();
      if (await shareBtn.isVisible().catch(() => false)) {
        await shareBtn.click();
        await sleep(2200);
        const cancelBtn = pageD5.getByRole('button', { name: '取消' }).first();
        if (await cancelBtn.isVisible().catch(() => false)) {
          await cancelBtn.click();
          await sleep(500);
        } else {
          await pageD5.keyboard.press('Escape');
          await sleep(500);
        }
      }
    }

    // 5c. Workspace hot-reload config (now cleanly redacted ~/workspace)
    const wsTab = pageD5.getByRole('button', { name: '工作区' }).first();
    if (await wsTab.isVisible().catch(() => false)) {
      await wsTab.click();
      await sleep(1900);
    }

    const webm5 = await pageD5.video().path();
    await ctxDesktop5.close();
    const mp4_5 = path.join(RAW_DIR, '05-desktop-settings-pair.mp4');
    finalizeWebmToMp4(webm5, mp4_5);
    fs.rmSync(tmp5, { recursive: true, force: true });
    clipsMeta.push({ name: '05-desktop-settings-pair.mp4', ...extractClipThumbnails(mp4_5, '05-desktop-settings') });
    console.log(`   ✅ Saved ${mp4_5}`);

    // =========================================================================
    // CLIP 6: Real Multi-Agent Group Chat (`Rooms`) — @all Parallel Code Review!
    // =========================================================================
    console.log('\n🎬 [Clip 6/6] Recording Real Multi-Agent Group Chat (Rooms @all parallel collaboration)...');

    // Create a real Room & join from second teammate session + bind 2 real fast agents on rate-limiter!
    const createRoomRes = await fetch(`${BASE_URL}/api/agent/rooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${desktopAuth.token}`,
      },
      body: JSON.stringify({ name: 'rate-limiter 架构评审群', displayName: 'Alex · 桌面端' }),
    });
    const createRoomJson = await createRoomRes.json();
    const roomId = createRoomJson.data?.room?.id;
    const inviteCode = createRoomJson.data?.room?.inviteCode;
    if (!roomId) {
      throw new Error(`Failed to create Room: ${JSON.stringify(createRoomJson)}`);
    }
    console.log(`   -> Created real Room "${createRoomJson.data.room.name}" (id=${roomId}, invite=${inviteCode})`);

    // Second teammate joins via real invite code
    await fetch(`${BASE_URL}/api/agent/rooms/join`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${mobileAuth.token}`,
      },
      body: JSON.stringify({ inviteCode, displayName: 'Lin · 手机端' }),
    });

    // Bind 2 real local Agents with distinct roles/models to the same Room (safe read-only mode)
    const bind1 = await fetch(`${BASE_URL}/api/agent/rooms/agents?roomId=${encodeURIComponent(roomId)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${desktopAuth.token}`,
      },
      body: JSON.stringify({
        deviceId: desktopAuth.deviceId,
        mentionName: 'architect',
        engine: 'codebuddy',
        model: 'deepseek-v4.1-flash',
        repoName: 'rate-limiter',
        approvalMode: 'read-only',
        maxReplies: 20,
      }),
    });
    const bind1Json = await bind1.json();
    console.log(`   -> Bound @architect (code=${bind1Json.code})`);

    const bind2 = await fetch(`${BASE_URL}/api/agent/rooms/agents?roomId=${encodeURIComponent(roomId)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${desktopAuth.token}`,
      },
      body: JSON.stringify({
        deviceId: desktopAuth.deviceId,
        mentionName: 'qa-reviewer',
        engine: 'codebuddy',
        model: 'hy4flash',
        repoName: 'rate-limiter',
        approvalMode: 'read-only',
        maxReplies: 20,
      }),
    });
    const bind2Json = await bind2.json();
    console.log(`   -> Bound @qa-reviewer (code=${bind2Json.code})`);

    const tmp6 = path.join(RAW_DIR, '.tmp-6');
    const ctxDesktop6 = await createRecordingContext(browser, {
      width: 1280,
      height: 800,
      isMobile: false,
      auth: desktopAuth,
      tmpDir: tmp6,
    });
    const pageD6 = await ctxDesktop6.newPage();
    await attachPrivacyFilter(pageD6, allowedTaskIds);

    // 6a. Open Rooms list first so viewers see the Rooms hub -> click into our Room
    await pageD6.goto(`${BASE_URL}/rooms`, { waitUntil: 'networkidle' });
    await sleep(1400);
    const roomCard = pageD6.getByText('rate-limiter 架构评审群', { exact: false }).first();
    await roomCard.waitFor({ state: 'visible', timeout: 8000 });
    await roomCard.click();
    await pageD6.waitForSelector('.rc-textarea', { state: 'visible', timeout: 10000 });
    await sleep(1400);

    // 6b. Open Room Management Drawer briefly to showcase Members + Bound Agents + Read-Only Policy & Reply Quotas
    const manageBtn = pageD6.locator('.rc-pill-btn.is-primary').first();
    if (await manageBtn.isVisible().catch(() => false)) {
      await manageBtn.click();
      await pageD6.waitForSelector('.rc-sheet-panel', { state: 'visible', timeout: 5000 });
      await sleep(2200);
      await pageD6.locator('.rc-close-btn').first().click();
      await sleep(700);
    }

    // 6c. Click the `@all` quick-mention chip -> type real review request -> dispatch BOTH agents in parallel!
    const allChip = pageD6.locator('.rc-agent-chip.is-all').first();
    if (await allChip.isVisible().catch(() => false)) {
      await allChip.click();
      await sleep(450);
    }
    const rcInput = pageD6.locator('.rc-textarea').first();
    await rcInput.click();
    await pageD6.keyboard.type(
      '请各自用 2 句话评审 rate-limiter/limiter/limiter.go 的令牌桶实现：@architect 看并发与锁竞争，@qa-reviewer 看边界条件与测试覆盖。',
      { delay: 20 }
    );
    await sleep(600);
    await pageD6.locator('.rc-send-btn').first().click();
    console.log('   -> Dispatched real @all group review! Waiting for BOTH agents to reply...');

    // Poll Room snapshot until both agents finish replying (up to 75s)
    const roomWaitStart = Date.now();
    let bothDone = false;
    while (Date.now() - roomWaitStart < 75_000) {
      await sleep(1500);
      const elapsed = (Date.now() - roomWaitStart) / 1000;
      await pageD6.evaluate(() => {
        const scroller = document.querySelector('.rc-messages, .rc-msg-scroll, .rc-body');
        if (scroller) scroller.scrollTop = scroller.scrollHeight;
      });
      const rRes = await fetch(`${BASE_URL}/api/agent/rooms/detail?id=${encodeURIComponent(roomId)}`, {
        headers: { Authorization: `Bearer ${desktopAuth.token}` },
      });
      const rJson = await rRes.json();
      const msgs = rJson.data?.messages || [];
      const agentMsgs = msgs.filter((m) => m.senderType === 'agent');
      const doneAgents = agentMsgs.filter((m) => m.status === 'completed' || m.status === 'failed');
      console.log(
        `   [Room ${elapsed.toFixed(0)}s] agentMsgs=${agentMsgs.length} done=${doneAgents.length} statuses=${agentMsgs.map((m) => `${m.senderName}:${m.status}`).join(', ')}`
      );
      if (agentMsgs.length >= 2 && doneAgents.length >= 2) {
        bothDone = true;
        break;
      }
    }

    await sleep(3200);
    const webm6 = await pageD6.video().path();
    await ctxDesktop6.close();
    const mp4_6 = path.join(RAW_DIR, '06-desktop-rooms-multi-agent.mp4');
    finalizeWebmToMp4(webm6, mp4_6);
    fs.rmSync(tmp6, { recursive: true, force: true });
    clipsMeta.push({ name: '06-desktop-rooms-multi-agent.mp4', ...extractClipThumbnails(mp4_6, '06-desktop-rooms', 6) });
    console.log(`   ✅ Saved ${mp4_6} (bothDone=${bothDone})`);

    console.log('\n🎉 ALL 6 REAL LIVE CLIPS CAPTURED:');
    for (const c of clipsMeta) {
      console.log(`   • ${c.name} (${c.dur.toFixed(1)}s) -> preview: ${c.stripPath}`);
    }
  } finally {
    await browser.close();
    proc.kill('SIGTERM');
    logStream.end();
    await sleep(800);
    resetDemoWorkspace();
  }
}

run().catch((err) => {
  console.error('❌ Live recording failed:', err);
  process.exit(1);
});
