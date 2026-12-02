import {useCallback, useEffect, useState} from 'react';
import {ActivityAttemptRow} from '../components/dashboard/ActivityAttemptRow';
import {
  DomainMiniBarChart,
  ScoreTrajectoryChart,
} from '../components/dashboard/ScoreTrajectoryChart';
import {Badge, Button, Card} from '../components/ui';
import {useAuth} from '../contexts/AuthContext';
import {formatAuthError} from '../lib/authErrors';
import {
  buildDashboardMetrics,
  extractTimestampMs,
  formatFirestoreDashboardError,
  type DashboardMetrics,
  type DomainTrend,
} from '../lib/dashboardMetrics';
import {
  fetchQuestionsByIds,
  fetchUserAttempts,
} from '../lib/firestoreService';
import type {DomainSlug} from '../lib/firestoreValidation';
import {getPracticeRoute, type AppRoute} from '../lib/routes';
import {getScoreBand} from '../lib/scoringPrompt';

export interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

function formatTrendLabel(trend: DomainTrend, delta: number | null): string {
  if (trend === 'insufficient') {
    return 'Need 2+ attempts';
  }
  const signedDelta =
    delta !== null ? (delta > 0 ? `+${delta}` : `${delta}`) : '0';
  if (trend === 'improving') {
    return `Improving (${signedDelta} pts)`;
  }
  if (trend === 'declining') {
    return `Declining (${signedDelta} pts)`;
  }
  return `Flat (${signedDelta} pts)`;
}

function getTrendToneClass(trend: DomainTrend): string {
  if (trend === 'improving') {
    return 'text-accent font-medium';
  }
  if (trend === 'declining') {
    return 'text-ink font-medium';
  }
  return 'text-ink-muted';
}

function DashboardSkeleton({label}: {label: string}) {
  return (
    <div
      aria-busy="true"
      role="status"
      aria-label={label}
      className="flex flex-col gap-4"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border rounded-md overflow-hidden">
        {Array.from({length: 4}).map((_, idx) => (
          <div key={idx} className="bg-canvas p-3 flex flex-col gap-2">
            <div className="h-2 w-20 rounded-sm bg-surface animate-pulse" />
            <div className="h-4 w-16 rounded-sm bg-surface animate-pulse" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-7 border border-border rounded-md bg-canvas p-3 sm:p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div className="h-3 w-28 rounded-sm bg-surface animate-pulse" />
            <span className="font-mono text-code-sm text-accent">{label}</span>
          </div>
          <div className="h-20 w-full rounded-sm bg-surface animate-pulse" />
        </div>

        <div className="lg:col-span-5 border border-border rounded-md bg-surface overflow-hidden divide-y divide-border">
          <div className="p-3 flex flex-col gap-1">
            <div className="h-3 w-32 rounded-sm bg-border/60 animate-pulse" />
            <div className="h-2 w-48 rounded-sm bg-border/60 animate-pulse" />
          </div>
          {Array.from({length: 3}).map((_, idx) => (
            <div
              key={idx}
              className="p-3 bg-canvas flex items-center justify-between gap-2"
            >
              <div className="flex flex-col gap-1 flex-1">
                <div className="h-2 w-24 rounded-sm bg-surface animate-pulse" />
                <div className="h-2 w-32 rounded-sm bg-surface animate-pulse" />
              </div>
              <div className="h-3 w-12 rounded-sm bg-surface animate-pulse" />
            </div>
          ))}
        </div>
      </div>

      <div className="border border-border rounded-md bg-canvas overflow-hidden divide-y divide-border">
        {Array.from({length: 2}).map((_, idx) => (
          <div
            key={idx}
            className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
          >
            <div className="flex flex-col gap-1">
              <div className="h-3 w-36 rounded-sm bg-surface animate-pulse" />
              <div className="h-2 w-56 rounded-sm bg-surface animate-pulse" />
            </div>
            <div className="h-3 w-24 rounded-sm bg-surface animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function DashboardPage({onNavigate}: DashboardPageProps) {
  const {user, authReady, isGuest, domainProfiles, continueAsGuest} = useAuth();

  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [guestPending, setGuestPending] = useState(false);
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [errorState, setErrorState] = useState<{
    message: string;
    indexUrl: string | null;
  } | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!user) {
      setMetrics(null);
      return;
    }

    setIsLoading(true);
    setErrorState(null);

    try {
      const attempts = await fetchUserAttempts(user.uid);
      const questionIds = attempts.map((a) => a.questionId);
      const questionsById = await fetchQuestionsByIds(questionIds);

      const normalizedAttempts = attempts.map((a) => ({
        id: a.id,
        questionId: a.questionId,
        userAnswer: a.userAnswer,
        score: a.score,
        feedbackSummary: a.feedbackSummary,
        feedbackDetail: a.feedbackDetail,
        createdAtMs: extractTimestampMs(a.createdAt),
      }));

      const computed = buildDashboardMetrics({
        attempts: normalizedAttempts,
        questionsById,
        domainProfiles: domainProfiles.map((p) => ({
          domainSlug: p.domainSlug,
          selfRatedLevel: p.selfRatedLevel,
          selfRatedStatement: p.selfRatedStatement,
        })),
      });

      setMetrics(computed);
    } catch (error) {
      setErrorState(formatFirestoreDashboardError(error));
    } finally {
      setIsLoading(false);
    }
  }, [domainProfiles, user]);

  useEffect(() => {
    if (!authReady) {
      return;
    }
    if (!user) {
      setMetrics(null);
      setIsLoading(false);
      return;
    }
    void loadDashboard();
  }, [authReady, loadDashboard, user]);

  async function handleContinueAsGuest() {
    setGuestPending(true);
    setErrorState(null);
    try {
      await continueAsGuest();
    } catch (error) {
      setErrorState({
        message: formatAuthError(error),
        indexUrl: null,
      });
    } finally {
      setGuestPending(false);
    }
  }

  function handlePracticeDomain(domainSlug: DomainSlug) {
    onNavigate(getPracticeRoute(domainSlug));
  }

  const defaultPracticeRoute: AppRoute =
    metrics && metrics.practicedDomains.length > 0
      ? getPracticeRoute(metrics.practicedDomains[0].domainSlug)
      : domainProfiles.length > 0
        ? getPracticeRoute(domainProfiles[0].domainSlug)
        : '/onboarding/domain';

  const hasPracticeHistory =
    (metrics?.practicedDomains.length ?? 0) > 0 || domainProfiles.length > 0;

  if (!authReady) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1 pb-3 border-b border-border">
          <span className="font-mono text-code-sm text-ink-muted">
            Progress overview
          </span>
          <h1 className="text-h1 text-ink">Dashboard</h1>
        </div>
        <DashboardSkeleton label="Checking active session" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-prose flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-h1 text-ink">Dashboard</h1>
          <p className="text-body text-ink-muted">
            Sign in or continue as a guest to track your scores across domains,
            spot lowest-scoring topic tags, and review past attempts.
          </p>
        </div>

        {errorState ? (
          <p
            role="alert"
            className="p-2 rounded-sm border border-ink/30 bg-canvas text-body-sm text-ink"
          >
            {errorState.message}
          </p>
        ) : null}

        <Card tone="surface" className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-h3 text-ink">
              Your attempts stay tied to your session
            </h2>
            <p className="text-body-sm text-ink-muted">
              Guest attempts are stored in Firestore and carry over if you
              create an account later.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="md"
              onClick={() => onNavigate('/login')}
            >
              Sign in
            </Button>
            <Button
              variant="secondary"
              size="md"
              onClick={() => onNavigate('/signup')}
            >
              Create account
            </Button>
            <Button
              variant="ghost"
              size="md"
              disabled={guestPending}
              onClick={() => void handleContinueAsGuest()}
            >
              {guestPending ? 'Starting guest session' : 'Continue as guest'}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  const visibleActivity = metrics
    ? showAllActivity
      ? metrics.recentActivity
      : metrics.recentActivity.slice(0, 10)
    : [];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-3 border-b border-border">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-code-sm text-ink-muted">
              Progress overview
            </span>
            {isGuest ? (
              <Badge variant="difficulty">Guest session</Badge>
            ) : null}
          </div>
          <h1 className="text-h1 text-ink">Dashboard</h1>
          <p className="text-body-sm sm:text-body text-ink-muted max-w-prose">
            Scored attempts, domain trends, and lowest-scoring topics from your
            practice history.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="primary"
            size="md"
            onClick={() => onNavigate(defaultPracticeRoute)}
          >
            {hasPracticeHistory ? 'Continue practicing' : 'Start practicing'}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <DashboardSkeleton label="Loading attempt history" />
      ) : errorState ? (
        <Card tone="surface" className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-code-sm text-ink">
              Unable to load dashboard data
            </span>
            <p role="alert" className="text-body-sm text-ink-muted">
              {errorState.message}
            </p>
            {errorState.indexUrl ? (
              <p className="text-body-sm text-ink">
                <a
                  href={errorState.indexUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent hover:text-accent/80 active:text-ink underline underline-offset-4 rounded-sm transition-colors duration-fast ease-settle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Open index creation link in Firebase console
                </a>
              </p>
            ) : null}
          </div>
          <div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => void loadDashboard()}
            >
              Try again
            </Button>
          </div>
        </Card>
      ) : metrics ? (
        <>
          <section
            aria-label="Overall summary"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border rounded-md overflow-hidden"
          >
            <div className="bg-canvas p-3 flex flex-col gap-1">
              <span className="text-caption text-ink-muted">
                Scored attempts
              </span>
              <span className="text-h1 font-mono tabular-nums text-ink">
                {metrics.totalScoredAttempts}
              </span>
            </div>

            <div className="bg-canvas p-3 flex flex-col gap-1">
              <span className="text-caption text-ink-muted">
                Overall average
              </span>
              <span className="text-h1 font-mono tabular-nums text-accent">
                {metrics.overallAverage !== null
                  ? `${metrics.overallAverage} / 100`
                  : '—'}
              </span>
            </div>

            <div className="bg-canvas p-3 flex flex-col gap-1">
              <span className="text-caption text-ink-muted">
                Domains practiced
              </span>
              <span className="text-h1 font-mono tabular-nums text-ink">
                {metrics.practicedDomainCount} / {metrics.totalDomainCount}
              </span>
            </div>

            <div className="bg-canvas p-3 flex flex-col gap-1">
              <span className="text-caption text-ink-muted">
                Latest readiness
              </span>
              <span className="text-h3 text-ink pt-1">
                {metrics.latestScore !== null
                  ? getScoreBand(metrics.latestScore).label
                  : 'No attempts yet'}
              </span>
            </div>
          </section>

          {metrics.totalScoredAttempts === 0 ? (
            <Card tone="surface" className="flex flex-col gap-2">
              <h2 className="text-h3 text-ink">
                Establish your baseline across domains
              </h2>
              <p className="text-body-sm text-ink-muted max-w-prose">
                Once you complete a scored question, this dashboard tracks your
                per-domain average, score direction, lowest-scoring topic tags,
                and reviewable attempt history. Pick any domain below to begin.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <section
                aria-labelledby="trajectory-heading"
                className="lg:col-span-7 border border-border rounded-md bg-canvas p-3 sm:p-4 flex flex-col gap-2"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 id="trajectory-heading" className="text-h3 text-ink">
                    Score trajectory
                  </h2>
                  <span className="font-mono text-code-sm text-ink-muted">
                    {metrics.recentTrajectory.length >= 2
                      ? `Last ${metrics.recentTrajectory.length} scored attempts`
                      : 'Need 2+ scored attempts'}
                  </span>
                </div>

                {metrics.recentTrajectory.length >= 2 ? (
                  <ScoreTrajectoryChart points={metrics.recentTrajectory} />
                ) : (
                  <p className="text-body-sm text-ink-muted py-3">
                    Complete one more scored question to plot your score
                    trajectory across recent sessions.
                  </p>
                )}
              </section>

              <section
                aria-labelledby="gaps-heading"
                className="lg:col-span-5 border border-border rounded-md bg-surface overflow-hidden divide-y divide-border"
              >
                <div className="p-3 flex flex-col gap-1">
                  <h2 id="gaps-heading" className="text-h3 text-ink">
                    Lowest-scoring topics
                  </h2>
                  <p className="text-caption text-ink-muted">
                    Topic tags with the lowest average scores across your
                    attempts.
                  </p>
                </div>

                {metrics.gapTags.length > 0 ? (
                  metrics.gapTags.map((gap) => (
                    <div
                      key={gap.tag}
                      className="p-3 bg-canvas flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="font-mono text-body-sm font-medium text-ink truncate">
                          #{gap.tag}
                        </span>
                        <span className="text-caption text-ink-muted">
                          {gap.primaryDomainName} · {gap.attemptCount}{' '}
                          {gap.attemptCount === 1 ? 'attempt' : 'attempts'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant="score">{gap.averageScore} / 100</Badge>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            handlePracticeDomain(gap.primaryDomainSlug)
                          }
                        >
                          Practice
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-3 bg-canvas text-body-sm text-ink-muted">
                    Topic-level gaps appear after your first tagged attempt is
                    scored.
                  </div>
                )}
              </section>
            </div>
          )}

          {metrics.practicedDomains.length > 0 ? (
            <section
              aria-labelledby="practiced-domains-heading"
              className="flex flex-col gap-2"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  id="practiced-domains-heading"
                  className="text-h2 text-ink"
                >
                  Practiced domains
                </h2>
                <span className="text-caption text-ink-muted">
                  Trend compares the latest attempts against earlier ones in the
                  same domain.
                </span>
              </div>

              <div className="border border-border rounded-md bg-canvas overflow-hidden divide-y divide-border">
                {metrics.practicedDomains.map((domain) => (
                  <div
                    key={domain.domainSlug}
                    className="p-3 sm:p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-h3 text-ink">{domain.name}</h3>
                        <span className="font-mono text-code-sm text-ink-muted">
                          {domain.codeKey}
                        </span>
                        {domain.selfRatedLevel ? (
                          <Badge variant="difficulty">
                            {domain.selfRatedLevel}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-caption text-ink-muted">
                        {domain.topics}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between md:justify-end gap-3 shrink-0">
                      <DomainMiniBarChart
                        scores={domain.recentScores}
                        domainName={domain.name}
                      />

                      <div className="flex flex-col items-start md:items-end gap-1">
                        <span className="font-mono text-body-sm font-medium text-ink tabular-nums">
                          Avg {domain.averageScore} / 100
                        </span>
                        <span className="text-caption text-ink-muted tabular-nums">
                          {domain.attemptCount}{' '}
                          {domain.attemptCount === 1 ? 'attempt' : 'attempts'} ·{' '}
                          <span className={getTrendToneClass(domain.trend)}>
                            {formatTrendLabel(domain.trend, domain.trendDelta)}
                          </span>
                        </span>
                      </div>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handlePracticeDomain(domain.domainSlug)}
                      >
                        Practice
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {metrics.unpracticedDomains.length > 0 ? (
            <section
              aria-labelledby="unpracticed-domains-heading"
              className="flex flex-col gap-2"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2
                  id="unpracticed-domains-heading"
                  className="text-h2 text-ink"
                >
                  {metrics.practicedDomains.length > 0
                    ? 'Domains not practiced yet'
                    : 'Choose a domain to start practicing'}
                </h2>
                <span className="font-mono text-code-sm text-ink-muted">
                  {metrics.unpracticedDomains.length} remaining
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {metrics.unpracticedDomains.map((domain) => (
                  <Card
                    key={domain.domainSlug}
                    tone="surface"
                    className="flex flex-col justify-between gap-3"
                  >
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-h3 text-ink">{domain.name}</h3>
                        <span className="font-mono text-code-sm text-ink-muted">
                          {domain.codeKey}
                        </span>
                      </div>
                      <p className="text-body-sm text-ink-muted">
                        {domain.invitation}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="font-mono text-code-sm text-ink-muted">
                        {domain.topics}
                      </span>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handlePracticeDomain(domain.domainSlug)}
                      >
                        Start {domain.name}
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ) : null}

          {metrics.recentActivity.length > 0 ? (
            <section
              aria-labelledby="recent-activity-heading"
              className="flex flex-col gap-2"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 id="recent-activity-heading" className="text-h2 text-ink">
                  Recent activity
                </h2>
                <span className="text-caption text-ink-muted">
                  Expand any attempt to review the original question, your
                  answer, and feedback.
                </span>
              </div>

              <div className="border border-border rounded-md bg-canvas overflow-hidden divide-y divide-border">
                {visibleActivity.map((item) => (
                  <ActivityAttemptRow
                    key={item.id}
                    item={item}
                    onPracticeDomain={handlePracticeDomain}
                  />
                ))}
              </div>

              {metrics.recentActivity.length > 10 ? (
                <div className="flex justify-start">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowAllActivity((prev) => !prev)}
                  >
                    {showAllActivity
                      ? 'Show latest 10 attempts'
                      : `Show all ${metrics.recentActivity.length} attempts`}
                  </Button>
                </div>
              ) : null}
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
