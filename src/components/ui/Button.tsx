import type {ButtonHTMLAttributes, ReactNode} from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: [
    'bg-ink text-canvas border border-ink',
    'hover:bg-ink/90 hover:border-ink/90',
    'active:bg-ink/80 active:translate-y-px',
  ].join(' '),
  secondary: [
    'bg-surface text-ink border border-border',
    'hover:bg-border/50 hover:border-ink/40',
    'active:bg-border/80 active:translate-y-px',
  ].join(' '),
  ghost: [
    'bg-transparent text-ink border border-transparent',
    'hover:bg-surface hover:border-border',
    'active:bg-border/50 active:translate-y-px',
  ].join(' '),
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-5 px-2 text-body-sm font-medium', // 40px height, 16px horizontal padding
  md: 'h-6 px-3 text-body-sm font-medium', // 48px height, 24px horizontal padding
};

export function Button({
  variant = 'primary',
  size = 'sm',
  className = '',
  type = 'button',
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled}
      className={[
        'inline-flex items-center justify-center gap-1 rounded-sm whitespace-nowrap shrink-0 select-none',
        'transition-[background-color,border-color,color,transform] duration-fast ease-settle',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        'disabled:opacity-45 disabled:pointer-events-none',
        variantClasses[variant],
        sizeClasses[size],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </button>
  );
}
