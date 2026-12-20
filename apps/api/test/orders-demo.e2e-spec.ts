import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DEMO_TOKEN, createTestApp } from './helpers';

vi.stubEnv('DEMO_MODE', 'true');

describe('GET /api/v1/orders/:token (DEMO_MODE=true)', () => {
  let app: INestApplication;
  const url = `/api/v1/orders/${DEMO_TOKEN}`;

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });
  afterAll(() => app.close());

  it('scenario=paid накладывается, повторный запрос без параметра возвращает исходное', async () => {
    const paid = await request(app.getHttpServer()).get(`${url}?scenario=paid`).expect(200);
    expect(paid.body).toMatchObject({ status: 'fulfilment', paymentStatus: 'paid' });
    const plain = await request(app.getHttpServer()).get(url).expect(200);
    expect(plain.body).toMatchObject({ status: 'offer_ready', paymentStatus: 'awaiting_payment' });
  });

  it('неизвестный сценарий: 400 UNKNOWN_SCENARIO', async () => {
    const res = await request(app.getHttpServer()).get(`${url}?scenario=nope`).expect(400);
    expect(res.body).toMatchObject({ statusCode: 400, code: 'UNKNOWN_SCENARIO' });
  });

  it('повторяющийся параметр scenario: 400 UNKNOWN_SCENARIO', async () => {
    const res = await request(app.getHttpServer()).get(`${url}?scenario=a&scenario=b`).expect(400);
    expect(res.body).toMatchObject({ code: 'UNKNOWN_SCENARIO' });
  });

  it('неверный токен со сценарием: 404', async () => {
    await request(app.getHttpServer()).get('/api/v1/orders/wrong?scenario=paid').expect(404);
  });
});
