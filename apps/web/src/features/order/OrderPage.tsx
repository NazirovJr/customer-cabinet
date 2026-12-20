import { deriveNextAction } from '@gector/shared';
import { useParams } from 'react-router-dom';
import { Alert } from '@/shared/ui/Alert';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Skeleton } from '@/shared/ui/Skeleton';
import { useOrder } from './api/useOrder';
import { OrderNotFoundError } from './api/OrderRepository';
import { NotFoundPage } from './NotFoundPage';
import { InvoiceButton } from './ui/InvoiceButton';
import { MobileInvoiceBar } from './ui/MobileInvoiceBar';
import { NextActionCard } from './ui/NextActionCard';
import { OrderHeader } from './ui/OrderHeader';
import { OrderItems } from './ui/OrderItems';
import { OrderTotals } from './ui/OrderTotals';
import { PayerCard } from './ui/PayerCard';
import { PaymentCard } from './ui/PaymentCard';
import { StatusTimeline } from './ui/StatusTimeline';

function OrderSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Загрузка заявки">
      <h1 className="sr-only">Заявка</h1>
      <div className="space-y-2">
        <Skeleton className="h-9 w-2/3 max-w-sm" />
        <Skeleton className="h-5 w-full max-w-md" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <Card className="space-y-3">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </Card>
          <Card className="space-y-3">
            <Skeleton className="h-5 w-1/4" />
            <Skeleton className="h-16 w-full" />
          </Card>
          <Card className="space-y-3">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </Card>
          <Card className="space-y-3">
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-9 w-1/2" />
          </Card>
        </div>
        <Card className="space-y-3">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-4 w-2/3" />
        </Card>
      </div>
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

  const { order, origin, invoiceUrl } = data;
  const { invoice } = order;
  const noteInAction = deriveNextAction(order).kind === 'pay_invoice';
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
      <OrderHeader order={order} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <NextActionCard
          order={order}
          className="lg:col-start-1"
          action={invoice && <InvoiceButton invoice={invoice} url={invoiceUrl} variant="primary" />}
        />
        <StatusTimeline order={order} className="lg:col-start-1" />
        <aside className="space-y-6 lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:sticky lg:top-6 lg:self-start">
          <PaymentCard
            order={order}
            action={
              invoice && (
                <InvoiceButton
                  invoice={invoice}
                  url={invoiceUrl}
                  showNote={!noteInAction}
                  paid={order.paymentStatus === 'paid'}
                />
              )
            }
          />
          <PayerCard order={order} />
        </aside>
        <OrderItems order={order} className="lg:col-start-1" />
        <OrderTotals order={order} className="lg:col-start-1" />
      </div>
      <MobileInvoiceBar order={order} invoiceUrl={invoiceUrl} />
    </div>
  );
}
