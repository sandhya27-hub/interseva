import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOMAIN_STATEMENTS,
  getStatementById,
  getStatementsForDomain,
} from '../data/onboardingStatements';
import {VALID_DOMAIN_SLUGS} from './firestoreValidation';
import {
  EMPTY_ONBOARDING_DRAFT,
  selectDomainInDraft,
  selectStatementInDraft,
} from './onboardingState';
import {resolveRoute} from './routes';

test('every domain has 3 to 4 thoughtful statements without exclamation marks', () => {
  for (const slug of VALID_DOMAIN_SLUGS) {
    const list = getStatementsForDomain(slug);
    assert.ok(
      list.length >= 3 && list.length <= 4,
      `Expected 3-4 statements for ${slug}, got ${list.length}`,
    );
    const levels = new Set(list.map((s) => s.level));
    assert.ok(levels.has('beginner'), `${slug} should include a beginner mapping`);
    assert.ok(levels.has('intermediate'), `${slug} should include an intermediate mapping`);
    assert.ok(levels.has('advanced'), `${slug} should include an advanced mapping`);

    for (const item of list) {
      assert.equal(item.domainSlug, slug);
      assert.ok(!item.statement.includes('!'), `No exclamation marks allowed: ${item.statement}`);
      assert.ok(item.statement.length >= 30 && item.statement.length <= 200);
    }
  }
  assert.equal(Object.keys(DOMAIN_STATEMENTS).length, 7);
});

test('onboarding draft preserves selections across domain changes and back/forward steps', () => {
  let draft = selectDomainInDraft(EMPTY_ONBOARDING_DRAFT, 'dsa');
  draft = selectStatementInDraft(draft, 'dsa', 'dsa-2');
  assert.equal(draft.domainSlug, 'dsa');
  assert.equal(draft.statementByDomain.dsa, 'dsa-2');

  // Switch domain then switch back; earlier statement remains preserved
  draft = selectDomainInDraft(draft, 'backend');
  draft = selectStatementInDraft(draft, 'backend', 'be-3');
  draft = selectDomainInDraft(draft, 'dsa');
  assert.equal(draft.statementByDomain.dsa, 'dsa-2');
  assert.equal(draft.statementByDomain.backend, 'be-3');
  assert.equal(getStatementById('dsa', draft.statementByDomain.dsa)?.level, 'intermediate');
});

test('resolveRoute handles onboarding and practice routes', () => {
  assert.equal(resolveRoute('/onboarding/domain'), '/onboarding/domain');
  assert.equal(resolveRoute('/onboarding/domain/'), '/onboarding/domain');
  assert.equal(resolveRoute('/onboarding/level'), '/onboarding/level');
  assert.equal(resolveRoute('/practice'), '/practice');
});
