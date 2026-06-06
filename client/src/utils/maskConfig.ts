/**
 * Mask tuning — edit these, then take a new photo to see changes.
 *
 * edgeMode:
 *   'soft'  — smooth edge (recommended; fewer halos than hard crisp)
 *   'crisp' — hard silhouette after morph + optional light feather
 */
export const MASK_CONFIG = {
  edgeMode: 'soft' as 'crisp' | 'soft',

  /** crisp: 0–1, pixels above this become fully opaque person */
  crispThreshold: 0.5,

  /** soft: smoothstep range — narrower = sharper edge */
  softEdgeLow: 0.38,
  softEdgeHigh: 0.58,

  /** Expand mask outward (fills gaps; pairs with erode to drop background halos) */
  dilateRadius: 2,

  /** Shrink mask inward after dilate (removes fringe without losing much subject) */
  erodeRadius: 1,

  /** Edge blur in CSS px after morph (soft always; crisp if featherInCrispMode) */
  featherBlurPx: 2,

  /** Apply a light feather even in crisp mode (anti-aliases scaled edges) */
  featherInCrispMode: true,

  /** Scale morph/blur with output width (1280-wide ≈ 2× vs 640 reference) */
  scaleWithResolution: true,
} as const;
