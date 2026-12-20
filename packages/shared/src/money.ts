import type { Kopecks } from './schemas';

const whole = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const cents = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatMoney(kopecks: Kopecks): string {
  const rubles = kopecks / 100;
  return `${kopecks % 100 === 0 ? whole.format(rubles) : cents.format(rubles)}\u00A0₽`;
}
