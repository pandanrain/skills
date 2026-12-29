/**
 * Reusable Playwright Capture Kit SDK (`src/capture/kit.ts`)
 *
 * Gives any project's capture script studio-grade superpowers in a few lines:
 *   1. `installSmoothCursor(page)`  -> Screen-Studio-style smooth gliding macOS cursor + click ripple
 *   2. `attachPrivacyGuard(page)`   -> Transparent REST + SSE EventSource redaction (zero mock fabrication)
 *   3. `RecordingTracker`           -> Marks real action timestamps -> `autoPaceVideo()` automatically
 *                                      compresses idle thinking gaps (4x) while keeping actions at 1x!
 *   4. `auditPrivacyLeaks(targets)` -> Scans output logs/JSON/metadata for leaked hostname/user/private paths
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { BrowserContext, Page } from 'playwright';

export interface PrivacyGuardOptions {
  hostnameAlias?: string;
  workspaceDir?: string;
  workspaceAlias?: string;
  extraReplacements?: Record<string, string>;
  /** Optional list of API URL glob patterns whose GET JSON responses will be deeply redacted */
  redactEndpoints?: string[];
}

export function buildRedactor(opts: PrivacyGuardOptions = {}): (input: string) => string {
  const realHostname = os.hostname();
  const realHome = os.homedir();
  const realUser = os.userInfo().username;
  const hostAlias = opts.hostnameAlias || 'MacBook-Pro.local';
  const wsAlias = opts.workspaceAlias || '~/workspace';

  const pairs: Array<[string, string]> = [];
  if (opts.workspaceDir) pairs.push([opts.workspaceDir, wsAlias]);
  pairs.push([realHostname, hostAlias]);
  pairs.push([realHome, '~']);
  if (realUser) pairs.push([`/Users/${realUser}`, '~']);
  if (opts.extraReplacements) {
    for (const [k, v] of Object.entries(opts.extraReplacements)) {
      if (k) pairs.push([k, v]);
    }
  }
  // Longer patterns first to prevent partial overlap
  pairs.sort((a, b) => b[0].length - a[0].length);

  return (str: string): string => {
    let out = str;
    for (const [from, to] of pairs) {
      out = out.split(from).join(to);
    }
    return out;
  };
}

export function redactDeepObject<T>(
  val: T,
  redactor: (s: string) => string,
  preserveKeys: Set<string> = new Set(['id', 'deviceId', 'sessionId', 'roomId'])
): T {
  if (typeof val === 'string') return redactor(val) as unknown as T;
  if (Array.isArray(val)) return val.map((v) => redactDeepObject(v, redactor, preserveKeys)) as unknown as T;
  if (val && typeof val === 'object') {
    const res: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      res[k] = preserveKeys.has(k) ? v : redactDeepObject(v, redactor, preserveKeys);
    }
    return res as T;
  }
  return val;
}

/**
 * Installs a sleek Screen-Studio-style smooth gliding cursor + glossy tap/click ripple
 * onto a Playwright BrowserContext so viewers naturally follow pointer movement.
 */
export async function installSmoothCursor(context: BrowserContext, opts?: { isMobile?: boolean }): Promise<void> {
  const isMobile = Boolean(opts?.isMobile);
  await context.addInitScript((mobile: boolean) => {
    const initCursor = () => {
      if (document.getElementById('__vs_cursor')) return;
      const cursor = document.createElement('div');
      cursor.id = '__vs_cursor';
      if (mobile) {
        Object.assign(cursor.style, {
          position: 'fixed',
          left: '-60px',
          top: '-60px',
          width: '28px',
          height: '28px',
          borderRadius: '50%',
          background: 'rgba(37, 99, 235, 0.22)',
          border: '2px solid rgba(37, 99, 235, 0.78)',
          boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)',
          pointerEvents: 'none',
          zIndex: '2147483647',
          transform: 'translate(-50%, -50%) scale(1)',
          transition: 'left 0.22s cubic-bezier(0.22, 1, 0.36, 1), top 0.22s cubic-bezier(0.22, 1, 0.36, 1), transform 0.14s ease',
        });
      } else {
        cursor.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M5 3L19 12.2L12.1 13.4L8.6 19.6L5 3Z" fill="#0f172a" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
        Object.assign(cursor.style, {
          position: 'fixed',
          left: '-40px',
          top: '-40px',
          width: '24px',
          height: '24px',
          pointerEvents: 'none',
          zIndex: '2147483647',
          filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.35))',
          transition: 'left 0.2s cubic-bezier(0.22, 1, 0.36, 1), top 0.2s cubic-bezier(0.22, 1, 0.36, 1), transform 0.12s ease',
        });
      }
      document.documentElement.appendChild(cursor);

      const moveTo = (x: number, y: number) => {
        cursor.style.left = `${x}px`;
        cursor.style.top = `${y}px`;
      };

      document.addEventListener('pointermove', (e) => moveTo(e.clientX, e.clientY), true);
      document.addEventListener(
        'pointerdown',
        (e) => {
          moveTo(e.clientX, e.clientY);
          cursor.style.transform = mobile ? 'translate(-50%, -50%) scale(0.82)' : 'scale(0.86)';
          setTimeout(() => {
            cursor.style.transform = mobile ? 'translate(-50%, -50%) scale(1)' : 'scale(1)';
          }, 160);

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
            zIndex: '2147483646',
            transform: 'scale(0.65)',
            transition: 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.38s ease-out',
          });
          document.documentElement.appendChild(dot);
          requestAnimationFrame(() => {
            dot.style.transform = 'scale(1.8)';
            dot.style.opacity = '0';
          });
          setTimeout(() => dot.remove(), 420);
        },
        true
      );
    };

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initCursor);
    } else {
      initCursor();
    }
  }, isMobile);
}

/**
 * Installs transparent REST + SSE EventSource display-only redaction.
 */
export async function attachPrivacyGuard(
  context: BrowserContext,
  page: Page,
  opts: PrivacyGuardOptions = {}
): Promise<void> {
  const redactor = buildRedactor(opts);
  const realHostname = os.hostname();
  const realHome = os.homedir();
  const realUser = os.userInfo().username;

  await context.addInitScript(
    ({ realHostname: rh, realHome: home, realUser: u, workspaceDir, hostAlias, wsAlias, extra }) => {
      const redact = (s: string) => {
        let out = s;
        if (workspaceDir) out = out.split(workspaceDir).join(wsAlias);
        out = out.split(rh).join(hostAlias).split(home).join('~');
        if (u) out = out.split(`/Users/${u}`).join('~');
        if (extra) {
          for (const [k, v] of Object.entries(extra)) {
            out = out.split(k).join(v);
          }
        }
        return out;
      };
      const OrigES = window.EventSource;
      if (!OrigES) return;
      window.EventSource = class RedactingEventSource extends OrigES {
        override addEventListener(type: string, listener: any, options?: any) {
          if (typeof listener === 'function') {
            return super.addEventListener(
              type,
              (ev: any) => {
                if (ev && typeof ev.data === 'string') {
                  return listener.call(
                    this,
                    new MessageEvent(ev.type, { data: redact(ev.data), origin: ev.origin, lastEventId: ev.lastEventId })
                  );
                }
                return listener.call(this, ev);
              },
              options
            );
          }
          return super.addEventListener(type, listener, options);
        }
      } as typeof EventSource;
    },
    {
      realHostname,
      realHome,
      realUser,
      workspaceDir: opts.workspaceDir || '',
      hostAlias: opts.hostnameAlias || 'MacBook-Pro.local',
      wsAlias: opts.workspaceAlias || '~/workspace',
      extra: opts.extraReplacements || {},
    }
  );

  for (const pattern of opts.redactEndpoints || []) {
    await page.route(pattern, async (route) => {
      if (route.request().method() !== 'GET') return route.continue();
      const resp = await route.fetch();
      const text = await resp.text();
      try {
        const json = JSON.parse(text);
        return route.fulfill({
          status: resp.status(),
          headers: resp.headers(),
          body: JSON.stringify(redactDeepObject(json, redactor)),
        });
      } catch {
        return route.fulfill({ status: resp.status(), headers: resp.headers(), body: redactor(text) });
      }
    });
  }
}

export interface RecordedActionEvent {
  name: string;
  atSec: number;
}

/**
 * Tracks live interaction timestamps during Playwright recording and automatically
 * generates smartly paced MP4s (keeping active user interaction windows at 1x and
 * accelerating long quiet AI thinking gaps to 4x) plus `events.json` for Remotion cues.
 */
export class RecordingTracker {
  private readonly startMs = Date.now();
  public readonly events: RecordedActionEvent[] = [];

  mark(name: string): number {
    const atSec = Number(((Date.now() - this.startMs) / 1000).toFixed(2));
    this.events.push({ name, atSec });
    return atSec;
  }

  saveEvents(jsonPath: string): void {
    fs.mkdirSync(path.dirname(jsonPath), { recursive: true });
    fs.writeFileSync(jsonPath, JSON.stringify({ events: this.events }, null, 2), 'utf-8');
  }

  /**
   * Builds a smooth variable-speed paced clip: windows near marked interaction events
   * play at `activeRate` (default 1.2x), while gaps longer than `idleThresholdSec`
   * accelerate to `idleRate` (default 4.0x).
   */
  autoPaceVideo(
    inputMp4: string,
    outputMp4: string,
    opts?: { activePaddingSec?: number; idleThresholdSec?: number; activeRate?: number; idleRate?: number }
  ): void {
    const durStr = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', inputMp4],
      { encoding: 'utf-8' }
    ).trim();
    const totalDur = Math.max(0.5, parseFloat(durStr) || 1);
    const pad = opts?.activePaddingSec ?? 1.4;
    const idleThreshold = opts?.idleThresholdSec ?? 2.6;
    const activeRate = opts?.activeRate ?? 1.2;
    const idleRate = opts?.idleRate ?? 4.0;

    // Merge active intervals around every recorded interaction + final 2.5s
    const rawIntervals: Array<[number, number]> = this.events.map((e) => [
      Math.max(0, e.atSec - pad),
      Math.min(totalDur, e.atSec + pad),
    ]);
    rawIntervals.push([Math.max(0, totalDur - 2.5), totalDur]);
    rawIntervals.sort((a, b) => a[0] - b[0]);

    const merged: Array<[number, number]> = [];
    for (const [s, e] of rawIntervals) {
      if (merged.length === 0 || s > merged[merged.length - 1][1]) {
        merged.push([s, e]);
      } else {
        merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], e);
      }
    }

    const segments: Array<{ start: number; end: number; rate: number }> = [];
    let cursor = 0;
    for (const [s, e] of merged) {
      if (s - cursor >= idleThreshold) {
        segments.push({ start: cursor, end: s, rate: idleRate });
      } else if (s > cursor + 0.05) {
        segments.push({ start: cursor, end: s, rate: activeRate });
      }
      if (e > s + 0.05) {
        segments.push({ start: s, end: e, rate: activeRate });
      }
      cursor = e;
    }
    if (totalDur - cursor > 0.05) {
      segments.push({ start: cursor, end: totalDur, rate: activeRate });
    }

    const filters = segments
      .map(
        (seg, i) =>
          `[0:v]trim=start=${seg.start.toFixed(2)}:end=${seg.end.toFixed(2)},setpts=(PTS-STARTPTS)/${seg.rate}[v${i}]`
      )
      .join(';');
    const concatIn = segments.map((_, i) => `[v${i}]`).join('');
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-i',
        inputMp4,
        '-filter_complex',
        `${filters};${concatIn}concat=n=${segments.length}:v=1:a=0,fps=30[v]`,
        '-map',
        '[v]',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '17',
        '-pix_fmt',
        'yuv420p',
        '-g',
        '15',
        '-movflags',
        '+faststart',
        outputMp4,
      ],
      { stdio: 'inherit' }
    );
  }
}

/**
 * Automated pre-publish privacy leak scanner: scans JSON timelines/artifacts for accidental
 * real hostname, local username, or absolute home directory paths.
 */
export function auditPrivacyLeaks(
  filePaths: string[],
  extraForbidden: string[] = []
): Array<{ file: string; match: string }> {
  const forbidden = [
    os.hostname(),
    `/Users/${os.userInfo().username}`,
    ...extraForbidden,
  ].filter((s) => Boolean(s && s.length >= 3));

  const findings: Array<{ file: string; match: string }> = [];
  for (const fp of filePaths) {
    if (!fs.existsSync(fp)) continue;
    const text = fs.readFileSync(fp, 'utf-8');
    for (const token of forbidden) {
      if (text.includes(token)) {
        findings.push({ file: fp, match: token });
      }
    }
  }
  return findings;
}
