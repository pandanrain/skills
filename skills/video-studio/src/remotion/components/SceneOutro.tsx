import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CompiledScene } from '../../schema/storyboard.js';
import { FONT_MONO, FONT_SANS, PALETTE } from '../theme.js';

interface Props {
  scene: CompiledScene;
  accent: string;
  accentSecondary: string;
}

export const SceneOutro: React.FC<Props> = ({ scene, accent, accentSecondary }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;

  const logoSpring = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });
  const titleSpring = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 17, stiffness: 115 } });
  const cmdSpring = spring({ frame: Math.max(0, frame - 14), fps, config: { damping: 18, stiffness: 120 } });

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '100px 64px 230px' : '40px 140px 92px',
        gap: isVertical ? 30 : 26,
      }}
    >
      {/* Glowing Brand Mark */}
      <div
        style={{
          width: isVertical ? 104 : 92,
          height: isVertical ? 104 : 92,
          borderRadius: 28,
          background: `linear-gradient(135deg, ${accent} 0%, ${accentSecondary} 100%)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: `0 22px 60px ${accent}45`,
          opacity: logoSpring,
          transform: `scale(${0.7 + logoSpring * 0.3})`,
        }}
      >
        <svg
          width={isVertical ? '54' : '48'}
          height={isVertical ? '54' : '48'}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#060913"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v4M12 18v4M2 12h4M18 12h4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M19.07 4.93l-2.83 2.83M7.76 16.24l-2.83 2.83" />
        </svg>
      </div>

      {/* Headline */}
      <div
        style={{
          fontFamily: FONT_SANS,
          fontSize: isVertical ? 76 : 72,
          fontWeight: 800,
          color: PALETTE.text,
          textAlign: 'center',
          letterSpacing: '-0.025em',
          opacity: titleSpring,
          transform: `translateY(${(1 - titleSpring) * 20}px)`,
        }}
      >
        {scene.headline}
      </div>

      {scene.subheadline && (
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: isVertical ? 28 : 28,
            lineHeight: 1.5,
            color: PALETTE.textSecondary,
            textAlign: 'center',
            maxWidth: isVertical ? 880 : 960,
            opacity: titleSpring,
          }}
        >
          {scene.subheadline}
        </div>
      )}

      {/* Command Pill */}
      {scene.command && (
        <div
          style={{
            marginTop: 14,
            padding: isVertical ? '20px 38px' : '18px 34px',
            borderRadius: 18,
            backgroundColor: 'rgba(15, 23, 42, 0.92)',
            border: `1.5px solid ${accent}60`,
            boxShadow: `0 18px 50px rgba(0,0,0,0.5), 0 0 40px ${accent}20`,
            fontFamily: FONT_MONO,
            fontSize: isVertical ? 32 : 28,
            color: '#F8FAFC',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            opacity: cmdSpring,
            transform: `translateY(${(1 - cmdSpring) * 18}px)`,
          }}
        >
          <span style={{ color: accentSecondary, fontWeight: 700 }}>$</span>
          <span>{scene.command}</span>
        </div>
      )}

      {/* CTA URL */}
      {scene.ctaUrl && (
        <div
          style={{
            marginTop: 8,
            fontFamily: FONT_MONO,
            fontSize: isVertical ? 24 : 22,
            color: accent,
            opacity: cmdSpring,
            letterSpacing: '0.02em',
          }}
        >
          {scene.ctaUrl}
        </div>
      )}
    </AbsoluteFill>
  );
};
