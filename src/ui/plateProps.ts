/**
 * Intrinsic size shared by every illustration plate (1376x768 webp).
 * Declared on <img> so the browser reserves space before decode and
 * avoids layout shift.
 */
export const PLATE_IMG_PROPS = {
  width: 1376,
  height: 768,
  decoding: 'async',
} as const
