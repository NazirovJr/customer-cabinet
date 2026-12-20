import { describe, expect, it } from 'vitest';
import { applyScenario, baseOrder, buildTimeline, DEMO_DATES, ScenarioId, type Order } from './index';

const states = (o: Order) => buildTimeline(o).map((s) => s.state);

describe('buildTimeline', () => {
  it('всегда 5 шагов в порядке шкалы', () => {
    for (const id of ScenarioId.options) {
      expect(buildTimeline(applyScenario(baseOrder, id)).map((s) => s.key)).toEqual([
        'received', 'matching', 'offer_ready', 'fulfilment', 'completed',
      ]);
    }
  });

  it.each([
    ['received', ['current', 'upcoming', 'upcoming', 'upcoming', 'upcoming']],
    ['matching', ['done', 'current', 'upcoming', 'upcoming', 'upcoming']],
    ['clarification', ['done', 'attention', 'upcoming', 'upcoming', 'upcoming']],
    ['offer-partial', ['done', 'done', 'current', 'upcoming', 'upcoming']],
    ['paid', ['done', 'done', 'done', 'current', 'upcoming']],
    ['completed', ['done', 'done', 'done', 'done', 'done']],
  ] as const)('%s', (id, expected) => {
    expect(states(applyScenario(baseOrder, id))).toEqual(expected);
  });

  it('даты берутся из events, у будущих шагов null', () => {
    const t = buildTimeline(applyScenario(baseOrder, 'offer-partial'));
    expect(t.map((s) => s.at)).toEqual([DEMO_DATES.createdAt, DEMO_DATES.matchingAt, DEMO_DATES.offerReadyAt, null, null]);
    const c = buildTimeline(applyScenario(baseOrder, 'clarification'));
    expect(c[1]!.at).toBe(DEMO_DATES.clarificationAt);
  });

  it('cancelled: шаг отмены cancelled, пройденные done, остальные upcoming', () => {
    const o: Order = {
      ...applyScenario(baseOrder, 'offer-partial'),
      status: 'cancelled',
      events: [...applyScenario(baseOrder, 'offer-partial').events, { status: 'cancelled', at: '2026-12-10T09:00:00.000Z', note: null }],
    };
    const t = buildTimeline(o);
    expect(t.map((s) => s.state)).toEqual(['done', 'done', 'cancelled', 'upcoming', 'upcoming']);
    expect(t[2]!.at).toBe('2026-12-10T09:00:00.000Z');
  });

  it('дата шага — последнее событие статуса (повторный цикл)', () => {
    const c = applyScenario(baseOrder, 'clarification');
    const later = '2026-12-08T15:00:00.000Z';
    const o: Order = { ...c, events: [...c.events, { status: 'matching', at: '2026-12-08T12:00:00.000Z', note: null }, { status: 'awaiting_clarification', at: later, note: null }] };
    expect(buildTimeline(o)[1]!.at).toBe(later);
    const m: Order = { ...o, status: 'matching', events: o.events.slice(0, -1) };
    expect(buildTimeline(m)[1]!.at).toBe('2026-12-08T12:00:00.000Z');
  });

  it('cancelled из уточнения отменяет шаг подбора', () => {
    const c = applyScenario(baseOrder, 'clarification');
    const o: Order = { ...c, status: 'cancelled', events: [...c.events, { status: 'cancelled', at: '2026-12-08T12:00:00.000Z', note: null }] };
    expect(states(o)).toEqual(['done', 'cancelled', 'upcoming', 'upcoming', 'upcoming']);
  });
});
