import { Download, Check, Clock, CircleDot, TriangleAlert } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { Alert } from '@/shared/ui/Alert';
import { Badge, type Tone } from '@/shared/ui/Badge';
import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';
import { Skeleton } from '@/shared/ui/Skeleton';

const badges = [
  { tone: 'success', label: 'Готово', icon: Check },
  { tone: 'accent', label: 'В работе', icon: CircleDot },
  { tone: 'attention', label: 'Нужно действие', icon: TriangleAlert },
  { tone: 'neutral', label: 'Ожидание', icon: Clock },
] as const satisfies ReadonlyArray<{ tone: Tone; label: string; icon: unknown }>;

// Временная заглушка: показывает примитивы, будет заменена страницей заявки.
export function OrderPage() {
  const { token } = useParams();
  return (
    <div className="space-y-6">
      <h1 className="text-heading">Заявка {token}</h1>
      <Card className="space-y-4">
        <h2 className="text-title font-semibold">Статусы</h2>
        <div className="flex flex-wrap gap-2">
          {badges.map(({ tone, label, icon }) => (
            <Badge key={tone} tone={tone} icon={icon}>
              {label}
            </Badge>
          ))}
        </div>
        <h2 className="text-title font-semibold">Кнопки</h2>
        <div className="flex flex-wrap gap-3">
          <Button>Основное действие</Button>
          <Button variant="secondary">Второстепенное</Button>
          <Button variant="ghost">Тихое</Button>
          <Button href="#" variant="secondary">
            <Download aria-hidden="true" className="size-5" />
            Кнопка-ссылка
          </Button>
        </div>
      </Card>
      <div className="space-y-3">
        <Alert tone="success" title="Успех">Операция выполнена.</Alert>
        <Alert tone="accent" title="Информация">Заявка в работе.</Alert>
        <Alert tone="attention" title="Внимание">Нужно оплатить счёт.</Alert>
        <Alert tone="neutral" title="Нейтрально">Ожидаем следующий этап.</Alert>
      </div>
      <Card className="space-y-3">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </Card>
    </div>
  );
}
