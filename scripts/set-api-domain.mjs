// Подставляет домен API в rewrite apps/web/vercel.json: vercel.json не поддерживает переменные окружения.
// Использование: npm run set-api-domain -- https://customer-cabinet-api.vercel.app
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../apps/web/vercel.json', import.meta.url);

function fail(message) {
  console.error(`${message}\nИспользование: npm run set-api-domain -- https://<домен-api>`);
  process.exit(1);
}

let url;
try {
  url = new URL(process.argv[2] ?? '');
} catch {
  fail('Аргумент не является URL.');
}
if (url.protocol !== 'https:') fail('Нужен https.');
if (url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
  fail('Нужен только origin: без пути, query, hash и логина.');
}

// точечная замена значения: остальной файл не переформатируется
const text = readFileSync(file, 'utf8');
const pattern = /("source":\s*"\/api\/:path\*",\s*"destination":\s*")[^"]*(")/;
if (!pattern.test(text)) fail('В apps/web/vercel.json нет rewrite /api/:path*.');
writeFileSync(file, text.replace(pattern, `$1${url.origin}/api/:path*$2`));
console.log(`rewrite /api/:path* -> ${url.origin}/api/:path*`);
