import { afterEach, vi } from 'vitest';
import { fetchOrder, resolveDataSource } from './dataSource';

const q = (s: string) => new URLSearchParams(s);

describe('resolveDataSource', () => {
  it('по умолчанию static', () => {
    expect(resolveDataSource({}, q(''))).toBe('static');
  });
  it('берёт значение из env', () => {
    expect(resolveDataSource({ VITE_DATA_SOURCE: 'api' }, q(''))).toBe('api');
  });
  it('query переопределяет env', () => {
    expect(resolveDataSource({ VITE_DATA_SOURCE: 'api' }, q('source=static'))).toBe('static');
    expect(resolveDataSource({}, q('source=api'))).toBe('api');
  });
  it('игнорирует неизвестные значения', () => {
    expect(resolveDataSource({ VITE_DATA_SOURCE: 'x' }, q('source=y'))).toBe('static');
  });
});

describe('fetchOrder', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const hangingFetch = () =>
    vi.fn((_url: unknown, init?: RequestInit) =>
      new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      }),
    );

  it('таймаут 8 с даёт фолбэк на статику, fetch вызван один раз', async () => {
    vi.useFakeTimers();
    const fetchMock = hangingFetch();
    vi.stubGlobal('fetch', fetchMock);
    const promise = fetchOrder('api', 'demo-853933', 'received');
    await vi.advanceTimersByTimeAsync(8000);
    const result = await promise;
    expect(result.origin).toBe('static-fallback');
    expect(result.invoiceUrl).toBe('/invoice-demo.pdf');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('отмена внешним signal пробрасывается без фолбэка', async () => {
    vi.stubGlobal('fetch', hangingFetch());
    const controller = new AbortController();
    const promise = fetchOrder('api', 'demo-853933', 'received', '', controller.signal);
    controller.abort();
    await expect(promise).rejects.toMatchObject({ name: 'AbortError' });
  });
});
