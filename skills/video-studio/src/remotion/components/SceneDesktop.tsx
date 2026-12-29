import React from 'react';
import { AbsoluteFill, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CompiledScene } from '../../schema/storyboard.js';
import { FONT_SANS, PALETTE } from '../theme.js';
import { LivePill, MacWindowFrame } from './DeviceFrame.js';
import { MotionCamera } from './MotionCamera.js';

interface Props {
  scene: CompiledScene;
  accent: string;
  accentSecondary: string;
}

/**
 * Desktop App Showcase Scene:
 * - 16:9: Left editorial narrative + Right 16:10 MacWindowFrame (1120x700)
 * - 9:16: Vertical poster layout -> Top headline + Centered MacWindowFrame (976x610) + Compact bullets
 */
export const SceneDesktop: React.FC<Props> = ({ scene, accent, accentSecondary }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;

  const leftSpring = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const winSpring = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 17, stiffness: 108 } });

  const startFrom = Math.floor((scene.videoStartSec || 0) * fps);
  const playbackRate = scene.resolvedPlaybackRate || scene.videoPlaybackRate || 1;
  const winW = isVertical ? 976 : 1120;
  const winH = isVertical ? 610 : 700;

  const safeCamera = isVertical
    ? (scene.camera || []).map((k) => ({
        ...k,
        scale: Math.min(k.scale, 1.03),
        xPct: 0,
        yPct: 0,
      }))
    : scene.camera;

  if (isVertical) {
    return (
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '92px 44px 228px',
          gap: 32,
        }}
      >
        {/* Top Narrative Header */}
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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            {scene.kicker && (
              <div
                style={{
                  padding: '8px 18px',
                  borderRadius: 999,
                  backgroundColor: `${accent}18`,
                  border: `1px solid ${accent}48`,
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
            {scene.badge && <LivePill label={scene.badge} color={accentSecondary} />}
          </div>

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

          {scene.subheadline && (
            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: 23,
                lineHeight: 1.48,
                color: PALETTE.textSecondary,
                maxWidth: 920,
              }}
            >
              {scene.subheadline}
            </div>
          )}
        </div>

        {/* Center macOS Window */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: winSpring,
            transform: `translateY(${(1 - winSpring) * 24}px) scale(${0.96 + winSpring * 0.04})`,
          }}
        >
          <MotionCamera keyframes={safeCamera}>
            <MacWindowFrame
              title={scene.leftLabel || 'Airhelm Desktop · MacBook Pro'}
              width={winW}
              height={winH}
              glowColor={accent}
              theme={scene.frameTheme || 'light'}
            >
              {scene.resolvedVideo && (
                <OffthreadVideo
                  src={staticFile(scene.resolvedVideo)}
                  startFrom={startFrom}
                  playbackRate={playbackRate}
                  muted
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              )}
            </MacWindowFrame>
          </MotionCamera>
        </div>

        {/* Compact Bottom Feature Bullets */}
        {scene.bullets && scene.bullets.length > 0 && (
          <div style={{ width: '100%', maxWidth: 960, display: 'flex', flexDirection: 'column', gap: 11 }}>
            {scene.bullets.slice(0, 3).map((b, idx) => {
              const itemS = spring({
                frame: Math.max(0, frame - 10 - idx * 5),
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
                    padding: '14px 20px',
                    borderRadius: 14,
                    backgroundColor: 'rgba(15, 23, 42, 0.76)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    fontFamily: FONT_SANS,
                    fontSize: 21,
                    fontWeight: 500,
                    color: '#F1F5F9',
                    opacity: itemS,
                    transform: `translateY(${(1 - itemS) * 12}px)`,
                  }}
                >
                  <span style={{ color: accentSecondary, fontWeight: 800, fontSize: 19 }}>✓</span>
                  <span>{b}</span>
                </div>
              );
            })}
          </div>
        )}
      </AbsoluteFill>
    );
  }

  // 16:9 Horizontal Layout
  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '48px 72px 104px',
        gap: 48,
      }}
    >
      {/* Left Narrative Column */}
      <div
        style={{
          flex: '0 0 560px',
          display: 'flex',
          flexDirection: 'column',
          gap: 20,
          opacity: leftSpring,
          transform: `translateX(${(1 - leftSpring) * -32}px)`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {scene.kicker && (
            <div
              style={{
                padding: '7px 16px',
                borderRadius: 999,
                backgroundColor: `${accent}18`,
                border: `1px solid ${accent}48`,
                color: accent,
                fontFamily: FONT_SANS,
                fontSize: 16,
                fontWeight: 700,
                letterSpacing: '0.06em',
              }}
            >
              {scene.kicker}
            </div>
          )}
          {scene.badge && <LivePill label={scene.badge} color={accentSecondary} />}
        </div>

        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 50,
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
              fontSize: 22,
              lineHeight: 1.55,
              color: PALETTE.textSecondary,
            }}
          >
            {scene.subheadline}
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
                    padding: '13px 18px',
                    borderRadius: 14,
                    backgroundColor: 'rgba(15, 23, 42, 0.72)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    fontFamily: FONT_SANS,
                    fontSize: 20,
                    fontWeight: 500,
                    color: '#F1F5F9',
                    opacity: itemS,
                    transform: `translateY(${(1 - itemS) * 14}px)`,
                  }}
                >
                  <span style={{ color: accentSecondary, fontWeight: 800, fontSize: 18 }}>✓</span>
                  <span>{b}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right macOS Desktop App Window */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: winSpring,
          transform: `translateY(${(1 - winSpring) * 26}px) scale(${0.95 + winSpring * 0.05})`,
        }}
      >
        <MotionCamera keyframes={safeCamera}>
          <MacWindowFrame
            title={scene.leftLabel || 'Airhelm Desktop · MacBook Pro'}
            width={winW}
            height={winH}
            glowColor={accent}
            theme={scene.frameTheme || 'light'}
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
                  objectFit: 'contain',
                }}
              />
            )}
          </MacWindowFrame>
        </MotionCamera>
      </div>
    </AbsoluteFill>
  );
};
