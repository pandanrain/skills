import React from 'react';
import { FONT_MONO, PALETTE } from '../theme.js';

interface MacWindowFrameProps {
  title?: string;
  width: number;
  height: number;
  glowColor?: string;
  theme?: 'dark' | 'light';
  children: React.ReactNode;
}

export const MacWindowFrame: React.FC<MacWindowFrameProps> = ({
  title = 'Airhelm — MacBook Pro',
  width,
  height,
  glowColor = '#38bdf8',
  theme = 'dark',
  children,
}) => {
  const isLight = theme === 'light';

  return (
    <div
      style={{
        width,
        borderRadius: 20,
        overflow: 'hidden',
        backgroundColor: isLight ? '#ffffff' : '#1a1b26',
        border: isLight ? '1px solid rgba(255,255,255,0.45)' : '1px solid rgba(255,255,255,0.14)',
        boxShadow: isLight
          ? `0 38px 100px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(15,23,42,0.12), 0 0 70px ${glowColor}24`
          : `0 36px 90px rgba(0, 0, 0, 0.68), 0 0 0 1px rgba(255,255,255,0.06), 0 0 60px ${glowColor}1c`,
      }}
    >
      {/* macOS Title Bar */}
      <div
        style={{
          height: 38,
          padding: '0 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: isLight
            ? 'linear-gradient(180deg, #f8fafc 0%, #eef2f6 100%)'
            : 'linear-gradient(180deg, #24273a 0%, #1d2030 100%)',
          borderBottom: isLight ? '1px solid #e2e8f0' : '1px solid rgba(255,255,255,0.07)',
        }}
      >
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#ff5f56', border: '0.5px solid rgba(0,0,0,0.12)' }} />
          <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#ffbd2e', border: '0.5px solid rgba(0,0,0,0.12)' }} />
          <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: '#27c93f', border: '0.5px solid rgba(0,0,0,0.12)' }} />
        </div>
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 13,
            fontWeight: 500,
            color: isLight ? '#475569' : 'rgba(203, 213, 225, 0.72)',
            letterSpacing: '0.01em',
            padding: isLight ? '3px 14px' : 0,
            borderRadius: 999,
            backgroundColor: isLight ? 'rgba(255,255,255,0.85)' : 'transparent',
            border: isLight ? '1px solid #e2e8f0' : 'none',
          }}
        >
          {title}
        </div>
        <div style={{ width: 52 }} />
      </div>

      {/* Viewport */}
      <div
        style={{
          width,
          height,
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: isLight ? '#ffffff' : '#1a1b26',
        }}
      >
        {children}
      </div>
    </div>
  );
};

interface PhoneFrameProps {
  width: number;
  height: number;
  glowColor?: string;
  theme?: 'dark' | 'light';
  children: React.ReactNode;
}

export const PhoneFrame: React.FC<PhoneFrameProps> = ({
  width,
  height,
  glowColor = '#38bdf8',
  theme = 'dark',
  children,
}) => {
  const isLight = theme === 'light';
  const bezel = 12;
  const outerRadius = 48;
  const innerRadius = 38;
  const statusBarH = 38;
  const homeChinH = 18;
  const totalInnerH = height + statusBarH + homeChinH;

  return (
    <div
      style={{
        width: width + bezel * 2,
        height: totalInnerH + bezel * 2,
        padding: bezel,
        borderRadius: outerRadius,
        background: 'linear-gradient(145deg, #333c52 0%, #111622 45%, #1f2739 100%)',
        border: '1.5px solid rgba(255,255,255,0.24)',
        boxShadow: `0 42px 100px rgba(0, 0, 0, 0.78), 0 0 85px ${glowColor}26, inset 0 1px 1px rgba(255,255,255,0.26)`,
        position: 'relative',
        boxSizing: 'border-box',
      }}
    >
      {/* Inner screen */}
      <div
        style={{
          width,
          height: totalInnerH,
          borderRadius: innerRadius,
          overflow: 'hidden',
          position: 'relative',
          backgroundColor: isLight ? '#ffffff' : '#0c1018',
          boxShadow: 'inset 0 0 0 1px rgba(15,23,42,0.08)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Native iOS Status Bar + Dynamic Island (unobstructed above app header) */}
        <div
          style={{
            height: statusBarH,
            flexShrink: 0,
            padding: '0 22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: isLight ? '#ffffff' : '#0c1018',
            position: 'relative',
            zIndex: 20,
          }}
        >
          <span
            style={{
              fontFamily: FONT_MONO,
              fontSize: 13,
              fontWeight: 700,
              color: isLight ? '#0f172a' : '#E2E8F0',
            }}
          >
            9:41
          </span>

          {/* Dynamic Island */}
          <div
            style={{
              position: 'absolute',
              top: 8,
              left: '50%',
              transform: 'translateX(-50%)',
              width: Math.round(width * 0.28),
              height: 22,
              borderRadius: 999,
              backgroundColor: '#05070d',
              boxShadow: isLight ? 'none' : '0 0 0 1px rgba(255,255,255,0.08)',
            }}
          />

          {/* Signal + 5G + Battery */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color: isLight ? '#0f172a' : '#E2E8F0',
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            <span>5G</span>
            <div
              style={{
                width: 22,
                height: 11,
                borderRadius: 3,
                border: isLight ? '1.5px solid rgba(15,23,42,0.75)' : '1.5px solid rgba(226,232,240,0.8)',
                padding: 1.5,
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <div style={{ width: '84%', height: '100%', borderRadius: 1, backgroundColor: '#10b981' }} />
            </div>
          </div>
        </div>

        {/* App Viewport (100% pixel-clean, never covered by status bar or home indicator!) */}
        <div style={{ width, height, position: 'relative', overflow: 'hidden', flexShrink: 0 }}>
          {children}
        </div>

        {/* Dedicated bottom Home Indicator chin (never overlaps composer pill!) */}
        <div
          style={{
            height: homeChinH,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isLight ? '#ffffff' : '#0c1018',
          }}
        >
          <div
            style={{
              width: Math.round(width * 0.34),
              height: 4,
              borderRadius: 999,
              backgroundColor: isLight ? 'rgba(15,23,42,0.28)' : 'rgba(255,255,255,0.35)',
            }}
          />
        </div>
      </div>
    </div>
  );
};

export const LivePill: React.FC<{ label: string; color?: string }> = ({
  label,
  color = PALETTE.emerald,
}) => (
  <div
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 10,
      padding: '8px 16px',
      borderRadius: 999,
      backgroundColor: 'rgba(15, 23, 42, 0.85)',
      border: `1px solid ${color}44`,
      boxShadow: `0 8px 24px rgba(0,0,0,0.35), 0 0 24px ${color}18`,
      fontSize: 16,
      fontWeight: 600,
      color: PALETTE.text,
      letterSpacing: '0.02em',
    }}
  >
    <span
      style={{
        width: 9,
        height: 9,
        borderRadius: '50%',
        backgroundColor: color,
        boxShadow: `0 0 10px ${color}`,
      }}
    />
    <span>{label}</span>
  </div>
);
