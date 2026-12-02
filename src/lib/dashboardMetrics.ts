import {questionDomains, type DomainBank} from '../data/landingData';
import type {
  DomainSlug,
  FeedbackDetailPayload,
  QuestionDifficulty,
  SelfRatedLevel,
} from './firestoreValidation';
import {PENDING_SCORING_MARKER} from './questionPrompt';

export type DomainTrend = 'improving' | 'flat' | 'declining' | 'insufficient';

export interface DashboardAttemptInput {
  id: string;
  questionId: string;
  userAnswer: string;
  score: number;
  feedbackSummary: string;
  feedbackDetail: FeedbackDetailPayload;
  createdAtMs: number;
}

export interface DashboardQuestionInput {
  id: string;
  domainSlug: DomainSlug;
  difficulty: QuestionDifficulty;
  questionText: string;
  topicTags: string[];
}

export interface DashboardDomainProfileInput {
  domainSlug: DomainSlug;
  selfRatedLevel: SelfRatedLevel;
  selfRatedStatement: string;
}

export interface TrajectoryPoint {
  attemptId: string;
  index: number;
  domainSlug: DomainSlug;
  domainName: string;
  score: number;
  createdAtMs: number;
}

export interface DomainProgressSummary {
  domainSlug: DomainSlug;
  codeKey: string;
  name: string;
  description: string;
  topics: string;
  rubricFocus: string;
  selfRatedLevel: SelfRatedLevel | null;
  attemptCount: number;
  averageScore: number | null;
  latestScore: number | null;
  recentScores: number[];
  trend: DomainTrend;
  trendDelta: number | null;
  lastPracticedMs: number | null;
  invitation: string;
}

export interface TopicTagGap {
  tag: string;
  averageScore: number;
  attemptCount: number;
  latestScore: number;
  primaryDomainSlug: DomainSlug;
  primaryDomainName: string;
}

export interface ActivityAttemptItem {
  id: string;
  questionId: string;
  domainSlug: DomainSlug;
  domainName: string;
  difficulty: QuestionDifficulty;
  topicTags: string[];
  questionText: string;
  userAnswer: string;
  score: number;
  feedbackSummary: string;
  strengths: string[];
  gaps: string[];
  improvedAnswer: string;
  followUpQuestion: string;
  createdAtMs: number;
}

export interface DashboardMetrics {
  totalScoredAttempts: number;
  overallAverage: number | null;
  practicedDomainCount: number;
  totalDomainCount: number;
  latestScore: number | null;
  recentTrajectory: TrajectoryPoint[];
  practicedDomains: DomainProgressSummary[];
  unpracticedDomains: DomainProgressSummary[];
  gapTags: TopicTagGap[];
  recentActivity: ActivityAttemptItem[];
}

export function extractTimestampMs(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (value && typeof value === 'object') {
    const maybeTs = value as {toMillis?: () => number; seconds?: number};
    if (typeof maybeTs.toMillis === 'function') {
      return maybeTs.toMillis();
    }
    if (typeof maybeTs.seconds === 'number') {
      return maybeTs.seconds * 1000;
    }
  }
  return 0;
}

export function splitBulletText(raw: string): string[] {
  if (typeof raw !== 'string') {
    return [];
  }
  return raw
    .split('\n')
    .map((line) => line.trim().replace(/^[•*-]\s*/, ''))
    .filter((line) => line.length > 0 && line !== PENDING_SCORING_MARKER);
}

export function computeDomainTrend(chronologicalScores: readonly number[]): {
  trend: DomainTrend;
  delta: number | null;
} {
  if (chronologicalScores.length < 2) {
    return {trend: 'insufficient', delta: null};
  }

  const window = chronologicalScores.slice(-6);
  const split = Math.floor(window.length / 2);
  const earlier = window.slice(0, split);
  const recent = window.slice(split);

  const earlierAvg =
    earlier.reduce((sum, score) => sum + score, 0) / earlier.length;
  const recentAvg =
    recent.reduce((sum, score) => sum + score, 0) / recent.length;
  const rawDelta = recentAvg - earlierAvg;
  const delta = Math.round(rawDelta);

  if (rawDelta >= 4) {
    return {trend: 'improving', delta};
  }
  if (rawDelta <= -4) {
    return {trend: 'declining', delta};
  }
  return {trend: 'flat', delta};
}

function buildDomainInvitation(domain: DomainBank): string {
  const cleanFocus = domain.rubricFocus.replace(/\.$/, '');
  const loweredFocus =
    cleanFocus.charAt(0).toLowerCase() + cleanFocus.slice(1);
  return `Start a ${domain.name} session to establish a baseline on ${loweredFocus}.`;
}

export function buildDashboardMetrics(params: {
  attempts: readonly DashboardAttemptInput[];
  questionsById: Readonly<Record<string, DashboardQuestionInput>>;
  domainProfiles: readonly DashboardDomainProfileInput[];
  domains?: readonly DomainBank[];
}): DashboardMetrics {
  const catalog = params.domains ?? questionDomains;
  const domainMetaBySlug = new Map<string, DomainBank>(
    catalog.map((d) => [d.id, d]),
  );
  const profileBySlug = new Map<DomainSlug, DashboardDomainProfileInput>(
    params.domainProfiles.map((p) => [p.domainSlug, p]),
  );

  // Join scored attempts with their question records, excluding legacy unscored placeholders
  const joined: ActivityAttemptItem[] = [];
  for (const attempt of params.attempts) {
    if (
      attempt.feedbackSummary === PENDING_SCORING_MARKER ||
      !Number.isFinite(attempt.score)
    ) {
      continue;
    }

    const question = params.questionsById[attempt.questionId];
    if (!question) {
      continue;
    }

    const domainMeta = domainMetaBySlug.get(question.domainSlug);
    joined.push({
      id: attempt.id,
      questionId: attempt.questionId,
      domainSlug: question.domainSlug,
      domainName: domainMeta?.name ?? question.domainSlug,
      difficulty: question.difficulty,
      topicTags: question.topicTags,
      questionText: question.questionText,
      userAnswer: attempt.userAnswer,
      score: Math.round(Math.max(0, Math.min(100, attempt.score))),
      feedbackSummary: attempt.feedbackSummary,
      strengths: splitBulletText(attempt.feedbackDetail.strengths),
      gaps: splitBulletText(attempt.feedbackDetail.gaps),
      improvedAnswer: attempt.feedbackDetail.improvedAnswer,
      followUpQuestion: attempt.feedbackDetail.followUpQuestion,
      createdAtMs: attempt.createdAtMs,
    });
  }

  // Chronological oldest -> newest for trajectory & trends; newest -> oldest for activity feed
  const chronological = [...joined].sort((a, b) => a.createdAtMs - b.createdAtMs);
  const recentActivity = [...chronological].reverse();

  const totalScoredAttempts = chronological.length;
  const overallAverage =
    totalScoredAttempts > 0
      ? Math.round(
          chronological.reduce((sum, item) => sum + item.score, 0) /
            totalScoredAttempts,
        )
      : null;
  const latestScore =
    recentActivity.length > 0 ? recentActivity[0].score : null;

  const trajectorySlice = chronological.slice(-12);
  const recentTrajectory: TrajectoryPoint[] = trajectorySlice.map(
    (item, idx) => ({
      attemptId: item.id,
      index: idx + 1,
      domainSlug: item.domainSlug,
      domainName: item.domainName,
      score: item.score,
      createdAtMs: item.createdAtMs,
    }),
  );

  // Group attempts per domain
  const attemptsByDomain = new Map<DomainSlug, ActivityAttemptItem[]>();
  for (const item of chronological) {
    const list = attemptsByDomain.get(item.domainSlug);
    if (list) {
      list.push(item);
    } else {
      attemptsByDomain.set(item.domainSlug, [item]);
    }
  }

  const practicedDomains: DomainProgressSummary[] = [];
  const unpracticedDomains: DomainProgressSummary[] = [];

  for (const domain of catalog) {
    const slug = domain.id as DomainSlug;
    const domainAttempts = attemptsByDomain.get(slug) ?? [];
    const profile = profileBySlug.get(slug);
    const scores = domainAttempts.map((a) => a.score);
    const attemptCount = domainAttempts.length;
    const averageScore =
      attemptCount > 0
        ? Math.round(scores.reduce((sum, s) => sum + s, 0) / attemptCount)
        : null;
    const latestDomainScore =
      attemptCount > 0 ? domainAttempts[attemptCount - 1].score : null;
    const {trend, delta} = computeDomainTrend(scores);
    const lastPracticedMs =
      attemptCount > 0 ? domainAttempts[attemptCount - 1].createdAtMs : null;

    const summary: DomainProgressSummary = {
      domainSlug: slug,
      codeKey: domain.codeKey,
      name: domain.name,
      description: domain.description,
      topics: domain.topics,
      rubricFocus: domain.rubricFocus,
      selfRatedLevel: profile?.selfRatedLevel ?? null,
      attemptCount,
      averageScore,
      latestScore: latestDomainScore,
      recentScores: scores.slice(-8),
      trend,
      trendDelta: delta,
      lastPracticedMs,
      invitation: buildDomainInvitation(domain),
    };

    if (attemptCount > 0) {
      practicedDomains.push(summary);
    } else {
      unpracticedDomains.push(summary);
    }
  }

  practicedDomains.sort((a, b) => {
    const timeDiff = (b.lastPracticedMs ?? 0) - (a.lastPracticedMs ?? 0);
    if (timeDiff !== 0) {
      return timeDiff;
    }
    return b.attemptCount - a.attemptCount;
  });

  // Aggregate topic tags across all scored attempts to surface the lowest-scoring gaps
  const tagMap = new Map<
    string,
    {
      totalScore: number;
      count: number;
      latestScore: number;
      domainCounts: Map<DomainSlug, number>;
    }
  >();

  for (const item of chronological) {
    for (const rawTag of item.topicTags) {
      const tag = rawTag.trim().toLowerCase();
      if (!tag) {
        continue;
      }
      let entry = tagMap.get(tag);
      if (!entry) {
        entry = {
          totalScore: 0,
          count: 0,
          latestScore: item.score,
          domainCounts: new Map(),
        };
        tagMap.set(tag, entry);
      }
      entry.totalScore += item.score;
      entry.count += 1;
      entry.latestScore = item.score;
      entry.domainCounts.set(
        item.domainSlug,
        (entry.domainCounts.get(item.domainSlug) ?? 0) + 1,
      );
    }
  }

  const allTagStats: TopicTagGap[] = [];
  for (const [tag, entry] of tagMap.entries()) {
    let primarySlug: DomainSlug = 'dsa';
    let highestDomainCount = -1;
    for (const [slug, count] of entry.domainCounts.entries()) {
      if (count > highestDomainCount) {
        highestDomainCount = count;
        primarySlug = slug;
      }
    }
    const domainMeta = domainMetaBySlug.get(primarySlug);
    allTagStats.push({
      tag,
      averageScore: Math.round(entry.totalScore / entry.count),
      attemptCount: entry.count,
      latestScore: entry.latestScore,
      primaryDomainSlug: primarySlug,
      primaryDomainName: domainMeta?.name ?? primarySlug,
    });
  }

  allTagStats.sort((a, b) => {
    if (a.averageScore !== b.averageScore) {
      return a.averageScore - b.averageScore;
    }
    if (b.attemptCount !== a.attemptCount) {
      return b.attemptCount - a.attemptCount;
    }
    return a.tag.localeCompare(b.tag);
  });

  const gapTags = allTagStats.slice(0, 3);

  return {
    totalScoredAttempts,
    overallAverage,
    practicedDomainCount: practicedDomains.length,
    totalDomainCount: catalog.length,
    latestScore,
    recentTrajectory,
    practicedDomains,
    unpracticedDomains,
    gapTags,
    recentActivity,
  };
}

export function formatFirestoreDashboardError(err: unknown): {
  message: string;
  indexUrl: string | null;
} {
  let rawMessage =
    err instanceof Error ? err.message : typeof err === 'string' ? err : '';

  if (rawMessage.startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage) as {error?: string};
      if (typeof parsed.error === 'string' && parsed.error.length > 0) {
        rawMessage = parsed.error;
      }
    } catch {
      // Keep rawMessage
    }
  }

  const lower = rawMessage.toLowerCase();
  if (lower.includes('requires an index') || lower.includes('failed-precondition')) {
    const urlMatch = rawMessage.match(/https:\/\/console\.firebase\.google\.com\S+/);
    return {
      message:
        'Firestore reported a missing index for this query. Open the index link in your Firebase console to create it, or refresh once index creation completes.',
      indexUrl: urlMatch ? urlMatch[0] : null,
    };
  }

  if (lower.includes('quota exceeded')) {
    return {
      message:
        'Daily Firestore read quota was reached on this project. Quota resets tomorrow.',
      indexUrl: null,
    };
  }

  if (lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
    return {
      message:
        'Unable to read your attempts with the current session. Try signing in again.',
      indexUrl: null,
    };
  }

  return {
    message:
      rawMessage || 'Unable to load your progress from Firestore right now.',
    indexUrl: null,
  };
}
