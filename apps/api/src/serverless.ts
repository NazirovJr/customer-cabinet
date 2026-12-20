import type { IncomingMessage, ServerResponse } from 'node:http';
import { Logger } from '@nestjs/common';
import { createApp } from './app';

type NodeHandler = (req: IncomingMessage, res: ServerResponse) => void;

const logger = new Logger('Serverless');
const PATH_PARAM = '__path';

// Экземпляр живёт между вызовами одного инстанса функции: холодный старт платится один раз
let ready: Promise<NodeHandler> | undefined;

async function bootstrap(): Promise<NodeHandler> {
  const app = await createApp();
  await app.init();
  return app.getHttpAdapter().getInstance() as NodeHandler;
}

// Vercel rewrite `/:path*` -> `/api?__path=:path*` теряет исходный путь; возвращаем его, сохранив остальные query
export function restoreUrl(url: string): string {
  const parsed = new URL(url, 'http://localhost');
  if (parsed.pathname !== '/api' || !parsed.searchParams.has(PATH_PARAM)) return url;
  const path = (parsed.searchParams.get(PATH_PARAM) ?? '').replace(/^\/+/, '');
  parsed.searchParams.delete(PATH_PARAM);
  const query = parsed.searchParams.toString();
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  return `/${encoded}${query ? `?${query}` : ''}`;
}

export async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  req.url = restoreUrl(req.url ?? '/');
  ready ??= bootstrap();
  let app: NodeHandler;
  try {
    app = await ready;
  } catch (error) {
    ready = undefined;
    logger.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ statusCode: 503, code: 'SERVICE_UNAVAILABLE', message: 'Сервис временно недоступен' }));
    return;
  }
  app(req, res);
}
