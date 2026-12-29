/**
 * Visual Self-Verification Helper v2:
 * Extracts crisp mid-scene keyframes and builds aspect-aware contact sheets
 * (2 columns for 16:9 landscape, 4 columns for 9:16 portrait).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { CompiledTimeline } from '../schema/storyboard.js';

export function extractVerificationFrames(opts: {
  mp4Path: string;
  timeline: CompiledTimeline;
  outDir: string;
}): { framePaths: string[]; contactSheetPath: string } {
  const { mp4Path, timeline, outDir } = opts;
  fs.mkdirSync(outDir, { recursive: true });

  const framePaths: string[] = [];
  for (let i = 0; i < timeline.scenes.length; i++) {
    const scene = timeline.scenes[i];
    const sampleSec = (scene.startFrame + scene.durationFrames * 0.48) / timeline.fps;
    const framePath = path.join(outDir, `scene-${String(i + 1).padStart(2, '0')}-${scene.id}.png`);
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-ss',
        sampleSec.toFixed(3),
        '-i',
        mp4Path,
        '-frames:v',
        '1',
        framePath,
      ],
      { stdio: 'inherit' }
    );
    framePaths.push(framePath);
  }

  const contactSheetPath = path.join(outDir, 'contact-sheet.png');
  if (framePaths.length === 1) {
    fs.copyFileSync(framePaths[0], contactSheetPath);
    return { framePaths, contactSheetPath };
  }

  const isVertical = timeline.height > timeline.width;
  const cols = isVertical ? Math.min(4, framePaths.length) : 2;
  const tileW = isVertical ? 360 : 800;
  const tileH = isVertical ? 640 : 450;

  const inputs = framePaths.flatMap((fp) => ['-i', fp]);
  const scaleFilters = framePaths.map((_, idx) => `[${idx}:v]scale=${tileW}:${tileH}[v${idx}]`).join(';');
  const stackInputs = framePaths.map((_, idx) => `[v${idx}]`).join('');
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      ...inputs,
      '-filter_complex',
      `${scaleFilters};${stackInputs}xstack=inputs=${framePaths.length}:layout=${buildTileLayout(framePaths.length, cols, tileW, tileH)}:fill=0x07090f`,
      contactSheetPath,
    ],
    { stdio: 'inherit' }
  );

  return { framePaths, contactSheetPath };
}

function buildTileLayout(count: number, cols: number, tileW: number, tileH: number): string {
  const coords: string[] = [];
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    coords.push(`${col * tileW}_${row * tileH}`);
  }
  return coords.join('|');
}
