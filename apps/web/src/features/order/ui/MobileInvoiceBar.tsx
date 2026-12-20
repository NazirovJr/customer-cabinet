import { formatMoney, type Order } from '@gector/shared';
import { Download } from 'lucide-react';
import { buttonClasses } from '@/shared/ui/Button';
import { invoiceFileName } from './InvoiceButton';

type Props = { order: Order; invoiceUrl: string };

/** Липкая панель на телефоне: сумма и скачивание, пока счёт ждёт оплаты. */
export function MobileInvoiceBar({ order, invoiceUrl }: Props) {
  const { invoice } = order;
  if (!invoice || order.paymentStatus !== 'awaiting_payment') return null;
  const total = formatMoney(invoice.totalKopecks);
  return (
    <section
      aria-label="Счёт к оплате"
      className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-card sm:-mx-6 sm:px-6 print:hidden lg:hidden"
    >
      <div className="min-w-0">
        <p className="text-caption text-ink-muted">Сумма счёта</p>
        <p className="text-title font-semibold tabular-nums">{total}</p>
      </div>
      <a
        href={invoiceUrl}
        download={invoiceFileName(invoice)}
        aria-label={`Скачать счёт ${invoice.number} на ${total}`}
        className={buttonClasses('primary', 'shrink-0')}
      >
        <Download aria-hidden="true" className="size-5" />
        Скачать счёт
      </a>
    </section>
  );
}
