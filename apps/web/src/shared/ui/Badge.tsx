import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export type Tone = 'success' | 'accent' | 'attention' | 'neutral';

const tones: Record<Tone, string> = {
  success: 'bg-success-soft text-success-ink border-success-line',
  accent: 'bg-accent-soft text-accent-ink border-accent-line',
  attention: 'bg-attention-soft text-attention-ink border-attention-line',
  neutral: 'bg-neutral-soft text-neutral-ink border-neutral-line',
};

type BadgeProps = {
  tone?: Tone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
};

export function Badge({ tone = 'neutral', icon: Icon, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-caption font-medium',
        tones[tone],
        className,
      )}
    >
      {Icon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
      {children}
    </span>
  );
}
