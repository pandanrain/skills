import React from 'react';
import { AbsoluteFill, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CompiledScene } from '../../schema/storyboard.js';
import { FONT_MONO, FONT_SANS, PALETTE } from '../theme.js';
import { MacWindowFrame } from './DeviceFrame.js';
import { MotionCamera } from './MotionCamera.js';

interface Props {
  scene: CompiledScene;
  accent: string;
}

export const SceneTerminal: React.FC<Props> = ({ scene, accent }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;

  const leftSpring = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const termSpring = spring({ frame: Math.max(0, frame - 5), fps, config: { damping: 17, stiffness: 110 } });

  const startFrom = Math.floor((scene.videoStartSec || 0) * fps);
  const playbackRate = scene.resolvedPlaybackRate || scene.videoPlaybackRate || 1;
  const termW = isVertical ? 976 : 1100;
  const termH = isVertical ? 550 : 620;

  if (isVertical) {
    return (
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '92px 44px 228px',
          gap: 30,
        }}
      >
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 16,
            opacity: leftSpring,
            transform: `translateY(${(1 - leftSpring) * -20}px)`,
          }}
        >
          {scene.kicker && (
            <div
              style={{
                padding: '8px 18px',
                borderRadius: 999,
                backgroundColor: `${accent}18`,
                border: `1px solid ${accent}45`,
                color: accent,
                fontFamily: FONT_SANS,
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: '0.06em',
              }}
            >
              {scene.kicker}
            </div>
          )}

          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 52,
              fontWeight: 800,
              lineHeight: 1.18,
              color: PALETTE.text,
              letterSpacing: '-0.02em',
              whiteSpace: 'pre-line',
            }}
          >
            {scene.headline}
          </div>

          {scene.command && (
            <div
              style={{
                padding: '13px 24px',
                borderRadius: 14,
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                border: `1px solid ${accent}40`,
                fontFamily: FONT_MONO,
                fontSize: 22,
                color: '#E2E8F0',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <span style={{ color: accent, fontWeight: 700 }}>$</span>
              <span>{scene.command}</span>
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: termSpring,
            transform: `translateY(${(1 - termSpring) * 24}px) scale(${0.96 + termSpring * 0.04})`,
          }}
        >
          <MotionCamera keyframes={scene.camera}>
            <MacWindowFrame
              title={scene.badge || 'airhelm — MacBook-Pro.local'}
              width={termW}
              height={termH}
              glowColor={accent}
            >
              {scene.resolvedVideo && (
                <OffthreadVideo
                  src={staticFile(scene.resolvedVideo)}
                  startFrom={startFrom}
                  playbackRate={playbackRate}
                  muted
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              )}
            </MacWindowFrame>
          </MotionCamera>
        </div>

        {scene.bullets && scene.bullets.length > 0 && (
          <div style={{ width: '100%', maxWidth: 960, display: 'flex', flexDirection: 'column', gap: 11 }}>
            {scene.bullets.slice(0, 3).map((b, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  padding: '14px 20px',
                  borderRadius: 14,
                  backgroundColor: 'rgba(15, 23, 42, 0.72)',
                  border: '1px solid rgba(255,255,255,0.09)',
                  fontFamily: FONT_SANS,
                  fontSize: 21,
                  color: '#E2E8F0',
                }}
              >
                <span style={{ color: accent, fontWeight: 700, fontSize: 18 }}>✓</span>
                <span>{b}</span>
              </div>
            ))}
          </div>
        )}
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '64px 86px 118px',
        gap: 56,
      }}
    >
      {/* Left Narrative Column */}
      <div
        style={{
          flex: '0 0 560px',
          display: 'flex',
          flexDirection: 'column',
          gap: 22,
          opacity: leftSpring,
          transform: `translateX(${(1 - leftSpring) * -32}px)`,
        }}
      >
        {scene.kicker && (
          <div
            style={{
              display: 'inline-flex',
              alignSelf: 'flex-start',
              padding: '7px 16px',
              borderRadius: 999,
              backgroundColor: `${accent}18`,
              border: `1px solid ${accent}45`,
              color: accent,
              fontFamily: FONT_SANS,
              fontSize: 17,
              fontWeight: 600,
              letterSpacing: '0.06em',
            }}
          >
            {scene.kicker}
          </div>
        )}

        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 52,
            fontWeight: 800,
            lineHeight: 1.2,
            color: PALETTE.text,
            letterSpacing: '-0.02em',
            whiteSpace: 'pre-line',
          }}
        >
          {scene.headline}
        </div>

        {scene.subheadline && (
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: 23,
              lineHeight: 1.55,
              color: PALETTE.textSecondary,
            }}
          >
            {scene.subheadline}
          </div>
        )}

        {scene.command && (
          <div
            style={{
              marginTop: 6,
              padding: '14px 20px',
              borderRadius: 14,
              backgroundColor: 'rgba(15, 23, 42, 0.9)',
              border: `1px solid ${accent}40`,
              fontFamily: FONT_MONO,
              fontSize: 20,
              color: '#E2E8F0',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span style={{ color: accent, fontWeight: 700 }}>$</span>
            <span>{scene.command}</span>
          </div>
        )}

        {scene.bullets && scene.bullets.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6 }}>
            {scene.bullets.map((b, idx) => {
              const itemS = spring({
                frame: Math.max(0, frame - 10 - idx * 6),
                fps,
                config: { damping: 18, stiffness: 130 },
              });
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 14,
                    padding: '12px 18px',
                    borderRadius: 14,
                    backgroundColor: 'rgba(15, 23, 42, 0.65)',
                    border: '1px solid rgba(255,255,255,0.09)',
                    fontFamily: FONT_SANS,
                    fontSize: 20,
                    color: '#E2E8F0',
                    opacity: itemS,
                    transform: `translateY(${(1 - itemS) * 14}px)`,
                  }}
                >
                  <span style={{ color: accent, fontWeight: 700, fontSize: 18 }}>✓</span>
                  <span>{b}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right macOS Terminal Window */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: termSpring,
          transform: `translateY(${(1 - termSpring) * 28}px) scale(${0.95 + termSpring * 0.05})`,
        }}
      >
        <MotionCamera keyframes={scene.camera}>
          <MacWindowFrame
            title={scene.badge || 'airhelm — MacBook-Pro.local'}
            width={termW}
            height={termH}
            glowColor={accent}
          >
            {scene.resolvedVideo && (
              <OffthreadVideo
                src={staticFile(scene.resolvedVideo)}
                startFrom={startFrom}
                playbackRate={playbackRate}
                muted
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                }}
              />
            )}
          </MacWindowFrame>
        </MotionCamera>
      </div>
    </AbsoluteFill>
  );
};
