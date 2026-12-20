import { vi } from 'vitest';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { hashToken } from '../src/common/hash-token';
import type { OrderRecord } from '../src/orders/order-record';
import { DEMO_TOKEN, buildSeedData } from '../prisma/seed-data';

export { DEMO_TOKEN };

// Запись в форме Prisma, как её вернул бы findUnique с ORDER_INCLUDE
export function buildOrderRecord(): OrderRecord {
  const data = buildSeedData();
  const base = { id: 'order-1', orderId: 'order-1' };
  return {
    ...data.order,
    id: 'order-1',
    customerId: 'customer-1',
    customer: { id: 'customer-1', ...data.customer },
    items: data.items.map((item) => ({ ...base, id: `item-${item.position}`, ...item })),
    invoices: data.invoice ? [{ ...base, id: 'invoice-1', ...data.invoice }] : [],
    events: data.events.map((e, i) => ({ ...base, id: `event-${i}`, ...e })),
  };
}

// AppModule импортируется динамически: env валидируется при импорте, и тест успевает выставить DEMO_MODE
export async function createTestApp(): Promise<{ app: INestApplication; findUnique: ReturnType<typeof vi.fn> }> {
  const { AppModule } = await import('../src/app.module.js');
  const { configureApp } = await import('../src/app.js');
  const { PrismaService } = await import('../src/prisma/prisma.service.js');
  const record = buildOrderRecord();
  const findUnique = vi.fn(async ({ where }: { where: { accessTokenHash: string } }) =>
    where.accessTokenHash === hashToken(DEMO_TOKEN) ? structuredClone(record) : null,
  );
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue({ order: { findUnique }, $queryRaw: vi.fn(), $disconnect: vi.fn() })
    .compile();
  const app = configureApp(moduleRef.createNestApplication());
  await app.init();
  return { app, findUnique };
}
