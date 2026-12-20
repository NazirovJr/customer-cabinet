import { CLARIFICATION_QUESTION, applyScenario, baseOrder, type Order, type ScenarioId } from '@gector/shared';
import { render, screen, within } from '@testing-library/react';
import { formatDate } from '@/shared/lib/date';
import { NextActionCard } from './NextActionCard';
import { OrderHeader } from './OrderHeader';
import { PaymentCard } from './PaymentCard';
import { StatusTimeline } from './StatusTimeline';

const setup = (id: ScenarioId | Order) => {
  const order = typeof id === 'string' ? applyScenario(baseOrder, id) : id;
  render(
    <>
      <OrderHeader order={order} />
      <NextActionCard order={order} />
      <StatusTimeline order={order} />
      <PaymentCard order={order} />
    </>,
  );
  return order;
};

const timeline = () => screen.getByRole('region', { name: 'Обработка заявки' });
const step = (name: RegExp) => within(within(timeline()).getByRole('list')).getByText(name).closest('li') as HTMLElement;

describe('блоки заявки', () => {
  it('шапка: номер, плательщик, дата', () => {
    const order = setup('matching');
    expect(screen.getByRole('heading', { level: 1, name: 'Заявка № 853933' })).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`ИНН ${order.payer.inn}`))).toBeInTheDocument();
    expect(screen.getByText(/декабря 2026/)).toBeInTheDocument();
  });

  it('clarification: подбор требует внимания, есть mailto и вопрос', () => {
    const order = setup('clarification');
    const matching = step(/^Подбор/);
    expect(matching).toHaveAttribute('aria-current', 'step');
    expect(within(matching).getByText('Нужно ваше уточнение')).toBeInTheDocument();
    expect(within(matching).getByText(/Подобрано \d+ из \d+/)).toBeInTheDocument();
    const link = screen.getByRole('link', { name: /Написать менеджеру/ });
    expect(link).toHaveAttribute('href', `mailto:${order.manager.email}?subject=${encodeURIComponent('Заявка № 853933')}`);
    expect(screen.getByRole('heading', { name: 'Ответьте менеджеру' })).toBeInTheDocument();
    expect(screen.getByText(new RegExp(CLARIFICATION_QUESTION.slice(0, 25)))).toBeInTheDocument();
    expect(screen.getByText(order.manager.email)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: order.manager.phone })).toHaveAttribute('href', expect.stringMatching(/^tel:/));
  });

  it('offer-partial: предложение текущее, оплата ожидается', () => {
    setup('offer-partial');
    expect(step(/^Предложение/)).toHaveAttribute('aria-current', 'step');
    expect(screen.getByRole('heading', { name: /Оплатите счёт/ })).toBeInTheDocument();
    const payment = screen.getByRole('region', { name: 'Оплата' });
    expect(within(payment).getByText('Ожидает оплаты')).toBeInTheDocument();
    expect(payment).toHaveTextContent(/131\s786\s₽/);
    expect(screen.queryByRole('link', { name: /Написать менеджеру/ })).not.toBeInTheDocument();
  });

  it('paid: обработка и оплата — разные блоки', () => {
    setup('paid');
    const payment = screen.getByRole('region', { name: 'Оплата' });
    expect(within(timeline()).getByText(/^Подготовка/)).toBeInTheDocument();
    expect(within(payment).getByText('Оплачен')).toBeInTheDocument();
    expect(within(payment).queryByText('Готовим к отгрузке')).not.toBeInTheDocument();
    expect(within(screen.getByRole('banner')).getByText('Готовим к отгрузке')).toBeInTheDocument();
  });

  it('received: счёта нет, суммы нет', () => {
    setup('received');
    const payment = screen.getByRole('region', { name: 'Оплата' });
    expect(within(payment).getByText('Счёт ещё не выставлен')).toBeInTheDocument();
    expect(within(payment).getByText('Счёт появится, когда будет готово предложение')).toBeInTheDocument();
    expect(payment).not.toHaveTextContent('₽');
    expect(screen.getByText('От вас сейчас ничего не требуется')).toBeInTheDocument();
  });

  it('matching: «Подобрано 4 из 10»', () => {
    setup('matching');
    expect(within(step(/^Подбор/)).getByText('Подобрано 4 из 10')).toBeInTheDocument();
  });

  it('completed: все шаги пройдены', () => {
    setup('completed');
    const steps = within(within(timeline()).getByRole('list')).getAllByRole('listitem');
    expect(steps).toHaveLength(5);
    for (const li of steps) expect(li).toHaveTextContent('пройдено');
    expect(within(timeline()).queryByText(/текущий этап/)).not.toBeInTheDocument();
  });

  it('cancelled: «Отменена» видно, оплата не требуется', () => {
    const base = applyScenario(baseOrder, 'matching');
    setup({ ...base, status: 'cancelled', events: [...base.events, { status: 'cancelled', at: base.updatedAt, note: null }] });
    expect(within(timeline()).getByText('Отменена')).toBeInTheDocument();
    const payment = screen.getByRole('region', { name: 'Оплата' });
    expect(within(payment).getByText('Заявка отменена, оплата не требуется')).toBeInTheDocument();
    expect(payment).not.toHaveTextContent('Счёт появится');
  });

  it('formatDate: «7 декабря 2026» без «г.»', () => {
    expect(formatDate('2026-12-07T09:00:00.000Z')).toBe('7 декабря 2026');
  });
});
