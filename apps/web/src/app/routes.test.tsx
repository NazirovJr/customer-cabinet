import { screen } from '@testing-library/react';
import { renderApp } from '@/test/utils';

describe('маршруты', () => {
  it('редиректит / на демо-заявку и рисует layout', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { level: 1, name: /853933/ })).toBeInTheDocument();
    expect(screen.getByText('Кабинет покупателя')).toBeInTheDocument();
    expect(screen.getByText('Учебные данные. Не для реальных платежей')).toBeInTheDocument();
  });

  it('показывает «Заявка не найдена» для неизвестного пути', () => {
    renderApp('/unknown/path');
    expect(screen.getByRole('heading', { name: 'Заявка не найдена' })).toBeInTheDocument();
  });
});
