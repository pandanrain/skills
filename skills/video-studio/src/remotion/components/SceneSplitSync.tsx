import React from 'react';
import { AbsoluteFill, OffthreadVideo, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import type { CompiledScene } from '../../schema/storyboard.js';
import { FONT_SANS, PALETTE } from '../theme.js';
import { MacWindowFrame, PhoneFrame } from './DeviceFrame.js';
import { MotionCamera } from './MotionCamera.js';

interface Props {
  scene: CompiledScene;
  accent: string;
  accentSecondary: string;
}

/**
 * Dual-screen synchronized showcase:
 * - 16:9: Left PC Workstation + Glowing Bridge + Right Mobile Companion
 * - 9:16: Top PC Workstation + Sync Pill + Bottom Mobile Companion
 */
export const SceneSplitSync: React.FC<Props> = ({ scene, accent, accentSecondary }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;

  const headerSpring = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const stageSpring = spring({ frame: Math.max(0, frame - 5), fps, config: { damping: 17, stiffness: 110 } });

  const leftStart = Math.floor((scene.leftVideoStartSec || 0) * fps);
  const rightStart = Math.floor((scene.rightVideoStartSec || 0) * fps);
  const pulse = 0.65 + 0.35 * Math.sin((frame / fps) * 4.2);

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: isVertical ? 'center' : 'flex-start',
        padding: isVertical ? '88px 44px 228px' : '48px 72px 104px',
        gap: isVertical ? 24 : 0,
      }}
    >
      {/* Top Headline Row */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 10,
          marginBottom: isVertical ? 8 : 34,
          opacity: headerSpring,
          transform: `translateY(${(1 - headerSpring) * -18}px)`,
        }}
      >
        {scene.kicker && (
          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: isVertical ? 18 : 16,
              fontWeight: 700,
              letterSpacing: '0.1em',
              color: accent,
              textTransform: 'uppercase',
            }}
          >
            {scene.kicker}
          </div>
        )}
        <div
          style={{
            fontFamily: FONT_SANS,
            fontSize: isVertical ? 48 : 44,
            fontWeight: 800,
            color: PALETTE.text,
            letterSpacing: '-0.02em',
          }}
        >
          {scene.headline}
        </div>
      </div>

      {/* Main Dual Stage */}
      <MotionCamera
        keyframes={scene.camera}
        style={{
          flex: isVertical ? 'none' : 1,
          width: '100%',
          opacity: stageSpring,
          transform: `scale(${0.96 + stageSpring * 0.04})`,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: isVertical ? 'column' : 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: isVertical ? 22 : 36,
          }}
        >
          {/* PC Terminal */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <MacWindowFrame
              title={scene.leftLabel || 'Workstation · airhelm daemon'}
              width={isVertical ? 940 : 960}
              height={isVertical ? 540 : 556}
              glowColor={accent}
              theme={scene.frameTheme || 'dark'}
            >
              {scene.resolvedLeftVideo && (
                <OffthreadVideo
                  src={staticFile(scene.resolvedLeftVideo)}
                  startFrom={leftStart}
                  muted
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              )}
            </MacWindowFrame>
            {!isVertical && (
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 18,
                  fontWeight: 600,
                  color: PALETTE.textMuted,
                }}
              >
                {scene.leftLabel || '电脑本地执行 · 代码不离机'}
              </div>
            )}
          </div>

          {/* Center Glowing Bridge */}
          <div
            style={{
              display: 'flex',
              flexDirection: isVertical ? 'row' : 'column',
              alignItems: 'center',
              gap: 12,
              width: isVertical ? 420 : 170,
            }}
          >
            <div
              style={{
                flex: isVertical ? 1 : undefined,
                width: isVertical ? undefined : '100%',
                height: 3,
                borderRadius: 999,
                background: `linear-gradient(90deg, ${accent} 0%, ${accentSecondary} 100%)`,
                opacity: pulse,
                boxShadow: `0 0 18px ${accent}`,
              }}
            />
            <div
              style={{
                padding: '8px 16px',
                borderRadius: 999,
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                border: `1px solid ${accentSecondary}55`,
                color: accentSecondary,
                fontFamily: FONT_SANS,
                fontSize: isVertical ? 16 : 14,
                fontWeight: 700,
                textAlign: 'center',
                whiteSpace: 'nowrap',
              }}
            >
              {scene.bridgeLabel || 'HTTPS 实时同步'}
            </div>
            <div
              style={{
                flex: isVertical ? 1 : undefined,
                width: isVertical ? undefined : '100%',
                height: 3,
                borderRadius: 999,
                background: `linear-gradient(90deg, ${accentSecondary} 0%, ${accent} 100%)`,
                opacity: pulse,
                boxShadow: `0 0 18px ${accentSecondary}`,
              }}
            />
          </div>

          {/* Mobile Companion */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <PhoneFrame
              width={isVertical ? 286 : 332}
              height={isVertical ? 618 : 718}
              glowColor={accentSecondary}
              theme={scene.frameTheme || 'dark'}
            >
              {scene.resolvedRightVideo && (
                <OffthreadVideo
                  src={staticFile(scene.resolvedRightVideo)}
                  startFrom={rightStart}
                  muted
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              )}
            </PhoneFrame>
            {!isVertical && (
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 18,
                  fontWeight: 600,
                  color: PALETTE.textMuted,
                }}
              >
                {scene.rightLabel || '手机端实时审批与看 Diff'}
              </div>
            )}
          </div>
        </div>
      </MotionCamera>
    </AbsoluteFill>
  );
};
