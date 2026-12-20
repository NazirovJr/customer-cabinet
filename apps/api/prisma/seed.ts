import 'dotenv/config';
import { BASE_TOTAL_KOPECKS, assertOrderInvariants, baseOrder } from '@gector/shared';
import { hashToken } from '../src/common/hash-token';
import { PrismaClient } from '../src/generated/prisma/client';
import { createAdapter } from '../src/prisma/create-adapter';

const DEMO_TOKEN = 'demo-853933';
const INVOICE_STORAGE_KEY = 'invoice-demo.pdf';

async function main(): Promise<void> {
  const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL;
  if (!url) throw new Error('DIRECT_URL или DATABASE_URL не задан');

  assertOrderInvariants(baseOrder, { expectedTotalKopecks: BASE_TOTAL_KOPECKS });

  const { payer, invoice } = baseOrder;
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

        const offerEvent = baseOrder.events.find((e) => e.status === 'offer_ready');
        await tx.order.create({
          data: {
            number: baseOrder.number,
            accessTokenHash: hashToken(DEMO_TOKEN),
            status: baseOrder.status,
            paymentStatus: baseOrder.paymentStatus,
            currency: baseOrder.currency,
            createdAt: new Date(baseOrder.createdAt),
            updatedAt: new Date(baseOrder.updatedAt),
            customer: {
              create: {
                name: payer.name,
                inn: payer.inn,
                kpp: payer.kpp,
                address: payer.address,
                email: payer.email,
              },
            },
            items: {
              create: baseOrder.items.map(({ id, ...item }) => ({ position: id, ...item })),
            },
            invoices: invoice
              ? {
                  create: {
                    number: invoice.number,
                    totalKopecks: invoice.totalKopecks,
                    storageKey: INVOICE_STORAGE_KEY,
                    filename: invoice.filename,
                    issuedAt: new Date(offerEvent?.at ?? baseOrder.updatedAt),
                  },
                }
              : undefined,
            events: {
              create: baseOrder.events.map((e) => ({
                status: e.status,
                occurredAt: new Date(e.at),
              })),
            },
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
