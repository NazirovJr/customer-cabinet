import { AlertTriangle, CheckCircle2, Info, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import type { Tone } from './Badge';

const tones: Record<Tone, { box: string; icon: LucideIcon }> = {
  success: { box: 'bg-success-soft text-success-ink border-success-line', icon: CheckCircle2 },
  accent: { box: 'bg-accent-soft text-accent-ink border-accent-line', icon: Info },
  attention: { box: 'bg-attention-soft text-attention-ink border-attention-line', icon: AlertTriangle },
  neutral: { box: 'bg-neutral-soft text-neutral-ink border-neutral-line', icon: Info },
};

type AlertProps = {
  tone?: Tone;
  title?: string;
  children?: ReactNode;
  className?: string;
};

export function Alert({ tone = 'neutral', title, children, className }: AlertProps) {
  const { box, icon: Icon } = tones[tone];
  return (
    <div
      role={tone === 'attention' ? 'alert' : 'status'}
      className={cn('flex gap-3 rounded-card border p-4', box, className)}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <div className="text-body">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}
