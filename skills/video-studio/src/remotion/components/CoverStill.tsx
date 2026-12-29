import React from 'react';
import { AbsoluteFill, Img, staticFile, useVideoConfig } from 'remotion';
import type { CompiledTimeline } from '../../schema/storyboard.js';
import { FONT_MONO, FONT_SANS, PALETTE } from '../theme.js';
import { BackgroundCanvas } from './BackgroundCanvas.js';
import { MacWindowFrame, PhoneFrame } from './DeviceFrame.js';

/**
 * High-contrast thumbnail cover exported via `remotion still CoverStill`
 * Supports both 16:9 (YouTube / Bilibili / GitHub README) and 9:16 (Douyin / Xiaohongshu / Shorts).
 */
export const CoverStill: React.FC<CompiledTimeline> = (timeline) => {
  const { width, height } = useVideoConfig();
  const isVertical = height > width;
  const { theme, cover } = timeline;
  const accent = theme.accent;
  const accentSecondary = theme.accentSecondary;

  const lines = (cover.headline || timeline.title).split('\n');
  const badges = (cover.badges || []).slice(0, 4);
  const hasPreview = Boolean(cover.previewImage);
  const previewKind = cover.previewKind || 'desktop';
  const frameTheme = cover.frameTheme || 'light';

  const outroScene = timeline.scenes.find((s) => s.type === 'outro');
  const ctaUrl = cover.ctaUrl || outroScene?.ctaUrl;

  const renderPreview = () => {
    if (!cover.previewImage) return null;
    if (previewKind === 'phone') {
      const pw = isVertical ? 410 : 340;
      const ph = Math.round((pw / 390) * 844);
      return (
        <PhoneFrame width={pw} height={ph} glowColor={accent} theme={frameTheme}>
          <Img
            src={staticFile(cover.previewImage)}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </PhoneFrame>
      );
    }

    const mw = isVertical ? 952 : 950;
    const mh = Math.round((mw / 16) * 10);
    return (
      <MacWindowFrame
        title={cover.windowTitle || timeline.title}
        width={mw}
        height={mh}
        glowColor={accent}
        theme={frameTheme}
      >
        <Img
          src={staticFile(cover.previewImage)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </MacWindowFrame>
    );
  };

  if (isVertical) {
    return (
      <AbsoluteFill style={{ backgroundColor: theme.bg }}>
        <BackgroundCanvas accent={accent} accentSecondary={accentSecondary} bg={theme.bg} />
        <AbsoluteFill
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: hasPreview ? 'space-between' : 'center',
            padding: '104px 56px 92px',
            gap: 44,
          }}
        >
          {/* Top Poster Headline */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 24,
              width: '100%',
            }}
          >
            {cover.kicker && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 24px',
                  borderRadius: 999,
                  backgroundColor: `${accent}1e`,
                  border: `1.5px solid ${accent}66`,
                  color: accent,
                  fontFamily: FONT_SANS,
                  fontSize: 22,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                }}
              >
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    backgroundColor: accentSecondary,
                    boxShadow: `0 0 12px ${accentSecondary}`,
                  }}
                />
                {cover.kicker}
              </div>
            )}

            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: 78,
                fontWeight: 900,
                lineHeight: 1.15,
                letterSpacing: '-0.025em',
                color: PALETTE.text,
                textShadow: '0 8px 30px rgba(0,0,0,0.55)',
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

            {cover.subheadline && (
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 28,
                  lineHeight: 1.48,
                  color: PALETTE.textSecondary,
                  maxWidth: 920,
                }}
              >
                {cover.subheadline}
              </div>
            )}

            {badges.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                  gap: 12,
                  marginTop: 6,
                }}
              >
                {badges.map((b, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: '10px 20px',
                      borderRadius: 12,
                      backgroundColor: 'rgba(15, 23, 42, 0.85)',
                      border: `1px solid ${idx % 2 === 0 ? accent : accentSecondary}48`,
                      color: '#F1F5F9',
                      fontFamily: FONT_SANS,
                      fontSize: 21,
                      fontWeight: 600,
                    }}
                  >
                    {b}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Real Product Preview */}
          {hasPreview && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {renderPreview()}
            </div>
          )}

          {/* Footer Brand Strip */}
          {ctaUrl && (
            <div
              style={{
                padding: '12px 26px',
                borderRadius: 999,
                backgroundColor: 'rgba(15, 23, 42, 0.86)',
                border: '1px solid rgba(255,255,255,0.14)',
                fontFamily: FONT_MONO,
                fontSize: 22,
                color: accent,
                letterSpacing: '0.02em',
              }}
            >
              {ctaUrl}
            </div>
          )}
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  // 16:9 Horizontal Cover (YouTube / Bilibili / GitHub README)
  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg }}>
      <BackgroundCanvas accent={accent} accentSecondary={accentSecondary} bg={theme.bg} />
      <AbsoluteFill
        style={{
          display: 'flex',
          flexDirection: hasPreview ? 'row' : 'column',
          alignItems: 'center',
          justifyContent: hasPreview ? 'space-between' : 'center',
          padding: hasPreview ? '64px 76px' : '80px 140px',
          gap: hasPreview ? 56 : 32,
        }}
      >
        <div
          style={{
            flex: hasPreview ? '0 0 740px' : 'none',
            display: 'flex',
            flexDirection: 'column',
            alignItems: hasPreview ? 'flex-start' : 'center',
            textAlign: hasPreview ? 'left' : 'center',
            gap: 24,
          }}
        >
          {cover.kicker && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 22px',
                borderRadius: 999,
                backgroundColor: `${accent}1e`,
                border: `1.5px solid ${accent}66`,
                color: accent,
                fontFamily: FONT_SANS,
                fontSize: 19,
                fontWeight: 700,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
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
              {cover.kicker}
            </div>
          )}

          <div
            style={{
              fontFamily: FONT_SANS,
              fontSize: hasPreview ? 68 : 88,
              fontWeight: 900,
              lineHeight: 1.15,
              letterSpacing: '-0.025em',
              color: PALETTE.text,
              textShadow: '0 8px 30px rgba(0,0,0,0.55)',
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
                        marginTop: 6,
                      }
                    : undefined
                }
              >
                {line}
              </div>
            ))}
          </div>

          {cover.subheadline && (
            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: hasPreview ? 25 : 30,
                lineHeight: 1.5,
                color: PALETTE.textSecondary,
                maxWidth: hasPreview ? 720 : 1080,
              }}
            >
              {cover.subheadline}
            </div>
          )}

          {badges.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: hasPreview ? 'flex-start' : 'center',
                gap: 12,
                marginTop: 6,
              }}
            >
              {badges.map((b, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '10px 18px',
                    borderRadius: 12,
                    backgroundColor: 'rgba(15, 23, 42, 0.86)',
                    border: `1px solid ${idx % 2 === 0 ? accent : accentSecondary}48`,
                    color: '#F1F5F9',
                    fontFamily: FONT_SANS,
                    fontSize: 19,
                    fontWeight: 600,
                  }}
                >
                  {b}
                </div>
              ))}
            </div>
          )}

          {ctaUrl && (
            <div
              style={{
                marginTop: 8,
                fontFamily: FONT_MONO,
                fontSize: 20,
                color: accent,
                letterSpacing: '0.02em',
              }}
            >
              {ctaUrl}
            </div>
          )}
        </div>

        {hasPreview && (
          <div
            style={{
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              perspective: 1400,
            }}
          >
            <div style={{ transform: 'rotateY(-4deg)' }}>{renderPreview()}</div>
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
