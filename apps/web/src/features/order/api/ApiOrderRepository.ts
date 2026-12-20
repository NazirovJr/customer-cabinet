import { Order, type ScenarioId } from '@gector/shared';
import { OrderNotFoundError, type OrderRepository } from './OrderRepository';

export const API_TIMEOUT_MS = 8000;

export class ApiOrderRepository implements OrderRepository {
  constructor(private readonly baseUrl = '') {}

  private url(token: string, scenario?: ScenarioId, suffix = '') {
    const query = scenario ? `?scenario=${encodeURIComponent(scenario)}` : '';
    return `${this.baseUrl}/api/v1/orders/${encodeURIComponent(token)}${suffix}${query}`;
  }

  async getOrder(token: string, scenario: ScenarioId, signal?: AbortSignal) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    const onAbort = () => controller.abort(signal?.reason);
    if (signal?.aborted) onAbort();
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const res = await fetch(this.url(token, scenario), { signal: controller.signal });
      if (res.status === 404) throw new OrderNotFoundError();
      if (!res.ok) throw new Error(`Сервер вернул ${res.status}`);
      return Order.parse(await res.json());
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }

  getInvoiceUrl(token: string, scenario?: ScenarioId) {
    return this.url(token, scenario, '/invoice');
  }
}
