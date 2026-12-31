import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/**
 * In a build, every model travels inside one script. One download instead of a hundred,
 * and the game runs anywhere that serves plain web pages, whatever it thinks of .glb files.
 */
function packedModels(): Plugin {
  const id = '\0models';
  return {
    name: 'packed-models',
    resolveId: (source) => (source === 'virtual:models' ? id : null),
    load(source) {
      if (source !== id) return null;
      const manifest = JSON.parse(readFileSync('blender/assets.json', 'utf8')) as Record<string, { category: string }>;
      const packed = Object.entries(manifest).map(([name, { category }]) => [name, readFileSync(`public/models/${category}/${name}.glb`).toString('base64')]);
      return `export default ${JSON.stringify(Object.fromEntries(packed))};`;
    },
  };
}

export default defineConfig(({ command }) => ({
  base: './',
  plugins: [packedModels()],
  publicDir: command === 'build' ? false : 'public',
  server: { port: 5183, strictPort: true },
  // Rapier embeds its WASM and the models are packed, so these chunks are large by design.
  build: { target: 'es2022', chunkSizeWarningLimit: 10000, rollupOptions: { output: { chunkFileNames: 'assets/models-[hash].js' } } },
}));
