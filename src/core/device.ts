/** A phone or tablet: fingers, and no mouse to hover with. A laptop with a touch screen is not one. */
export function isHandheld(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(hover: none) and (pointer: coarse)').matches;
}
