import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, defaultSettings, sanitizeSettings } from '../src/core/Settings';
import { RADIUS, REST, stickPush } from '../src/ui/stick';

describe('the joystick', () => {
  it('ignores a resting thumb', () => {
    expect(stickPush(0, 0)).toBe(REST);
    expect(stickPush(5, -5)).toBe(REST);
  });
  it('walks up the screen as forward and right as right, faster the further it goes', () => {
    const slow = stickPush(0, -RADIUS * 0.5);
    const full = stickPush(0, -RADIUS);
    expect(slow.forward).toBeGreaterThan(0.2);
    expect(slow.forward).toBeLessThan(0.6);
    expect(full.forward).toBeCloseTo(1);
    expect(stickPush(RADIUS, 0).strafe).toBeCloseTo(1);
    expect(stickPush(0, RADIUS).forward).toBeCloseTo(-1);
  });
  it('runs only when pushed past the edge, and never pushes harder than full', () => {
    expect(stickPush(0, -RADIUS * 1.1).run).toBe(false);
    const far = stickPush(200, -200);
    expect(far.run).toBe(true);
    expect(Math.hypot(far.strafe, far.forward)).toBeCloseTo(1);
  });
});

describe('phone settings', () => {
  it('start with light graphics and leave computers as they were', () => {
    expect(defaultSettings(true).quality).toBe('low');
    expect(defaultSettings(false)).toEqual(DEFAULT_SETTINGS);
  });
  it('give way to what the player chose', () => {
    expect(sanitizeSettings({ quality: 'high' }, defaultSettings(true)).quality).toBe('high');
    expect(sanitizeSettings({ fov: 80 }, defaultSettings(true)).quality).toBe('low');
  });
});
