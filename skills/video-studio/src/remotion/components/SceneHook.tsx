import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CompiledScene } from '../../schema/storyboard.js';
import { FONT_SANS, PALETTE } from '../theme.js';

interface Props {
  scene: CompiledScene;
  accent: string;
  accentSecondary: string;
}

export const SceneHook: React.FC<Props> = ({ scene, accent, accentSecondary }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;

  const kickerSpring = spring({ frame, fps, config: { damping: 18, stiffness: 140 } });
  const titleSpring = spring({ frame: Math.max(0, frame - 5), fps, config: { damping: 17, stiffness: 115 } });
  const subSpring = spring({ frame: Math.max(0, frame - 12), fps, config: { damping: 18, stiffness: 120 } });
  const tagsSpring = spring({ frame: Math.max(0, frame - 18), fps, config: { damping: 18, stiffness: 115 } });

  const lines = (scene.headline || '').split('\n');
  const subtleDrift = interpolate(frame, [0, 120], [1, 1.035], { extrapolateRight: 'clamp' });

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '110px 64px 230px' : '40px 140px 92px',
        transform: `scale(${subtleDrift})`,
      }}
    >
      {/* Glowing Kicker Pill */}
      {scene.kicker && (
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: isVertical ? '12px 26px' : '10px 22px',
            borderRadius: 999,
            backgroundColor: `${accent}16`,
            border: `1px solid ${accent}52`,
            color: accent,
            fontFamily: FONT_SANS,
            fontSize: isVertical ? 22 : 20,
            fontWeight: 600,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            marginBottom: isVertical ? 40 : 34,
            opacity: kickerSpring,
            transform: `translateY(${(1 - kickerSpring) * 18}px)`,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              backgroundColor: accentSecondary,
              boxShadow: `0 0 12px ${accentSecondary}`,
            }}
          />
          {scene.kicker}
        </div>
      )}

      {/* Hero Headline */}
      <div
        style={{
          fontFamily: FONT_SANS,
          fontSize: isVertical ? 68 : 84,
          fontWeight: 800,
          lineHeight: 1.16,
          textAlign: 'center',
          letterSpacing: '-0.025em',
          color: PALETTE.text,
          maxWidth: isVertical ? 960 : 1520,
          opacity: titleSpring,
          transform: `translateY(${(1 - titleSpring) * 28}px)`,
        }}
      >
        {lines.map((line, i) => (
          <div
            key={i}
            style={
              i === lines.length - 1 && lines.length > 1
                ? {
                    background: `linear-gradient(95deg, ${accent} 0%, ${accentSecondary} 100%)`,
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    marginTop: 8,
                  }
                : undefined
            }
          >
            {line}
          </div>
        ))}
      </div>

      {/* Subheadline */}
      {scene.subheadline && (
        <div
          style={{
            marginTop: isVertical ? 34 : 30,
            maxWidth: isVertical ? 900 : 1120,
            fontFamily: FONT_SANS,
            fontSize: isVertical ? 29 : 30,
            fontWeight: 400,
            lineHeight: 1.52,
            color: PALETTE.textSecondary,
            textAlign: 'center',
            opacity: subSpring,
            transform: `translateY(${(1 - subSpring) * 20}px)`,
          }}
        >
          {scene.subheadline}
        </div>
      )}

      {/* Engine / Feature Pills */}
      {scene.tags && scene.tags.length > 0 && (
        <div
          style={{
            marginTop: isVertical ? 50 : 44,
            display: 'flex',
            flexWrap: 'wrap',
            gap: isVertical ? 14 : 14,
            maxWidth: isVertical ? 920 : 1320,
            justifyContent: 'center',
            opacity: tagsSpring,
            transform: `translateY(${(1 - tagsSpring) * 18}px)`,
          }}
        >
          {scene.tags.map((tag, idx) => (
            <div
              key={idx}
              style={{
                padding: isVertical ? '12px 24px' : '10px 22px',
                borderRadius: 12,
                backgroundColor: 'rgba(15, 23, 42, 0.72)',
                border: '1px solid rgba(255,255,255,0.12)',
                color: '#E2E8F0',
                fontFamily: FONT_SANS,
                fontSize: isVertical ? 22 : 20,
                fontWeight: 500,
              }}
            >
              {tag}
            </div>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
};
