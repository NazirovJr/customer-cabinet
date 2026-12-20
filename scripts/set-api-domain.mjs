// Подставляет домен API в rewrite apps/web/vercel.json: vercel.json не поддерживает переменные окружения.
// Использование: npm run set-api-domain -- https://gector-api.vercel.app
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../apps/web/vercel.json', import.meta.url);
const arg = process.argv[2];
if (!arg || !/^https:\/\/[^/\s]+$/.test(arg.replace(/\/+$/, ''))) {
  console.error('Укажите origin API: npm run set-api-domain -- https://<домен-api>');
  process.exit(1);
}
const origin = arg.replace(/\/+$/, '');
const config = JSON.parse(readFileSync(file, 'utf8'));
const rule = config.rewrites.find((r) => r.source === '/api/:path*');
if (!rule) throw new Error('В apps/web/vercel.json нет rewrite /api/:path*');
rule.destination = `${origin}/api/:path*`;
writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);
console.log(`rewrite /api/:path* -> ${rule.destination}`);
