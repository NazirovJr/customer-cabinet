import { describe, expect, it } from 'vitest';
import { unresolvedPhrase, applyScenario, baseOrder, deriveNextAction, ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, ITEM_STATUS_LABELS, ScenarioId, type Order } from './index';

const norm = (s: string) => s.replace(/[\u00A0\u202F]/g, ' ');
const kind = (id: ScenarioId) => deriveNextAction(applyScenario(baseOrder, id)).kind;

describe('deriveNextAction', () => {
  it('вид действия по сценариям', () => {
    expect(kind('received')).toBe('none');
    expect(kind('matching')).toBe('none');
    expect(kind('clarification')).toBe('answer_manager');
    expect(kind('offer-partial')).toBe('pay_invoice');
    expect(kind('paid')).toBe('none');
    expect(kind('completed')).toBe('none');
  });

  it('тексты не пустые во всех сценариях и в cancelled', () => {
    const c = applyScenario(baseOrder, 'offer-partial');
    const cancelled: Order = { ...c, status: 'cancelled' };
    for (const o of [...ScenarioId.options.map((id) => applyScenario(baseOrder, id)), cancelled]) {
      const a = deriveNextAction(o);
      expect(a.title.length).toBeGreaterThan(0);
      expect(a.description.length).toBeGreaterThan(0);
      expect(a.nextStep.length).toBeGreaterThan(0);
    }
    const a = deriveNextAction(cancelled);
    expect(a.kind).toBe('none');
    expect(a.nextStep).toContain('Если заявку закрыли по ошибке');
  });

  it('pay_invoice: номер, сумма и упоминание подбираемой позиции', () => {
    const a = deriveNextAction(baseOrder);
    expect(a.title).toContain('DEMO-853933');
    expect(norm(a.description)).toContain('131 786 ₽');
    expect(a.description).toContain('Одна позиция ещё подбирается');
  });

  it('pay_invoice с финальным итогом не упоминает подбор', () => {
    const o: Order = { ...baseOrder, items: baseOrder.items.map((i) => (i.status === 'pending' ? { ...i, status: 'unavailable' as const } : i)) };
    expect(deriveNextAction(o).description).not.toContain('подбирается');
  });

  it('answer_manager содержит вопрос менеджера', () => {
    expect(deriveNextAction(applyScenario(baseOrder, 'clarification')).description).toContain('тройник 87°');
  });
});

describe('unresolvedPhrase', () => {
  it.each([
    [1, 'Одна позиция ещё подбирается'],
    [2, '2 позиции ещё подбираются'],
    [5, '5 позиций ещё подбираются'],
    [21, '21 позиция ещё подбирается'],
  ])('%i', (n, text) => expect(unresolvedPhrase(n)).toBe(text));
});

describe('offer_ready без действия и тексты none', () => {
  it('нет счёта или уже оплачено', () => {
    const o = applyScenario(baseOrder, 'offer-partial');
    for (const x of [{ ...o, invoice: null }, { ...o, paymentStatus: 'paid' as const }]) {
      const a = deriveNextAction(x);
      expect(a).toMatchObject({ kind: 'none', description: 'Предложение готово. Счёт появится в заявке.', nextStep: 'Мы сообщим о следующем шаге.' });
    }
  });
  it('тексты по статусам и частичному предложению', () => {
    expect(deriveNextAction(applyScenario(baseOrder, 'paid')).description).toBe('Оплата получена, комплектуем товары к отгрузке.');
    expect(deriveNextAction(applyScenario(baseOrder, 'completed')).description).toBe('Заявка отгружена.');
    expect(deriveNextAction(baseOrder).nextStep).toBe('После оплаты начнём готовить товары к отгрузке, а по оставшейся позиции сообщим отдельно.');
    const final = { ...baseOrder, items: baseOrder.items.map((i) => (i.status === 'pending' ? { ...i, status: 'unavailable' as const } : i)) };
    expect(deriveNextAction(final).nextStep).toBe('После оплаты начнём готовить товары к отгрузке.');
  });
});

describe('словари', () => {
  it('покрывают все статусы с непустыми текстами', () => {
    for (const dict of [ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, ITEM_STATUS_LABELS]) {
      for (const l of Object.values(dict)) {
        expect(l.title).toBeTruthy();
        expect(l.description).toBeTruthy();
      }
    }
    expect(Object.keys(ORDER_STATUS_LABELS)).toHaveLength(7);
  });
});
