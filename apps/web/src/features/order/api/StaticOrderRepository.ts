import { applyScenario, baseOrder, type ScenarioId } from '@gector/shared';
import { DEMO_TOKEN } from '@/shared/lib/routes';
import { OrderNotFoundError, type OrderRepository } from './OrderRepository';

export class StaticOrderRepository implements OrderRepository {
  async getOrder(token: string, scenario: ScenarioId) {
    if (token !== DEMO_TOKEN) throw new OrderNotFoundError();
    return applyScenario(baseOrder, scenario);
  }

  getInvoiceUrl() {
    return '/invoice-demo.pdf';
  }
}
