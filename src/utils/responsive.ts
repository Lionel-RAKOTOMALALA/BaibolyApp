import { Dimensions, PixelRatio, Platform } from 'react-native';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

const BASE_WIDTH = 375;

export function wp(pct: number): number {
  return PixelRatio.roundToNearestPixel((SCREEN_W * pct) / 100);
}

export function hp(pct: number): number {
  return PixelRatio.roundToNearestPixel((SCREEN_H * pct) / 100);
}

export function scale(size: number): number {
  return PixelRatio.roundToNearestPixel((SCREEN_W / BASE_WIDTH) * size);
}

export function fontScale(size: number): number {
  const factor = SCREEN_W / BASE_WIDTH;
  const clamped = Math.min(Math.max(factor, 0.85), 1.3);
  return PixelRatio.roundToNearestPixel(size * clamped);
}

export function chapterGridColumns(): number {
  if (SCREEN_W >= 768) return 8;
  if (SCREEN_W >= 430) return 6;
  return 5;
}

export function chapterCellSize(): number {
  const cols = chapterGridColumns();
  const padding = scale(12) * 2;
  const gaps = (cols - 1) * scale(10);
  return Math.floor((SCREEN_W - padding - gaps) / cols);
}

export const isSmallDevice = SCREEN_W < 360;
export const isTablet = SCREEN_W >= 768;
export const isIOS = Platform.OS === 'ios';
export const screenWidth = SCREEN_W;
export const screenHeight = SCREEN_H;
