import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export type Tone = 'success' | 'accent' | 'attention' | 'neutral';

const tones: Record<Tone, string> = {
  success: 'bg-success-soft text-success-ink border-success-line',
  accent: 'bg-accent-soft text-accent-ink border-accent-line',
  attention: 'bg-attention-soft text-attention-ink border-attention-line',
  neutral: 'bg-muted-soft text-muted-ink border-muted-line',
};

type BadgeProps = {
  tone?: Tone;
  icon?: LucideIcon;
  size?: 'sm' | 'md';
  children: ReactNode;
  className?: string;
};

export function Badge({ tone = 'neutral', icon: Icon, size = 'sm', children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border font-medium',
        size === 'sm' ? 'px-2.5 py-0.5 text-caption' : 'px-3 py-1 text-body',
        tones[tone],
        className,
      )}
    >
      {Icon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
      {children}
    </span>
  );
}
