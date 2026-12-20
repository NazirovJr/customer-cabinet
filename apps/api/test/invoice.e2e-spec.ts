import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Logger, type INestApplication } from '@nestjs/common';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { DEMO_TOKEN, buildOrderRecord, createTestApp } from './helpers';

vi.stubEnv('DEMO_MODE', 'true');

const source = readFileSync(join(__dirname, '..', '..', '..', 'materials', 'invoice-demo.pdf'));
const pdf = (res: request.Response): Buffer => res.body as Buffer;
const binary = (r: request.Test): request.Test =>
  r.buffer(true).parse((res, cb) => {
    const chunks: Buffer[] = [];
    res.on('data', (c: Buffer) => chunks.push(c));
    res.on('end', () => cb(null, Buffer.concat(chunks)));
  });

describe('GET /api/v1/orders/:token/invoice', () => {
  let app: INestApplication;
  const url = `/api/v1/orders/${DEMO_TOKEN}/invoice`;
  const get = (path: string): request.Test => binary(request(app.getHttpServer()).get(path));

  beforeAll(async () => {
    ({ app } = await createTestApp());
  });
  afterAll(() => app.close());

  it('верный токен: PDF, заголовки, побайтно равен исходнику', async () => {
    const res = await get(url).expect(200);
    expect(res.headers['content-type']).toMatch(/^application\/pdf/);
    expect(res.headers['content-length']).toBe(String(source.length));
    expect(res.headers['content-disposition']).toMatch(/^attachment; filename="invoice-[\w.-]+\.pdf"; filename\*=UTF-8''%D0%A1/);
    expect(res.headers['cache-control']).toBe('private, no-store');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(pdf(res).subarray(0, 4).toString()).toBe('%PDF');
    expect(pdf(res).equals(source)).toBe(true);
  });

  it('неверный токен: 404 ORDER_NOT_FOUND', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/orders/wrong/invoice').expect(404);
    expect(res.body).toMatchObject({ statusCode: 404, code: 'ORDER_NOT_FOUND' });
  });

  it('scenario=received: 409 INVOICE_NOT_ISSUED', async () => {
    const res = await request(app.getHttpServer()).get(`${url}?scenario=received`).expect(409);
    expect(res.body).toMatchObject({ statusCode: 409, code: 'INVOICE_NOT_ISSUED' });
  });

  it('scenario=paid: 200', async () => {
    const res = await get(`${url}?scenario=paid`).expect(200);
    expect(pdf(res).equals(source)).toBe(true);
  });

  it('неизвестный сценарий: 400 UNKNOWN_SCENARIO', async () => {
    const res = await request(app.getHttpServer()).get(`${url}?scenario=nope`).expect(400);
    expect(res.body).toMatchObject({ code: 'UNKNOWN_SCENARIO' });
  });
});

describe('GET /api/v1/orders/:token/invoice, особые случаи', () => {
  const url = `/api/v1/orders/${DEMO_TOKEN}/invoice`;

  it('без счёта в БД: 409 INVOICE_NOT_ISSUED', async () => {
    const { app, findUnique } = await createTestApp();
    findUnique.mockResolvedValueOnce({ ...buildOrderRecord(), invoices: [] });
    const res = await request(app.getHttpServer()).get(url).expect(409);
    expect(res.body.code).toBe('INVOICE_NOT_ISSUED');
    await app.close();
  });

  it('файл отсутствует в хранилище: 503, ошибка залогирована, пути в ответе нет', async () => {
    const { app, findUnique } = await createTestApp();
    const record = buildOrderRecord();
    findUnique.mockResolvedValueOnce({ ...record, invoices: record.invoices.map((i) => ({ ...i, storageKey: 'missing.pdf' })) });
    const spy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const res = await request(app.getHttpServer()).get(url).expect(503);
    expect(res.body).toMatchObject({ statusCode: 503, code: 'INVOICE_UNAVAILABLE' });
    expect(JSON.stringify(res.body)).not.toContain('missing');
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('InvoiceFileNotFoundError'));
    spy.mockRestore();
    await app.close();
  });
});
