import {
  ORDER_STATUS_LABELS,
  buildTimeline,
  calcTotals,
  type Order,
  type Totals,
  type TimelineState,
  type TimelineStep,
} from '@gector/shared';
import { AlertTriangle, Check, Circle, CircleDot, XCircle, type LucideIcon } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatShortDate } from '@/shared/lib/date';
import { Card } from '@/shared/ui/Card';

const STATE_VIEW: Record<TimelineState, { icon: LucideIcon; sr: string | null; marker: string; text: string }> = {
  done: { icon: Check, sr: 'пройдено', marker: 'border-success-ink bg-success-ink text-on-accent', text: 'text-ink' },
  current: { icon: CircleDot, sr: 'текущий этап', marker: 'border-accent bg-accent text-on-accent ring-4 ring-accent-soft', text: 'text-ink font-semibold' },
  attention: { icon: AlertTriangle, sr: null, marker: 'border-attention-ink bg-attention-soft text-attention-ink ring-4 ring-attention-soft', text: 'text-ink font-semibold' },
  upcoming: { icon: Circle, sr: 'ещё впереди', marker: 'border-ink-muted bg-surface text-ink-muted', text: 'text-ink-muted' },
  cancelled: { icon: XCircle, sr: null, marker: 'border-muted-ink bg-muted-soft text-muted-ink', text: 'text-muted-ink font-semibold' },
};

function Step({ step, totals, last }: { step: TimelineStep; totals: Totals; last: boolean }) {
  const view = STATE_VIEW[step.state];
  const Icon = view.icon;
  const active = step.state === 'current' || step.state === 'attention';
  const showProgress = step.key === 'matching' && active;

  return (
    <li
      aria-current={active ? 'step' : undefined}
      className="relative flex gap-4 pb-6 last:pb-0 @[40rem]:flex-1 @[40rem]:flex-col @[40rem]:items-center @[40rem]:gap-3 @[40rem]:pb-0 @[40rem]:text-center"
    >
      {!last && (
        <span
          aria-hidden="true"
          className={cn(
            'absolute left-4 top-9 -ml-px h-[calc(100%-2.25rem)] w-0.5 @[40rem]:left-[calc(50%+1.5rem)] @[40rem]:top-4 @[40rem]:ml-0 @[40rem]:h-0.5 @[40rem]:w-[calc(100%-3rem)]',
            step.state === 'done' ? 'bg-success-ink' : 'bg-muted-line',
          )}
        />
      )}
      <span className={cn('relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2', view.marker)}>
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <div className="min-w-0 space-y-1 pt-1 @[40rem]:pt-0">
        <p className={cn('text-body', view.text)}>
          {step.title}
          {view.sr && <span className="sr-only"> — {view.sr}</span>}
        </p>
        {step.state === 'attention' && (
          <p className="text-caption font-medium text-attention-ink">{ORDER_STATUS_LABELS.awaiting_clarification.title}</p>
        )}
        {step.state === 'cancelled' && (
          <p className="text-caption font-medium text-muted-ink">{ORDER_STATUS_LABELS.cancelled.title}</p>
        )}
        {step.at && step.state !== 'upcoming' && <p className="text-caption text-ink-muted">{formatShortDate(step.at)}</p>}
        {showProgress && (
          <p className="text-caption font-medium text-ink">
            Подобрано {totals.pricedCount} из {totals.totalCount}
          </p>
        )}
      </div>
    </li>
  );
}

export function StatusTimeline({ order, className }: { order: Order; className?: string }) {
  const steps = buildTimeline(order);
  const totals = calcTotals(order.items);
  return (
    <Card as="section" aria-labelledby="timeline-title" className={cn('@container space-y-5', className)}>
      <h2 id="timeline-title" className="text-title font-semibold">
        Обработка заявки
      </h2>
      <ol role="list" className="flex flex-col @[40rem]:flex-row @[40rem]:gap-2">
        {steps.map((step, i) => (
          <Step key={step.key} step={step} totals={totals} last={i === steps.length - 1} />
        ))}
      </ol>
    </Card>
  );
}
