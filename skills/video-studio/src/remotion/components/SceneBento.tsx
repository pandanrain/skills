import React from 'react';
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CompiledScene } from '../../schema/storyboard.js';
import { FONT_SANS, PALETTE } from '../theme.js';

interface Props {
  scene: CompiledScene;
  accent: string;
}

const ACCENT_MAP: Record<string, string> = {
  cyan: '#38BDF8',
  emerald: '#34D399',
  amber: '#FBBF24',
  violet: '#A78BFA',
};

export const SceneBento: React.FC<Props> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;

  const headSpring = spring({ frame, fps, config: { damping: 18, stiffness: 125 } });
  const cards = scene.cards || [];

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: isVertical ? '96px 56px 228px' : '54px 120px 118px',
        gap: isVertical ? 30 : 38,
      }}
    >
      {/* Header */}
      <div
        style={{
          textAlign: 'center',
          opacity: headSpring,
          transform: `translateY(${(1 - headSpring) * 18}px)`,
        }}
      >
        {scene.kicker && (
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: isVertical ? 20 : 18,
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: accent,
              textTransform: 'uppercase',
              marginBottom: 12,
            }}
          >
            {scene.kicker}
          </div>
        )}
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: isVertical ? 52 : 54,
            fontWeight: 800,
            color: PALETTE.text,
            letterSpacing: '-0.02em',
          }}
        >
          {scene.headline}
        </div>
      </div>

      {/* Bento Grid (2x2 on 16:9, 1-column stack on 9:16) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isVertical ? '1fr' : 'repeat(2, minmax(0, 1fr))',
          gap: isVertical ? 20 : 28,
          width: '100%',
          maxWidth: isVertical ? 940 : 1460,
        }}
      >
        {cards.map((card, idx) => {
          const cardS = spring({
            frame: Math.max(0, frame - 8 - idx * 6),
            fps,
            config: { damping: 17, stiffness: 115 },
          });
          const c = ACCENT_MAP[card.accent || 'cyan'] || accent;

          return (
            <div
              key={idx}
              style={{
                padding: isVertical ? '26px 30px' : '34px 36px',
                borderRadius: 22,
                background:
                  'linear-gradient(155deg, rgba(18, 27, 46, 0.88) 0%, rgba(10, 15, 28, 0.92) 100%)',
                border: `1px solid ${c}38`,
                boxShadow: `0 24px 55px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08)`,
                display: 'flex',
                flexDirection: 'column',
                gap: isVertical ? 10 : 14,
                opacity: cardS,
                transform: `translateY(${(1 - cardS) * 26}px) scale(${0.96 + cardS * 0.04})`,
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignSelf: 'flex-start',
                  padding: '6px 14px',
                  borderRadius: 999,
                  backgroundColor: `${c}1f`,
                  border: `1px solid ${c}50`,
                  color: c,
                  fontFamily: FONT_SANS,
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                }}
              >
                {card.badge}
              </div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: isVertical ? 30 : 32,
                  fontWeight: 700,
                  color: PALETTE.text,
                  lineHeight: 1.25,
                }}
              >
                {card.title}
              </div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: isVertical ? 21 : 21,
                  lineHeight: 1.48,
                  color: PALETTE.textSecondary,
                }}
              >
                {card.desc}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
