import type {HTMLAttributes, ReactNode} from 'react';

export type BadgeVariant = 'domain' | 'difficulty' | 'score';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  children: ReactNode;
}

const variantClasses: Record<BadgeVariant, string> = {
  domain: 'bg-surface text-ink border-border font-sans',
  difficulty: 'bg-canvas text-ink-muted border-border font-mono',
  score: 'bg-accent/10 text-accent border-accent/30 font-mono tabular-nums',
};

export function Badge({
  variant = 'domain',
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center px-1 py-0.5 rounded-sm border text-caption whitespace-nowrap shrink-0 leading-none',
        variantClasses[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </span>
  );
}
