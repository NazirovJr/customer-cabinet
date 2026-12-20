import { createServer } from 'node:http';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

// БД-заглушка из vitest.config: соединение отказывает, health отвечает 503 в общем формате
describe('serverless handler', () => {
  it('отвечает на health без listen и переиспользует приложение', async () => {
    const { handler } = await import('../src/serverless.js');
    const server = createServer((req, res) => void handler(req, res));
    const first = await request(server).get('/api/v1/health').expect(503);
    expect(first.body).toMatchObject({ status: 'error', db: 'down' });
    await request(server).get('/api/v1/health').expect(503);
    const miss = await request(server).get('/api/v1/nope').expect(404);
    expect(miss.body).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
  });

  it('восстанавливает путь из __path после rewrite', async () => {
    const { handler } = await import('../src/serverless.js');
    const server = createServer((req, res) => void handler(req, res));
    const res = await request(server).get('/api?__path=api/v1/health&scenario=x').expect(503);
    expect(res.body).toMatchObject({ db: 'down' });
  });
});

describe('restoreUrl', () => {
  it('переносит __path в путь и сохраняет остальные query', async () => {
    const { restoreUrl } = await import('../src/serverless.js');
    expect(restoreUrl('/api?__path=api/v1/health&scenario=x')).toBe('/api/v1/health?scenario=x');
    expect(restoreUrl('/api?__path=api/v1/orders/demo-853933/invoice')).toBe('/api/v1/orders/demo-853933/invoice');
    expect(restoreUrl('/api?__path=')).toBe('/');
  });

  it('обычные url не меняет', async () => {
    const { restoreUrl } = await import('../src/serverless.js');
    expect(restoreUrl('/api/v1/health?scenario=x')).toBe('/api/v1/health?scenario=x');
    expect(restoreUrl('/api')).toBe('/api');
  });
});

describe('ошибка инициализации', () => {
  it('отвечает 503 в едином формате и сбрасывает кеш', async () => {
    vi.resetModules();
    vi.doMock('../src/app.js', () => ({ createApp: vi.fn().mockRejectedValue(new Error('boom')) }));
    const { handler } = await import('../src/serverless.js');
    const server = createServer((req, res) => void handler(req, res));
    const res = await request(server).get('/api/v1/health').expect(503);
    expect(res.body).toEqual({ statusCode: 503, code: 'SERVICE_UNAVAILABLE', message: 'Сервис временно недоступен' });
    const { createApp } = await import('../src/app.js');
    await request(server).get('/api/v1/health').expect(503);
    expect(createApp).toHaveBeenCalledTimes(2);
    vi.doUnmock('../src/app.js');
  });
});
