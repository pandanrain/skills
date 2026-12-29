/**
 * Remotion Video Renderer, Cover Thumbnail Still Exporter & Compact GIF Exporter
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { CompiledTimeline } from '../schema/storyboard.js';

export function renderVideo(opts: {
  rootDir: string;
  timeline: CompiledTimeline;
  timelineJsonPath: string;
  outputMp4Path: string;
  draft?: boolean;
}): void {
  const { rootDir, timeline, timelineJsonPath, outputMp4Path, draft = false } = opts;
  fs.mkdirSync(path.dirname(outputMp4Path), { recursive: true });

  const modeLabel = draft ? 'DRAFT 0.5x' : 'FULL HD';
  console.log(
    `🎞️  [Remotion:${modeLabel}] Rendering "${timeline.project}" (${timeline.width}x${timeline.height} @ ${timeline.fps}fps, ${timeline.totalDurationSec}s / ${timeline.totalFrames} frames)...`
  );

  const remotionBin = path.join(rootDir, 'node_modules', '.bin', 'remotion');
  const args = [
    'render',
    'src/remotion/index.ts',
    'MainVideo',
    outputMp4Path,
    `--props=${timelineJsonPath}`,
    '--codec=h264',
    '--pixel-format=yuv420p',
    `--crf=${draft ? 24 : 18}`,
    '--concurrency=4',
    '--log=warn',
  ];
  if (draft) {
    args.push('--scale=0.5');
  }

  execFileSync(remotionBin, args, {
    cwd: rootDir,
    stdio: 'inherit',
  });
}

export function renderCoverStill(opts: {
  rootDir: string;
  timeline: CompiledTimeline;
  timelineJsonPath: string;
  outputPngPath: string;
}): void {
  const { rootDir, timeline, timelineJsonPath, outputPngPath } = opts;
  fs.mkdirSync(path.dirname(outputPngPath), { recursive: true });

  console.log(
    `🖼️  [Cover] Exporting ${timeline.width}x${timeline.height} thumbnail -> ${path.basename(outputPngPath)}...`
  );

  const remotionBin = path.join(rootDir, 'node_modules', '.bin', 'remotion');
  execFileSync(
    remotionBin,
    [
      'still',
      'src/remotion/index.ts',
      'CoverStill',
      outputPngPath,
      `--props=${timelineJsonPath}`,
      '--image-format=png',
      '--log=warn',
    ],
    {
      cwd: rootDir,
      stdio: 'inherit',
    }
  );
}

export function exportCompactGif(opts: {
  inputMp4Path: string;
  outputGifPath: string;
  width?: number;
  fps?: number;
}): void {
  const { inputMp4Path, outputGifPath, width = 720, fps = 10 } = opts;
  fs.mkdirSync(path.dirname(outputGifPath), { recursive: true });
  const rawGif = `${outputGifPath}.raw.gif`;

  console.log(`🖼️  [GIF] Exporting palette-optimized GIF (${width}px @ ${fps}fps)...`);
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-loglevel',
      'error',
      '-i',
      inputMp4Path,
      '-vf',
      `fps=${fps},scale=${width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=192:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3`,
      '-loop',
      '0',
      rawGif,
    ],
    { stdio: 'inherit' }
  );

  execFileSync('gifsicle', ['-O3', '--lossy=65', rawGif, '-o', outputGifPath], {
    stdio: 'inherit',
  });
  fs.unlinkSync(rawGif);
}
