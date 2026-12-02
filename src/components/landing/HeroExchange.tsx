import {useState} from 'react';
import {Badge, Button} from '../ui';
import {
  getHeroExchangeById,
  heroExchanges,
  type HeroExchange as HeroExchangeData,
} from '../../data/landingData';

export interface HeroExchangeProps {
  practiceLabel: string;
  onStartPractice: () => void;
  onJumpToDomains: () => void;
}

export function HeroExchange({
  practiceLabel,
  onStartPractice,
  onJumpToDomains,
}: HeroExchangeProps) {
  const [activeId, setActiveId] = useState<HeroExchangeData['id']>('hash-tables');
  const exchange = getHeroExchangeById(activeId);

  return (
    <section
      id="hero-exchange"
      aria-labelledby="hero-heading"
      className="flex flex-col gap-3 sm:gap-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-2 lg:gap-4">
        <div className="flex flex-col gap-1 max-w-prose">
          <h1 id="hero-heading" className="text-h1 sm:text-display text-ink">
            Mock technical interviews with specific, scored feedback
          </h1>
          <p className="text-body-sm sm:text-body text-ink-muted">
            Practice answering real engineering questions out loud or in writing.
            Every attempt returns a calibrated score, what your reasoning proved,
            and the exact gap to fix.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button variant="primary" size="sm" onClick={onStartPractice}>
            {practiceLabel}
          </Button>
          <button
            type="button"
            onClick={onJumpToDomains}
            className="inline-flex items-center h-5 px-1 text-body-sm font-medium text-ink-muted hover:text-ink active:text-ink/70 underline underline-offset-4 rounded-sm cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent transition-colors duration-fast ease-settle whitespace-nowrap"
          >
            Explore question domains
          </button>
        </div>
      </div>

      <div className="border border-border rounded-md bg-canvas overflow-hidden">
        <div className="px-2 sm:px-3 py-2 bg-surface border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <Badge variant="domain">{exchange.domain}</Badge>
            <Badge variant="difficulty">{exchange.difficulty}</Badge>
          </div>

          <div
            role="tablist"
            aria-label="Sample interview exchanges"
            className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex items-center gap-1 bg-canvas border border-border rounded-sm p-1"
          >
            {heroExchanges.map((item) => {
              const isSelected = item.id === exchange.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveId(item.id)}
                  className={[
                    'h-5 px-2 rounded-sm text-caption whitespace-nowrap shrink-0 cursor-pointer',
                    'inline-flex items-center justify-center',
                    'transition-[background-color,color] duration-fast ease-settle',
                    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                    isSelected
                      ? 'bg-ink text-canvas font-medium active:bg-ink/85'
                      : 'text-ink-muted hover:text-ink hover:bg-surface/60 active:bg-surface active:text-ink',
                  ].join(' ')}
                >
                  {item.tabLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="divide-y divide-border">
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-border">
            <div className="lg:col-span-7 p-2 sm:p-3 flex flex-col gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <span className="text-caption font-mono text-ink-muted">
                  01 · Interview question
                </span>
                <span className="text-code-sm font-mono text-ink-muted">
                  {exchange.promptTitle}
                </span>
              </div>
              <p className="text-h3 font-display text-ink">
                {exchange.question}
              </p>
              <pre className="p-2 rounded-sm bg-surface border border-border overflow-x-auto text-code-sm sm:text-code font-mono text-ink">
                <code>{exchange.codeContext}</code>
              </pre>
            </div>

            <div className="lg:col-span-5 p-2 sm:p-3 flex flex-col gap-2">
              <span className="text-caption font-mono text-ink-muted">
                02 · Candidate attempt
              </span>
              <p className="text-body-sm text-ink">
                {exchange.attempt}
              </p>
            </div>
          </div>

          <div className="p-2 sm:p-3 bg-surface flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-caption font-mono text-ink-muted">
                03 · Scored feedback
              </span>
              <Badge variant="score">Score {exchange.score} / 100</Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-3">
              <div className="flex flex-col gap-1">
                <h2 className="text-caption font-medium text-ink">
                  What held up
                </h2>
                <p className="text-body-sm text-ink-muted">
                  {exchange.feedback.strengths}
                </p>
              </div>

              <div className="flex flex-col gap-1">
                <h2 className="text-caption font-medium text-ink">
                  What was missing
                </h2>
                <p className="text-body-sm text-ink-muted">
                  {exchange.feedback.gaps}
                </p>
              </div>

              <div className="flex flex-col gap-1">
                <h2 className="text-caption font-medium text-accent">
                  Next attempt focus
                </h2>
                <p className="text-body-sm text-ink">
                  {exchange.feedback.nextFocus}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
