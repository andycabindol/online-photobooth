import { describe, expect, it } from 'vitest';
import { hasHand, indexTipToCursor } from './handCursor';

describe('indexTipToCursor', () => {
  it('mirrors x for natural cursor movement', () => {
    const a = indexTipToCursor({ x: 0.2, y: 0.5 });
    expect(a?.x).toBeCloseTo(0.8);
    expect(a?.y).toBe(0.5);
    const b = indexTipToCursor({ x: 0.8, y: 0.3 });
    expect(b?.x).toBeCloseTo(0.2);
    expect(b?.y).toBe(0.3);
  });

  it('returns null without a tip', () => {
    expect(indexTipToCursor(undefined)).toBeNull();
  });
});

describe('hasHand', () => {
  it('is true when landmarks exist', () => {
    expect(hasHand(1)).toBe(true);
    expect(hasHand(0)).toBe(false);
  });
});
