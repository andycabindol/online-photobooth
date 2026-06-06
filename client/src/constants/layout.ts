/** Photobooth strip — four square crops in a vertical strip */
export const PHOTO_STRIP_COUNT = 4;
export const PHOTO_STRIP_SQUARE = 480;
export const PHOTO_STRIP_GAP = 10;
export const PHOTO_STRIP_PADDING = 20;
export const PHOTO_STRIP_CAPTION = "Andy's Grad Party & Send-off 2026";
/** Caption baked into every strip JPEG (px) */
export const PHOTO_STRIP_CAPTION_FONT_PX = 40;
/** Vertical space reserved below photos for the caption (px) */
export const PHOTO_STRIP_CAPTION_AREA = 96;
/** Brief pause after each shot before the next countdown (ms) */
export const PHOTO_STRIP_GAP_MS = 600;
/** UI animation after each shot lands on the strip preview (ms) */
export const PHOTO_STRIP_SLOT_ANIM_MS = 550;
/** Flash fade in/out (ms) */
export const PHOTO_FLASH_TRANSITION_MS = 50;
/** Wait after flash is visible before capture — lets the screen light the subject (ms) */
export const PHOTO_FLASH_LIT_DELAY_MS = 150;
/** Per-photo countdown length (seconds) */
export const PHOTO_COUNTDOWN_SEC = 4;
/** Flash stays on after capture before fade out (ms) */
export const PHOTO_FLASH_HOLD_MS = 120;

/** Auto-advance from code screen (seconds) */
export const CODE_SCREEN_AUTO_RESET_SEC = 60;

/** Shared booth control position (matches capture screen) */
export const BOOTH_OVERLAY_BOTTOM =
  'absolute inset-x-0 bottom-[18%] z-10 flex flex-col items-center px-8';

/** On camera feed (dark background) */
export const BOOTH_DWELL_CLASS =
  'w-full max-w-lg border-white/40 bg-white/90 px-6 py-8 text-xl font-medium text-neutral-900';

/** On white screens — same size/position */
export const BOOTH_DWELL_LIGHT_CLASS =
  'w-full max-w-2xl border border-neutral-300 bg-white px-6 py-7 text-2xl font-medium text-neutral-900 shadow-sm';
