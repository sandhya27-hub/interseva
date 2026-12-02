import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildQuestionPrompt,
  buildRecentScoresSummary,
  parseGeneratedQuestionJson,
  PENDING_SCORING_MARKER,
} from './questionPrompt';
import {extractPracticeDomain, getPracticeRoute, resolveRoute} from './routes';

test('buildQuestionPrompt includes domain, self-assessment or recent scores, used tags, and non-generic rule', () => {
  const {systemInstruction, userPrompt} = buildQuestionPrompt({
    domainSlug: 'backend',
    domainName: 'Backend',
    domainDescription: 'Transactions, locks, and retries.',
    selfRatedLevel: 'intermediate',
    selfRatedStatement: 'I design schemas well but lock contention trips me up.',
    usedTopicTags: ['idempotency', 'connection-pools'],
  });

  assert.match(systemInstruction, /NEVER ask generic behavioral/i);
  assert.match(userPrompt, /Backend \(backend\)/);
  assert.match(userPrompt, /lock contention trips me up/);
  assert.match(userPrompt, /idempotency, connection-pools/);
});

test('buildQuestionPrompt prefers recent scores summary over onboarding statement once scores exist', () => {
  const summary = buildRecentScoresSummary(
    [
      {score: 0, feedbackSummary: PENDING_SCORING_MARKER, domainSlug: 'dsa'},
      {score: 74, feedbackSummary: 'Solid complexity proof.', domainSlug: 'dsa'},
      {score: 86, feedbackSummary: 'Clear edge cases.', domainSlug: 'dsa'},
    ],
    'dsa',
    'Data Structures and Algorithms',
  );

  assert.equal(
    summary,
    'Recent scored attempts in Data Structures and Algorithms: 74/100, 86/100 (average 80/100).',
  );

  const {userPrompt} = buildQuestionPrompt({
    domainSlug: 'dsa',
    domainName: 'Data Structures and Algorithms',
    domainDescription: 'Complexity trade-offs.',
    selfRatedStatement: 'Beginner statement',
    selfRatedLevel: 'beginner',
    recentScoresSummary: summary,
    usedTopicTags: [],
  });

  assert.match(userPrompt, /74\/100, 86\/100/);
  assert.ok(!userPrompt.includes('Beginner statement'));
});

test('parseGeneratedQuestionJson accepts strict JSON, strips accidental fences, and rejects malformed output', () => {
  const valid = parseGeneratedQuestionJson(
    JSON.stringify({
      questionText:
        'Suppose a PostgreSQL worker updates rows in batches under READ COMMITTED. Why can two concurrent updates deadlock even when updating disjoint final statuses?',
      difficulty: 'medium',
      topicTags: ['PostgreSQL Locks', 'deadlocks', 'deadlocks'],
    }),
  );

  assert.deepEqual(valid, {
    questionText:
      'Suppose a PostgreSQL worker updates rows in batches under READ COMMITTED. Why can two concurrent updates deadlock even when updating disjoint final statuses?',
    difficulty: 'medium',
    topicTags: ['postgresql-locks', 'deadlocks'],
  });

  const fenced = parseGeneratedQuestionJson(
    '```json\n{"questionText":"How does React batching behave across async boundaries in React 19 event handlers?","difficulty":"medium","topicTags":["batching"]}\n```',
  );
  assert.equal(fenced?.difficulty, 'medium');

  assert.equal(parseGeneratedQuestionJson('not json at all'), null);
  assert.equal(
    parseGeneratedQuestionJson(
      JSON.stringify({questionText: 'Too short', difficulty: 'medium', topicTags: ['a']}),
    ),
    null,
  );
  assert.equal(
    parseGeneratedQuestionJson(
      JSON.stringify({
        questionText: 'A valid length interview prompt about event loops and microtasks.',
        difficulty: 'expert',
        topicTags: ['event-loop'],
      }),
    ),
    null,
  );
});

test('practice domain routes resolve and extract cleanly', () => {
  assert.equal(getPracticeRoute('system-design'), '/practice/system-design');
  assert.equal(resolveRoute('/practice/system-design'), '/practice/system-design');
  assert.equal(resolveRoute('/practice/dsa/'), '/practice/dsa');
  assert.equal(resolveRoute('/practice/not-a-domain'), '/');
  assert.equal(extractPracticeDomain('/practice/python'), 'python');
  assert.equal(extractPracticeDomain('/practice/unknown'), null);
});
