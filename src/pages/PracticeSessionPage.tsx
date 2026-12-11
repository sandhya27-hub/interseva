import {useCallback, useEffect, useRef, useState, type FormEvent} from 'react';
import {AttemptFeedbackPanel} from '../components/practice/AttemptFeedbackPanel';
import {Badge, Button, Card} from '../components/ui';
import {useAuth} from '../contexts/AuthContext';
import {getDomainById} from '../data/landingData';
import {getStatementById} from '../data/onboardingStatements';
import {
  fetchUserAttempts,
  saveAttempt,
  saveGeneratedQuestion,
  type QuestionRecord,
} from '../lib/firestoreService';
import type {DomainSlug, QuestionDifficulty} from '../lib/firestoreValidation';
import {buildRecentScoresSummary} from '../lib/questionPrompt';
import {
  buildFeedbackSummary,
  type ScoredAttemptResult,
} from '../lib/scoringPrompt';
import {getPracticeRoute, type AppRoute} from '../lib/routes';

export interface PracticeSessionPageProps {
  routeDomainSlug: DomainSlug | null;
  draftDomainSlug: DomainSlug | null;
  draftStatementId: string | undefined;
  onNavigate: (route: AppRoute) => void;
}

interface GeneratedApiResponse {
  domainSlug: DomainSlug;
  questionText: string;
  difficulty: QuestionDifficulty;
  topicTags: string[];
  generatedBy: 'ai';
  error?: string;
}

interface ScoredAttemptApiResponse extends ScoredAttemptResult {
  error?: string;
}

interface ScoredFeedbackState extends ScoredAttemptResult {
  userAnswer: string;
  savedToFirestore: boolean;
  saveWarning: string | null;
}

function formatQuestionNumber(num: number): string {
  return String(num).padStart(2, '0');
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

async function readJsonResponse<T>(
  response: Response,
): Promise<{ok: true; data: T} | {ok: false; message: string}> {
  let rawText = '';
  try {
    rawText = await response.text();
  } catch {
    return {
      ok: false,
      message: `Unable to read server response (HTTP ${response.status}).`,
    };
  }

  let parsed: (T & {error?: string}) | null = null;
  if (rawText.trim().length > 0) {
    try {
      parsed = JSON.parse(rawText) as T & {error?: string};
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim().length > 0) {
      return {ok: false, message: parsed.error};
    }
    if (response.status === 504) {
      return {
        ok: false,
        message:
          'The server timed out waiting for a response (HTTP 504). Wait a moment and try again.',
      };
    }
    if (response.status === 404) {
      return {
        ok: false,
        message:
          'The API route was not found on this deployment (HTTP 404). Verify your /api functions are deployed.',
      };
    }
    return {
      ok: false,
      message: `The server returned an unexpected error (HTTP ${response.status}). Check server logs and GEMINI_API_KEY, then retry.`,
    };
  }

  if (!parsed) {
    return {
      ok: false,
      message:
        'The API returned a non-JSON response. Verify /api serverless routing and server environment configuration.',
    };
  }

  return {ok: true, data: parsed};
}

function QuestionGenerationSkeleton({
  questionNumber,
  domainName,
}: {
  questionNumber: number;
  domainName: string;
}) {
  return (
    <div
      aria-busy="true"
      role="status"
      aria-label={`Generating question ${formatQuestionNumber(questionNumber)}`}
      className="border border-border rounded-md bg-canvas overflow-hidden"
    >
      <div className="px-3 py-2 bg-surface border-b border-border flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          <div className="h-3 w-8 rounded-sm bg-border/60 animate-pulse" />
          <div className="h-3 w-12 rounded-sm bg-border/60 animate-pulse" />
        </div>
        <span className="font-mono text-code-sm text-accent">
          Generating question {formatQuestionNumber(questionNumber)}
        </span>
      </div>

      <div className="p-3 sm:p-4 flex flex-col gap-2">
        <span className="font-mono text-code-sm text-ink-muted">Question</span>
        <p className="text-body-sm text-ink-muted">
          Selecting an unseen {domainName} question calibrated to your current
          level.
        </p>
        <div className="flex flex-col gap-1 pt-1">
          <div className="h-3 w-full rounded-sm bg-surface animate-pulse" />
          <div className="h-3 w-11/12 rounded-sm bg-surface animate-pulse" />
          <div className="h-3 w-3/4 rounded-sm bg-surface animate-pulse" />
        </div>
      </div>

      <div className="p-3 sm:p-4 bg-surface border-t border-border flex flex-col gap-2">
        <div className="h-2 w-16 rounded-sm bg-border/60 animate-pulse" />
        <div className="h-16 w-full rounded-sm border border-border bg-canvas animate-pulse" />
      </div>
    </div>
  );
}

function AnswerScoringSkeleton({domainName}: {domainName: string}) {
  return (
    <div
      aria-busy="true"
      role="status"
      aria-label={`Scoring answer against ${domainName} rubric`}
      className="border-t border-border divide-y divide-border"
    >
      <div className="p-3 sm:p-4 bg-canvas flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-code-sm text-accent">
              Scoring against {domainName} rubric
            </span>
            <p className="text-body-sm text-ink-muted">
              Evaluating technical accuracy, trade-offs, and edge cases.
            </p>
          </div>
          <div className="h-3 w-12 rounded-sm bg-surface animate-pulse" />
        </div>

        <div
          aria-hidden="true"
          className="grid grid-cols-10 gap-px bg-border p-px rounded-sm"
        >
          {Array.from({length: 10}).map((_, idx) => (
            <span
              key={idx}
              className="h-1 block bg-surface animate-pulse"
            />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border bg-surface">
        <div className="p-3 sm:p-4 flex flex-col gap-2">
          <span className="text-caption font-medium text-ink-muted">
            Strengths
          </span>
          <div className="flex flex-col gap-1">
            <div className="h-2 w-full rounded-sm bg-border/60 animate-pulse" />
            <div className="h-2 w-4/5 rounded-sm bg-border/60 animate-pulse" />
          </div>
        </div>

        <div className="p-3 sm:p-4 flex flex-col gap-2">
          <span className="text-caption font-medium text-ink-muted">Gaps</span>
          <div className="flex flex-col gap-1">
            <div className="h-2 w-full rounded-sm bg-border/60 animate-pulse" />
            <div className="h-2 w-3/4 rounded-sm bg-border/60 animate-pulse" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PracticeSessionPage({
  routeDomainSlug,
  draftDomainSlug,
  draftStatementId,
  onNavigate,
}: PracticeSessionPageProps) {
  const {user, authReady, domainProfiles, isGuest} = useAuth();

  const resolvedSlug: DomainSlug | null =
    routeDomainSlug ?? draftDomainSlug ?? domainProfiles[0]?.domainSlug ?? null;

  const activeProfile = resolvedSlug
    ? domainProfiles.find((p) => p.domainSlug === resolvedSlug)
    : undefined;

  const draftStatement =
    resolvedSlug && !activeProfile
      ? getStatementById(resolvedSlug, draftStatementId)
      : undefined;

  const [questionNumber, setQuestionNumber] = useState(1);
  const [question, setQuestion] = useState<QuestionRecord | null>(null);
  const [usedTopicTags, setUsedTopicTags] = useState<string[]>([]);
  const [previousSnippets, setPreviousSnippets] = useState<string[]>([]);
  const [answerText, setAnswerText] = useState('');
  const [scoredFeedback, setScoredFeedback] =
    useState<ScoredFeedbackState | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const recentScoresCacheRef = useRef<{
    uid: string;
    domainSlug: DomainSlug;
    summary: string | null;
  } | null>(null);

  const requestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Canonicalize /practice to /practice/[domain] when a domain is known
  useEffect(() => {
    if (!routeDomainSlug && resolvedSlug) {
      window.history.replaceState({}, '', getPracticeRoute(resolvedSlug));
    }
  }, [routeDomainSlug, resolvedSlug]);

  const loadNewQuestion = useCallback(
    async (
      targetSlug: DomainSlug,
      tagsToAvoid: string[],
      snippetsToAvoid: string[],
    ) => {
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const requestId = ++requestIdRef.current;
      setIsGenerating(true);
      setErrorText(null);
      setScoredFeedback(null);
      setAnswerText('');

      const domainMeta = getDomainById(targetSlug);
      const profileForDomain = domainProfiles.find(
        (p) => p.domainSlug === targetSlug,
      );
      const fallbackDraft = getStatementById(targetSlug, draftStatementId);

      let recentScoresSummary: string | null = null;
      if (user) {
        const cached = recentScoresCacheRef.current;
        if (
          cached &&
          cached.uid === user.uid &&
          cached.domainSlug === targetSlug
        ) {
          recentScoresSummary = cached.summary;
        } else {
          try {
            const attempts = await fetchUserAttempts(user.uid);
            recentScoresSummary = buildRecentScoresSummary(
              attempts,
              targetSlug,
              domainMeta.name,
            );
            recentScoresCacheRef.current = {
              uid: user.uid,
              domainSlug: targetSlug,
              summary: recentScoresSummary,
            };
          } catch {
            recentScoresSummary = null;
          }
        }
      }

      try {
        const response = await fetch('/api/questions/generate', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          signal: controller.signal,
          body: JSON.stringify({
            domainSlug: targetSlug,
            selfRatedLevel:
              profileForDomain?.selfRatedLevel ?? fallbackDraft?.level,
            selfRatedStatement:
              profileForDomain?.selfRatedStatement ?? fallbackDraft?.statement,
            recentScoresSummary,
            usedTopicTags: tagsToAvoid,
            previousQuestionSnippets: snippetsToAvoid,
          }),
        });

        const parsed = await readJsonResponse<GeneratedApiResponse>(response);
        if (requestId !== requestIdRef.current) {
          return;
        }

        if (!parsed.ok) {
          setErrorText(parsed.message);
          setQuestion(null);
          return;
        }

        const payload = parsed.data;
        let storedQuestion: QuestionRecord = {
          id: `local-${Date.now()}`,
          domainSlug: targetSlug,
          difficulty: payload.difficulty,
          questionText: payload.questionText,
          topicTags: payload.topicTags,
          generatedBy: 'ai',
        };

        if (user) {
          try {
            storedQuestion = await saveGeneratedQuestion({
              domainSlug: targetSlug,
              difficulty: payload.difficulty,
              questionText: payload.questionText,
              topicTags: payload.topicTags,
            });
          } catch {
            // Keep generated question visible even if Firestore write fails
          }
        }

        if (requestId !== requestIdRef.current) {
          return;
        }
        setQuestion(storedQuestion);
      } catch (err) {
        if (
          controller.signal.aborted ||
          (err instanceof DOMException && err.name === 'AbortError') ||
          requestId !== requestIdRef.current
        ) {
          return;
        }
        setErrorText(
          'Could not reach the question generator. Check your connection and request the question again.',
        );
        setQuestion(null);
      } finally {
        if (!controller.signal.aborted && requestId === requestIdRef.current) {
          setIsGenerating(false);
        }
      }
    },
    [domainProfiles, draftStatementId, user],
  );

  // Reset session and generate first question when the active domain changes
  useEffect(() => {
    if (!authReady || !resolvedSlug) {
      return;
    }
    setQuestionNumber(1);
    setUsedTopicTags([]);
    setPreviousSnippets([]);
    setQuestion(null);
    setErrorText(null);
    setIsGenerating(true);
    const timer = window.setTimeout(() => {
      void loadNewQuestion(resolvedSlug, [], []);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      abortControllerRef.current?.abort();
    };
    // Only trigger fresh session when authReady resolves or domain route changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, resolvedSlug]);

  async function handleSubmitAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!question || !resolvedSlug || isSubmitting) {
      return;
    }

    const trimmed = answerText.trim();
    if (!trimmed) {
      setErrorText('Write an answer before submitting.');
      return;
    }

    setErrorText(null);
    setIsSubmitting(true);

    try {
      const response = await fetch('/api/attempts/score', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          domainSlug: resolvedSlug,
          questionText: question.questionText,
          userAnswer: trimmed,
          topicTags: question.topicTags,
          selfRatedLevel:
            activeProfile?.selfRatedLevel ?? draftStatement?.level,
          selfRatedStatement:
            activeProfile?.selfRatedStatement ?? draftStatement?.statement,
        }),
      });

      const parsed = await readJsonResponse<ScoredAttemptApiResponse>(response);
      if (!parsed.ok) {
        setErrorText(parsed.message);
        return;
      }

      const payload = parsed.data;

      let savedToFirestore = false;
      let saveWarning: string | null = null;

      if (user && !question.id.startsWith('local-')) {
        try {
          await saveAttempt(user.uid, {
            questionId: question.id,
            userAnswer: trimmed,
            score: payload.score,
            feedbackSummary: buildFeedbackSummary(payload),
            feedbackDetail: {
              strengths: payload.strengths.join('\n').slice(0, 3000),
              gaps: payload.gaps.join('\n').slice(0, 3000),
              improvedAnswer: payload.improvedAnswer.slice(0, 3000),
              followUpQuestion: payload.followUpQuestion.slice(0, 3000),
            },
          });
          savedToFirestore = true;
          recentScoresCacheRef.current = null;
        } catch {
          saveWarning =
            'Feedback is ready below, though saving this attempt to your history failed. Check your connection before moving on.';
        }
      } else if (user && question.id.startsWith('local-')) {
        saveWarning =
          'Feedback is shown for this session, though the question could not be synced to Firestore history.';
      }

      setScoredFeedback({
        score: payload.score,
        strengths: payload.strengths,
        gaps: payload.gaps,
        improvedAnswer: payload.improvedAnswer,
        followUpQuestion: payload.followUpQuestion,
        userAnswer: trimmed,
        savedToFirestore,
        saveWarning,
      });
    } catch {
      setErrorText(
        'Could not reach the scoring service. Your answer is still in the editor—check your connection and submit again.',
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAnswerFollowUp(followUpText: string) {
    if (!resolvedSlug || !question || isGenerating) {
      return;
    }

    const nextTags = Array.from(
      new Set([...usedTopicTags, ...question.topicTags]),
    );
    const nextSnippets = [
      ...previousSnippets.slice(-4),
      question.questionText.slice(0, 140),
    ];

    setUsedTopicTags(nextTags);
    setPreviousSnippets(nextSnippets);
    setQuestionNumber((prev) => prev + 1);
    setScoredFeedback(null);
    setAnswerText('');
    setErrorText(null);

    let followUpRecord: QuestionRecord = {
      id: `local-followup-${Date.now()}`,
      domainSlug: resolvedSlug,
      difficulty: question.difficulty,
      questionText: followUpText,
      topicTags: question.topicTags,
      generatedBy: 'ai',
    };

    if (user) {
      try {
        followUpRecord = await saveGeneratedQuestion({
          domainSlug: resolvedSlug,
          difficulty: question.difficulty,
          questionText: followUpText,
          topicTags: question.topicTags,
        });
      } catch {
        // Keep follow-up question active locally even if Firestore write fails
      }
    }

    setQuestion(followUpRecord);
  }

  function handleNextQuestion() {
    if (!resolvedSlug || isGenerating) {
      return;
    }
    const nextTags = question
      ? Array.from(new Set([...usedTopicTags, ...question.topicTags]))
      : usedTopicTags;
    const nextSnippets = question
      ? [...previousSnippets.slice(-4), question.questionText.slice(0, 140)]
      : previousSnippets;

    setUsedTopicTags(nextTags);
    setPreviousSnippets(nextSnippets);
    setQuestionNumber((prev) => prev + 1);
    void loadNewQuestion(resolvedSlug, nextTags, nextSnippets);
  }

  if (!authReady && !resolvedSlug) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-9">
          <QuestionGenerationSkeleton
            questionNumber={1}
            domainName="selected domain"
          />
        </div>
      </div>
    );
  }

  if (authReady && !resolvedSlug) {
    return (
      <div className="max-w-prose flex flex-col gap-3">
        <h1 className="text-h1 text-ink">Choose a domain to begin</h1>
        <p className="text-body text-ink-muted">
          Pick an engineering domain and comfort level so your practice session
          opens with tailored questions.
        </p>
        <div>
          <Button
            variant="primary"
            size="md"
            onClick={() => onNavigate('/onboarding/domain')}
          >
            Choose a domain
          </Button>
        </div>
      </div>
    );
  }

  if (!resolvedSlug) {
    return null;
  }

  const domain = getDomainById(resolvedSlug);
  const baselineLabel =
    activeProfile?.selfRatedLevel ?? draftStatement?.level ?? 'intermediate';
  const wordCount = countWords(answerText);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <div className="lg:col-span-9 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-code-sm text-ink tabular-nums">
              Question {formatQuestionNumber(questionNumber)}
            </span>
            <Badge variant="domain">{domain.name}</Badge>
            <span className="font-mono text-code-sm text-ink-muted">
              {domain.codeKey} · {baselineLabel}
            </span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => onNavigate('/onboarding/domain')}
          >
            Switch domain
          </Button>
        </div>

        {!authReady || isGenerating ? (
          <QuestionGenerationSkeleton
            questionNumber={questionNumber}
            domainName={domain.name}
          />
        ) : errorText && !question ? (
          <Card tone="surface" className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-code-sm text-ink">
                Could not load question {formatQuestionNumber(questionNumber)}
              </span>
              <p role="alert" className="text-body-sm text-ink-muted">
                {errorText}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() =>
                  void loadNewQuestion(
                    resolvedSlug,
                    usedTopicTags,
                    previousSnippets,
                  )
                }
              >
                Try again
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onNavigate('/onboarding/domain')}
              >
                Switch domain
              </Button>
            </div>
          </Card>
        ) : question ? (
          <div className="border border-border rounded-md bg-canvas overflow-hidden">
            <div className="px-3 py-2 bg-surface border-b border-border flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                <Badge variant="difficulty">{question.difficulty}</Badge>
                {question.topicTags.map((tag) => (
                  <Badge key={tag} variant="domain">
                    {tag}
                  </Badge>
                ))}
              </div>
              <span className="font-mono text-code-sm text-ink-muted">
                {question.generatedBy === 'ai'
                  ? 'AI question'
                  : 'Starter question'}
              </span>
            </div>

            <div className="p-3 sm:p-4 flex flex-col gap-2">
              <span className="font-mono text-code-sm text-ink-muted">
                Question
              </span>
              <p className="font-mono text-body sm:text-h3 text-ink whitespace-pre-wrap">
                {question.questionText}
              </p>
            </div>

            {scoredFeedback ? (
              <AttemptFeedbackPanel
                score={scoredFeedback.score}
                strengths={scoredFeedback.strengths}
                gaps={scoredFeedback.gaps}
                improvedAnswer={scoredFeedback.improvedAnswer}
                followUpQuestion={scoredFeedback.followUpQuestion}
                userAnswer={scoredFeedback.userAnswer}
                wordCount={countWords(scoredFeedback.userAnswer)}
                savedToFirestore={scoredFeedback.savedToFirestore}
                saveWarning={scoredFeedback.saveWarning}
                isSignedIn={Boolean(user)}
                isGuest={isGuest}
                isGeneratingNext={isGenerating}
                onAnswerFollowUp={(followUp) =>
                  void handleAnswerFollowUp(followUp)
                }
                onNextFreshQuestion={handleNextQuestion}
              />
            ) : (
              <>
                <form
                  onSubmit={(event) => void handleSubmitAnswer(event)}
                  className="p-3 sm:p-4 bg-surface border-t border-border flex flex-col gap-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="practice-answer-input"
                      className="text-caption font-medium text-ink"
                    >
                      Your answer
                    </label>
                    <span className="font-mono text-code-sm text-ink-muted tabular-nums">
                      {wordCount} {wordCount === 1 ? 'word' : 'words'} ·{' '}
                      {answerText.length} chars
                    </span>
                  </div>

                  <textarea
                    id="practice-answer-input"
                    rows={10}
                    value={answerText}
                    onChange={(event) => {
                      if (errorText) setErrorText(null);
                      setAnswerText(event.target.value);
                    }}
                    disabled={isSubmitting}
                    placeholder="Write your reasoning, trade-offs, constraints, and edge cases."
                    className="w-full p-2 sm:p-3 rounded-sm border border-border bg-canvas text-body text-ink placeholder:text-ink-muted/70 hover:border-ink/40 transition-[border-color,background-color] duration-fast ease-settle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent focus-visible:border-ink disabled:opacity-60"
                  />

                  {errorText ? (
                    <p
                      role="alert"
                      className="p-2 rounded-sm border border-ink/30 bg-canvas text-body-sm text-ink"
                    >
                      {errorText}
                    </p>
                  ) : null}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-caption text-ink-muted">
                      {user
                        ? isGuest
                          ? 'Guest session active. Answers save while signed in.'
                          : 'Saved to your account on submit.'
                        : 'Sign in or continue as guest to sync attempts across sessions.'}
                    </span>
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={isSubmitting || answerText.trim().length === 0}
                    >
                      {isSubmitting ? 'Scoring answer' : 'Submit answer'}
                    </Button>
                  </div>
                </form>

                {isSubmitting ? (
                  <AnswerScoringSkeleton domainName={domain.name} />
                ) : null}
              </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
