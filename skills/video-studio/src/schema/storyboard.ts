export type VideoFormat = '16x9' | '9x16';

export type SceneType =
  | 'hook'
  | 'terminal'
  | 'desktop'
  | 'phone'
  | 'split'
  | 'bento'
  | 'outro';

export type SfxKind = 'whoosh' | 'click' | 'chime' | 'pop' | 'riser';

export type TtsProviderName = 'edge-tts' | 'openai' | 'elevenlabs' | 'none';

export interface CameraKeyframe {
  /** Relative time inside scene in seconds (mutually optional with atPct) */
  atSec?: number;
  /** Progress ratio inside scene (0.0..1.0); immune to voiceover duration changes! */
  atPct?: number;
  /** Duration of transition in seconds */
  durationSec?: number;
  scale: number;
  /** Offset in percentage (-50..50) */
  xPct?: number;
  yPct?: number;
  rotateYDeg?: number;
}

export interface SfxCue {
  /** Relative time inside scene in seconds */
  atSec?: number;
  /** Progress ratio inside scene (0.0..1.0) */
  atPct?: number;
  kind: SfxKind;
  volume?: number;
}

export interface BentoCard {
  badge: string;
  title: string;
  desc: string;
  accent?: 'cyan' | 'emerald' | 'amber' | 'violet';
}

export interface StoryboardScene {
  id: string;
  type: SceneType;
  /** Short chapter label shown in top progress bar */
  chapterLabel?: string;
  /** Voiceover script for this scene; empty string = silent / music-only */
  narration?: string;
  /** Minimum scene duration in seconds (final duration = max(minDurationSec, ttsDuration + padBefore + padAfter)) */
  minDurationSec?: number;
  /** Extra breathing room after narration finishes (seconds) */
  padAfterSec?: number;
  /** Optional delay before narration starts (seconds) */
  padBeforeSec?: number;

  // Content fields depending on scene type
  kicker?: string;
  headline?: string;
  subheadline?: string;
  accentColor?: string;
  bullets?: string[];
  badge?: string;
  command?: string;
  ctaUrl?: string;
  tags?: string[];
  cards?: BentoCard[];
  /** Keywords to highlight with accent color in dynamic captions */
  highlightWords?: string[];

  // Media assets
  frameTheme?: 'dark' | 'light';
  videoAsset?: string;
  videoStartSec?: number;
  videoPlaybackRate?: number;
  /**
   * 'auto': automatically measures real clip duration via ffprobe and calculates
   * the exact playbackRate (clamped between videoMinRate..videoMaxRate) so the clip
   * completes right alongside the scene's voiceover duration!
   */
  videoFit?: 'auto' | 'manual';
  videoMinRate?: number;
  videoMaxRate?: number;

  leftVideoAsset?: string;
  leftVideoStartSec?: number;
  rightVideoAsset?: string;
  rightVideoStartSec?: number;
  leftLabel?: string;
  rightLabel?: string;
  bridgeLabel?: string;

  // Motion & Sound
  camera?: CameraKeyframe[];
  sfx?: SfxCue[];
}

export interface CaptureTask {
  id: string;
  kind: 'vhs' | 'playwright';
  /** Path relative to project dir */
  script: string;
  /** Output filename under build/assets/ */
  output: string;
  /** Optional env vars passed to capture script */
  env?: Record<string, string>;
}

export interface CoverConfig {
  kicker?: string;
  headline?: string;
  subheadline?: string;
  badges?: string[];
  /** Optional relative public path to a crisp desktop or mobile keyframe image */
  previewImage?: string;
  previewKind?: 'desktop' | 'phone';
  frameTheme?: 'dark' | 'light';
  windowTitle?: string;
  ctaUrl?: string;
}

export interface Storyboard {
  project: string;
  title: string;
  fps: number;
  format: VideoFormat;
  /** Show sleek chapter progress bar across the top edge (default true) */
  showProgressBar?: boolean;
  /** Global highlight keywords applied to captions across all scenes */
  highlightWords?: string[];
  theme?: {
    accent?: string;
    accentSecondary?: string;
    bg?: string;
  };
  tts?: {
    provider: TtsProviderName;
    voice: string;
    rate?: string;
    pitch?: string;
    /** Optional model name for OpenAI-compatible / ElevenLabs providers */
    model?: string;
    /** Optional custom API base URL (supports MiniMax / Fish Audio / OpenAI-compatible gateways) */
    baseUrl?: string;
    /** Audio EQ mastering preset: 'natural' (default), 'raw' (no EQ), or 'broadcast' */
    mastering?: 'natural' | 'raw' | 'broadcast';
  };
  bgm?: {
    enabled: boolean;
    volume?: number;
    duckedVolume?: number;
  };
  cover?: CoverConfig;
  captures?: CaptureTask[];
  scenes: StoryboardScene[];
}

export interface CaptionCue {
  startSec: number;
  endSec: number;
  text: string;
}

export interface ResolvedCameraKeyframe {
  atSec: number;
  durationSec: number;
  scale: number;
  xPct: number;
  yPct: number;
  rotateYDeg: number;
}

export interface ResolvedSfxCue {
  atSec: number;
  kind: SfxKind;
  volume: number;
}

export interface CompiledScene extends Omit<StoryboardScene, 'camera' | 'sfx'> {
  startFrame: number;
  durationFrames: number;
  durationSec: number;
  audioFile?: string;
  audioStartSec: number;
  audioDurationSec: number;
  captions: CaptionCue[];
  resolvedVideo?: string;
  resolvedVideoDurationSec?: number;
  resolvedPlaybackRate: number;
  resolvedLeftVideo?: string;
  resolvedRightVideo?: string;
  camera: ResolvedCameraKeyframe[];
  sfx: ResolvedSfxCue[];
}

export interface CompiledTimeline {
  project: string;
  title: string;
  fps: number;
  width: number;
  height: number;
  format: VideoFormat;
  showProgressBar: boolean;
  highlightWords: string[];
  totalFrames: number;
  totalDurationSec: number;
  theme: {
    accent: string;
    accentSecondary: string;
    bg: string;
  };
  bgmFile?: string;
  bgmVolume: number;
  bgmDuckedVolume: number;
  sfxFiles: Record<SfxKind, string>;
  cover: CoverConfig;
  scenes: CompiledScene[];
}
