import { z } from 'zod';

export const OrderStatus = z.enum([
  'received',
  'matching',
  'awaiting_clarification',
  'offer_ready',
  'fulfilment',
  'completed',
  'cancelled',
]);
export type OrderStatus = z.infer<typeof OrderStatus>;

export const PaymentStatus = z.enum(['not_invoiced', 'awaiting_payment', 'paid']);
export type PaymentStatus = z.infer<typeof PaymentStatus>;

export const ItemStatus = z.enum(['matched', 'pending', 'needs_clarification', 'unavailable']);
export type ItemStatus = z.infer<typeof ItemStatus>;

export const Kopecks = z.number().int().nonnegative();
const IsoDate = z.iso.datetime();
export type Kopecks = z.infer<typeof Kopecks>;

export const Payer = z.object({
  name: z.string(),
  inn: z.string(),
  kpp: z.string(),
  address: z.string(),
  email: z.string(),
  isFictional: z.boolean(),
  note: z.string(),
});
export type Payer = z.infer<typeof Payer>;

export const Manager = z.object({
  name: z.string(),
  position: z.string(),
  phone: z.string(),
  email: z.string(),
});
export type Manager = z.infer<typeof Manager>;

export const Invoice = z.object({
  number: z.string(),
  filename: z.string(),
  totalKopecks: Kopecks,
  isTraining: z.boolean(),
  note: z.string(),
});
export type Invoice = z.infer<typeof Invoice>;

export const OrderItem = z
  .object({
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
    note: z.string().nullable(),
  })
  .superRefine((item, ctx) => {
    const { unitPriceKopecks: price, lineTotalKopecks: total } = item;
    if ((price === null) !== (total === null)) {
      ctx.addIssue({ code: 'custom', message: 'Цена и сумма строки задаются вместе или не задаются обе' });
    }
    if (item.status === 'matched') {
      if (!item.supplierName) ctx.addIssue({ code: 'custom', path: ['supplierName'], message: 'У подобранной позиции нужен supplierName' });
      if (price === null || total === null) {
        ctx.addIssue({ code: 'custom', message: 'У подобранной позиции нужны цена и сумма' });
      }
    } else if (price !== null || total !== null) {
      ctx.addIssue({ code: 'custom', message: `У позиции со статусом ${item.status} цена и сумма должны быть null` });
    }
  });
export type OrderItem = z.infer<typeof OrderItem>;

export const Clarification = z.object({
  itemId: z.number().int().nullable(),
  question: z.string(),
  askedAt: IsoDate,
});
export type Clarification = z.infer<typeof Clarification>;

export const OrderEvent = z.object({
  status: OrderStatus,
  at: IsoDate,
  note: z.string().nullable(),
});
export type OrderEvent = z.infer<typeof OrderEvent>;

export const Order = z.object({
  number: z.string(),
  status: OrderStatus,
  paymentStatus: PaymentStatus,
  currency: z.literal('RUB'),
  payer: Payer,
  manager: Manager,
  items: z.array(OrderItem),
  invoice: Invoice.nullable(),
  clarification: Clarification.nullable(),
  events: z.array(OrderEvent),
  createdAt: IsoDate,
  updatedAt: IsoDate,
});
export type Order = z.infer<typeof Order>;
