import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { CompiledScene } from '../../schema/storyboard.js';
import { FONT_SANS } from '../theme.js';

interface ChapterProgressBarProps {
  scenes: CompiledScene[];
  accent: string;
  accentSecondary: string;
}

/**
 * Sleek segmented chapter progress bar pinned to the top safe edge.
 * Gives short-video viewers immediate pacing orientation without cluttering the stage.
 */
export const ChapterProgressBar: React.FC<ChapterProgressBarProps> = ({
  scenes,
  accent,
  accentSecondary,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const isVertical = height > width;

  if (!scenes || scenes.length === 0) return null;

  const activeIndex = Math.max(
    0,
    scenes.findIndex((s) => frame >= s.startFrame && frame < s.startFrame + s.durationFrames)
  );
  const activeScene = scenes[activeIndex] || scenes[scenes.length - 1];
  const label = activeScene?.chapterLabel;

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        padding: isVertical ? '22px 32px 0' : '14px 36px 0',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        pointerEvents: 'none',
        zIndex: 60,
      }}
    >
      {/* Segmented progress track */}
      <div style={{ display: 'flex', gap: isVertical ? 6 : 7, width: '100%' }}>
        {scenes.map((scene) => {
          const progress = Math.max(
            0,
            Math.min(1, (frame - scene.startFrame) / Math.max(1, scene.durationFrames))
          );
          const isActive = frame >= scene.startFrame && frame < scene.startFrame + scene.durationFrames;

          return (
            <div
              key={scene.id}
              style={{
                flex: Math.max(1, scene.durationFrames),
                height: isVertical ? 5 : 4,
                borderRadius: 999,
                backgroundColor: 'rgba(255, 255, 255, 0.14)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${progress * 100}%`,
                  height: '100%',
                  borderRadius: 999,
                  background: isActive
                    ? `linear-gradient(90deg, ${accent} 0%, ${accentSecondary} 100%)`
                    : accent,
                  boxShadow: isActive ? `0 0 10px ${accent}88` : 'none',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Subtle active chapter pill on top-right */}
      {label && scenes.length > 1 && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: isVertical ? '5px 14px' : '4px 12px',
              borderRadius: 999,
              backgroundColor: 'rgba(6, 10, 20, 0.68)',
              border: `1px solid ${accent}38`,
              backdropFilter: 'blur(8px)',
              fontFamily: FONT_SANS,
              fontSize: isVertical ? 15 : 13,
              fontWeight: 600,
              color: 'rgba(241, 245, 249, 0.92)',
              letterSpacing: '0.03em',
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                backgroundColor: accentSecondary,
                boxShadow: `0 0 8px ${accentSecondary}`,
              }}
            />
            <span>{label}</span>
            <span style={{ color: 'rgba(148, 163, 184, 0.85)', fontWeight: 500 }}>
              {activeIndex + 1}/{scenes.length}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
