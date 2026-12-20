import { PAYMENT_STATUS_LABELS, formatMoney, type Order } from '@gector/shared';
import type { ReactNode } from 'react';
import { Badge } from '@/shared/ui/Badge';
import { Card } from '@/shared/ui/Card';
import { PAYMENT_STATUS_VIEW } from './statusTone';

type Props = { order: Order; action?: ReactNode };

export function PaymentCard({ order, action }: Props) {
  const { invoice, paymentStatus } = order;
  const { tone, icon } = PAYMENT_STATUS_VIEW[paymentStatus];
  return (
    <Card role="region" aria-labelledby="payment-title" className="space-y-4 border-t-4 border-t-ink-muted">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="payment-title" className="text-title font-semibold">
          Оплата
        </h2>
        <Badge tone={tone} icon={icon}>
          {PAYMENT_STATUS_LABELS[paymentStatus].title}
        </Badge>
      </div>
      {invoice ? (
        <dl className="space-y-3">
          <div>
            <dt className="text-caption text-ink-muted">Сумма счёта</dt>
            <dd className="text-heading font-semibold tabular-nums">{formatMoney(invoice.totalKopecks)}</dd>
          </div>
          <div>
            <dt className="text-caption text-ink-muted">Счёт</dt>
            <dd className="text-body [overflow-wrap:anywhere]">{invoice.number}</dd>
          </div>
        </dl>
      ) : (
        <p className="text-body text-ink-muted">Счёт появится, когда подберём товары</p>
      )}
      {action}
    </Card>
  );
}
