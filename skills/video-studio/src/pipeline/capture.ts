/**
 * Asset Capture Pipeline v2:
 * - VHS (.tape -> normalized H.264 MP4)
 * - Playwright (custom Node ESM script -> normalized H.264 MP4)
 * - Supports selective re-capture via `--only-capture id1,id2`
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { Storyboard } from '../schema/storyboard.js';

export function runCaptures(
  storyboard: Storyboard,
  projectDir: string,
  publicProjectDir: string,
  opts?: { skipIfExists?: boolean; onlyCaptureIds?: Set<string> }
): Map<string, string> {
  const assetsDir = path.join(publicProjectDir, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });
  const resolved = new Map<string, string>();

  for (const task of storyboard.captures || []) {
    const outPath = path.join(assetsDir, task.output);
    const relPublicPath = `projects/${storyboard.project}/assets/${task.output}`;

    const shouldSkipByFilter = opts?.onlyCaptureIds && !opts.onlyCaptureIds.has(task.id);
    if ((opts?.skipIfExists || shouldSkipByFilter) && fs.existsSync(outPath)) {
      console.log(`🎬 [Capture:cache] ${task.id} -> ${relPublicPath}`);
      resolved.set(task.id, relPublicPath);
      continue;
    }

    const scriptPath = path.resolve(projectDir, task.script);
    if (!fs.existsSync(scriptPath)) {
      throw new Error(`Capture script not found for "${task.id}": ${scriptPath}`);
    }

    if (task.kind === 'vhs') {
      console.log(`🖥️  [Capture:VHS] ${task.id} (${task.script}) -> ${task.output}`);
      const rawTape = fs.readFileSync(scriptPath, 'utf-8');
      const tmpTapePath = path.join(assetsDir, `.tmp-${task.id}.tape`);
      const replaced = rawTape.replace(/^Output\s+.*$/gm, `Output "${outPath}"`);
      const finalTape = replaced.includes('Output ') ? replaced : `Output "${outPath}"\n${replaced}`;
      fs.writeFileSync(tmpTapePath, finalTape, 'utf-8');
      try {
        execFileSync('vhs', [tmpTapePath], {
          cwd: projectDir,
          stdio: 'inherit',
          env: { ...process.env, ...task.env },
        });
      } finally {
        if (fs.existsSync(tmpTapePath)) fs.unlinkSync(tmpTapePath);
      }
      const fastPath = `${outPath}.fast.mp4`;
      execFileSync(
        'ffmpeg',
        [
          '-y',
          '-loglevel',
          'error',
          '-i',
          outPath,
          '-c:v',
          'libx264',
          '-preset',
          'fast',
          '-crf',
          '18',
          '-pix_fmt',
          'yuv420p',
          '-g',
          '15',
          '-movflags',
          '+faststart',
          '-an',
          fastPath,
        ],
        { stdio: 'inherit' }
      );
      fs.renameSync(fastPath, outPath);
    } else if (task.kind === 'playwright') {
      console.log(`📱 [Capture:Playwright] ${task.id} (${task.script}) -> ${task.output}`);
      execFileSync(process.execPath, [scriptPath], {
        cwd: projectDir,
        stdio: 'inherit',
        env: {
          ...process.env,
          ...task.env,
          CAPTURE_OUTPUT_PATH: outPath,
          CAPTURE_PROJECT_DIR: projectDir,
          CAPTURE_ASSETS_DIR: assetsDir,
        },
      });
    } else {
      throw new Error(`Unsupported capture kind: ${task.kind}`);
    }

    if (!fs.existsSync(outPath)) {
      throw new Error(`Capture task "${task.id}" completed without producing ${outPath}`);
    }
    resolved.set(task.id, relPublicPath);
  }

  return resolved;
}
