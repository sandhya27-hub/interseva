import test from 'node:test';
import assert from 'node:assert/strict';
import {VALID_DOMAIN_SLUGS} from './firestoreValidation';
import {
  buildFeedbackSummary,
  buildScoringPrompt,
  DOMAIN_SCORING_RUBRICS,
  getScoreBand,
  parseScoredAttemptJson,
} from './scoringPrompt';

test('every domain defines a distinct tailored scoring rubric', () => {
  for (const slug of VALID_DOMAIN_SLUGS) {
    const rubric = DOMAIN_SCORING_RUBRICS[slug];
    assert.ok(rubric.criteria.length >= 3, `${slug} needs >= 3 rubric criteria`);
    assert.ok(rubric.focusGuidance.length >= 30, `${slug} needs focus guidance`);
  }

  const dsaPrompt = buildScoringPrompt({
    domainSlug: 'dsa',
    domainName: 'Data Structures and Algorithms',
    questionText: 'Compare a ring buffer against a balanced BST.',
    userAnswer: 'A ring buffer gives O(1) push and better cache locality.',
  });
  assert.match(dsaPrompt.userPrompt, /time and space complexity/i);
  assert.match(dsaPrompt.userPrompt, /edge cases/i);

  const sysPrompt = buildScoringPrompt({
    domainSlug: 'system-design',
    domainName: 'System Design',
    questionText: 'Design a distributed rate limiter.',
    userAnswer: 'Use Redis with sliding window counters.',
  });
  assert.match(sysPrompt.userPrompt, /Trade-off reasoning/i);
  assert.match(sysPrompt.userPrompt, /Scalability/i);
});

test('parseScoredAttemptJson validates and clamps scores, strips fences, and rejects invalid JSON', () => {
  const valid = parseScoredAttemptJson(
    JSON.stringify({
      score: 76.4,
      strengths: ['• Identified cache locality advantage of contiguous memory'],
      gaps: ['Did not mention worst-case resize cost or out-of-order arrivals'],
      improvedAnswer:
        'A fixed ring buffer gives contiguous storage and O(1) appends when timestamps arrive in order, while bounded 5-second jitter can be handled via a small insertion sort pass on the tail.',
      followUpQuestion:
        'How would your countSince query behave if a burst doubles traffic past your ring capacity?',
    }),
  );

  assert.equal(valid?.score, 76);
  assert.deepEqual(valid?.strengths, [
    'Identified cache locality advantage of contiguous memory',
  ]);
  assert.equal(valid?.gaps.length, 1);

  assert.equal(parseScoredAttemptJson('not json'), null);
  assert.equal(
    parseScoredAttemptJson(
      JSON.stringify({
        score: 'high',
        strengths: ['a'],
        gaps: ['b'],
        improvedAnswer: 'Long enough improved answer text here.',
        followUpQuestion: 'Long enough follow up question?',
      }),
    ),
    null,
  );
  assert.equal(
    parseScoredAttemptJson(
      JSON.stringify({
        score: 80,
        strengths: [],
        gaps: ['Missing edge case'],
        improvedAnswer: 'Long enough improved answer text here.',
        followUpQuestion: 'Long enough follow up question?',
      }),
    ),
    null,
  );
});

test('getScoreBand and buildFeedbackSummary provide calibrated readiness labels', () => {
  assert.equal(getScoreBand(92).label, 'Strong signal');
  assert.equal(getScoreBand(84).label, 'Interview ready');
  assert.equal(getScoreBand(68).label, 'Solid baseline');
  assert.equal(getScoreBand(48).label, 'Early traction');
  assert.equal(getScoreBand(25).label, 'Needs foundation');

  const summary = buildFeedbackSummary({
    score: 74,
    strengths: ['Good intuition on cache lines.'],
    gaps: ['Missing worst-case complexity bound.'],
    improvedAnswer: 'Example improved answer text.',
    followUpQuestion: 'What happens under clock skew?',
  });
  assert.match(summary, /Solid baseline \(74\/100\)/);
});
