import { formatMoney } from './money';
import { plural } from './plural';
import type { Kopecks, Order, OrderItem } from './schemas';

export interface Totals {
  pricedCount: number;
  totalCount: number;
  pricedTotalKopecks: Kopecks;
  isFinal: boolean;
}

const isPriced = (i: OrderItem): i is OrderItem & { lineTotalKopecks: Kopecks } =>
  i.status === 'matched' && i.lineTotalKopecks !== null;

export function calcTotals(items: readonly OrderItem[]): Totals {
  const priced = items.filter(isPriced);
  return {
    pricedCount: priced.length,
    totalCount: items.length,
    pricedTotalKopecks: priced.reduce((sum, i) => sum + i.lineTotalKopecks, 0),
    isFinal: !items.some((i) => i.status === 'pending' || i.status === 'needs_clarification'),
  };
}

/** expectedTotalKopecks — для базовой заявки (инвариант 2), у остальных суммы меняются. */
export function assertOrderInvariants(order: Order, opts: { expectedTotalKopecks?: Kopecks } = {}): void {
  for (const i of order.items) {
    const { unitPriceKopecks: price, lineTotalKopecks: total } = i;
    if ((price === null) !== (total === null)) {
      throw new Error(`Позиция ${i.id}: цена и сумма должны быть заданы вместе`);
    }
    if (price !== null && i.quantity * price !== total) {
      throw new Error(`Позиция ${i.id}: quantity × unitPriceKopecks !== lineTotalKopecks`);
    }
  }
  const { pricedTotalKopecks } = calcTotals(order.items);
  if (opts.expectedTotalKopecks !== undefined && pricedTotalKopecks !== opts.expectedTotalKopecks) {
    throw new Error(`Сумма позиций ${pricedTotalKopecks} !== ${opts.expectedTotalKopecks}`);
  }
  if (order.invoice && order.invoice.totalKopecks !== pricedTotalKopecks) {
    throw new Error(`Сумма счёта ${order.invoice.totalKopecks} !== сумме позиций ${pricedTotalKopecks}`);
  }
}

/** Позиции, по которым предложения ещё нет (идёт подбор или ждём уточнения). */
export const unresolvedCount = (items: readonly OrderItem[]): number =>
  items.filter((i) => i.status === 'pending' || i.status === 'needs_clarification').length;

export function totalsNote(order: Order): string | null {
  const n = unresolvedCount(order.items);
  if (n === 0) return null;
  if (!order.invoice) return 'Сумма предварительная: подбор ещё идёт';
  const lead = n === 1 ? 'Одна позиция ещё подбирается' : `${n} ${plural(n, ['позиция', 'позиции', 'позиций'])} ещё подбираются`;
  return `${lead}. Когда найдём предложение, сумма заявки увеличится. Счёт ${order.invoice.number} на ${formatMoney(order.invoice.totalKopecks)} остаётся действительным — на добавленную позицию выставим отдельный счёт.`;
}
