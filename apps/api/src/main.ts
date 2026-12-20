import { ConfigService } from '@nestjs/config';
import { createApp } from './app';
import type { Env } from './config/env';

async function bootstrap(): Promise<void> {
  const app = await createApp();
  app.enableShutdownHooks();
  await app.listen(app.get<ConfigService<Env, true>>(ConfigService).get('PORT', { infer: true }));
}

void bootstrap();
