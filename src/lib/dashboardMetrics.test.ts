import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDashboardMetrics,
  computeDomainTrend,
  formatFirestoreDashboardError,
  type DashboardAttemptInput,
  type DashboardQuestionInput,
} from './dashboardMetrics';
import {PENDING_SCORING_MARKER} from './questionPrompt';

function makeDetail(suffix: string) {
  return {
    strengths: `Strength one ${suffix}\nStrength two ${suffix}`,
    gaps: `Gap one ${suffix}`,
    improvedAnswer: `Improved answer ${suffix}`,
    followUpQuestion: `Follow-up question ${suffix}`,
  };
}

test('computeDomainTrend classifies insufficient, improving, declining, and flat ranges', () => {
  assert.deepEqual(computeDomainTrend([]), {trend: 'insufficient', delta: null});
  assert.deepEqual(computeDomainTrend([75]), {trend: 'insufficient', delta: null});

  assert.deepEqual(computeDomainTrend([60, 62, 74, 78]), {
    trend: 'improving',
    delta: 15,
  });
  assert.deepEqual(computeDomainTrend([84, 80, 66, 64]), {
    trend: 'declining',
    delta: -17,
  });
  assert.deepEqual(computeDomainTrend([72, 74, 73, 75]), {
    trend: 'flat',
    delta: 1,
  });
});

test('buildDashboardMetrics handles empty state with tailored invitations for all 7 domains', () => {
  const metrics = buildDashboardMetrics({
    attempts: [],
    questionsById: {},
    domainProfiles: [],
  });

  assert.equal(metrics.totalScoredAttempts, 0);
  assert.equal(metrics.overallAverage, null);
  assert.equal(metrics.practicedDomainCount, 0);
  assert.equal(metrics.totalDomainCount, 7);
  assert.equal(metrics.practicedDomains.length, 0);
  assert.equal(metrics.unpracticedDomains.length, 7);
  assert.equal(metrics.gapTags.length, 0);
  assert.equal(metrics.recentActivity.length, 0);

  for (const domain of metrics.unpracticedDomains) {
    assert.ok(domain.invitation.includes(domain.name));
    assert.ok(!/no data/i.test(domain.invitation));
  }
});

test('buildDashboardMetrics excludes legacy unscored attempts, computes per-domain metrics, lowest-3 topic gaps, and newest-first activity', () => {
  const questionsById: Record<string, DashboardQuestionInput> = {
    q1: {
      id: 'q1',
      domainSlug: 'dsa',
      difficulty: 'medium',
      questionText: 'Compare open addressing and separate chaining.',
      topicTags: ['hash-tables', 'cache-locality'],
    },
    q2: {
      id: 'q2',
      domainSlug: 'dsa',
      difficulty: 'hard',
      questionText: 'Explain amortized resize cost for Robin Hood hashing.',
      topicTags: ['hash-tables', 'amortized-analysis'],
    },
    q3: {
      id: 'q3',
      domainSlug: 'backend',
      difficulty: 'medium',
      questionText: 'How does READ COMMITTED handle phantom reads?',
      topicTags: ['isolation-levels', 'locking'],
    },
    q4: {
      id: 'q4',
      domainSlug: 'backend',
      difficulty: 'medium',
      questionText: 'Design idempotency keys for a retry-heavy payment endpoint.',
      topicTags: ['idempotency', 'locking'],
    },
  };

  const attempts: DashboardAttemptInput[] = [
    {
      id: 'a-pending',
      questionId: 'q1',
      userAnswer: 'Old unscored placeholder',
      score: 0,
      feedbackSummary: PENDING_SCORING_MARKER,
      feedbackDetail: makeDetail('pending'),
      createdAtMs: 1000,
    },
    {
      id: 'a1',
      questionId: 'q1',
      userAnswer: 'Answer 1',
      score: 68,
      feedbackSummary: 'Solid baseline',
      feedbackDetail: makeDetail('1'),
      createdAtMs: 2000,
    },
    {
      id: 'a2',
      questionId: 'q2',
      userAnswer: 'Answer 2',
      score: 84,
      feedbackSummary: 'Interview ready',
      feedbackDetail: makeDetail('2'),
      createdAtMs: 3000,
    },
    {
      id: 'a3',
      questionId: 'q3',
      userAnswer: 'Answer 3',
      score: 52,
      feedbackSummary: 'Early traction',
      feedbackDetail: makeDetail('3'),
      createdAtMs: 4000,
    },
    {
      id: 'a4',
      questionId: 'q4',
      userAnswer: 'Answer 4',
      score: 60,
      feedbackSummary: 'Solid baseline',
      feedbackDetail: makeDetail('4'),
      createdAtMs: 5000,
    },
  ];

  const metrics = buildDashboardMetrics({
    attempts,
    questionsById,
    domainProfiles: [
      {
        domainSlug: 'dsa',
        selfRatedLevel: 'intermediate',
        selfRatedStatement: 'Solid on medium problems',
      },
    ],
  });

  assert.equal(metrics.totalScoredAttempts, 4);
  assert.equal(metrics.overallAverage, 66);
  assert.equal(metrics.practicedDomainCount, 2);
  assert.equal(metrics.latestScore, 60);

  // Recent activity must be newest-first and omit legacy placeholder
  assert.deepEqual(
    metrics.recentActivity.map((item) => item.id),
    ['a4', 'a3', 'a2', 'a1'],
  );
  assert.deepEqual(metrics.recentActivity[0].strengths, [
    'Strength one 4',
    'Strength two 4',
  ]);

  // Practiced domains: backend (most recent) and dsa
  assert.equal(metrics.practicedDomains.length, 2);
  assert.equal(metrics.unpracticedDomains.length, 5);

  const dsa = metrics.practicedDomains.find((d) => d.domainSlug === 'dsa');
  assert.ok(dsa);
  assert.equal(dsa.attemptCount, 2);
  assert.equal(dsa.averageScore, 76);
  assert.equal(dsa.latestScore, 84);
  assert.equal(dsa.trend, 'improving');
  assert.equal(dsa.selfRatedLevel, 'intermediate');

  const backend = metrics.practicedDomains.find(
    (d) => d.domainSlug === 'backend',
  );
  assert.ok(backend);
  assert.equal(backend.attemptCount, 2);
  assert.equal(backend.averageScore, 56);
  assert.equal(backend.trend, 'improving');

  // Lowest-scoring topic tags:
  // isolation-levels: 52, locking: avg(52,60)=56, idempotency: 60, cache-locality: 68, hash-tables: 76, amortized-analysis: 84
  assert.deepEqual(
    metrics.gapTags.map((g) => [g.tag, g.averageScore]),
    [
      ['isolation-levels', 52],
      ['locking', 56],
      ['idempotency', 60],
    ],
  );
  assert.equal(metrics.gapTags[0].primaryDomainSlug, 'backend');
});

test('formatFirestoreDashboardError extracts index creation URL cleanly', () => {
  const err = new Error(
    JSON.stringify({
      error:
        'The query requires an index. You can create it here: https://console.firebase.google.com/v1/r/project/eng-feat-001dl/firestore/indexes?create_composite=abc123',
    }),
  );
  const formatted = formatFirestoreDashboardError(err);
  assert.match(formatted.message, /missing index/i);
  assert.equal(
    formatted.indexUrl,
    'https://console.firebase.google.com/v1/r/project/eng-feat-001dl/firestore/indexes?create_composite=abc123',
  );
});
