import { describe, expect, it } from 'vitest';
import {
  assertOrderInvariants,
  BASE_TOTAL_KOPECKS,
  baseOrder,
  calcTotals,
  formatMoney,
  fromRawOrder,
  Order,
  OrderItem,
  plural,
} from './index';
import { rawOrder } from './fixture';

const norm = (s: string) => s.replace(/[\u00A0\u202F]/g, ' ');

describe('calcTotals', () => {
  it('базовая заявка: 9 из 10, 131 786 ₽, не финальна', () => {
    expect(calcTotals(baseOrder.items)).toEqual({
      pricedCount: 9,
      totalCount: 10,
      pricedTotalKopecks: BASE_TOTAL_KOPECKS,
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
    expect(baseOrder.invoice?.totalKopecks).toBe(BASE_TOTAL_KOPECKS);
    expect(baseOrder.manager.email).toMatch(/@example\.com$/);
    expect(fromRawOrder(rawOrder)).toEqual(baseOrder);
    expect(() => Order.parse(baseOrder)).not.toThrow();
  });

  it('unpaid без счёта → not_invoiced', () => {
    const o = fromRawOrder({ ...(rawOrder as object), invoice: null });
    expect(o.paymentStatus).toBe('not_invoiced');
  });

  it('инварианты выполняются и нарушение ловится', () => {
    expect(() => assertOrderInvariants(baseOrder, { expectedTotalKopecks: BASE_TOTAL_KOPECKS })).not.toThrow();
    const broken = { ...baseOrder, invoice: { ...baseOrder.invoice!, totalKopecks: 1 } };
    expect(() => assertOrderInvariants(broken)).toThrow();
    const bad = { ...baseOrder, items: baseOrder.items.map((i) => (i.id === 1 ? { ...i, lineTotalKopecks: 1 } : i)) };
    expect(() => assertOrderInvariants(bad)).toThrow();
  });
});

describe('адаптер: расхождения и url', () => {
  it('не протаскивает url счёта в контракт', () => {
    expect(baseOrder.invoice).not.toHaveProperty('url');
  });
  it('ловит расхождение totalCount и processedCount', () => {
    expect(() => fromRawOrder({ ...(rawOrder as object), totalCount: 11 })).toThrow(/totalCount/);
    expect(() => fromRawOrder({ ...(rawOrder as object), processedCount: 8 })).toThrow(/processedCount/);
  });
});

describe('assertOrderInvariants: края', () => {
  const withItem = (patch: Record<string, unknown>) => ({
    ...baseOrder,
    items: baseOrder.items.map((i) => (i.id === 1 ? { ...i, ...patch } : i)),
  });
  it('цена без суммы', () => {
    expect(() => assertOrderInvariants(withItem({ lineTotalKopecks: null }))).toThrow(/вместе/);
  });
  it('сумма без цены', () => {
    expect(() => assertOrderInvariants(withItem({ unitPriceKopecks: null }))).toThrow(/вместе/);
  });
  it('несовпадение quantity × price', () => {
    expect(() => assertOrderInvariants(withItem({ quantity: 9 }))).toThrow(/quantity/);
  });
});

describe('схемы: негативные случаи', () => {
  const matched = baseOrder.items[0]!;
  const pending = baseOrder.items[9]!;
  it.each([
    ['отрицательная цена', { ...matched, unitPriceKopecks: -1, lineTotalKopecks: -8 }],
    ['нецелая цена', { ...matched, unitPriceKopecks: 10.5, lineTotalKopecks: 84 }],
    ['нулевое количество', { ...matched, quantity: 0 }],
    ['нецелое количество', { ...matched, quantity: 1.5 }],
    ['matched без цены', { ...matched, unitPriceKopecks: null, lineTotalKopecks: null }],
    ['matched без supplierName', { ...matched, supplierName: null }],
    ['одна из двух null', { ...matched, lineTotalKopecks: null }],
    ['pending с ценой', { ...pending, unitPriceKopecks: 100, lineTotalKopecks: 100 }],
    ['unavailable с ценой', { ...matched, status: 'unavailable' }],
  ])('%s отклоняется', (_name, item) => {
    expect(OrderItem.safeParse(item).success).toBe(false);
  });
  it('валидные позиции проходят', () => {
    expect(OrderItem.safeParse(matched).success).toBe(true);
    expect(OrderItem.safeParse(pending).success).toBe(true);
  });
  it('невалидная дата отклоняется', () => {
    expect(Order.safeParse({ ...baseOrder, createdAt: '10.03.2025' }).success).toBe(false);
  });
});

describe('formatMoney', () => {
  it.each([
    [0, '0 ₽'],
    [1, '0,01 ₽'],
    [99, '0,99 ₽'],
    [100, '1 ₽'],
    [100000, '1 000 ₽'],
    [123456789, '1 234 567,89 ₽'],
    [BASE_TOTAL_KOPECKS, '131 786 ₽'],
    [203850, '2 038,50 ₽'],
  ])('%i → %s', (kopecks, expected) => {
    const out = formatMoney(kopecks);
    expect(norm(out)).toBe(expected);
    expect(out).not.toContain(' ');
    expect(out.endsWith('\u00A0₽')).toBe(true);
  });
});

describe('plural', () => {
  const forms = ['позиция', 'позиции', 'позиций'] as const;
  it.each([
    [0, 'позиций'],
    [1, 'позиция'],
    [2, 'позиции'],
    [5, 'позиций'],
    [11, 'позиций'],
    [12, 'позиций'],
    [21, 'позиция'],
    [111, 'позиций'],
  ])('%i → %s', (n, expected) => {
    expect(plural(n, forms)).toBe(expected);
  });
});
