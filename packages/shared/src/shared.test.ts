import { describe, expect, it } from 'vitest';
import {
  assertOrderInvariants,
  baseOrder,
  calcTotals,
  formatMoney,
  fromRawOrder,
  Order,
  plural,
  rawOrder,
} from './index';

const norm = (s: string) => s.replace(/[\u00A0\u202F]/g, ' ');

describe('calcTotals', () => {
  it('базовая заявка: 9 из 10, 131 786 ₽, не финальна', () => {
    expect(calcTotals(baseOrder.items)).toEqual({
      pricedCount: 9,
      totalCount: 10,
      pricedTotalKopecks: 13178600,
      isFinal: false,
    });
  });

  it('позиция с null-ценой не даёт вклада и не становится 0', () => {
    const item = baseOrder.items.find((i) => i.status === 'pending')!;
    expect(item.unitPriceKopecks).toBeNull();
    expect(item.lineTotalKopecks).toBeNull();
    expect(calcTotals([item]).pricedTotalKopecks).toBe(0);
    expect(calcTotals([item]).pricedCount).toBe(0);
  });

  it('unavailable не блокирует финальность', () => {
    const items = baseOrder.items.map((i) => (i.status === 'pending' ? { ...i, status: 'unavailable' as const } : i));
    expect(calcTotals(items).isFinal).toBe(true);
  });
});

describe('фикстура и адаптер', () => {
  it('quantity × unitPrice === lineTotal для оценённых строк', () => {
    for (const i of baseOrder.items.filter((x) => x.unitPriceKopecks !== null)) {
      expect(i.quantity * i.unitPriceKopecks!).toBe(i.lineTotalKopecks);
    }
  });

  it('unpaid + счёт → awaiting_payment, демо-данные детерминированы', () => {
    expect(baseOrder.paymentStatus).toBe('awaiting_payment');
    expect(baseOrder.status).toBe('offer_ready');
    expect(baseOrder.invoice?.totalKopecks).toBe(13178600);
    expect(baseOrder.manager.email).toMatch(/@example\.com$/);
    expect(fromRawOrder(rawOrder)).toEqual(baseOrder);
    expect(() => Order.parse(baseOrder)).not.toThrow();
  });

  it('unpaid без счёта → not_invoiced', () => {
    const o = fromRawOrder({ ...(rawOrder as object), invoice: null });
    expect(o.paymentStatus).toBe('not_invoiced');
  });

  it('инварианты выполняются и нарушение ловится', () => {
    expect(() => assertOrderInvariants(baseOrder, { expectedTotalKopecks: 13178600 })).not.toThrow();
    const broken = { ...baseOrder, invoice: { ...baseOrder.invoice!, totalKopecks: 1 } };
    expect(() => assertOrderInvariants(broken)).toThrow();
    const bad = { ...baseOrder, items: baseOrder.items.map((i) => (i.id === 1 ? { ...i, lineTotalKopecks: 1 } : i)) };
    expect(() => assertOrderInvariants(bad)).toThrow();
  });
});

describe('formatMoney', () => {
  it('целые рубли без копеек', () => {
    expect(norm(formatMoney(13178600))).toBe('131 786 ₽');
    expect(formatMoney(13178600)).toContain('\u00A0₽');
  });
  it('копейки показываются, если ненулевые', () => {
    expect(norm(formatMoney(203850))).toBe('2 038,50 ₽');
  });
  it('0 остаётся 0', () => {
    expect(norm(formatMoney(0))).toBe('0 ₽');
  });
});

describe('plural', () => {
  const forms = ['позиция', 'позиции', 'позиций'] as const;
  it.each([
    [1, 'позиция'],
    [2, 'позиции'],
    [5, 'позиций'],
    [11, 'позиций'],
    [21, 'позиция'],
    [24, 'позиции'],
    [0, 'позиций'],
  ])('%i → %s', (n, expected) => {
    expect(plural(n, forms)).toBe(expected);
  });
});
