import {useId, useState} from 'react';
import type {ActivityAttemptItem} from '../../lib/dashboardMetrics';
import type {DomainSlug} from '../../lib/firestoreValidation';
import {getScoreBand} from '../../lib/scoringPrompt';
import {Badge, Button} from '../ui';

export interface ActivityAttemptRowProps {
  item: ActivityAttemptItem;
  onPracticeDomain: (domainSlug: DomainSlug) => void;
}

function formatAttemptDate(ms: number): string {
  if (!ms || ms <= 0) {
    return 'Recent attempt';
  }
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return 'Recent attempt';
  }
}

export function ActivityAttemptRow({
  item,
  onPracticeDomain,
}: ActivityAttemptRowProps) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const band = getScoreBand(item.score);

  return (
    <div className="bg-canvas">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full p-3 text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 cursor-pointer hover:bg-surface active:bg-border/40 transition-colors duration-fast ease-settle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
      >
        <div className="flex flex-col gap-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1">
            <Badge variant="domain">{item.domainName}</Badge>
            <Badge variant="difficulty">{item.difficulty}</Badge>
            <span className="font-mono text-code-sm text-ink-muted tabular-nums">
              {formatAttemptDate(item.createdAtMs)}
            </span>
          </div>

          <p className="text-body-sm font-medium text-ink line-clamp-2">
            {item.questionText}
          </p>

          {item.topicTags.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1">
              {item.topicTags.map((tag) => (
                <span
                  key={`${item.id}-${tag}`}
                  className="font-mono text-code-sm text-ink-muted"
                >
                  #{tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
          <Badge variant="score">{item.score} / 100</Badge>
          <span className="font-mono text-code-sm text-ink-muted">
            {expanded ? 'Hide' : 'Review'}
          </span>
        </div>
      </button>

      {expanded ? (
        <div
          id={panelId}
          className="px-3 pb-3 pt-2 bg-surface border-t border-border flex flex-col gap-3"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-code-sm text-ink-muted">
                Original question
              </span>
              <div className="p-3 rounded-sm border border-border bg-canvas font-mono text-code-sm sm:text-code text-ink whitespace-pre-wrap">
                {item.questionText}
              </div>
            </div>

            <div className="flex flex-col gap-1">
              <span className="font-mono text-code-sm text-ink-muted">
                Your answer
              </span>
              <div className="p-3 rounded-sm border border-border bg-canvas text-body-sm text-ink whitespace-pre-wrap">
                {item.userAnswer}
              </div>
            </div>
          </div>

          <div className="border border-border rounded-sm bg-canvas overflow-hidden divide-y divide-border">
            <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-code-sm text-ink-muted">
                  Scored feedback
                </span>
                <Badge variant="score">{band.label}</Badge>
              </div>
              <span className="font-mono text-code-sm text-ink tabular-nums">
                Score {item.score} / 100
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border">
              <div className="p-3 flex flex-col gap-1">
                <h3 className="text-caption font-medium text-accent">
                  Strengths
                </h3>
                {item.strengths.length > 0 ? (
                  <ul className="flex flex-col gap-1 list-disc pl-3 text-body-sm text-ink">
                    {item.strengths.map((point, idx) => (
                      <li key={`${item.id}-s-${idx}`}>{point}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body-sm text-ink-muted">
                    {item.feedbackSummary}
                  </p>
                )}
              </div>

              <div className="p-3 flex flex-col gap-1">
                <h3 className="text-caption font-medium text-ink">Gaps</h3>
                {item.gaps.length > 0 ? (
                  <ul className="flex flex-col gap-1 list-disc pl-3 text-body-sm text-ink">
                    {item.gaps.map((point, idx) => (
                      <li key={`${item.id}-g-${idx}`}>{point}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-body-sm text-ink-muted">
                    No specific gaps recorded.
                  </p>
                )}
              </div>
            </div>

            {item.improvedAnswer ? (
              <div className="p-3 flex flex-col gap-1 bg-surface">
                <h3 className="text-caption font-medium text-ink">
                  Improved answer
                </h3>
                <p className="text-body-sm text-ink whitespace-pre-wrap">
                  {item.improvedAnswer}
                </p>
              </div>
            ) : null}

            {item.followUpQuestion ? (
              <div className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <span className="font-mono text-code-sm text-accent">
                    Follow-up question
                  </span>
                  <p className="font-mono text-code-sm text-ink">
                    {item.followUpQuestion}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => onPracticeDomain(item.domainSlug)}
                >
                  Practice {item.domainName}
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
