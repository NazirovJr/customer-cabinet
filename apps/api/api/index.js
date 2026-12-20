// Точка входа Vercel: собранный nest build код, без компиляции TS на стороне Vercel
/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS-функция Vercel */
module.exports = require('../dist/serverless').handler;
