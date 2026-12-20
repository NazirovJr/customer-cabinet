import { applyScenario, baseOrder, type ScenarioId } from '@gector/shared';
import { render, screen, within } from '@testing-library/react';
import { NextActionCard } from './NextActionCard';
import { OrderHeader } from './OrderHeader';
import { PaymentCard } from './PaymentCard';
import { StatusTimeline } from './StatusTimeline';

const setup = (id: ScenarioId) => {
  const order = applyScenario(baseOrder, id);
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

const step = (name: RegExp) => within(screen.getByRole('list')).getByText(name).closest('li') as HTMLElement;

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
    expect(screen.getByText(new RegExp(order.clarification?.question.slice(0, 20) ?? ''))).toBeInTheDocument();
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
    const timeline = screen.getByRole('region', { name: 'Обработка заявки' });
    const payment = screen.getByRole('region', { name: 'Оплата' });
    expect(within(timeline).getByText(/^Подготовка/)).toBeInTheDocument();
    expect(within(payment).getByText('Оплачен')).toBeInTheDocument();
    expect(within(payment).queryByText('Готовим к отгрузке')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 }).parentElement).toHaveTextContent('Готовим к отгрузке');
  });

  it('received: счёта нет, суммы нет', () => {
    setup('received');
    const payment = screen.getByRole('region', { name: 'Оплата' });
    expect(within(payment).getByText('Счёт ещё не выставлен')).toBeInTheDocument();
    expect(within(payment).getByText('Счёт появится, когда подберём товары')).toBeInTheDocument();
    expect(payment).not.toHaveTextContent('₽');
    expect(screen.getByText('От вас сейчас ничего не требуется')).toBeInTheDocument();
  });
});
