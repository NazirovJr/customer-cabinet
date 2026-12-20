import type { Order } from '@gector/shared';
import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useMediaQuery } from '@/shared/hooks/useMediaQuery';
import { Card } from '@/shared/ui/Card';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="text-body [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

function PayerDetails({ order }: { order: Order }) {
  const { payer, manager } = order;
  return (
    <div className="space-y-5">
      <dl className="space-y-3">
        <Field label="Название">{payer.name}</Field>
        <Field label="ИНН">{payer.inn}</Field>
        <Field label="КПП">{payer.kpp}</Field>
        <Field label="Адрес">{payer.address}</Field>
        <Field label="Email">{payer.email}</Field>
      </dl>
      {payer.isFictional && <p className="text-caption text-ink-muted">{payer.note}</p>}
      <div className="space-y-3 border-t border-line pt-4">
        <h3 className="text-body font-semibold">Ваш менеджер</h3>
        <dl className="space-y-3">
          <Field label="Имя">{manager.name}</Field>
          <Field label="Должность">{manager.position}</Field>
          <Field label="Телефон">
            <a href={`tel:${manager.phone.replace(/[^\d+]/g, '')}`} className="inline-flex min-h-11 items-center underline">
              {manager.phone}
            </a>
          </Field>
          <Field label="Email">
            <a href={`mailto:${manager.email}`} className="inline-flex min-h-11 items-center underline">
              {manager.email}
            </a>
          </Field>
        </dl>
      </div>
    </div>
  );
}

export function PayerCard({ order }: { order: Order }) {
  const desktop = useMediaQuery('(min-width: 64rem)');
  const [open, setOpen] = useState(false);
  if (desktop) {
    return (
      <Card as="section" aria-labelledby="payer-title" className="space-y-3">
        <h2 id="payer-title" className="text-title font-semibold">
          Плательщик
        </h2>
        <PayerDetails order={order} />
      </Card>
    );
  }
  return (
    <Card as="section" aria-labelledby="payer-title">
      <details open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 [&::-webkit-details-marker]:hidden">
          <h2 id="payer-title" className="text-title font-semibold">
            Плательщик
          </h2>
          <ChevronDown aria-hidden="true" className={`size-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
        </summary>
        <div className="mt-3">
          <PayerDetails order={order} />
        </div>
      </details>
    </Card>
  );
}
