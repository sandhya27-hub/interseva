import {useId, type InputHTMLAttributes} from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  errorText?: string;
  monospace?: boolean;
}

export function Input({
  label,
  helperText,
  errorText,
  monospace = false,
  id,
  className = '',
  disabled,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const helperId = `${inputId}-helper`;
  const errorId = `${inputId}-error`;
  const hasError = Boolean(errorText);

  const describedBy = [hasError ? errorId : null, helperText ? helperId : null]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="flex flex-col gap-1 w-full">
      <label
        htmlFor={inputId}
        className="text-caption font-medium text-ink select-none"
      >
        {label}
      </label>

      <input
        id={inputId}
        disabled={disabled}
        aria-invalid={hasError || undefined}
        aria-describedby={describedBy || undefined}
        className={[
          'w-full h-5 px-2 rounded-sm border bg-canvas text-ink placeholder:text-ink-muted/70',
          'transition-[border-color,background-color] duration-fast ease-settle',
          'hover:border-ink/40',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus-visible:border-ink',
          'disabled:bg-surface disabled:text-ink-muted disabled:cursor-not-allowed disabled:hover:border-border',
          hasError ? 'border-ink' : 'border-border',
          monospace ? 'font-mono text-code' : 'font-sans text-body-sm',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      />

      {hasError ? (
        <p id={errorId} role="alert" className="text-caption text-ink font-medium">
          {errorText}
        </p>
      ) : null}

      {helperText ? (
        <p id={helperId} className="text-caption text-ink-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
}
