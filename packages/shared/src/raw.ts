import { z } from 'zod';
import {
  Invoice,
  ItemStatus,
  Kopecks,
  Manager,
  Order,
  OrderEvent,
  OrderItem,
  Payer,
} from './schemas';

export const RawOrder = z.object({
  number: z.string(),
  paymentStatus: z.enum(['unpaid', 'paid']),
  processedCount: z.number().int(),
  totalCount: z.number().int(),
  currency: z.literal('RUB'),
  totalKopecks: Kopecks,
  payer: Payer,
  invoice: Invoice.omit({ totalKopecks: true }).extend({ url: z.string() }).nullable(),
  items: z.array(
    z.object({
      id: z.number().int(),
      clientName: z.string(),
      supplierName: z.string().nullable(),
      supplierSku: z.string().nullable(),
      quantity: z.number().int().positive(),
      unit: z.string(),
      unitPriceKopecks: Kopecks.nullable(),
      lineTotalKopecks: Kopecks.nullable(),
      shippingEta: z.string().nullable(),
      status: ItemStatus,
    }),
  ),
  processingNote: z.string().optional(),
});
export type RawOrder = z.infer<typeof RawOrder>;

export const DEMO_MANAGER: Manager = Manager.parse({
  name: 'Анна Демина',
  position: 'Менеджер по закупкам',
  phone: '+7 (000) 000-00-00',
  email: 'manager@example.com',
});

export const DEMO_DATES = {
  createdAt: '2026-12-07T09:15:00.000Z',
  matchingAt: '2026-12-07T11:40:00.000Z',
  clarificationAt: '2026-12-08T10:20:00.000Z',
  offerReadyAt: '2026-12-09T14:05:00.000Z',
  fulfilmentAt: '2026-12-10T10:30:00.000Z',
  completedAt: '2026-12-14T16:00:00.000Z',
} as const;

export function fromRawOrder(input: unknown): Order {
  const raw = RawOrder.parse(input);
  if (raw.totalCount !== raw.items.length) {
    throw new Error(`totalCount (${raw.totalCount}) не равен числу позиций (${raw.items.length})`);
  }
  const matched = raw.items.filter((i) => i.status === 'matched').length;
  if (raw.processedCount !== matched) {
    throw new Error(`processedCount (${raw.processedCount}) не равен числу подобранных позиций (${matched})`);
  }
  const invoiced = raw.invoice !== null;
  // адрес счёта (url) не часть контракта и отбрасывается
  const invoice = raw.invoice && {
    number: raw.invoice.number,
    filename: raw.invoice.filename,
    totalKopecks: raw.totalKopecks,
    isTraining: raw.invoice.isTraining,
    note: raw.invoice.note,
  };
  const items: OrderItem[] = raw.items.map((i) => ({ ...i, note: null }));
  const events: OrderEvent[] = [
    { status: 'received', at: DEMO_DATES.createdAt, note: null },
    { status: 'matching', at: DEMO_DATES.matchingAt, note: null },
    ...(invoiced ? [{ status: 'offer_ready' as const, at: DEMO_DATES.offerReadyAt, note: null }] : []),
  ];

  return Order.parse({
    number: raw.number,
    status: invoiced ? 'offer_ready' : 'matching',
    paymentStatus: raw.paymentStatus === 'paid' ? 'paid' : invoiced ? 'awaiting_payment' : 'not_invoiced',
    currency: raw.currency,
    payer: raw.payer,
    manager: DEMO_MANAGER,
    items,
    invoice,
    clarification: null,
    events,
    createdAt: DEMO_DATES.createdAt,
    updatedAt: events[events.length - 1]?.at ?? DEMO_DATES.createdAt,
  });
}
