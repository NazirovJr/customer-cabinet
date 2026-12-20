import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from './routes';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('маршруты', () => {
  it('редиректит / на демо-заявку и рисует layout', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: /demo-853933/ })).toBeInTheDocument();
    expect(screen.getByText('Кабинет покупателя')).toBeInTheDocument();
    expect(screen.getByText('Учебные данные. Не для реальных платежей')).toBeInTheDocument();
  });

  it('показывает «Заявка не найдена» для неизвестного пути', () => {
    renderAt('/unknown/path');
    expect(screen.getByRole('heading', { name: 'Заявка не найдена' })).toBeInTheDocument();
  });
});
