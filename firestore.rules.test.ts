import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  isValidFirestoreId,
  validateAttemptPayload,
  validateProfilePayload,
  validateQuestionPayload,
  validateUserDomainProfilePayload,
} from './src/lib/firestoreValidation';

test('Dirty Dozen #1/#2/#3/#12: firestore.rules enforces auth, owner-only profiles, and UID-scoped list queries', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  assert.match(rules, /rules_version = '2';/);
  assert.match(rules, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  assert.match(rules, /allow list: if false;/);
  assert.match(rules, /allow list: if isSignedIn\(\)\s+&& resource\.data\.userId == request\.auth\.uid;/);
  assert.match(rules, /profileId == request\.auth\.uid \+ '_' \+ incoming\(\)\.domainSlug/);
  assert.match(rules, /isOwnUserDomainProfileId\(profileId\)\s+&& \(resource == null \|\| existing\(\)\.userId == request\.auth\.uid\)/);
  assert.match(rules, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/questions\/\$\(incoming\(\)\.questionId\)\)/);
  assert.match(rules, /exists\(\/databases\/\$\(database\)\/documents\/domains\/\$\(incoming\(\)\.domainSlug\)\)/);
});

test('Dirty Dozen #4: shadow/ghost field injection on profile is rejected', () => {
  const res = validateProfilePayload(
    {displayName: 'Ada', isAdmin: true, createdAt: 'now'},
    'uid_123',
    'uid_123',
  );
  assert.equal(res.valid, false);
});

test('Dirty Dozen #5: identity spoofing on attempt or domain profile is rejected', () => {
  const attemptRes = validateAttemptPayload(
    {
      userId: 'other_user',
      questionId: 'seed-dsa-1',
      userAnswer: 'Open addressing uses linear probing.',
      score: 82,
      feedbackSummary: 'Solid contrast of probing vs chaining.',
      feedbackDetail: {
        strengths: 'Accurate cache locality mention.',
        gaps: 'Missed tombstones.',
        improvedAnswer: 'Add tombstones explanation.',
        followUpQuestion: 'What happens after many deletes?',
      },
      createdAt: 'now',
    },
    'uid_123',
  );
  assert.equal(attemptRes.valid, false);

  const udpRes = validateUserDomainProfilePayload(
    {
      userId: 'other_user',
      domainSlug: 'dsa',
      selfRatedStatement: 'Comfortable with trees.',
      selfRatedLevel: 'intermediate',
      assessedLevel: '',
      createdAt: 'now',
    },
    'uid_123',
  );
  assert.equal(udpRes.valid, false);
});

test('Dirty Dozen #6: non-integer or out-of-range score is rejected', () => {
  for (const badScore of [-1, 101, 82.5, '82']) {
    const res = validateAttemptPayload(
      {
        userId: 'uid_123',
        questionId: 'seed-dsa-1',
        userAnswer: 'Answer text',
        score: badScore,
        feedbackSummary: 'Summary',
        feedbackDetail: {
          strengths: 'a',
          gaps: 'b',
          improvedAnswer: 'c',
          followUpQuestion: 'd',
        },
        createdAt: 'now',
      },
      'uid_123',
    );
    assert.equal(res.valid, false, `Expected score ${String(badScore)} to be rejected`);
  }
});

test('Dirty Dozen #7: malformed nested feedbackDetail is rejected', () => {
  const res = validateAttemptPayload(
    {
      userId: 'uid_123',
      questionId: 'seed-dsa-1',
      userAnswer: 'Answer text',
      score: 80,
      feedbackSummary: 'Summary',
      feedbackDetail: {
        strengths: 'a',
        gaps: 'b',
        overrideScore: 100,
      },
      createdAt: 'now',
    },
    'uid_123',
  );
  assert.equal(res.valid, false);
});

test('Dirty Dozen #11: poisoned IDs and unbounded topicTags arrays are rejected', () => {
  assert.equal(isValidFirestoreId('bad/id'), false);
  assert.equal(isValidFirestoreId('a'.repeat(129)), false);
  assert.equal(isValidFirestoreId('seed-dsa-1'), true);

  const qRes = validateQuestionPayload({
    domainSlug: 'dsa',
    difficulty: 'medium',
    questionText: 'Explain open addressing versus separate chaining.',
    topicTags: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
    generatedBy: 'seed',
    createdAt: 'now',
  });
  assert.equal(qRes.valid, false);
});
