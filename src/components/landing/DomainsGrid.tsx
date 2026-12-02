import {useState} from 'react';
import {Badge} from '../ui';
import {getDomainById, questionDomains} from '../../data/landingData';
import {DomainCardGrid} from './DomainCardGrid';

type DomainFilter = 'all' | 'core' | 'track';

const filterOptions: ReadonlyArray<{id: DomainFilter; label: string}> = [
  {id: 'all', label: 'All (7)'},
  {id: 'core', label: 'Core domains (5)'},
  {id: 'track', label: 'Language tracks (2)'},
];

export function DomainsGrid() {
  const [filter, setFilter] = useState<DomainFilter>('all');
  const [selectedDomainId, setSelectedDomainId] = useState<string>(questionDomains[0].id);

  const visibleDomains = questionDomains.filter((domain) => {
    if (filter === 'core') return domain.trackType === 'Core domain';
    if (filter === 'track') return domain.trackType === 'Language track';
    return true;
  });

  const activeDomain =
    visibleDomains.find((d) => d.id === selectedDomainId) ??
    visibleDomains[0] ??
    getDomainById(selectedDomainId);

  const previewSpanClass =
    filter === 'all'
      ? 'sm:col-span-1 lg:col-span-2'
      : filter === 'track'
        ? 'sm:col-span-2 lg:col-span-1'
        : 'sm:col-span-1 lg:col-span-1';

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-2">
        <div className="flex flex-col gap-1 max-w-prose">
          <h2 id="domains-heading" className="text-h2 text-ink">
            Question domains and language tracks
          </h2>
          <p className="text-body-sm text-ink-muted">
            Select any domain to inspect a sample question and what its scoring
            rubric checks.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter question domains"
          className="inline-flex flex-wrap items-center gap-1 bg-surface border border-border rounded-sm p-1 self-start md:self-auto"
        >
          {filterOptions.map((option) => {
            const isActive = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setFilter(option.id)}
                className={[
                  'h-5 px-2 rounded-sm text-caption whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center',
                  'transition-[background-color,color] duration-fast ease-settle',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                  isActive
                    ? 'bg-ink text-canvas font-medium active:bg-ink/85'
                    : 'text-ink-muted hover:text-ink hover:bg-canvas/70 active:bg-canvas active:text-ink',
                ].join(' ')}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <DomainCardGrid
        domains={visibleDomains}
        selectedDomainId={activeDomain.id}
        onSelectDomain={setSelectedDomainId}
        trailingCell={
          <div
            aria-live="polite"
            className={[
              'p-3 bg-surface flex flex-col justify-between gap-2',
              previewSpanClass,
            ].join(' ')}
          >
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-code-sm text-accent">
                  Sample question · {activeDomain.codeKey}
                </span>
                <Badge variant="difficulty">{activeDomain.trackType}</Badge>
              </div>
              <p className="text-body font-medium text-ink max-w-prose">
                {activeDomain.sampleQuestion}
              </p>
            </div>

            <div className="pt-2 border-t border-border flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-2">
              <span className="font-mono text-code-sm text-ink-muted shrink-0">
                Rubric check:
              </span>
              <span className="text-body-sm text-ink">
                {activeDomain.rubricFocus}
              </span>
            </div>
          </div>
        }
      />
    </div>
  );
}
