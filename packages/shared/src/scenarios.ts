import { z } from 'zod';
import { DEMO_DATES } from './raw';
import type { Order, OrderEvent, OrderItem, OrderStatus } from './schemas';

export const ScenarioId = z.enum(['received', 'matching', 'clarification', 'offer-partial', 'paid', 'completed']);
export type ScenarioId = z.infer<typeof ScenarioId>;

export const DEFAULT_SCENARIO: ScenarioId = 'offer-partial';

export const SCENARIOS: readonly { id: ScenarioId; title: string; description: string }[] = [
  { id: 'received', title: 'Заявка принята', description: 'Заявка только создана, цен и счёта пока нет' },
  { id: 'matching', title: 'Подбираем товары', description: 'Менеджер ищет предложения, цены ещё не готовы' },
  { id: 'clarification', title: 'Нужно ваше уточнение', description: 'Подбор остановлен: у менеджера есть вопрос к покупателю' },
  { id: 'offer-partial', title: 'Предложение готово (9 из 10)', description: '9 из 10 позиций подобраны, счёт выставлен, одна позиция в работе' },
  { id: 'paid', title: 'Готовим к отгрузке (оплачено)', description: 'Счёт оплачен, товары комплектуются к отгрузке' },
  { id: 'completed', title: 'Отгружена', description: 'Заявка отгружена, действий от покупателя не требуется' },
];

export const isScenarioId = (v: unknown): v is ScenarioId => ScenarioId.safeParse(v).success;

export const CLARIFICATION_QUESTION =
  'Тройник DN160/110 45° у поставщиков под заказ, срок около трёх недель. Подойдёт тройник 87° из наличия или ждём 45°?';
export const UNAVAILABLE_NOTE = 'Не нашли у поставщиков, исключена из заявки по согласованию с вами';

const stripOffer = {
  supplierName: null,
  supplierSku: null,
  unitPriceKopecks: null,
  lineTotalKopecks: null,
  shippingEta: null,
} as const;

const toPending = (i: OrderItem): OrderItem => ({ ...i, ...stripOffer, status: 'pending', note: null });

const D = DEMO_DATES;
const ev = (status: OrderStatus, at: string, note: string | null = null): OrderEvent => ({ status, at, note });
const EV_RECEIVED = ev('received', D.createdAt);
const EV_MATCHING = ev('matching', D.matchingAt);
const EV_OFFER = ev('offer_ready', D.offerReadyAt);
const EV_FULFILMENT = ev('fulfilment', D.fulfilmentAt, 'Оплата получена');
const EV_COMPLETED = ev('completed', D.completedAt);

export function applyScenario(base: Order, id: ScenarioId): Order {
  const src: Order = JSON.parse(JSON.stringify(base));
  const isMatched = (i: OrderItem) => i.status === 'matched';
  const noInvoice = { invoice: null, clarification: null } as const;

  const build = (patch: Pick<Order, 'status' | 'paymentStatus' | 'items' | 'invoice' | 'clarification' | 'events'>): Order => ({
    ...src,
    ...patch,
    createdAt: D.createdAt,
    updatedAt: patch.events[patch.events.length - 1]!.at,
  });

  switch (id) {
    case 'received':
      return build({ status: 'received', paymentStatus: 'not_invoiced', items: src.items.map(toPending), ...noInvoice, events: [EV_RECEIVED] });
    case 'matching':
      return build({
        status: 'matching',
        paymentStatus: 'not_invoiced',
        items: src.items.map((i, idx) => (idx < 4 ? i : toPending(i))),
        ...noInvoice,
        events: [EV_RECEIVED, EV_MATCHING],
      });
    case 'clarification': {
      const items = src.items.map((i): OrderItem => (isMatched(i) ? i : { ...toPending(i), status: 'needs_clarification', note: CLARIFICATION_QUESTION }));
      const target = items.find((i) => i.status === 'needs_clarification');
      return build({
        status: 'awaiting_clarification',
        paymentStatus: 'not_invoiced',
        items,
        invoice: null,
        clarification: { itemId: target?.id ?? null, question: CLARIFICATION_QUESTION, askedAt: D.clarificationAt },
        events: [EV_RECEIVED, EV_MATCHING, ev('awaiting_clarification', D.clarificationAt)],
      });
    }
    case 'offer-partial':
      return build({
        status: 'offer_ready',
        paymentStatus: 'awaiting_payment',
        items: src.items,
        invoice: src.invoice,
        clarification: null,
        events: [EV_RECEIVED, EV_MATCHING, EV_OFFER],
      });
    case 'paid':
    case 'completed': {
      const done = id === 'completed';
      const items = src.items.map((i): OrderItem => {
        if (!isMatched(i)) return { ...toPending(i), status: 'unavailable', note: UNAVAILABLE_NOTE };
        return done ? { ...i, shippingEta: 'Отгружено' } : i;
      });
      return build({
        status: done ? 'completed' : 'fulfilment',
        paymentStatus: 'paid',
        items,
        invoice: src.invoice,
        clarification: null,
        events: [EV_RECEIVED, EV_MATCHING, EV_OFFER, EV_FULFILMENT, ...(done ? [EV_COMPLETED] : [])],
      });
    }
  }
}
