import { Button } from '@/shared/ui/Button';
import { Card } from '@/shared/ui/Card';

export function NotFoundPage() {
  return (
    <Card className="space-y-4">
      <h1 className="text-heading">Заявка не найдена</h1>
      <p className="text-ink-muted">Проверьте ссылку или откройте демо-заявку.</p>
      <Button href="/o/demo-853933">Открыть демо-заявку</Button>
    </Card>
  );
}
