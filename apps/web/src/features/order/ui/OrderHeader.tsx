import { ORDER_STATUS_LABELS, type Order } from '@gector/shared';
import { formatDate } from '@/shared/lib/date';
import { Badge } from '@/shared/ui/Badge';
import { ORDER_STATUS_VIEW } from './statusTone';

export function OrderHeader({ order }: { order: Order }) {
  const { tone, icon } = ORDER_STATUS_VIEW[order.status];
  return (
    <header className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="text-heading">Заявка № {order.number}</h1>
        <Badge tone={tone} icon={icon} className="text-body">
          {ORDER_STATUS_LABELS[order.status].title}
        </Badge>
      </div>
      <p className="text-body text-ink-muted [overflow-wrap:anywhere]">
        От {formatDate(order.createdAt)} · {order.payer.name}, ИНН {order.payer.inn}
      </p>
    </header>
  );
}
