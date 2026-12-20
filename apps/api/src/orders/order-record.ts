import type { Request } from 'express';
import type { Prisma } from '../generated/prisma/client';

export const ORDER_INCLUDE = {
  customer: true,
  items: { orderBy: { position: 'asc' } },
  invoices: { orderBy: [{ issuedAt: 'desc' }, { id: 'desc' }] },
  events: { orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }] },
} satisfies Prisma.OrderInclude;

export type OrderRecord = Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>;

export type OrderRequest = Request & { order: OrderRecord };
