import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CaptionCue } from '../../schema/storyboard.js';
import { FONT_SANS, PALETTE } from '../theme.js';

interface CaptionBarProps {
  captions: CaptionCue[];
  accent?: string;
  accentSecondary?: string;
  highlightWords?: string[];
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedText(
  text: string,
  highlightWords: string[],
  accent: string
): React.ReactNode {
  const cleaned = Array.from(
    new Set(highlightWords.map((w) => w.trim()).filter((w) => w.length >= 2))
  ).sort((a, b) => b.length - a.length);

  if (cleaned.length === 0) return text;

  const pattern = new RegExp(`(${cleaned.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  if (parts.length <= 1) return text;

  const lowerSet = new Set(cleaned.map((w) => w.toLowerCase()));
  return parts.map((part, i) => {
    if (!part) return null;
    if (lowerSet.has(part.toLowerCase())) {
      return (
        <span
          key={i}
          style={{
            color: accent,
            fontWeight: 800,
            textShadow: `0 0 18px ${accent}50`,
          }}
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

/**
 * Dynamic social-video caption overlay synchronized to TTS timestamps.
 * Supports keyword accent highlighting and responsive 16:9 / 9:16 safe zones.
 */
export const CaptionBar: React.FC<CaptionBarProps> = ({
  captions,
  accent = PALETTE.cyan,
  highlightWords = [],
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;
  const sec = frame / fps;

  const active = captions.find((c) => sec >= c.startSec - 0.04 && sec <= c.endSec + 0.14);
  if (!active) return null;

  const cueStartFrame = Math.max(0, Math.floor(active.startSec * fps));
  const enter = spring({
    frame: Math.max(0, frame - cueStartFrame),
    fps,
    config: { damping: 20, stiffness: 220, mass: 0.6 },
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: isVertical ? 96 : 30,
        display: 'flex',
        justifyContent: 'center',
        pointerEvents: 'none',
        zIndex: 50,
      }}
    >
      <div
        style={{
          maxWidth: isVertical ? '90%' : '80%',
          padding: isVertical ? '15px 26px' : '11px 28px',
          borderRadius: isVertical ? 20 : 16,
          backgroundColor: 'rgba(6, 10, 20, 0.86)',
          border: `1px solid ${accent}42`,
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.56)',
          backdropFilter: 'blur(12px)',
          transform: `translateY(${(1 - enter) * 10}px) scale(${0.96 + enter * 0.04})`,
          opacity: Math.min(1, enter * 1.4),
        }}
      >
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: isVertical ? 34 : 30,
            fontWeight: 600,
            lineHeight: 1.38,
            color: '#F8FAFC',
            textAlign: 'center',
            letterSpacing: '0.015em',
            textShadow: '0 2px 8px rgba(0,0,0,0.45)',
          }}
        >
          {renderHighlightedText(active.text, highlightWords, accent)}
        </div>
      </div>
    </div>
  );
};
