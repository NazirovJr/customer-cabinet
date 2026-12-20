import { useRef, type KeyboardEvent } from 'react';
import { cn } from '@/shared/lib/cn';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T, viaKeyboard: boolean) => void;
  className?: string;
};

/** radiogroup с roving tabindex: Tab входит на выбранный пункт, стрелки переключают и переносят фокус. */
export function DemoRadioGroup<T extends string>({ label, options, value, onChange, className }: Props<T>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const move = (to: number) => {
    const next = options[(to + options.length) % options.length]!;
    onChange(next.value, true);
    refs.current[options.indexOf(next)]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const step: Record<string, () => number> = {
      ArrowRight: () => index + 1,
      ArrowDown: () => index + 1,
      ArrowLeft: () => index - 1,
      ArrowUp: () => index - 1,
      Home: () => 0,
      End: () => options.length - 1,
    };
    const target = step[e.key];
    if (!target) return;
    e.preventDefault();
    move(target());
  };

  return (
    <div role="radiogroup" aria-label={label} className={cn('flex flex-wrap gap-1.5', className)}>
      {options.map((o, i) => {
        const checked = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(o.value, false)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className={cn(
              'min-h-11 rounded-control border px-3 py-1.5 text-caption font-medium transition-colors',
              checked
                ? 'border-demo-ink bg-demo-ink text-white'
                : 'border-demo-line bg-white text-demo-ink hover:bg-demo-soft',
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
