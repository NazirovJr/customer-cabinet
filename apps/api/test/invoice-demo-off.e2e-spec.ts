import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DEMO_TOKEN, createTestApp } from './helpers';

vi.stubEnv('DEMO_MODE', 'false');

describe('GET /api/v1/orders/:token/invoice (DEMO_MODE=false)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });
  afterAll(() => app.close());

  it('?scenario=received игнорируется: 200 PDF', async () => {
    const res = await request(app.getHttpServer()).get(`/api/v1/orders/${DEMO_TOKEN}/invoice?scenario=received`).expect(200);
    expect(res.headers['content-type']).toMatch(/^application\/pdf/);
  });
});
