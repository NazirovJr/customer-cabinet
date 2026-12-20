import { baseOrder } from '@gector/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { StaticOrderRepository } from './api/StaticOrderRepository';
import { renderApp } from '@/test/utils';

const FALLBACK = 'Показаны демо-данные: сервер недоступен';
const API = '/o/demo-853933?source=api';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function stubFetch(impl: () => Promise<unknown>) {
  const fn = vi.fn<(...args: unknown[]) => Promise<unknown>>(() => impl());
  vi.stubGlobal('fetch', fn);
  return fn;
}

describe('OrderPage', () => {
  it('статический режим: номер заявки без сетевых запросов', async () => {
    const fetchMock = stubFetch(() => Promise.reject(new Error('no network')));
    renderApp('/o/demo-853933');
    expect(await screen.findByRole('heading', { level: 1, name: 'Заявка № 853933' })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByText(FALLBACK)).not.toBeInTheDocument();
  });

  it('?scenario=received меняет статус', async () => {
    renderApp('/o/demo-853933?scenario=received');
    const h1 = await screen.findByRole('heading', { level: 1, name: 'Заявка № 853933' });
    expect(within(h1.parentElement as HTMLElement).getByText('Заявка принята')).toBeInTheDocument();
  });

  it('неизвестный сценарий даёт сценарий по умолчанию', async () => {
    renderApp('/o/demo-853933?scenario=bogus');
    const h1 = await screen.findByRole('heading', { level: 1, name: 'Заявка № 853933' });
    expect(within(h1.parentElement as HTMLElement).getByText('Предложение готово')).toBeInTheDocument();
  });

  it('неизвестный токен показывает «Заявка не найдена»', async () => {
    renderApp('/o/other');
    expect(await screen.findByRole('heading', { name: 'Заявка не найдена' })).toBeInTheDocument();
  });

  it('api: фолбэк при сетевой ошибке', async () => {
    stubFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    renderApp(API);
    expect(await screen.findByText(FALLBACK)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Заявка № 853933' })).toBeInTheDocument();
  });

  it('api: фолбэк при 5xx', async () => {
    stubFetch(() => Promise.resolve(new Response('boom', { status: 503 })));
    renderApp(API);
    expect(await screen.findByText(FALLBACK)).toBeInTheDocument();
  });

  it('api: фолбэк при невалидном ответе', async () => {
    stubFetch(() => Promise.resolve(Response.json({ foo: 1 })));
    renderApp(API);
    expect(await screen.findByText(FALLBACK)).toBeInTheDocument();
  });

  it('api: 404 не фолбэчится', async () => {
    const fetchMock = stubFetch(() => Promise.resolve(new Response('{}', { status: 404 })));
    renderApp(API);
    expect(await screen.findByRole('heading', { name: 'Заявка не найдена' })).toBeInTheDocument();
    expect(screen.queryByText(FALLBACK)).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('api: валидный ответ без плашки', async () => {
    const fetchMock = stubFetch(() => Promise.resolve(Response.json(baseOrder)));
    renderApp(API);
    expect(await screen.findByRole('heading', { level: 1, name: 'Заявка № 853933' })).toBeInTheDocument();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/v1/orders/demo-853933?scenario=offer-partial');
    expect(screen.queryByText(FALLBACK)).not.toBeInTheDocument();
  });

  it('ошибка: h1, «Повторить» и успешный повтор', async () => {
    vi.spyOn(StaticOrderRepository.prototype, 'getOrder').mockRejectedValueOnce(new Error('boom')).mockRejectedValueOnce(new Error('boom'));
    renderApp('/o/demo-853933');
    expect(await screen.findByRole('alert', {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Заявка' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Заявка № 853933' })).toBeInTheDocument();
  });

  it('плашка фолбэка: «Повторить запрос» делает новый запрос', async () => {
    const fetchMock = stubFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    renderApp(API);
    fireEvent.click(await screen.findByRole('button', { name: 'Повторить запрос' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
  });
});
