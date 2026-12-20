import { applyScenario, baseOrder, formatMoney, type ScenarioId } from '@gector/shared';
import { render, screen, within } from '@testing-library/react';
import { InvoiceButton } from './InvoiceButton';
import { MobileInvoiceBar } from './MobileInvoiceBar';
import { NextActionCard } from './NextActionCard';
import { PayerCard } from './PayerCard';
import { PaymentCard } from './PaymentCard';

const URL = '/invoice-demo.pdf';

const setup = (id: ScenarioId) => {
  const order = applyScenario(baseOrder, id);
  const { invoice } = order;
  const action = (variant: 'primary' | 'secondary') =>
    invoice && <InvoiceButton invoice={invoice} url={URL} variant={variant} />;
  render(
    <>
      <NextActionCard order={order} action={action('primary')} />
      <PaymentCard order={order} action={action('secondary')} />
      <PayerCard order={order} />
      <MobileInvoiceBar order={order} invoiceUrl={URL} />
    </>,
  );
  return order;
};

const nextAction = () => screen.getByRole('region', { name: /Оплатите счёт/ });
const payment = () => screen.getByRole('region', { name: 'Оплата' });

describe('счёт и реквизиты', () => {
  it('offer-partial: ссылка скачивания в действии, оплате и липкой панели', () => {
    setup('offer-partial');
    for (const scope of [nextAction(), payment()]) {
      const link = within(scope).getByRole('link', { name: 'Скачать счёт' });
      expect(link).toHaveAttribute('href', URL);
      expect(link).toHaveAttribute('download', 'Счёт DEMO-853933.pdf');
      expect(within(scope).getByText(/PDF, 78 КБ/)).toBeInTheDocument();
      expect(within(scope).getByText(/Учебный счёт\. Не для реальных платежей/)).toBeInTheDocument();
    }
    const bar = screen.getByRole('region', { name: 'Счёт к оплате' });
    expect(within(bar).getByRole('link', { name: /Скачать счёт DEMO-853933/ })).toHaveAttribute('href', URL);
    expect(bar.textContent).toContain(formatMoney(baseOrder.invoice?.totalKopecks ?? 0));
  });

  it.each(['received', 'matching', 'clarification'] as const)('%s: счёта нет, есть пояснение', (id) => {
    setup(id);
    expect(screen.queryByRole('link', { name: /Скачать счёт/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Счёт к оплате' })).not.toBeInTheDocument();
    expect(within(payment()).getByText(/Счёт появится/)).toBeInTheDocument();
  });

  it('paid: ссылка только в оплате, панели нет', () => {
    setup('paid');
    const links = screen.getAllByRole('link', { name: 'Скачать счёт' });
    expect(links).toHaveLength(1);
    expect(payment()).toContainElement(links[0] as HTMLElement);
    expect(screen.queryByRole('region', { name: 'Счёт к оплате' })).not.toBeInTheDocument();
  });

  it('имя файла берётся из номера, если filename неосмысленный', () => {
    setup('offer-partial');
    expect(screen.getAllByRole('link', { name: 'Скачать счёт' })[0]).toHaveAttribute('download', 'Счёт DEMO-853933.pdf');
  });

  it('реквизиты совпадают с заявкой, есть пометка и контакты менеджера', () => {
    const order = setup('offer-partial');
    const card = screen.getByRole('region', { name: 'Плательщик' });
    const { payer, manager } = order;
    for (const value of [payer.name, payer.inn, payer.kpp, payer.address, payer.email]) {
      expect(within(card).getByText(value)).toBeInTheDocument();
    }
    expect(within(card).getByText(payer.note)).toBeInTheDocument();
    expect(within(card).getByRole('heading', { name: 'Ваш менеджер' })).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: manager.email })).toHaveAttribute('href', `mailto:${manager.email}`);
    expect(within(card).getByRole('link', { name: manager.phone })).toHaveAttribute('href', expect.stringMatching(/^tel:\+?\d+$/));
  });
});
