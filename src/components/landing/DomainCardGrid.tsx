import type {ReactNode} from 'react';
import type {DomainBank} from '../../data/landingData';

export interface DomainCardGridProps {
  domains: readonly DomainBank[];
  selectedDomainId: string | null;
  onSelectDomain: (domainId: string) => void;
  trailingCell?: ReactNode;
}

export function DomainCardGrid({
  domains,
  selectedDomainId,
  onSelectDomain,
  trailingCell,
}: DomainCardGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-border border border-border rounded-md overflow-hidden">
      {domains.map((domain) => {
        const isSelected = domain.id === selectedDomainId;
        return (
          <button
            key={domain.id}
            type="button"
            onClick={() => onSelectDomain(domain.id)}
            aria-pressed={isSelected}
            className={[
              'p-3 flex flex-col justify-between gap-2 text-left cursor-pointer relative',
              'transition-colors duration-fast ease-settle',
              'focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
              isSelected
                ? 'bg-surface active:bg-border/40'
                : 'bg-canvas hover:bg-surface/60 active:bg-surface',
            ].join(' ')}
          >
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-code-sm text-ink-muted">
                  {domain.codeKey}
                </span>
                <span className="font-mono text-code-sm text-ink-muted tabular-nums">
                  {isSelected ? (
                    <span className="text-accent font-medium">Selected</span>
                  ) : (
                    `${domain.questionCount} questions`
                  )}
                </span>
              </div>
              <h3 className="text-h3 font-display text-ink">{domain.name}</h3>
              <p className="text-body-sm text-ink-muted">{domain.description}</p>
            </div>

            <div className="pt-2 border-t border-border font-mono text-code-sm text-ink-muted">
              {domain.topics}
            </div>
          </button>
        );
      })}
      {trailingCell}
    </div>
  );
}
