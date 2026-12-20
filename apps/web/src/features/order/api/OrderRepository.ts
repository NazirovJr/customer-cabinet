import type { Order, ScenarioId } from '@gector/shared';

export interface OrderRepository {
  getOrder(token: string, scenario: ScenarioId, signal?: AbortSignal): Promise<Order>;
  getInvoiceUrl(token: string, scenario?: ScenarioId): string;
}

export class OrderNotFoundError extends Error {
  constructor() {
    super('Заявка не найдена');
    this.name = 'OrderNotFoundError';
  }
}
