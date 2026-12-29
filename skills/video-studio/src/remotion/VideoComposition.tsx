import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { CompiledScene, CompiledTimeline } from '../schema/storyboard.js';
import { BackgroundCanvas } from './components/BackgroundCanvas.js';
import { CaptionBar } from './components/CaptionBar.js';
import { ChapterProgressBar } from './components/ChapterProgressBar.js';
import { SceneBento } from './components/SceneBento.js';
import { SceneDesktop } from './components/SceneDesktop.js';
import { SceneHook } from './components/SceneHook.js';
import { SceneOutro } from './components/SceneOutro.js';
import { ScenePhone } from './components/ScenePhone.js';
import { SceneSplitSync } from './components/SceneSplitSync.js';
import { SceneTerminal } from './components/SceneTerminal.js';

const SceneWrapper: React.FC<{
  scene: CompiledScene;
  isFirst: boolean;
  isLast: boolean;
  accent: string;
  accentSecondary: string;
  globalHighlightWords: string[];
}> = ({ scene, isFirst, isLast, accent, accentSecondary, globalHighlightWords }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  const fadeInFrames = isFirst ? 8 : 5;
  const fadeOutFrames = isLast ? 12 : 5;

  const opacityIn = interpolate(frame, [0, fadeInFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const opacityOut = interpolate(
    frame,
    [Math.max(0, durationInFrames - fadeOutFrames), durationInFrames],
    [1, 0],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );
  const opacity = Math.min(opacityIn, opacityOut);

  let content: React.ReactNode = null;
  switch (scene.type) {
    case 'hook':
      content = <SceneHook scene={scene} accent={accent} accentSecondary={accentSecondary} />;
      break;
    case 'terminal':
      content = <SceneTerminal scene={scene} accent={accent} />;
      break;
    case 'desktop':
      content = <SceneDesktop scene={scene} accent={accent} accentSecondary={accentSecondary} />;
      break;
    case 'phone':
      content = <ScenePhone scene={scene} accent={accent} accentSecondary={accentSecondary} />;
      break;
    case 'split':
      content = <SceneSplitSync scene={scene} accent={accent} accentSecondary={accentSecondary} />;
      break;
    case 'bento':
      content = <SceneBento scene={scene} accent={accent} />;
      break;
    case 'outro':
      content = <SceneOutro scene={scene} accent={accent} accentSecondary={accentSecondary} />;
      break;
  }

  const mergedHighlights = [...globalHighlightWords, ...(scene.highlightWords || [])];

  return (
    <AbsoluteFill style={{ opacity }}>
      {content}
      <CaptionBar
        captions={scene.captions}
        accent={accent}
        accentSecondary={accentSecondary}
        highlightWords={mergedHighlights}
      />
    </AbsoluteFill>
  );
};

export const VideoComposition: React.FC<CompiledTimeline> = (timeline) => {
  const {
    fps,
    totalFrames,
    theme,
    scenes,
    bgmFile,
    bgmVolume,
    bgmDuckedVolume,
    sfxFiles,
    showProgressBar,
    highlightWords = [],
  } = timeline;

  // Build voice activity windows (in global frames) for smooth BGM auto-ducking
  const voiceWindows = scenes
    .filter((s) => s.audioFile && s.audioDurationSec > 0)
    .map((s) => ({
      start: s.startFrame + Math.round(s.audioStartSec * fps),
      end: s.startFrame + Math.round((s.audioStartSec + s.audioDurationSec) * fps),
    }));

  const computeBgmVolume = (f: number): number => {
    const fadeIn = Math.min(1, f / (fps * 1.0));
    const fadeOut = Math.min(1, (totalFrames - f) / (fps * 1.5));
    const master = Math.max(0, Math.min(fadeIn, fadeOut));

    const ramp = Math.max(1, Math.round(fps * 0.25));
    let duckFactor = 0;
    for (const w of voiceWindows) {
      if (f >= w.start && f <= w.end) {
        duckFactor = 1;
        break;
      }
      if (f >= w.start - ramp && f < w.start) {
        duckFactor = Math.max(duckFactor, (f - (w.start - ramp)) / ramp);
      } else if (f > w.end && f <= w.end + ramp) {
        duckFactor = Math.max(duckFactor, 1 - (f - w.end) / ramp);
      }
    }
    const base = bgmVolume + (bgmDuckedVolume - bgmVolume) * duckFactor;
    return base * master;
  };

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg }}>
      {/* Persistent ambient animated backdrop */}
      <BackgroundCanvas
        accent={theme.accent}
        accentSecondary={theme.accentSecondary}
        bg={theme.bg}
      />

      {/* Continuous Ambient BGM with automatic voiceover ducking */}
      {bgmFile && <Audio src={staticFile(bgmFile)} volume={computeBgmVolume} loop />}

      {/* Ordered Scenes + Per-scene Voiceover + Triggered SFX */}
      {scenes.map((scene, idx) => {
        const audioDelayFrames = Math.round(scene.audioStartSec * fps);
        return (
          <Sequence
            key={scene.id}
            from={scene.startFrame}
            durationInFrames={scene.durationFrames}
            name={scene.id}
          >
            <SceneWrapper
              scene={scene}
              isFirst={idx === 0}
              isLast={idx === scenes.length - 1}
              accent={scene.accentColor || theme.accent}
              accentSecondary={theme.accentSecondary}
              globalHighlightWords={highlightWords}
            />

            {/* Scene Voiceover */}
            {scene.audioFile && (
              <Sequence from={audioDelayFrames}>
                <Audio src={staticFile(scene.audioFile)} volume={1.0} />
              </Sequence>
            )}

            {/* Scene SFX cues */}
            {(scene.sfx || []).map((cue, cIdx) => {
              const sfxPath = sfxFiles[cue.kind];
              if (!sfxPath) return null;
              const cueFrame = Math.max(0, Math.round(cue.atSec * fps));
              return (
                <Sequence key={`${scene.id}-sfx-${cIdx}`} from={cueFrame}>
                  <Audio src={staticFile(sfxPath)} volume={cue.volume ?? 0.42} />
                </Sequence>
              );
            })}
          </Sequence>
        );
      })}

      {/* Persistent Segmented Chapter Progress Bar */}
      {showProgressBar && (
        <ChapterProgressBar
          scenes={scenes}
          accent={theme.accent}
          accentSecondary={theme.accentSecondary}
        />
      )}
    </AbsoluteFill>
  );
};
