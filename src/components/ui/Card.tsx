import type {ButtonHTMLAttributes, HTMLAttributes, ReactNode} from 'react';

export type CardTone = 'canvas' | 'surface';

interface BaseCardProps {
  tone?: CardTone;
  className?: string;
  children: ReactNode;
}

export type StaticCardProps = BaseCardProps &
  HTMLAttributes<HTMLDivElement> & {
    onClick?: never;
  };

export type InteractiveCardProps = BaseCardProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> & {
    onClick: () => void;
  };

export type CardProps = StaticCardProps | InteractiveCardProps;

const toneClasses: Record<CardTone, string> = {
  canvas: 'bg-canvas border-border',
  surface: 'bg-surface border-border',
};

export function Card(props: CardProps) {
  const {tone = 'surface', className = '', children, ...rest} = props;

  const baseClassName = [
    'block w-full text-left rounded-md border p-3 sm:p-4',
    toneClasses[tone],
    className,
  ]
    .filter(Boolean)
    .join(' ');

  if ('onClick' in props && typeof props.onClick === 'function') {
    const buttonProps = rest as ButtonHTMLAttributes<HTMLButtonElement>;
    return (
      <button
        type="button"
        onClick={props.onClick}
        className={[
          baseClassName,
          'cursor-pointer transition-[border-color,background-color,transform] duration-fast ease-settle',
          'hover:border-ink/40 hover:bg-surface/80',
          'active:translate-y-px active:border-ink/60',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
        ].join(' ')}
        {...buttonProps}
      >
        {children}
      </button>
    );
  }

  return (
    <div className={baseClassName} {...(rest as HTMLAttributes<HTMLDivElement>)}>
      {children}
    </div>
  );
}
