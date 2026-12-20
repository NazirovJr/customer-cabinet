import { ITEM_STATUS_LABELS, calcTotals, formatMoney, type ItemStatus, type Order, type OrderItem } from '@gector/shared';
import { AlertTriangle, Ban, Clock, Truck, type LucideIcon } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Badge, type Tone } from '@/shared/ui/Badge';
import { Card } from '@/shared/ui/Card';

type View = { tone: Tone; icon: LucideIcon; row: string };

// Не matched: без красного, тон по смыслу. Нет предложения — приглушённый фон.
const ITEM_VIEW: Partial<Record<ItemStatus, View>> = {
  pending: { tone: 'accent', icon: Clock, row: 'border-dashed bg-canvas' },
  needs_clarification: { tone: 'attention', icon: AlertTriangle, row: 'border-attention-line bg-attention-soft/40' },
  unavailable: { tone: 'neutral', icon: Ban, row: 'border-dashed bg-muted-soft/60' },
};

const NO_OFFER_TEXT: Record<Exclude<ItemStatus, 'matched'>, string> = {
  pending: 'Ищем подходящий товар у поставщиков',
  needs_clarification: 'Предложение зависит от вашего ответа',
  unavailable: 'Предложения нет',
};

// Ниже порога таблица перестраивается в карточки: thead скрыт визуально, у ячеек подписи из data-label.
const cell = cn('block', '@[36rem]:table-cell');
const numCell = cn(
  cell,
  'whitespace-nowrap tabular-nums',
  '@[36rem]:px-3 @[36rem]:py-3.5 @[36rem]:text-right @[36rem]:align-top',
  'flex items-baseline justify-between gap-3 py-1',
  '@[36rem]:before:hidden before:text-caption before:font-normal before:text-ink-muted before:content-[attr(data-label)]',
);

function Money({ item, value }: { item: OrderItem; value: number | null }) {
  if (value !== null) return <span className="font-medium">{formatMoney(value)}</span>;
  return (
    <span className="text-ink-muted">
      <span aria-hidden="true">—</span>
      <span className="sr-only">{item.status === 'unavailable' ? 'нет' : 'появится после подбора'}</span>
    </span>
  );
}

function Position({ item }: { item: OrderItem }) {
  const view = ITEM_VIEW[item.status];
  const muted = item.status === 'unavailable';
  return (
    <div className="min-w-0 space-y-2">
      <div>
        <p className="text-caption text-ink-muted">Вы запросили</p>
        <p className={cn('break-words [overflow-wrap:anywhere] font-medium', muted && 'text-ink-muted')}>{item.clientName}</p>
      </div>
      {item.status === 'matched' ? (
        <div>
          <p className="text-caption text-ink-muted">Предлагаем</p>
          <p className="break-words [overflow-wrap:anywhere]">{item.supplierName}</p>
          {item.supplierSku && <p className="text-caption text-ink-muted">Артикул {item.supplierSku}</p>}
        </div>
      ) : (
        view && (
          <div className="space-y-1.5">
            <Badge tone={view.tone} icon={view.icon}>
              {ITEM_STATUS_LABELS[item.status].title}
            </Badge>
            <p className="text-body text-ink-muted">{NO_OFFER_TEXT[item.status as Exclude<ItemStatus, 'matched'>]}</p>
            <p className="text-caption text-ink-muted">{item.note ?? ITEM_STATUS_LABELS[item.status].description}</p>
          </div>
        )
      )}
      {item.shippingEta && (
        <p className="flex items-center gap-1.5 text-caption text-ink-muted">
          <Truck aria-hidden="true" className="size-4 shrink-0" />
          <span className="sr-only">Срок отгрузки: </span>
          {item.shippingEta}
        </p>
      )}
    </div>
  );
}

function Row({ item, index }: { item: OrderItem; index: number }) {
  const view = ITEM_VIEW[item.status];
  return (
    <tr
      className={cn(
        'block rounded-lg border border-line p-4',
        '@[36rem]:table-row @[36rem]:rounded-none @[36rem]:border-0 @[36rem]:border-b @[36rem]:p-0 @[36rem]:last:border-b-0',
        view?.row,
      )}
    >
      <td data-label="Позиция №" className={cn(cell, 'mb-2 text-caption font-medium text-ink-muted tabular-nums', '@[36rem]:px-3 @[36rem]:py-3.5 @[36rem]:align-top @[36rem]:text-body @[36rem]:font-normal')}>
        <span className="@[36rem]:hidden" aria-hidden="true">Позиция </span>
        {index + 1}
      </td>
      <td className={cn(cell, '@[36rem]:py-3.5 @[36rem]:pr-3')}>
        <Position item={item} />
      </td>
      <td data-label="Количество" className={numCell}>
        {item.quantity}&nbsp;{item.unit}
      </td>
      <td data-label="Цена за единицу" className={numCell}>
        <Money item={item} value={item.unitPriceKopecks} />
      </td>
      <td data-label="Сумма" className={cn(numCell, '@[36rem]:pr-4')}>
        <Money item={item} value={item.lineTotalKopecks} />
      </td>
    </tr>
  );
}

const TH = cn('px-3 py-2 text-caption font-medium text-ink-muted');

export function OrderItems({ order, className }: { order: Order; className?: string }) {
  const { pricedCount, totalCount } = calcTotals(order.items);
  return (
    <Card as="section" aria-labelledby="items-title" className={cn('space-y-4', className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="items-title" className="text-title font-semibold">
          Товарные позиции
        </h2>
        <p className="text-body font-medium text-ink-muted">
          Подобрано {pricedCount} из {totalCount}
        </p>
      </div>
      <div className="@container">
        <table className="block w-full border-collapse text-left @[36rem]:table">
          <caption className="sr-only">Позиции заявки: что вы запросили и что мы предлагаем</caption>
          <thead className="sr-only @[36rem]:not-sr-only @[36rem]:table-header-group">
            <tr className="@[36rem]:table-row @[36rem]:border-b @[36rem]:border-line">
              <th scope="col" className={cn(TH, 'w-10')}>№</th>
              <th scope="col" className={TH}>Позиция</th>
              <th scope="col" className={cn(TH, 'text-right')}>Кол-во</th>
              <th scope="col" className={cn(TH, 'text-right')}>Цена</th>
              <th scope="col" className={cn(TH, 'pr-4 text-right')}>Сумма</th>
            </tr>
          </thead>
          <tbody className="block space-y-3 @[36rem]:table-row-group @[36rem]:space-y-0">
            {order.items.map((item, i) => (
              <Row key={item.id} item={item} index={i} />
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
