/** Where a thumb on the joystick is pushing. */
export interface Push {
  strafe: number;
  forward: number;
  run: boolean;
}
export const REST: Push = { strafe: 0, forward: 0, run: false };
/** How far the thumb travels to walk at full speed; past it, he runs. */
export const RADIUS = 52;
const DEAD = 0.18;
const RUN = 1.3;

/** dx, dy: pixels from where the thumb came down, right and down positive. */
export function stickPush(dx: number, dy: number): Push {
  const far = Math.hypot(dx, dy) / RADIUS;
  if (far < DEAD) return REST;
  // Starts from nothing at the edge of the dead zone, so there is no lurch.
  const k = Math.min(1, (far - DEAD) / (1 - DEAD)) / (far * RADIUS);
  return { strafe: dx * k, forward: -dy * k, run: far > RUN };
}
