import { createServer } from 'node:http';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { handler } from '../src/serverless';

// БД-заглушка из vitest.config: соединение отказывает, health отвечает 503 в общем формате
describe('serverless handler', () => {
  const server = createServer((req, res) => void handler(req, res));

  it('отвечает на health без listen и переиспользует приложение', async () => {
    const first = await request(server).get('/api/v1/health').expect(503);
    expect(first.body).toMatchObject({ status: 'error', db: 'down' });
    await request(server).get('/api/v1/health').expect(503);
  });

  it('ошибка маршрута в едином формате', async () => {
    const res = await request(server).get('/api/v1/nope').expect(404);
    expect(res.body).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
  });
});
