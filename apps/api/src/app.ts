import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app.module';
import type { Env } from './config/env';

export const API_PREFIX = 'api/v1';

const LOCALHOST = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// Общая настройка для listen, e2e-тестов и serverless-обёртки
export function configureApp(app: INestApplication): INestApplication {
  const webOrigin = app.get<ConfigService<Env, true>>(ConfigService).get('WEB_ORIGIN', { infer: true });
  // за прокси (Vercel, Render) иначе throttler видит один адрес на всех
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  app.setGlobalPrefix(API_PREFIX);
  app.use(helmet());
  app.enableCors({ origin: [webOrigin, LOCALHOST], methods: ['GET', 'HEAD'] });
  return app;
}

export async function createApp(): Promise<INestApplication> {
  return configureApp(await NestFactory.create(AppModule));
}
