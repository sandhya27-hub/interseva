import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDomainById,
  getHeroExchangeById,
  heroExchanges,
  questionDomains,
  soloPracticeGaps,
  workflowSteps,
} from '../data/landingData';

test('heroExchanges provide complete technical Q&A and calibrated score feedback', () => {
  assert.ok(heroExchanges.length >= 2);
  for (const exchange of heroExchanges) {
    assert.ok(exchange.question.length > 20);
    assert.ok(exchange.attempt.length > 20);
    assert.ok(exchange.score >= 0 && exchange.score <= 100);
    assert.ok(exchange.feedback.strengths.length > 10);
    assert.ok(exchange.feedback.gaps.length > 10);
    assert.ok(exchange.feedback.nextFocus.length > 10);
  }
  assert.equal(getHeroExchangeById('react-rendering').id, 'react-rendering');
});

test('workflowSteps are ordered 01 through 04', () => {
  assert.deepEqual(
    workflowSteps.map((step) => step.number),
    ['01', '02', '03', '04'],
  );
});

test('questionDomains include all 5 core domains plus JavaScript and Python tracks', () => {
  const names = questionDomains.map((d) => d.name);
  const expected = [
    'Data Structures and Algorithms',
    'System Design',
    'Frontend',
    'Backend',
    'Behavioral',
    'JavaScript',
    'Python',
  ];
  for (const name of expected) {
    assert.ok(names.includes(name), `Missing required domain: ${name}`);
  }
  assert.equal(getDomainById('python').codeKey, 'track/py');
  assert.equal(getDomainById('nonexistent').id, questionDomains[0].id);
});

test('soloPracticeGaps captures plain-spoken practice blind spots', () => {
  assert.equal(soloPracticeGaps.length, 3);
  for (const gap of soloPracticeGaps) {
    assert.ok(gap.title.length > 5 && gap.detail.length > 20);
  }
});
