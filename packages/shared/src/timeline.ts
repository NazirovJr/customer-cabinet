import type { Order, OrderStatus } from './schemas';

export const TIMELINE_KEYS = ['received', 'matching', 'offer_ready', 'fulfilment', 'completed'] as const;
export type TimelineKey = (typeof TIMELINE_KEYS)[number];
export type TimelineState = 'done' | 'current' | 'attention' | 'upcoming' | 'cancelled';

export interface TimelineStep {
  key: TimelineKey;
  title: string;
  state: TimelineState;
  at: string | null;
}

const TITLES: Record<TimelineKey, string> = {
  received: 'Заявка принята',
  matching: 'Подбор',
  offer_ready: 'Предложение',
  fulfilment: 'Подготовка',
  completed: 'Отгружена',
};

const stepIndex = (status: OrderStatus): number => {
  if (status === 'awaiting_clarification') return 1;
  const i = TIMELINE_KEYS.indexOf(status as TimelineKey);
  return i === -1 ? 0 : i;
};

export function buildTimeline(order: Order): TimelineStep[] {
  const { status, events } = order;
  const lastAt = (s: OrderStatus) => [...events].reverse().find((e) => e.status === s)?.at ?? null;

  let cancelledAt = -1;
  if (status === 'cancelled') {
    const last = [...events].reverse().find((e) => e.status !== 'cancelled');
    cancelledAt = last ? stepIndex(last.status) : 0;
  }
  const current = status === 'cancelled' ? cancelledAt : stepIndex(status);

  return TIMELINE_KEYS.map((key, i): TimelineStep => {
    let state: TimelineState;
    if (status === 'completed' || i < current) state = 'done';
    else if (i > current) state = 'upcoming';
    else if (status === 'cancelled') state = 'cancelled';
    else state = status === 'awaiting_clarification' ? 'attention' : 'current';

    let at: string | null = null;
    if (state === 'cancelled') at = lastAt('cancelled');
    else if (state === 'attention') at = lastAt('awaiting_clarification');
    else if (state !== 'upcoming') at = lastAt(key);
    return { key, title: TITLES[key], state, at };
  });
}
