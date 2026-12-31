import { describe, expect, it } from 'vitest';
import { leafTouches } from '../src/interaction/Door';

describe('door leaf against the player', () => {
  // Hinge at the origin, leaf along +x when closed.
  it('touches someone standing in the doorway', () => {
    expect(leafTouches(0, 0, 0, 0.9, 0.05, 0.45, 0.1, 0.25)).toBe(true);
    expect(leafTouches(0, 0, 0, 0.9, 0.05, 0.45, 0.6, 0.25)).toBe(false);
  });
  it('follows the leaf as it turns (positive yaw swings toward -z)', () => {
    expect(leafTouches(0, 0, Math.PI / 2, 0.9, 0.05, 0, -0.5, 0.25)).toBe(true);
    expect(leafTouches(0, 0, Math.PI / 2, 0.9, 0.05, 0, 0.5, 0.25)).toBe(false);
  });
});
