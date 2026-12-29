import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';

interface BackgroundCanvasProps {
  accent?: string;
  accentSecondary?: string;
  bg?: string;
}

export const BackgroundCanvas: React.FC<BackgroundCanvasProps> = ({
  accent = '#38bdf8',
  accentSecondary = '#34d399',
  bg = '#060913',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  // Subtle ambient aurora drift
  const orb1X = 20 + Math.sin(t * 0.28) * 6;
  const orb1Y = 22 + Math.cos(t * 0.22) * 5;
  const orb2X = 80 + Math.cos(t * 0.24) * 6;
  const orb2Y = 76 + Math.sin(t * 0.3) * 5;

  return (
    <AbsoluteFill style={{ backgroundColor: bg, overflow: 'hidden' }}>
      {/* Soft top-left aurora glow */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle at ${orb1X}% ${orb1Y}%, ${accent}26 0%, transparent 48%), radial-gradient(circle at ${orb2X}% ${orb2Y}%, ${accentSecondary}1f 0%, transparent 46%)`,
        }}
      />

      {/* Subtle architectural dot/grid texture */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.032) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.032) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage:
            'radial-gradient(ellipse 85% 80% at 50% 45%, black 35%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 85% 80% at 50% 45%, black 35%, transparent 100%)',
        }}
      />

      {/* Gentle vignette for cinema depth */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 100% 100% at 50% 50%, transparent 55%, rgba(2, 4, 10, 0.72) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};
