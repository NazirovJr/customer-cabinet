import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { AppModule } from './app.module';
import type { Env } from './config/env';

export const API_PREFIX = 'api/v1';
export const DOCS_PATH = 'api/docs';

const LOCALHOST = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// Общая настройка для listen, e2e-тестов и serverless-обёртки
export function configureApp(app: INestApplication): INestApplication {
  const webOrigin = app.get<ConfigService<Env, true>>(ConfigService).get('WEB_ORIGIN', { infer: true });
  // за прокси (Vercel, Render) иначе throttler видит один адрес на всех
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  app.setGlobalPrefix(API_PREFIX);
  // swagger-ui грузит inline-скрипты и стили, поэтому CSP ослаблен только на странице документации
  const strict = helmet();
  const docs = helmet({ contentSecurityPolicy: false });
  const isDocs = (path: string): boolean =>
    path === `/${DOCS_PATH}` || path.startsWith(`/${DOCS_PATH}/`) || path === `/${DOCS_PATH}-json`;
  app.use((req: Request, res: Response, next: NextFunction) => (isDocs(req.path) ? docs : strict)(req, res, next));
  // персональные данные по токену в ссылке: не кэшировать ни ответы, ни ошибки
  app.use(`/${API_PREFIX}/orders`, (_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Cache-Control', 'private, no-store');
    next();
  });
  app.enableCors({ origin: [webOrigin, LOCALHOST], methods: ['GET', 'HEAD'] });
  const config = new DocumentBuilder().setTitle('GECTOR API').setVersion('1').build();
  SwaggerModule.setup(DOCS_PATH, app, () => SwaggerModule.createDocument(app, config));
  return app;
}

export async function createApp(): Promise<INestApplication> {
  return configureApp(await NestFactory.create(AppModule));
}
