import 'dotenv/config';
import { BASE_TOTAL_KOPECKS, assertOrderInvariants, baseOrder } from '@gector/shared';
import { PrismaClient } from '../src/generated/prisma/client';
import { createAdapter } from '../src/prisma/create-adapter';
import { DEMO_TOKEN, buildSeedData } from './seed-data';

async function main(): Promise<void> {
  const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!url) throw new Error('DIRECT_URL или DATABASE_URL не задан');

  assertOrderInvariants(baseOrder, { expectedTotalKopecks: BASE_TOTAL_KOPECKS });

  const data = buildSeedData();
  const prisma = new PrismaClient({ adapter: createAdapter(url) });
  try {
    await prisma.$transaction(
      async (tx) => {
        // повторный сид пересоздаёт заявку целиком; позиции, счета и события уходят каскадом
        const existing = await tx.order.findUnique({ where: { number: baseOrder.number } });
        if (existing) {
          await tx.order.delete({ where: { id: existing.id } });
          await tx.customer.deleteMany({
            where: { id: existing.customerId, orders: { none: {} } },
          });
        }

        await tx.order.create({
          data: {
            ...data.order,
            customer: { create: data.customer },
            items: { create: data.items },
            invoices: data.invoice ? { create: data.invoice } : undefined,
            events: { create: data.events },
          },
        });
      },
      { maxWait: 10_000, timeout: 15_000 },
    );
    console.log(
      `Сид: заявка ${baseOrder.number}, позиций ${baseOrder.items.length}, токен ${DEMO_TOKEN}`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
