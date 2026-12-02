import {useId, useState} from 'react';
import {Badge, Button} from '../ui';
import {getScoreBand} from '../../lib/scoringPrompt';

export interface AttemptFeedbackPanelProps {
  score: number;
  strengths: string[];
  gaps: string[];
  improvedAnswer: string;
  followUpQuestion: string;
  userAnswer: string;
  wordCount: number;
  savedToFirestore: boolean;
  saveWarning?: string | null;
  isSignedIn: boolean;
  isGuest: boolean;
  isGeneratingNext: boolean;
  onAnswerFollowUp: (followUpQuestion: string) => void;
  onNextFreshQuestion: () => void;
}

const METER_SEGMENTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

export function AttemptFeedbackPanel({
  score,
  strengths,
  gaps,
  improvedAnswer,
  followUpQuestion,
  userAnswer,
  wordCount,
  savedToFirestore,
  saveWarning,
  isSignedIn,
  isGuest,
  isGeneratingNext,
  onAnswerFollowUp,
  onNextFreshQuestion,
}: AttemptFeedbackPanelProps) {
  const [showImproved, setShowImproved] = useState(false);
  const [showAttempt, setShowAttempt] = useState(false);

  const improvedPanelId = useId();
  const attemptPanelId = useId();

  const band = getScoreBand(score);
  const filledSegments = Math.max(0, Math.min(10, Math.round(score / 10)));

  const syncMessage = savedToFirestore
    ? isGuest
      ? 'Attempt and score saved to your guest session.'
      : 'Attempt and score saved to your history.'
    : isSignedIn
      ? 'Scored for this session.'
      : 'Scored in this session. Sign in or continue as guest to save attempts.';

  return (
    <section
      aria-label="Scored feedback"
      className="border-t border-border divide-y divide-border"
    >
      <div className="p-3 sm:p-4 bg-canvas flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-code-sm text-ink-muted">
              Scored feedback
            </span>
            <div className="flex items-baseline gap-1">
              <span className="text-display font-mono tabular-nums text-ink">
                {score}
              </span>
              <span className="text-body font-mono tabular-nums text-ink-muted">
                / 100
              </span>
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-1">
            <Badge variant="score">{band.label}</Badge>
            <p className="text-body-sm text-ink-muted sm:text-right max-w-prose">
              {band.guidance}
            </p>
          </div>
        </div>

        <div
          role="meter"
          aria-label="Score calibration"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={score}
          className="grid grid-cols-10 gap-px bg-border p-px rounded-sm"
        >
          {METER_SEGMENTS.map((segment) => (
            <span
              key={segment}
              aria-hidden="true"
              className={[
                'h-1 block',
                segment < filledSegments ? 'bg-accent' : 'bg-surface',
              ].join(' ')}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-caption text-ink-muted">
          <span>{syncMessage}</span>
          <span className="font-mono text-code-sm tabular-nums">
            {wordCount} {wordCount === 1 ? 'word' : 'words'}
          </span>
        </div>

        {saveWarning ? (
          <p
            role="status"
            className="p-2 rounded-sm border border-ink/30 bg-surface text-caption text-ink"
          >
            {saveWarning}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border bg-surface">
        <div className="p-3 sm:p-4 flex flex-col gap-2">
          <h2 className="text-caption font-medium text-accent">Strengths</h2>
          <ul className="flex flex-col gap-1 list-disc pl-3 text-body-sm text-ink">
            {strengths.map((item, idx) => (
              <li key={`strength-${idx}`}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="p-3 sm:p-4 flex flex-col gap-2">
          <h2 className="text-caption font-medium text-ink">Gaps</h2>
          <ul className="flex flex-col gap-1 list-disc pl-3 text-body-sm text-ink">
            {gaps.map((item, idx) => (
              <li key={`gap-${idx}`}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="divide-y divide-border bg-canvas">
        <div>
          <button
            type="button"
            aria-expanded={showImproved}
            aria-controls={improvedPanelId}
            onClick={() => setShowImproved((prev) => !prev)}
            className="w-full px-3 sm:px-4 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface active:bg-border/40 transition-colors duration-fast ease-settle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
          >
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-body-sm font-medium text-ink">
                Improved answer
              </span>
              <span className="text-caption text-ink-muted">
                Realistic next-level version of your response
              </span>
            </div>
            <span className="font-mono text-code-sm text-ink-muted shrink-0">
              {showImproved ? 'Hide' : 'Show'}
            </span>
          </button>

          {showImproved ? (
            <div id={improvedPanelId} className="px-3 sm:px-4 pb-3 pt-1">
              <div className="p-3 rounded-sm border border-border bg-surface text-body-sm text-ink whitespace-pre-wrap">
                {improvedAnswer}
              </div>
            </div>
          ) : null}
        </div>

        <div>
          <button
            type="button"
            aria-expanded={showAttempt}
            aria-controls={attemptPanelId}
            onClick={() => setShowAttempt((prev) => !prev)}
            className="w-full px-3 sm:px-4 py-2 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-surface active:bg-border/40 transition-colors duration-fast ease-settle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
          >
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-body-sm font-medium text-ink">
                Your attempt
              </span>
              <span className="text-caption text-ink-muted">
                Review what you submitted
              </span>
            </div>
            <span className="font-mono text-code-sm text-ink-muted shrink-0">
              {showAttempt ? 'Hide' : 'Show'}
            </span>
          </button>

          {showAttempt ? (
            <div id={attemptPanelId} className="px-3 sm:px-4 pb-3 pt-1">
              <div className="p-3 rounded-sm border border-border bg-surface text-body-sm text-ink whitespace-pre-wrap">
                {userAnswer}
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <div className="p-3 sm:p-4 bg-surface flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-code-sm text-accent">
            Follow-up question
          </span>
          <p className="font-mono text-body text-ink whitespace-pre-wrap">
            {followUpQuestion}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <Button
            variant="primary"
            size="md"
            disabled={isGeneratingNext}
            onClick={() => onAnswerFollowUp(followUpQuestion)}
          >
            Answer follow-up
          </Button>
          <Button
            variant="secondary"
            size="md"
            disabled={isGeneratingNext}
            onClick={onNextFreshQuestion}
          >
            Fresh question
          </Button>
        </div>
      </div>
    </section>
  );
}
