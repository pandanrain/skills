/**
 * Timeline Compiler v2:
 * - Auto-measures captured video durations via ffprobe & computes optimal playbackRate (`videoFit: "auto"`)
 * - Resolves percentage-based camera & SFX timestamps (`atPct: 0..1`) dynamically against real TTS durations
 * - Supports single-scene preview slicing (`onlySceneId`)
 */
import fs from 'node:fs';
import path from 'node:path';
import type {
  CompiledScene,
  CompiledTimeline,
  ResolvedCameraKeyframe,
  ResolvedSfxCue,
  SfxKind,
  Storyboard,
  VideoFormat,
} from '../schema/storyboard.js';
import { probeMediaDurationSec, type TtsSceneResult } from './tts.js';

const FORMAT_DIMENSIONS: Record<VideoFormat, { width: number; height: number }> = {
  '16x9': { width: 1920, height: 1080 },
  '9x16': { width: 1080, height: 1920 },
};

export interface CompileOptions {
  rootDir: string;
  storyboard: Storyboard;
  formatOverride?: VideoFormat;
  onlySceneId?: string;
  ttsResults: Map<string, TtsSceneResult>;
  captureAssets: Map<string, string>;
  bgmPublicPath?: string;
  sfxPublicPaths: Record<SfxKind, string>;
  publicProjectRel: string;
}

export function compileTimeline(opts: CompileOptions): CompiledTimeline {
  const { rootDir, storyboard, ttsResults, captureAssets, bgmPublicPath, sfxPublicPaths, publicProjectRel } = opts;
  const fps = storyboard.fps || 30;
  const format = opts.formatOverride || storyboard.format || '16x9';
  const { width, height } = FORMAT_DIMENSIONS[format];

  const resolveMedia = (assetKey?: string): string | undefined => {
    if (!assetKey) return undefined;
    if (captureAssets.has(assetKey)) return captureAssets.get(assetKey);
    return assetKey;
  };

  const targetScenes = opts.onlySceneId
    ? storyboard.scenes.filter((s) => s.id === opts.onlySceneId)
    : storyboard.scenes;

  if (targetScenes.length === 0) {
    throw new Error(`No matching scene found for --scene "${opts.onlySceneId}"`);
  }

  let cursorFrame = 0;
  const compiledScenes: CompiledScene[] = [];

  for (const scene of targetScenes) {
    const tts = ttsResults.get(scene.id);
    const padBeforeSec = scene.padBeforeSec ?? 0.15;
    const padAfterSec = scene.padAfterSec ?? 0.3;
    const minDurationSec = scene.minDurationSec ?? 2.6;

    const audioDurationSec = tts ? tts.durationSec : 0;
    const neededSec = tts ? padBeforeSec + audioDurationSec + padAfterSec : minDurationSec;
    const durationSec = Number(Math.max(minDurationSec, neededSec).toFixed(3));
    const durationFrames = Math.max(1, Math.ceil(durationSec * fps));
    const actualDurationSec = Number((durationFrames / fps).toFixed(3));

    // Resolve video media & auto-fit playbackRate when videoFit === 'auto'
    const resolvedVideo = resolveMedia(scene.videoAsset);
    let resolvedVideoDurationSec: number | undefined;
    let resolvedPlaybackRate = scene.videoPlaybackRate || 1;

    if (resolvedVideo) {
      const absMediaPath = path.join(rootDir, 'public', resolvedVideo);
      if (fs.existsSync(absMediaPath)) {
        const rawDur = probeMediaDurationSec(absMediaPath);
        const usableDur = Math.max(0.5, rawDur - (scene.videoStartSec || 0));
        resolvedVideoDurationSec = Number(usableDur.toFixed(2));

        if (scene.videoFit === 'auto' || (!scene.videoPlaybackRate && scene.videoFit !== 'manual')) {
          const idealRate = usableDur / Math.max(0.5, actualDurationSec);
          const minR = scene.videoMinRate ?? 0.85;
          const maxR = scene.videoMaxRate ?? 2.8;
          resolvedPlaybackRate = Number(Math.max(minR, Math.min(maxR, idealRate)).toFixed(2));
        }
      }
    }

    // Resolve relative percentage keyframes (atPct) OR explicit seconds (atSec)
    const resolvedCamera: ResolvedCameraKeyframe[] = (scene.camera || []).map((kf) => ({
      atSec:
        typeof kf.atPct === 'number'
          ? Number((kf.atPct * actualDurationSec).toFixed(3))
          : kf.atSec ?? 0,
      durationSec: kf.durationSec ?? 0.65,
      scale: kf.scale,
      xPct: kf.xPct ?? 0,
      yPct: kf.yPct ?? 0,
      rotateYDeg: kf.rotateYDeg ?? 0,
    }));

    const resolvedSfx: ResolvedSfxCue[] = (scene.sfx || []).map((cue) => ({
      atSec:
        typeof cue.atPct === 'number'
          ? Number((cue.atPct * actualDurationSec).toFixed(3))
          : cue.atSec ?? 0,
      kind: cue.kind,
      volume: cue.volume ?? 0.4,
    }));

    const shiftedCaptions = (tts?.captions || []).map((c) => ({
      startSec: Number((c.startSec + padBeforeSec).toFixed(3)),
      endSec: Number((c.endSec + padBeforeSec).toFixed(3)),
      text: c.text,
    }));

    const compiled: CompiledScene = {
      ...scene,
      startFrame: cursorFrame,
      durationFrames,
      durationSec: actualDurationSec,
      audioFile: tts ? `${publicProjectRel}/audio/${path.basename(tts.audioPath)}` : undefined,
      audioStartSec: padBeforeSec,
      audioDurationSec,
      captions: shiftedCaptions,
      resolvedVideo,
      resolvedVideoDurationSec,
      resolvedPlaybackRate,
      resolvedLeftVideo: resolveMedia(scene.leftVideoAsset),
      resolvedRightVideo: resolveMedia(scene.rightVideoAsset),
      camera: resolvedCamera,
      sfx: resolvedSfx,
    };

    compiledScenes.push(compiled);
    cursorFrame += durationFrames;
  }

  // Build cover metadata defaults from hook/outro scenes (even when slicing --scene)
  const hookScene = storyboard.scenes.find((s) => s.type === 'hook') || storyboard.scenes[0];
  const outroScene = storyboard.scenes.find((s) => s.type === 'outro');
  const cover = {
    kicker: storyboard.cover?.kicker || hookScene?.kicker || storyboard.project.toUpperCase(),
    headline: storyboard.cover?.headline || hookScene?.headline || storyboard.title,
    subheadline: storyboard.cover?.subheadline || hookScene?.subheadline || '',
    badges: storyboard.cover?.badges || hookScene?.tags?.slice(0, 4) || [],
    previewImage: storyboard.cover?.previewImage,
    previewKind: storyboard.cover?.previewKind || 'desktop',
    frameTheme: storyboard.cover?.frameTheme || 'light',
    windowTitle: storyboard.cover?.windowTitle,
    ctaUrl: storyboard.cover?.ctaUrl || outroScene?.ctaUrl,
  };

  return {
    project: storyboard.project,
    title: storyboard.title,
    fps,
    width,
    height,
    format,
    showProgressBar: storyboard.showProgressBar !== false,
    highlightWords: storyboard.highlightWords || [],
    totalFrames: cursorFrame,
    totalDurationSec: Number((cursorFrame / fps).toFixed(2)),
    theme: {
      accent: storyboard.theme?.accent || '#38bdf8',
      accentSecondary: storyboard.theme?.accentSecondary || '#34d399',
      bg: storyboard.theme?.bg || '#060913',
    },
    bgmFile: storyboard.bgm?.enabled === false ? undefined : bgmPublicPath,
    bgmVolume: storyboard.bgm?.volume ?? 0.13,
    bgmDuckedVolume: storyboard.bgm?.duckedVolume ?? 0.04,
    sfxFiles: sfxPublicPaths,
    cover,
    scenes: compiledScenes,
  };
}

export function writeCompiledTimeline(timeline: CompiledTimeline, outPath: string): void {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(timeline, null, 2), 'utf-8');
}
