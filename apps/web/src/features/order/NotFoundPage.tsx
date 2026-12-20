import { Link } from 'react-router-dom';
import { DEMO_ORDER_PATH } from '@/shared/lib/routes';
import { buttonClasses } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';

export function NotFoundPage() {
  return (
    <Card className="space-y-4">
      <title>Заявка не найдена — Учебный поставщик</title>
      <h1 className="text-heading">Заявка не найдена</h1>
      <p className="text-ink-muted">Проверьте ссылку или откройте демо-заявку.</p>
      <Link to={DEMO_ORDER_PATH} className={buttonClasses()}>
        Открыть демо-заявку
      </Link>
    </Card>
  );
}
