import React from 'react';
import { Composition, Still } from 'remotion';
import type { CompiledTimeline } from '../schema/storyboard.js';
import { VideoComposition } from './VideoComposition.js';
import { CoverStill } from './components/CoverStill.js';

const DEFAULT_TIMELINE: CompiledTimeline = {
  project: 'preview',
  title: 'Video Studio Preview',
  fps: 30,
  width: 1920,
  height: 1080,
  format: '16x9',
  showProgressBar: true,
  highlightWords: ['Video Studio', 'Storyboard-as-Code'],
  totalFrames: 180,
  totalDurationSec: 6,
  theme: {
    accent: '#38bdf8',
    accentSecondary: '#34d399',
    bg: '#060913',
  },
  bgmVolume: 0.13,
  bgmDuckedVolume: 0.04,
  sfxFiles: {
    whoosh: '',
    click: '',
    chime: '',
    pop: '',
    riser: '',
  },
  cover: {
    kicker: 'VIDEO STUDIO',
    headline: 'Storyboard-as-Code\nAutomated Video Factory',
    subheadline: 'Run `npm run build:video -- <project>` to compile 16:9 + 9:16 videos & covers.',
    badges: ['Auto-Fit Pacing', '9:16 & 16:9', 'Cover Export'],
    previewKind: 'desktop',
    frameTheme: 'light',
  },
  scenes: [
    {
      id: 'preview-hook',
      type: 'hook',
      chapterLabel: 'Preview',
      kicker: 'VIDEO STUDIO',
      headline: 'Storyboard-as-Code\nAutomated Video Factory',
      subheadline: 'Run `npm run build:video -- airhelm-live` to compile a full video.',
      startFrame: 0,
      durationFrames: 180,
      durationSec: 6,
      audioStartSec: 0,
      audioDurationSec: 0,
      captions: [],
      resolvedPlaybackRate: 1,
      camera: [],
      sfx: [],
    },
  ],
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MainVideo"
        component={VideoComposition as unknown as React.FC<Record<string, unknown>>}
        durationInFrames={DEFAULT_TIMELINE.totalFrames}
        fps={DEFAULT_TIMELINE.fps}
        width={DEFAULT_TIMELINE.width}
        height={DEFAULT_TIMELINE.height}
        defaultProps={DEFAULT_TIMELINE as unknown as Record<string, unknown>}
        calculateMetadata={({ props }) => {
          const t = props as unknown as CompiledTimeline;
          return {
            durationInFrames: Math.max(1, t.totalFrames || DEFAULT_TIMELINE.totalFrames),
            fps: t.fps || 30,
            width: t.width || 1920,
            height: t.height || 1080,
          };
        }}
      />
      <Still
        id="CoverStill"
        component={CoverStill as unknown as React.FC<Record<string, unknown>>}
        width={DEFAULT_TIMELINE.width}
        height={DEFAULT_TIMELINE.height}
        defaultProps={DEFAULT_TIMELINE as unknown as Record<string, unknown>}
        calculateMetadata={({ props }) => {
          const t = props as unknown as CompiledTimeline;
          return {
            width: t.width || 1920,
            height: t.height || 1080,
          };
        }}
      />
    </>
  );
};
