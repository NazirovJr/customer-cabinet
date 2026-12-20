import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-on-accent border-transparent enabled:hover:bg-accent-hover',
  secondary: 'bg-surface text-ink border-line enabled:hover:bg-muted-soft',
  ghost: 'bg-transparent text-accent-ink border-transparent enabled:hover:bg-accent-soft',
};

const base =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-control border px-4 py-2 text-body font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50';

export function buttonClasses(variant: ButtonVariant = 'primary', className?: string) {
  return cn(base, variants[variant], className);
}

type ButtonProps = { variant?: ButtonVariant } & (
  | ({ href?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
  | ({ href: string } & AnchorHTMLAttributes<HTMLAnchorElement>)
);

export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  const classes = buttonClasses(variant, className);
  if (props.href !== undefined) {
    const disabled = props['aria-disabled'] === true || props['aria-disabled'] === 'true';
    return (
      <a
        {...props}
        tabIndex={disabled ? -1 : props.tabIndex}
        className={cn(classes, 'hover:opacity-90', disabled && 'pointer-events-none opacity-50')}
      />
    );
  }
  return <button type="button" {...props} className={classes} />;
}
