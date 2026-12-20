import { applyScenario, BASE_TOTAL_KOPECKS, baseOrder, formatMoney, totalsNote, type ScenarioId } from '@gector/shared';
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
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['№', 'Позиция', 'Кол-во', 'Цена', 'Сумма']);
    expect(rows()).toHaveLength(10);
    expect(within(items()).getByText('Подобрано 9 из 10')).toBeInTheDocument();
    expect(within(totals()).getByText('Итого по 9 из 10 позиций')).toBeInTheDocument();
    expect(within(totals()).getByText(norm(formatMoney(BASE_TOTAL_KOPECKS)))).toBeInTheDocument();
    expect(within(totals()).getByText(norm(totalsNote(order)!))).toBeInTheDocument();
    expect(within(totals()).getByText(/НДС отдельно не начисляется/)).toBeInTheDocument();
  });

  it('offer-partial: связь «запросили → предлагаем», позиция 10 без «0 ₽»', () => {
    setup('offer-partial');
    const [first] = rows();
    expect(within(first!).getByText('Вы запросили')).toBeInTheDocument();
    expect(within(first!).getByText('Предлагаем')).toBeInTheDocument();
    expect(within(first!).getByText(/^Артикул /)).toBeInTheDocument();
    const last = rows()[9]!;
    expect(within(last).getByText('Подбираем предложение')).toBeInTheDocument();
    expect(within(last).getByText('Цена появится после подбора')).toBeInTheDocument();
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
