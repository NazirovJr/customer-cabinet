import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// swc эмитит decorator metadata, без которого не работает DI Nest
export default defineConfig({
  test: {
    globals: false,
    include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'],
    // env валидируется при импорте AppModule, раньше beforeAll
    env: { DATABASE_URL: 'postgresql://test:test@localhost:5432/test' },
  },
  plugins: [swc.vite({ module: { type: 'es6' } })],
});
