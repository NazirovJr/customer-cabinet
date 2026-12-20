import { DEFAULT_SCENARIO, SCENARIOS, isScenarioId, type ScenarioId } from '@gector/shared';
import { ChevronDown, ChevronUp, FlaskConical } from 'lucide-react';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { resolveDataSource, type DataSource, type OrderOrigin } from '@/features/order/api/dataSource';
import { useOrder } from '@/features/order/api/useOrder';
import { DemoRadioGroup } from './DemoRadioGroup';

const STORAGE_KEY = 'gector.demoPanel.collapsed';

const SOURCES: readonly { value: DataSource; label: string }[] = [
  { value: 'static', label: 'Статический мок' },
  { value: 'api', label: 'API' },
];
const ORIGIN_LABEL: Record<OrderOrigin, string> = {
  static: 'мок',
  api: 'API',
  'static-fallback': 'мок — сервер недоступен',
};

export const isDemoPanelEnabled = () => import.meta.env.VITE_DEMO_PANEL !== 'false';

function readCollapsed(): boolean {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored !== null) return stored === '1';
  } catch {
    /* sessionStorage недоступен */
  }
  return window.matchMedia?.('(max-width: 639px)').matches ?? false;
}

export function DemoPanel() {
  const { token } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const { data } = useOrder(token ?? '', { enabled: Boolean(token) });

  const rawScenario = searchParams.get('scenario');
  const scenario = isScenarioId(rawScenario) ? rawScenario : DEFAULT_SCENARIO;
  const source = resolveDataSource(import.meta.env, searchParams);
  const defaultSource = resolveDataSource(import.meta.env, new URLSearchParams());
  const current = SCENARIOS.find((s) => s.id === scenario);
  const scenarioTitle = current?.title ?? scenario;
  const scenarioDescription = current?.description;

  // Значение по умолчанию убираем из URL; остальные параметры сохраняются
  const update = (key: 'scenario' | 'source', value: string, fallback: string, replace: boolean) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value === fallback) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { preventScrollReset: true, replace },
    );

  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      sessionStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      /* не критично */
    }
  };

  return (
    <section aria-label="Демо-режим" className="border-b-2 print:hidden border-dashed border-demo-line bg-demo-soft text-demo-ink">
      <div className="mx-auto max-w-5xl px-4 py-2 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <p className="flex min-w-0 items-center gap-2 text-caption">
            <FlaskConical aria-hidden="true" className="size-4 shrink-0" />
            <span className="font-semibold whitespace-nowrap">Демо: состояние заявки</span>
            {collapsed && <span className="truncate">· {scenarioTitle}</span>}
          </p>
          <button
            type="button"
            onClick={toggle}
            aria-expanded={!collapsed}
            aria-controls="demo-panel-body"
            className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-control px-2 text-caption font-medium hover:bg-white/60"
          >
            {collapsed ? 'Развернуть' : 'Свернуть'}
            {collapsed ? <ChevronDown aria-hidden="true" className="size-4 shrink-0" /> : <ChevronUp aria-hidden="true" className="size-4 shrink-0" />}
          </button>
        </div>
        <div id="demo-panel-body" hidden={collapsed} className="space-y-3 pb-2">
          <p className="text-caption">Демо-режим: переключатель состояний для проверки, в настоящем кабинете его нет</p>
          <div className="space-y-1">
            <p className="text-caption font-medium">Сценарий</p>
            <DemoRadioGroup<ScenarioId>
              label="Сценарий заявки"
              className="grid grid-cols-2 sm:flex"
              options={SCENARIOS.map((s) => ({ value: s.id, label: s.title }))}
              value={scenario}
              onChange={(v, kb) => update('scenario', v, DEFAULT_SCENARIO, kb)}
            />
            <p className="text-caption">{scenarioDescription}</p>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="flex items-center gap-2">
              <span className="text-caption font-medium">Источник</span>
              <DemoRadioGroup<DataSource>
                label="Источник данных"
                options={SOURCES}
                value={source}
                onChange={(v, kb) => update('source', v, defaultSource, kb)}
              />
            </div>
            {data && (
              <p className="text-caption">
                Данные получены: <strong>{ORIGIN_LABEL[data.origin]}</strong>
              </p>
            )}
          </div>
        </div>
        <p role="status" className="sr-only">
          Показан сценарий: {scenarioTitle}
        </p>
      </div>
    </section>
  );
}
