import type { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { BASE_TOTAL_KOPECKS, Order, calcTotals } from '@gector/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DEMO_TOKEN, buildOrderRecord, createTestApp } from './helpers';

vi.stubEnv('DEMO_MODE', 'false');

describe('GET /api/v1/orders/:token (DEMO_MODE=false)', () => {
  let app: INestApplication;
  let findUnique: Awaited<ReturnType<typeof createTestApp>>['findUnique'];
  const url = `/api/v1/orders/${DEMO_TOKEN}`;

  beforeAll(async () => {
    ({ app, findUnique } = await createTestApp());
  });
  afterAll(() => app.close());

  it('конфиг действительно с DEMO_MODE=false', () => {
    expect(app.get(ConfigService).get('DEMO_MODE')).toBe(false);
  });

  it('верный токен: 200, схема Order, итог 13 178 600 и 9 из 10', async () => {
    const res = await request(app.getHttpServer()).get(url).expect(200);
    const order = Order.parse(res.body);
    const totals = calcTotals(order.items);
    expect(totals.pricedTotalKopecks).toBe(BASE_TOTAL_KOPECKS);
    expect(totals.pricedTotalKopecks).toBe(13_178_600);
    expect(`${totals.pricedCount} из ${totals.totalCount}`).toBe('9 из 10');
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  it('неверный токен: 404 ORDER_NOT_FOUND', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/orders/wrong').expect(404);
    expect(res.body).toMatchObject({ statusCode: 404, code: 'ORDER_NOT_FOUND' });
    expect(typeof res.body.message).toBe('string');
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  it.each([
    ['длинный', 'a'.repeat(129), false],
    ['очень длинный', 'x'.repeat(5000), false],
    ['спецсимволы', "'; DROP TABLE \"Order\"; --", true],
    ['юникод и пробелы', encodeURIComponent('токен с пробелом'), true],
  ])('мусорный токен (%s): 404 ORDER_NOT_FOUND', async (_name, token, queried) => {
    findUnique.mockClear();
    const res = await request(app.getHttpServer()).get(`/api/v1/orders/${token}`).expect(404);
    expect(res.body).toMatchObject({ statusCode: 404, code: 'ORDER_NOT_FOUND' });
    expect(findUnique).toHaveBeenCalledTimes(queried ? 1 : 0);
  });

  it('несколько счетов: берётся первый из отсортированных (последний выставленный)', async () => {
    const record = buildOrderRecord();
    const [first] = record.invoices;
    if (!first) throw new Error('нет счёта в записи');
    findUnique.mockResolvedValueOnce({
      ...record,
      invoices: [{ ...first, id: 'new', number: 'NEW-1' }, { ...first, id: 'old', number: 'OLD-1' }],
    });
    const res = await request(app.getHttpServer()).get(url).expect(200);
    expect(res.body.invoice.number).toBe('NEW-1');
  });

  it('неожиданная ошибка БД: 500 INTERNAL без деталей', async () => {
    findUnique.mockRejectedValueOnce(new Error('secret internal detail'));
    const res = await request(app.getHttpServer()).get(url).expect(500);
    expect(res.body).toEqual({ statusCode: 500, code: 'INTERNAL', message: expect.any(String) });
    expect(JSON.stringify(res.body)).not.toContain('secret');
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  it.each([
    ['P1001', Object.assign(new Error("Can't reach database server"), { code: 'P1001' })],
    ['ECONNREFUSED в cause', new Error('failed', { cause: Object.assign(new Error('connect'), { code: 'ECONNREFUSED' }) })],
    ['таймаут пула pg', new Error('timeout exceeded when trying to connect')],
  ])('БД недоступна (%s): 503 SERVICE_UNAVAILABLE', async (_name, error) => {
    findUnique.mockRejectedValueOnce(error);
    const res = await request(app.getHttpServer()).get(url).expect(503);
    expect(res.body).toEqual({ statusCode: 503, code: 'SERVICE_UNAVAILABLE', message: expect.any(String) });
  });

  it('параметр scenario игнорируется', async () => {
    const res = await request(app.getHttpServer()).get(`${url}?scenario=paid`).expect(200);
    expect(res.body).toMatchObject({ status: 'offer_ready', paymentStatus: 'awaiting_payment' });
    await request(app.getHttpServer()).get(`${url}?scenario=nope`).expect(200);
  });

  it('неизвестный маршрут: 404 NOT_FOUND в едином формате', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/nothing').expect(404);
    expect(res.body).toMatchObject({ statusCode: 404, code: 'NOT_FOUND' });
  });

  it('Swagger доступен на /api/docs без CSP', async () => {
    const res = await request(app.getHttpServer()).get('/api/docs').expect(200);
    expect(res.headers['content-security-policy']).toBeUndefined();
    await request(app.getHttpServer()).get('/api/docs-json').expect(200);
  });
});
