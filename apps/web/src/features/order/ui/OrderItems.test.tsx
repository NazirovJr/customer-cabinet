import { applyScenario, calcTotals, ITEM_STATUS_LABELS, type OrderItem, BASE_TOTAL_KOPECKS, baseOrder, formatMoney, totalsNote, type ScenarioId } from '@gector/shared';
import { render, screen, within } from '@testing-library/react';
import { OrderItems } from './OrderItems';
import { OrderTotals } from './OrderTotals';

const setup = (id: ScenarioId) => {
  const order = applyScenario(baseOrder, id);
  const { container } = render(
    <>
      <OrderItems order={order} />
      <OrderTotals order={order} />
    </>,
  );
  return { order, container };
};

const norm = (s: string) => s.replace(/\s/g, ' ');
const items = () => screen.getByRole('region', { name: 'Товарные позиции' });
const totals = () => screen.getByRole('region', { name: 'Итог' });
const rows = () => within(items()).getAllByRole('row').slice(1);

describe('товарные позиции и итог', () => {
  it('offer-partial: 10 строк, итог по 9 из 10 с пояснением', () => {
    const { order } = setup('offer-partial');
    expect(screen.getByRole('table', { name: /Позиции заявки/ })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['№', 'Позиция', 'Количество', 'Цена', 'Сумма']);
    expect(rows()).toHaveLength(10);
    expect(screen.getAllByRole('rowgroup')).toHaveLength(2);
    expect(within(rows()[0]!).getAllByRole('cell')).toHaveLength(5);
    expect(within(items()).getByText('Подобрано 9 из 10')).toBeInTheDocument();
    expect(within(totals()).getByText('Итого по 9 из 10 позиций')).toBeInTheDocument();
    expect(within(totals()).getByText(norm(formatMoney(BASE_TOTAL_KOPECKS)))).toBeInTheDocument();
    expect(within(totals()).getByText(norm(totalsNote(order)!))).toBeInTheDocument();
    expect(within(totals()).getByText(/Учебная сумма; НДС отдельно не начисляется/)).toBeInTheDocument();
  });

  it('offer-partial: связь «запросили → предлагаем», позиция 10 без «0 ₽»', () => {
    setup('offer-partial');
    const [first] = rows();
    expect(within(first!).getByText('Вы запросили')).toBeInTheDocument();
    expect(within(first!).getByText('Предлагаем')).toBeInTheDocument();
    expect(within(first!).getByText(/^Артикул /)).toBeInTheDocument();
    const last = rows()[9]!;
    expect(within(last).getByText('Подбираем предложение')).toBeInTheDocument();
    expect(within(last).getByText('Ищем подходящий товар у поставщиков')).toBeInTheDocument();
    for (const el of within(last).getAllByText('цена появится после подбора')) expect(el).toHaveClass('sr-only');
    expect(last.textContent).not.toMatch(/0\s?₽|0,00/);
    expect(within(last).queryByText('Предлагаем')).not.toBeInTheDocument();
  });

  it('received: нет «0 ₽», вместо суммы — текст про подбор', () => {
    setup('received');
    expect(within(totals()).getByText('Сумма появится после подбора')).toBeInTheDocument();
    expect(items().textContent).not.toMatch(/0\s?₽/);
    expect(totals().textContent).not.toMatch(/0\s?₽/);
    expect(within(items()).getByText('Подобрано 0 из 10')).toBeInTheDocument();
  });

  it.each(['paid', 'completed'] as const)('%s: «Итого» без оговорок', (id) => {
    setup(id);
    expect(within(totals()).getByText('Итого')).toBeInTheDocument();
    expect(within(totals()).queryByText(/позиций/)).not.toBeInTheDocument();
    expect(within(totals()).queryByText(/предварительн|увеличится/)).not.toBeInTheDocument();
    expect(within(items()).getByText('Не поставляем')).toBeInTheDocument();
  });

  it('ни один статус позиции не даёт «0 ₽» и «0,00»', () => {
    const base = applyScenario(baseOrder, 'offer-partial').items[0]!;
    const strip = { supplierName: null, supplierSku: null, unitPriceKopecks: null, lineTotalKopecks: null, shippingEta: null, note: null };
    const statuses = ['pending', 'needs_clarification', 'unavailable'] as const;
    const order = { ...applyScenario(baseOrder, 'offer-partial') };
    order.items = [base, ...statuses.map((status, i): OrderItem => ({ ...base, ...strip, id: 100 + i, status }))];
    render(<OrderItems order={order} />);
    for (const row of rows()) expect(row.textContent).not.toMatch(/0\s?₽|0,00/);
    for (const status of statuses) expect(within(items()).getByText(ITEM_STATUS_LABELS[status].title)).toBeInTheDocument();
    expect(within(items()).getAllByText('цена появится после вашего ответа')).toHaveLength(2);
  });

  it('все позиции unavailable: итог без фразы про подбор', () => {
    const order = applyScenario(baseOrder, 'completed');
    order.items = order.items.map((i): OrderItem => ({ ...i, status: 'unavailable', supplierName: null, supplierSku: null, unitPriceKopecks: null, lineTotalKopecks: null, shippingEta: null, note: null }));
    expect(calcTotals(order.items)).toMatchObject({ pricedCount: 0, isFinal: true });
    render(<OrderTotals order={order} />);
    expect(within(totals()).getByText('Итого')).toBeInTheDocument();
    expect(within(totals()).queryByText(/появится после подбора/)).not.toBeInTheDocument();
    expect(totals().textContent).not.toMatch(/0\s?₽/);
  });

  it('matching: счётчик «Подобрано 4 из 10»', () => {
    setup('matching');
    expect(within(items()).getByText('Подобрано 4 из 10')).toBeInTheDocument();
    expect(within(totals()).getByText('Итого по 4 из 10 позиций')).toBeInTheDocument();
  });

  it('clarification: позиция с бейджем уточнения', () => {
    setup('clarification');
    expect(within(items()).getAllByText('Нужно уточнение').length).toBeGreaterThan(0);
  });
});
