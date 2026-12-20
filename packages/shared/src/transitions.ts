import type { OrderStatus, PaymentStatus } from './schemas';

export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  received: ['matching', 'cancelled'],
  matching: ['awaiting_clarification', 'offer_ready', 'cancelled'],
  awaiting_clarification: ['matching', 'cancelled'],
  offer_ready: ['offer_ready', 'fulfilment', 'cancelled'],
  fulfilment: ['completed'],
  completed: [],
  cancelled: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus, ctx: { paymentStatus: PaymentStatus }): boolean {
  if (!ORDER_TRANSITIONS[from].includes(to)) return false;
  return !(from === 'offer_ready' && to === 'fulfilment' && ctx.paymentStatus !== 'paid');
}
