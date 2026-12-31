declare module 'virtual:models' {
  /** Every exported model as base64 GLB, by asset name. Built by vite.config.ts. */
  const packed: Record<string, string>;
  export default packed;
}
