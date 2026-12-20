import { calcTotals, formatMoney, totalsNote, type Order } from '@gector/shared';
import { Info } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Card } from '@/shared/ui/Card';

export function OrderTotals({ order, className }: { order: Order; className?: string }) {
  const { pricedCount, totalCount, pricedTotalKopecks, isFinal } = calcTotals(order.items);
  const note = totalsNote(order);
  const label = isFinal ? 'Итого' : `Итого по ${pricedCount} из ${totalCount} позиций`;
  return (
    <Card as="section" aria-labelledby="totals-title" className={cn('space-y-4', className)}>
      <h2 id="totals-title" className="text-title font-semibold">
        Итог
      </h2>
      {pricedCount === 0 && !isFinal ? (
        <p className="text-title font-semibold text-ink-muted">Сумма появится после подбора</p>
      ) : (
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <p className="text-body text-ink-muted">{label}</p>
          <p className="text-3xl font-semibold tabular-nums whitespace-nowrap">{pricedCount === 0 ? '—' : formatMoney(pricedTotalKopecks)}</p>
        </div>
      )}
      {note && pricedCount > 0 && (
        <div className="flex gap-3 rounded-lg border border-attention-line bg-attention-soft p-3 text-body text-attention-ink">
          <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          <p>{note}</p>
        </div>
      )}
      {(pricedCount > 0 || isFinal) && <p className="text-caption text-ink-muted">Учебная сумма; НДС отдельно не начисляется.</p>}
    </Card>
  );
}
