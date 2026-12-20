import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// swc эмитит decorator metadata, без которого не работает DI Nest
export default defineConfig({
  test: { globals: false, include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'] },
  plugins: [swc.vite({ module: { type: 'es6' } })],
});
