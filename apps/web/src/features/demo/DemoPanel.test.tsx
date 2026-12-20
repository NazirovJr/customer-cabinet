import { SCENARIOS } from '@gector/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, vi } from 'vitest';
import { AppRoutes } from '@/app/routes';

function Probe() {
  const { search } = useLocation();
  return <output data-testid="search">{search}</output>;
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
  sessionStorage.clear();
});

describe('DemoPanel', () => {
  it('рендерит все сценарии из SCENARIOS и отмечает текущий', async () => {
    renderAt('/o/demo-853933?scenario=paid');
    const radios = within(scenarioGroup()).getAllByRole('radio');
    expect(radios.map((r) => r.textContent)).toEqual(SCENARIOS.map((s) => s.title));
    expect(within(scenarioGroup()).getByRole('radio', { name: 'Оплачено, готовим к отгрузке' })).toBeChecked();
    expect(screen.getByText(/в настоящем кабинете его нет/)).toBeInTheDocument();
    await statusBadge('Готовим к отгрузке');
  });

  it('клик меняет ?scenario= и контент страницы', async () => {
    renderAt('/o/demo-853933');
    fireEvent.click(within(scenarioGroup()).getByRole('radio', { name: 'Идёт подбор' }));
    expect(search()).toBe('?scenario=matching');
    await statusBadge('Подбираем товары');
    expect(screen.getByText('Показан сценарий: Идёт подбор')).toBeInTheDocument();
  });

  it('сценарий по умолчанию убирает параметр, остальные параметры остаются', () => {
    renderAt('/o/demo-853933?scenario=paid&source=api&utm=1');
    fireEvent.click(within(scenarioGroup()).getByRole('radio', { name: /Предложение готово/ }));
    expect(search()).toBe('?source=api&utm=1');
  });

  it('?source=api сохраняется при смене сценария', () => {
    renderAt('/o/demo-853933?source=api');
    fireEvent.click(within(scenarioGroup()).getByRole('radio', { name: 'Отгружено' }));
    expect(search()).toBe('?source=api&scenario=completed');
  });

  it('источник по умолчанию убирается из URL', () => {
    renderAt('/o/demo-853933?source=api');
    fireEvent.click(screen.getByRole('radio', { name: 'Статический мок' }));
    expect(search()).toBe('');
  });

  it('стрелки переключают сценарий и переносят фокус', () => {
    renderAt('/o/demo-853933?scenario=received');
    const first = within(scenarioGroup()).getByRole('radio', { name: 'Заявка принята' });
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(search()).toBe('?scenario=matching');
    const second = within(scenarioGroup()).getByRole('radio', { name: 'Идёт подбор' });
    expect(second).toHaveFocus();
    fireEvent.keyDown(second, { key: 'ArrowLeft' });
    fireEvent.keyDown(first, { key: 'ArrowLeft' });
    expect(search()).toBe('?scenario=completed');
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
