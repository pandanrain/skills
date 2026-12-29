import React from 'react';
import { AbsoluteFill, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CompiledScene } from '../../schema/storyboard.js';
import { FONT_SANS, PALETTE } from '../theme.js';
import { LivePill, PhoneFrame } from './DeviceFrame.js';
import { MotionCamera } from './MotionCamera.js';

interface Props {
  scene: CompiledScene;
  accent: string;
  accentSecondary: string;
}

/**
 * Mobile PWA / App Showcase Scene:
 * - 16:9: Left narrative + bullets + Right crisp iPhone bezel (344x744)
 * - 9:16: Top crisp header + Center giant hero iPhone bezel (450x974) above vertical caption safe zone
 */
export const ScenePhone: React.FC<Props> = ({ scene, accent, accentSecondary }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;

  const textSpring = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const phoneSpring = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 17, stiffness: 105 } });

  const startFrom = Math.floor((scene.videoStartSec || 0) * fps);
  const playbackRate = scene.resolvedPlaybackRate || scene.videoPlaybackRate || 1;
  const phoneW = isVertical ? 426 : 344;
  const phoneH = isVertical ? 922 : 744;

  const safeCamera = isVertical
    ? (scene.camera || []).map((k) => ({
        ...k,
        scale: Math.min(k.scale, 1.05),
        xPct: 0,
        yPct: 0,
        rotateYDeg: Math.max(-2, Math.min(2, k.rotateYDeg)),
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
          padding: '92px 54px 232px',
          gap: 32,
        }}
      >
        {/* Top Compact Headline */}
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: 16,
            opacity: textSpring,
            transform: `translateY(${(1 - textSpring) * -18}px)`,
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
              fontSize: 54,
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

        {/* Center Hero iPhone Bezel */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: phoneSpring,
            transform: `translateY(${(1 - phoneSpring) * 28}px) scale(${0.95 + phoneSpring * 0.05})`,
          }}
        >
          <MotionCamera keyframes={safeCamera}>
            <PhoneFrame width={phoneW} height={phoneH} glowColor={accent} theme={scene.frameTheme || 'dark'}>
              {scene.resolvedVideo && (
                <OffthreadVideo
                  src={staticFile(scene.resolvedVideo)}
                  startFrom={startFrom}
                  playbackRate={playbackRate}
                  muted
                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                />
              )}
            </PhoneFrame>
          </MotionCamera>
        </div>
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
        justifyContent: 'center',
        padding: '48px 110px 104px',
        gap: 110,
      }}
    >
      {/* Left Feature Storytelling Column */}
      <div
        style={{
          flex: '0 0 760px',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
          opacity: textSpring,
          transform: `translateX(${(1 - textSpring) * -32}px)`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          {scene.kicker && (
            <div
              style={{
                padding: '7px 16px',
                borderRadius: 999,
                backgroundColor: `${accent}18`,
                border: `1px solid ${accent}48`,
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
          {scene.badge && <LivePill label={scene.badge} color={accentSecondary} />}
        </div>

        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: 56,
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
              fontSize: 24,
              lineHeight: 1.55,
              color: PALETTE.textSecondary,
            }}
          >
            {scene.subheadline}
          </div>
        )}

        {scene.bullets && scene.bullets.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 8 }}>
            {scene.bullets.map((item, idx) => {
              const s = spring({
                frame: Math.max(0, frame - 10 - idx * 7),
                fps,
                config: { damping: 18, stiffness: 125 },
              });
              return (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 16,
                    padding: '16px 22px',
                    borderRadius: 16,
                    backgroundColor: 'rgba(15, 23, 42, 0.72)',
                    border: '1px solid rgba(255,255,255,0.1)',
                    fontFamily: FONT_SANS,
                    fontSize: 22,
                    fontWeight: 500,
                    color: '#F1F5F9',
                    opacity: s,
                    transform: `translateY(${(1 - s) * 16}px)`,
                  }}
                >
                  <span
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      backgroundColor: `${accentSecondary}22`,
                      color: accentSecondary,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 16,
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span>{item}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Right iPhone Bezel with Smooth Camera Zoom */}
      <div
        style={{
          flex: '0 0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: phoneSpring,
          transform: `translateY(${(1 - phoneSpring) * 34}px) scale(${0.94 + phoneSpring * 0.06})`,
        }}
      >
        <MotionCamera keyframes={safeCamera}>
          <PhoneFrame width={phoneW} height={phoneH} glowColor={accent} theme={scene.frameTheme || 'dark'}>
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
          </PhoneFrame>
        </MotionCamera>
      </div>
    </AbsoluteFill>
  );
};
