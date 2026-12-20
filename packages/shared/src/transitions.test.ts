import { describe, expect, it } from 'vitest';
import { canTransition, ORDER_TRANSITIONS, OrderStatus } from './index';

const unpaid = { paymentStatus: 'awaiting_payment' } as const;
const paid = { paymentStatus: 'paid' } as const;

describe('canTransition', () => {
  it('допустимые переходы', () => {
    expect(canTransition('received', 'matching', unpaid)).toBe(true);
    expect(canTransition('matching', 'awaiting_clarification', unpaid)).toBe(true);
    expect(canTransition('awaiting_clarification', 'matching', unpaid)).toBe(true);
    expect(canTransition('offer_ready', 'offer_ready', unpaid)).toBe(true);
    expect(canTransition('offer_ready', 'fulfilment', paid)).toBe(true);
    expect(canTransition('fulfilment', 'completed', paid)).toBe(true);
    expect(canTransition('offer_ready', 'cancelled', unpaid)).toBe(true);
  });

  it('недопустимые переходы', () => {
    expect(canTransition('received', 'fulfilment', paid)).toBe(false);
    expect(canTransition('offer_ready', 'fulfilment', unpaid)).toBe(false);
    expect(canTransition('offer_ready', 'fulfilment', { paymentStatus: 'not_invoiced' })).toBe(false);
    expect(canTransition('completed', 'cancelled', paid)).toBe(false);
    expect(canTransition('fulfilment', 'cancelled', paid)).toBe(false);
    expect(canTransition('cancelled', 'matching', unpaid)).toBe(false);
  });

  it('таблица покрывает все статусы', () => {
    expect(Object.keys(ORDER_TRANSITIONS).sort()).toEqual([...OrderStatus.options].sort());
  });
});
