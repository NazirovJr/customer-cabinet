// Точка входа Vercel: код, собранный nest build и esbuild, без компиляции TS на стороне Vercel
/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS-функция Vercel */
module.exports = require('../dist/serverless.bundle').handler;
