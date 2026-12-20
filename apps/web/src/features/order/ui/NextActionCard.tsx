import { deriveNextAction, type Order } from '@gector/shared';
import { AlertTriangle, Mail, Phone, Info } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';

type Props = { order: Order; action?: ReactNode; className?: string };

export function NextActionCard({ order, action, className }: Props) {
  const next = deriveNextAction(order);
  const needsAction = next.kind !== 'none';
  const Icon = needsAction ? AlertTriangle : Info;
  const subject = encodeURIComponent(`Заявка № ${order.number}`);
  const { manager } = order;

  return (
    <Card
      as="section"
      aria-labelledby="next-action-title"
      className={cn(
        'space-y-4',
        className,
        needsAction ? 'border-attention-line border-l-4 bg-attention-soft text-attention-ink' : 'text-ink',
      )}
    >
      <div className="flex items-start gap-3">
        <Icon
          aria-hidden="true"
          className={cn('mt-1 size-6 shrink-0', needsAction ? 'text-attention-ink' : 'text-ink-muted')}
        />
        <div className="min-w-0 space-y-2">
          <h2 id="next-action-title" className="text-title font-semibold">
            {next.title}
          </h2>
          <p className="text-body [overflow-wrap:anywhere]">{next.description}</p>
        </div>
      </div>
      <p className={cn('text-body', needsAction ? 'text-attention-ink' : 'text-ink-muted')}>
        <span className="font-semibold">Что дальше: </span>
        {next.nextStep}
      </p>
      {next.kind === 'answer_manager' && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button href={`mailto:${manager.email}?subject=${subject}`} className="w-full shrink-0 whitespace-nowrap sm:w-auto">
            <Mail aria-hidden="true" className="size-5" />
            Написать менеджеру
          </Button>
          <div className="flex flex-wrap items-center gap-x-4 text-body">
            <div>
              <p className="font-medium">{manager.name}</p>
              <p className="[overflow-wrap:anywhere]">{manager.email}</p>
            </div>
            <a
              href={`tel:${manager.phone.replace(/[^\d+]/g, '')}`}
              className="inline-flex min-h-11 items-center gap-1.5 font-medium underline"
            >
              <Phone aria-hidden="true" className="size-4" />
              {manager.phone}
            </a>
          </div>
        </div>
      )}
      {next.kind === 'pay_invoice' && action}
    </Card>
  );
}
