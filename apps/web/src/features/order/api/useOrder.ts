import { DEFAULT_SCENARIO, isScenarioId } from '@gector/shared';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { fetchOrder, resolveDataSource } from './dataSource';
import { OrderNotFoundError } from './OrderRepository';

export function useOrder(token: string, { enabled = true }: { enabled?: boolean } = {}) {
  const [searchParams] = useSearchParams();
  const raw = searchParams.get('scenario');
  const scenario = isScenarioId(raw) ? raw : DEFAULT_SCENARIO;
  const source = resolveDataSource(import.meta.env, searchParams);

  return useQuery({
    queryKey: ['order', token, scenario, source],
    queryFn: ({ signal }) => fetchOrder(source, token, scenario, import.meta.env.VITE_API_BASE_URL ?? '', signal),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: (query) => (query.state.data?.origin === 'static' ? Infinity : 30_000),
    retry: (count, error) => !(error instanceof OrderNotFoundError) && count < 1,
  });
}
