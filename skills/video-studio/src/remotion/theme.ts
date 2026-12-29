export const FONT_SANS =
  "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'PingFang SC', 'Hiragino Sans GB', 'Inter', 'Helvetica Neue', sans-serif";

export const FONT_MONO =
  "'SF Mono', 'JetBrains Mono', ui-monospace, 'Menlo', 'Monaco', monospace";

export const PALETTE = {
  bg: '#060913',
  surface: 'rgba(15, 23, 42, 0.78)',
  surfaceStrong: 'rgba(13, 19, 34, 0.92)',
  border: 'rgba(255, 255, 255, 0.11)',
  borderStrong: 'rgba(255, 255, 255, 0.18)',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  cyan: '#38BDF8',
  emerald: '#34D399',
  amber: '#FBBF24',
  violet: '#A78BFA',
};

export function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}
