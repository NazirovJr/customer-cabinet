import { buildTimeline, calcTotals, type Order, type TimelineState, type TimelineStep } from '@gector/shared';
import { AlertTriangle, Check, Circle, CircleDot, XCircle, type LucideIcon } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatShortDate } from '@/shared/lib/date';
import { Card } from '@/shared/ui/Card';

const STATE_VIEW: Record<TimelineState, { icon: LucideIcon; sr: string; marker: string; text: string }> = {
  done: { icon: Check, sr: 'пройдено', marker: 'border-success-ink bg-success-ink text-on-accent', text: 'text-ink' },
  current: { icon: CircleDot, sr: 'текущий этап', marker: 'border-accent bg-accent text-on-accent ring-4 ring-accent-soft', text: 'text-ink font-semibold' },
  attention: { icon: AlertTriangle, sr: 'нужно ваше уточнение', marker: 'border-attention-ink bg-attention-soft text-attention-ink ring-4 ring-attention-soft', text: 'text-ink font-semibold' },
  upcoming: { icon: Circle, sr: 'ещё впереди', marker: 'border-muted-line bg-surface text-muted-line', text: 'text-ink-muted' },
  cancelled: { icon: XCircle, sr: 'заявка отменена', marker: 'border-muted-ink bg-muted-soft text-muted-ink', text: 'text-muted-ink font-semibold' },
};

function Step({ step, order, last }: { step: TimelineStep; order: Order; last: boolean }) {
  const view = STATE_VIEW[step.state];
  const Icon = view.icon;
  const showProgress = step.key === 'matching' && (step.state === 'current' || step.state === 'attention');
  const totals = calcTotals(order.items);

  return (
    <li
      aria-current={step.state === 'current' || step.state === 'attention' ? 'step' : undefined}
      className="relative flex gap-4 pb-6 last:pb-0 md:flex-1 md:flex-col md:items-center md:gap-3 md:pb-0 md:text-center"
    >
      {!last && (
        <span
          aria-hidden="true"
          className={cn(
            'absolute left-4 top-9 -ml-px h-[calc(100%-2.25rem)] w-0.5 md:left-[calc(50%+1.5rem)] md:top-4 md:ml-0 md:h-0.5 md:w-[calc(100%-3rem)]',
            step.state === 'done' ? 'bg-success-ink' : 'bg-muted-line',
          )}
        />
      )}
      <span className={cn('relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border-2', view.marker)}>
        <Icon aria-hidden="true" className="size-4" />
      </span>
      <div className="min-w-0 space-y-1 pt-1 md:pt-0">
        <p className={cn('text-body', view.text)}>
          {step.title}
          <span className="sr-only"> — {view.sr}</span>
        </p>
        {step.state === 'attention' && <p className="text-caption font-medium text-attention-ink">Нужно ваше уточнение</p>}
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

export function StatusTimeline({ order }: { order: Order }) {
  const steps = buildTimeline(order);
  return (
    <Card role="region" aria-labelledby="timeline-title" className="space-y-5">
      <h2 id="timeline-title" className="text-title font-semibold">
        Обработка заявки
      </h2>
      <ol className="flex flex-col md:flex-row md:gap-2">
        {steps.map((step, i) => (
          <Step key={step.key} step={step} order={order} last={i === steps.length - 1} />
        ))}
      </ol>
    </Card>
  );
}
