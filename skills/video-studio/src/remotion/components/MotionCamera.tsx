import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import type { ResolvedCameraKeyframe } from '../../schema/storyboard.js';
import { easeInOutCubic } from '../theme.js';

interface MotionCameraProps {
  keyframes?: ResolvedCameraKeyframe[];
  children: React.ReactNode;
  style?: React.CSSProperties;
}

/**
 * Screen-Studio-style smooth camera rig:
 * Interpolates between resolved CameraKeyframes (zoom, pan, subtle 3D tilt)
 * with cubic easing so focus glides smoothly onto UI controls or terminal lines.
 */
export const MotionCamera: React.FC<MotionCameraProps> = ({
  keyframes,
  children,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sec = frame / fps;

  let scale = 1;
  let xPct = 0;
  let yPct = 0;
  let rotateY = 0;

  if (keyframes && keyframes.length > 0) {
    const sorted = [...keyframes].sort((a, b) => (a.atSec ?? 0) - (b.atSec ?? 0));
    let prev = {
      scale: 1,
      xPct: 0,
      yPct: 0,
      rotateYDeg: 0,
    };

    for (const kf of sorted) {
      const atSec = kf.atSec ?? 0;
      const dur = Math.max(0.05, kf.durationSec ?? 0.65);
      const target = {
        scale: kf.scale,
        xPct: kf.xPct ?? 0,
        yPct: kf.yPct ?? 0,
        rotateYDeg: kf.rotateYDeg ?? 0,
      };

      if (sec < atSec) {
        break;
      } else if (sec < atSec + dur) {
        const p = easeInOutCubic((sec - atSec) / dur);
        scale = prev.scale + (target.scale - prev.scale) * p;
        xPct = prev.xPct + (target.xPct - prev.xPct) * p;
        yPct = prev.yPct + (target.yPct - prev.yPct) * p;
        rotateY = prev.rotateYDeg + (target.rotateYDeg - prev.rotateYDeg) * p;
        prev = { scale, xPct, yPct, rotateYDeg: rotateY };
        break;
      } else {
        scale = target.scale;
        xPct = target.xPct;
        yPct = target.yPct;
        rotateY = target.rotateYDeg;
        prev = target;
      }
    }
  }

  return (
    <div
      style={{
        perspective: 1400,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style,
      }}
    >
      <div
        style={{
          transform: `translate3d(${xPct}%, ${yPct}%, 0) scale(${scale}) rotateY(${rotateY}deg)`,
          transformOrigin: 'center center',
          willChange: 'transform',
        }}
      >
        {children}
      </div>
    </div>
  );
};
