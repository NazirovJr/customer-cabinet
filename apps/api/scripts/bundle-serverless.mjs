// Vercel не загружает ESM-пакеты NestJS 12 через require(), поэтому функция собирается в один CommonJS-файл
import { build } from 'esbuild';

await build({
  entryPoints: ['dist/serverless.js'],
  outfile: 'dist/serverless.bundle.js',
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node22',
  logLevel: 'error',
  // необязательные зависимости Nest, pg и swagger: в проекте не используются
  external: [
    'class-transformer',
    'class-validator',
    '@fastify/static',
    '@nestjs/microservices',
    '@nestjs/microservices/*',
    '@nestjs/websockets',
    '@nestjs/websockets/*',
    '@nestjs/platform-fastify',
    'pg-native',
  ],
  // ESM-пакеты читают import.meta.url, в CommonJS его нет
  define: { 'import.meta.url': '__importMetaUrl' },
  banner: { js: "const __importMetaUrl = require('url').pathToFileURL(__filename).href;" },
});
