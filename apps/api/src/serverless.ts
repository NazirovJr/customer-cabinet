import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApp } from './app';

type NodeHandler = (req: IncomingMessage, res: ServerResponse) => void;

// Экземпляр живёт между вызовами одного инстанса функции: холодный старт платится один раз
let ready: Promise<NodeHandler> | undefined;

async function bootstrap(): Promise<NodeHandler> {
  const app = await createApp();
  await app.init();
  return app.getHttpAdapter().getInstance() as NodeHandler;
}

export async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  ready ??= bootstrap().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  (await ready)(req, res);
}
