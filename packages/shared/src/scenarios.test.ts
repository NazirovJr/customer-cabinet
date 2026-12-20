import { describe, expect, it } from 'vitest';
import {
  applyScenario,
  assertOrderInvariants,
  BASE_TOTAL_KOPECKS,
  baseOrder,
  calcTotals,
  DEFAULT_SCENARIO,
  DEMO_DATES,
  isScenarioId,
  Order,
  ORDER_STATUS_LABELS,
  ScenarioId,
  SCENARIOS,
  totalsNote,
} from './index';

const ids = ScenarioId.options;
const norm = (s: string) => s.replace(/[\u00A0\u202F]/g, ' ');

describe('applyScenario', () => {
  it.each(ids)('%s проходит Order и инварианты, даты возрастают', (id) => {
    const o = applyScenario(baseOrder, id);
    expect(() => Order.parse(o)).not.toThrow();
    expect(() => assertOrderInvariants(o)).not.toThrow();
    const times = o.events.map((e) => Date.parse(e.at));
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(o.updatedAt).toBe(o.events.at(-1)!.at);
    expect(o.events.at(-1)!.status).toBe(o.status);
  });

  it('все демо-даты — декабрь 2026, рабочие часы, по возрастанию', () => {
    const v = Object.values(DEMO_DATES);
    for (const d of v) {
      expect(d.startsWith('2026-12-')).toBe(true);
      const h = new Date(d).getUTCHours();
      expect(h >= 8 && h < 18).toBe(true);
    }
    expect([...v].sort()).toEqual(v);
  });

  it('offer-partial совпадает с baseOrder по позициям и итогу', () => {
    const o = applyScenario(baseOrder, 'offer-partial');
    expect(o.items).toEqual(baseOrder.items);
    expect(o).toEqual(baseOrder);
    expect(calcTotals(o.items)).toEqual(calcTotals(baseOrder.items));
  });

  it('received: нет цен и счёта', () => {
    const o = applyScenario(baseOrder, 'received');
    expect(o.invoice).toBeNull();
    expect(o.items.every((i) => i.unitPriceKopecks === null && i.status === 'pending')).toBe(true);
    expect(o.paymentStatus).toBe('not_invoiced');
  });

  it('matching: подобраны 4, итог предварительный', () => {
    const o = applyScenario(baseOrder, 'matching');
    expect(calcTotals(o.items)).toMatchObject({ pricedCount: 4, isFinal: false });
    expect(o.invoice).toBeNull();
  });

  it('clarification: позиция 10 с вопросом менеджера', () => {
    const o = applyScenario(baseOrder, 'clarification');
    expect(o.clarification?.itemId).toBe(10);
    expect(o.items.find((i) => i.id === 10)?.status).toBe('needs_clarification');
    expect(calcTotals(o.items).pricedCount).toBe(9);
    expect(o.invoice).toBeNull();
  });

  it.each(['paid', 'completed'] as const)('%s: итог 13 178 600, позиция 10 unavailable, isFinal', (id) => {
    const o = applyScenario(baseOrder, id);
    expect(calcTotals(o.items)).toMatchObject({ pricedTotalKopecks: BASE_TOTAL_KOPECKS, isFinal: true });
    const ten = o.items.find((i) => i.id === 10)!;
    expect(ten.status).toBe('unavailable');
    expect(ten.note).toContain('исключена');
    expect(o.paymentStatus).toBe('paid');
    expect(o.invoice?.totalKopecks).toBe(BASE_TOTAL_KOPECKS);
  });

  it('completed: подобранные позиции «Отгружено»', () => {
    const o = applyScenario(baseOrder, 'completed');
    expect(o.items.filter((i) => i.status === 'matched').every((i) => i.shippingEta === 'Отгружено')).toBe(true);
  });

  it('не мутирует аргумент и не делится ссылками', () => {
    const snapshot = JSON.parse(JSON.stringify(baseOrder));
    for (const id of ids) {
      const o = applyScenario(baseOrder, id);
      expect(baseOrder).toEqual(snapshot);
      expect(o.payer).not.toBe(baseOrder.payer);
    }
  });
});

describe('SCENARIOS', () => {
  it('шесть сценариев, по умолчанию offer-partial, guard', () => {
    expect(SCENARIOS.map((s) => s.id)).toEqual([...ids]);
    expect(ids).toHaveLength(6);
    expect(DEFAULT_SCENARIO).toBe('offer-partial');
    expect(isScenarioId('paid')).toBe(true);
    expect(isScenarioId('nope')).toBe(false);
    expect(isScenarioId(1)).toBe(false);
  });
});

describe('SCENARIOS: подписи', () => {
  it('у каждого есть описание, title совпадает с названием статуса', () => {
    for (const s of SCENARIOS) {
      expect(s.description.length).toBeGreaterThan(10);
      const status = applyScenario(baseOrder, s.id).status;
      expect(s.title.startsWith(ORDER_STATUS_LABELS[status].title)).toBe(true);
    }
  });
});

describe('totalsNote', () => {
  it('текст из спеки при частичном предложении', () => {
    expect(norm(totalsNote(baseOrder)!)).toBe(
      'Одна позиция ещё подбирается. Когда найдём предложение, сумма заявки увеличится. Счёт DEMO-853933 на 131 786 ₽ остаётся действительным — на добавленную позицию выставим отдельный счёт.',
    );
  });
  it('без счёта — предварительная сумма, при финальном итоге null', () => {
    expect(totalsNote(applyScenario(baseOrder, 'received'))).toBe('Цены появятся после подбора.');
    expect(totalsNote(applyScenario(baseOrder, 'matching'))).toBe('Сумма предварительная: подбор ещё идёт.');
    expect(totalsNote(applyScenario(baseOrder, 'clarification'))).toBe('Сумма предварительная: подбор продолжится после вашего ответа.');
    expect(totalsNote(applyScenario(baseOrder, 'paid'))).toBeNull();
  });
});
