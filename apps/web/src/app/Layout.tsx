import { Outlet } from 'react-router-dom';
import { DemoPanel, isDemoPanelEnabled } from '@/features/demo/DemoPanel';

export function Layout() {
  return (
    <div className="flex min-h-dvh flex-col">
      {isDemoPanelEnabled() && <DemoPanel />}
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-5xl items-baseline justify-between gap-4 px-4 py-4 sm:px-6">
          <span className="truncate text-body font-semibold whitespace-nowrap sm:text-title">Учебный поставщик</span>
          <span className="hidden shrink-0 text-caption whitespace-nowrap text-ink-muted min-[360px]:inline">Кабинет покупателя</span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <footer className="border-t border-line bg-surface">
        <p className="mx-auto max-w-5xl px-4 py-4 text-caption text-ink-muted sm:px-6">
          Учебные данные. Не для реальных платежей
        </p>
      </footer>
    </div>
  );
}
