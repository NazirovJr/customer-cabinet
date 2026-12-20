import { SCENARIOS } from '@gector/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, vi } from 'vitest';
import { AppRoutes } from '@/app/routes';

function Probe() {
  const { search } = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <output data-testid="search">{search}</output>
      <button type="button" onClick={() => navigate(-1)}>
        history-back
      </button>
    </>
  );
}

function renderAt(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
        <Probe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const search = () => screen.getByTestId('search').textContent;
const scenarioGroup = () => screen.getByRole('radiogroup', { name: 'Сценарий заявки' });
const statusBadge = async (text: string) => {
  await screen.findByRole('heading', { level: 1, name: 'Заявка № 853933' });
  await waitFor(() => {
    const h1 = screen.getByRole('heading', { level: 1, name: 'Заявка № 853933' });
    expect(within(h1.parentElement as HTMLElement).getByText(text)).toBeInTheDocument();
  });
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe('DemoPanel', () => {
  it('рендерит все сценарии из SCENARIOS и отмечает текущий', async () => {
    renderAt('/o/demo-853933?scenario=paid');
    const radios = within(scenarioGroup()).getAllByRole('radio');
    expect(radios.map((r) => r.textContent)).toEqual(SCENARIOS.map((s) => s.title));
    expect(within(scenarioGroup()).getByRole('radio', { name: 'Готовим к отгрузке (оплачено)' })).toBeChecked();
    expect(screen.getByText(/в настоящем кабинете его нет/)).toBeInTheDocument();
    await statusBadge('Готовим к отгрузке');
  });

  it('клик меняет ?scenario= и контент страницы', async () => {
    renderAt('/o/demo-853933');
    fireEvent.click(within(scenarioGroup()).getByRole('radio', { name: 'Подбираем товары' }));
    expect(search()).toBe('?scenario=matching');
    await statusBadge('Подбираем товары');
    expect(screen.getByText('Показан сценарий: Подбираем товары')).toBeInTheDocument();
  });

  it('сценарий по умолчанию убирает параметр, остальные параметры остаются', () => {
    renderAt('/o/demo-853933?scenario=paid&source=api&utm=1');
    fireEvent.click(within(scenarioGroup()).getByRole('radio', { name: /Предложение готово/ }));
    expect(search()).toBe('?source=api&utm=1');
  });

  it('?source=api сохраняется при смене сценария', () => {
    renderAt('/o/demo-853933?source=api');
    fireEvent.click(within(scenarioGroup()).getByRole('radio', { name: 'Отгружена' }));
    expect(search()).toBe('?source=api&scenario=completed');
  });

  it('источник по умолчанию убирается из URL', () => {
    renderAt('/o/demo-853933?source=api');
    fireEvent.click(screen.getByRole('radio', { name: 'Статический мок' }));
    expect(search()).toBe('');
  });

  it('стрелки: переключают сценарий, переносят фокус, не засоряют историю', () => {
    renderAt('/o/demo-853933?scenario=received');
    const radio = (name: string) => within(scenarioGroup()).getByRole('radio', { name });
    const received = radio('Заявка принята');
    received.focus();

    fireEvent.keyDown(received, { key: 'ArrowRight' });
    expect(search()).toBe('?scenario=matching');
    expect(radio('Подбираем товары')).toHaveFocus();

    fireEvent.keyDown(radio('Подбираем товары'), { key: 'ArrowLeft' });
    expect(search()).toBe('?scenario=received');
    expect(received).toHaveFocus();

    fireEvent.keyDown(received, { key: 'ArrowLeft' });
    expect(search()).toBe('?scenario=completed');
    expect(radio('Отгружена')).toHaveFocus();

    // стрелки — replace: «назад» после click+стрелка уходит к состоянию до клика
    fireEvent.click(radio('Заявка принята'));
    fireEvent.click(radio('Подбираем товары'));
    fireEvent.keyDown(radio('Подбираем товары'), { key: 'ArrowRight' });
    expect(search()).toBe('?scenario=clarification');
    fireEvent.click(screen.getByRole('button', { name: 'history-back' }));
    expect(search()).toBe('?scenario=received');
  });

  it('Home и End выбирают первый и последний сценарий', () => {
    renderAt('/o/demo-853933?scenario=paid');
    const paid = within(scenarioGroup()).getByRole('radio', { name: /Готовим к отгрузке/ });
    fireEvent.keyDown(paid, { key: 'End' });
    expect(search()).toBe('?scenario=completed');
    fireEvent.keyDown(within(scenarioGroup()).getByRole('radio', { name: 'Отгружена' }), { key: 'Home' });
    expect(search()).toBe('?scenario=received');
    expect(within(scenarioGroup()).getByRole('radio', { name: 'Заявка принята' })).toHaveFocus();
  });

  it('roving tabindex: tabindex=0 только у выбранного', () => {
    renderAt('/o/demo-853933?scenario=matching');
    const radios = within(scenarioGroup()).getAllByRole('radio');
    expect(radios.map((r) => r.tabIndex)).toEqual([-1, 0, -1, -1, -1, -1]);
  });

  it('клик — push: «назад» возвращает предыдущий сценарий', () => {
    renderAt('/o/demo-853933?scenario=received');
    fireEvent.click(within(scenarioGroup()).getByRole('radio', { name: 'Отгружена' }));
    expect(search()).toBe('?scenario=completed');
    fireEvent.click(screen.getByRole('button', { name: 'history-back' }));
    expect(search()).toBe('?scenario=received');
    expect(within(scenarioGroup()).getByRole('radio', { name: 'Заявка принята' })).toBeChecked();
  });

  it('невалидный ?scenario= — выбран сценарий по умолчанию, показано его описание', () => {
    renderAt('/o/demo-853933?scenario=bogus');
    expect(within(scenarioGroup()).getByRole('radio', { name: /Предложение готово/ })).toBeChecked();
    expect(screen.getByText(/9 из 10 позиций подобраны, счёт выставлен/)).toBeInTheDocument();
  });

  it('sessionStorage бросает исключение — панель работает', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('denied');
    });
    renderAt('/o/demo-853933');
    fireEvent.click(screen.getByRole('button', { name: /Свернуть/ }));
    expect(screen.queryByRole('radiogroup', { name: 'Сценарий заявки' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Развернуть/ })).toBeInTheDocument();
  });

  it('на 404-странице панель есть, запроса нет', async () => {
    const fetchMock = vi.fn(() => Promise.reject(new Error('no network')));
    vi.stubGlobal('fetch', fetchMock);
    renderAt('/nope');
    expect(screen.getByRole('radiogroup', { name: 'Сценарий заявки' })).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('VITE_DEMO_PANEL=false скрывает панель', async () => {
    vi.stubEnv('VITE_DEMO_PANEL', 'false');
    renderAt('/o/demo-853933');
    await screen.findByRole('heading', { level: 1, name: 'Заявка № 853933' });
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
  });

  it('индикатор: мок для статического режима', async () => {
    renderAt('/o/demo-853933');
    expect(await screen.findByText('мок')).toBeInTheDocument();
  });

  it('индикатор: «мок — сервер недоступен» при фолбэке', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    renderAt('/o/demo-853933?source=api');
    expect(await screen.findByText('мок — сервер недоступен')).toBeInTheDocument();
  });

  it('сворачивание скрывает тело и запоминается в sessionStorage', () => {
    renderAt('/o/demo-853933');
    fireEvent.click(screen.getByRole('button', { name: /Свернуть/ }));
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    expect(sessionStorage.getItem('gector.demoPanel.collapsed')).toBe('1');
  });
});
