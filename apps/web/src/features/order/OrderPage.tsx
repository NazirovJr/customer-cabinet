import { ORDER_STATUS_LABELS } from '@gector/shared';
import { useParams } from 'react-router-dom';
import { Alert } from '@/shared/ui/Alert';
import { Badge } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useOrder } from './api/useOrder';
import { OrderNotFoundError } from './api/OrderRepository';
import { NotFoundPage } from './NotFoundPage';

function OrderSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Загрузка заявки">
      <h1 className="sr-only">Заявка</h1>
      <Skeleton className="h-8 w-1/2" />
      <Card className="space-y-3">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </Card>
      <Card className="space-y-3">
        <Skeleton className="h-5 w-1/4" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </Card>
    </div>
  );
}

export function OrderPage() {
  const { token = '' } = useParams();
  const { data, error, isPending, refetch, isFetching } = useOrder(token);

  if (isPending) return <OrderSkeleton />;
  if (error instanceof OrderNotFoundError) return <NotFoundPage />;
  if (error) {
    return (
      <Alert tone="attention" title="Не удалось загрузить заявку">
        <h1 className="sr-only">Заявка</h1>
        <p>Проверьте соединение и попробуйте ещё раз.</p>
        <Button className="mt-3" variant="secondary" onClick={() => void refetch()} disabled={isFetching}>
          Повторить
        </Button>
      </Alert>
    );
  }

  const { order, origin } = data;
  return (
    <div className="space-y-6">
      <title>{`Заявка № ${order.number} — Учебный поставщик`}</title>
      {origin === 'static-fallback' && (
        <Alert tone="neutral">
          <p>Показаны демо-данные: сервер недоступен</p>
          <Button className="mt-3" variant="secondary" onClick={() => void refetch()} disabled={isFetching}>
            Повторить запрос
          </Button>
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-heading">Заявка № {order.number}</h1>
        <Badge tone="accent">{ORDER_STATUS_LABELS[order.status].title}</Badge>
      </div>
    </div>
  );
}
