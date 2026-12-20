import type { Order, ScenarioId } from '@gector/shared';
import { ApiOrderRepository } from './ApiOrderRepository';
import { OrderNotFoundError, type OrderRepository } from './OrderRepository';
import { StaticOrderRepository } from './StaticOrderRepository';

export type DataSource = 'static' | 'api';
export type OrderOrigin = DataSource | 'static-fallback';

export type OrderResult = { order: Order; origin: OrderOrigin; invoiceUrl: string };

const isDataSource = (v: unknown): v is DataSource => v === 'static' || v === 'api';

export function resolveDataSource(env: { VITE_DATA_SOURCE?: string }, searchParams: URLSearchParams): DataSource {
  const fromQuery = searchParams.get('source');
  if (isDataSource(fromQuery)) return fromQuery;
  return isDataSource(env.VITE_DATA_SOURCE) ? env.VITE_DATA_SOURCE : 'static';
}

export async function fetchOrder(
  source: DataSource,
  token: string,
  scenario: ScenarioId,
  apiBaseUrl = '',
  signal?: AbortSignal,
): Promise<OrderResult> {
  const load = async (repo: OrderRepository, origin: OrderOrigin): Promise<OrderResult> => ({
    order: await repo.getOrder(token, scenario, signal),
    origin,
    invoiceUrl: repo.getInvoiceUrl(token, scenario),
  });

  if (source === 'static') return load(new StaticOrderRepository(), 'static');
  try {
    return await load(new ApiOrderRepository(apiBaseUrl), 'api');
  } catch (e) {
    // Отмена и «не найдено» фолбэком не лечатся
    if (e instanceof OrderNotFoundError || signal?.aborted) throw e;
    return load(new StaticOrderRepository(), 'static-fallback');
  }
}
