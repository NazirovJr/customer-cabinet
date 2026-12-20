import { applyScenario, baseOrder, formatMoney, type ScenarioId } from '@gector/shared';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { InvoiceButton, invoiceFileName } from './InvoiceButton';
import { MobileInvoiceBar } from './MobileInvoiceBar';
import { NextActionCard } from './NextActionCard';
import { PayerCard } from './PayerCard';
import { PaymentCard } from './PaymentCard';

const URL = '/invoice-demo.pdf';
const NOTE = /Учебный счёт\. Не для реальных платежей/;

afterEach(() => vi.unstubAllGlobals());

const stubDesktop = (matches: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));

const setup = (id: ScenarioId) => {
  const order = applyScenario(baseOrder, id);
  const { invoice } = order;
  const action = (variant: 'primary' | 'secondary') =>
    invoice && (
      <InvoiceButton
        invoice={invoice}
        url={URL}
        variant={variant}
        showNote={variant === 'primary' || order.paymentStatus === 'paid'}
        paid={variant === 'secondary' && order.paymentStatus === 'paid'}
      />
    );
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
  it('offer-partial: ссылка в действии, оплате и липкой панели, пометка один раз на карточку', () => {
    setup('offer-partial');
    for (const scope of [nextAction(), payment()]) {
      const link = within(scope).getByRole('link', { name: 'Скачать счёт' });
      expect(link).toHaveAttribute('href', URL);
      expect(link).toHaveAttribute('download', 'Счёт DEMO-853933.pdf');
      expect(within(scope).getByText(/PDF, 78 КБ/)).toBeInTheDocument();
    }
    expect(within(nextAction()).getAllByText(NOTE)).toHaveLength(1);
    expect(within(payment()).queryByText(NOTE)).not.toBeInTheDocument();
    const bar = screen.getByRole('link', { name: /Скачать счёт DEMO-853933 на/ });
    expect(bar).toHaveAttribute('href', URL);
    expect(bar.parentElement?.textContent).toContain(formatMoney(baseOrder.invoice?.totalKopecks ?? 0));
  });

  it.each(['received', 'matching', 'clarification'] as const)('%s: счёта нет, есть пояснение', (id) => {
    setup(id);
    expect(screen.queryByRole('link', { name: /Скачать счёт/ })).not.toBeInTheDocument();
    expect(within(payment()).getByText(/Счёт появится/)).toBeInTheDocument();
  });

  it('paid: ссылка только в оплате, подпись «Счёт оплачен», пометка там же, панели нет', () => {
    setup('paid');
    const link = within(payment()).getByRole('link', { name: 'Скачать счёт' });
    expect(link).toHaveAttribute('href', URL);
    expect(screen.getAllByRole('link', { name: /Скачать счёт/ })).toHaveLength(1);
    expect(within(payment()).getByText(/PDF, 78 КБ · Счёт оплачен/)).toBeInTheDocument();
    expect(within(payment()).getByText(NOTE)).toBeInTheDocument();
  });

  it('invoiceFileName: осмысленное имя сохраняется, иначе по номеру', () => {
    const invoice = baseOrder.invoice as NonNullable<typeof baseOrder.invoice>;
    expect(invoiceFileName({ ...invoice, filename: 'Счёт DEMO-853933.pdf' })).toBe('Счёт DEMO-853933.pdf');
    expect(invoiceFileName({ ...invoice, filename: 'invoice-demo.pdf' })).toBe('Счёт DEMO-853933.pdf');
  });

  it('телефон: реквизиты в details, раскрываются по клику на summary', async () => {
    stubDesktop(false);
    setup('offer-partial');
    const card = screen.getByRole('region', { name: 'Плательщик' });
    const details = card.querySelector('details') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    fireEvent.click(within(card).getByText('Плательщик'));
    await waitFor(() => expect(details.open).toBe(true));
  });

  it('десктоп: реквизиты обычным блоком без details', () => {
    stubDesktop(true);
    setup('offer-partial');
    const card = screen.getByRole('region', { name: 'Плательщик' });
    expect(card.querySelector('details')).toBeNull();
    expect(within(card).getByText(baseOrder.payer.inn)).toBeVisible();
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
