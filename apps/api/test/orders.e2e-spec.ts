import type { INestApplication } from '@nestjs/common';
import { BASE_TOTAL_KOPECKS, Order, calcTotals } from '@gector/shared';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DEMO_TOKEN, createTestApp } from './helpers';

vi.stubEnv('DEMO_MODE', 'false');

describe('GET /api/v1/orders/:token (DEMO_MODE=false)', () => {
  let app: INestApplication;
  const url = `/api/v1/orders/${DEMO_TOKEN}`;

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });
  afterAll(() => app.close());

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
