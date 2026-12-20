import type { HTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';

type CardProps = HTMLAttributes<HTMLElement> & { as?: 'div' | 'section' };

export function Card({ as: Tag = 'div', className, ...props }: CardProps) {
  return (
    <Tag
      {...props}
      className={cn('rounded-card border border-line bg-surface p-5 shadow-card sm:p-6', className)}
    />
  );
}
