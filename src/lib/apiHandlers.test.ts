import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractClientIpFromHeaders,
  handleGenerateQuestionRequest,
  handleScoreAttemptRequest,
  InMemoryRateLimiter,
  MAX_JSON_BODY_BYTES,
  parseJsonBodyWithLimit,
  readLimitedJsonRequest,
} from './apiHandlers.ts';
import {POST as generateQuestionPost} from '../../api/questions/generate.ts';
import {POST as scoreAttemptPost} from '../../api/attempts/score.ts';

test('extractClientIpFromHeaders reads first x-forwarded-for hop and falls back cleanly', () => {
  const withForwarded = new Headers({'x-forwarded-for': '203.0.113.10, 10.0.0.1'});
  assert.equal(extractClientIpFromHeaders(withForwarded), '203.0.113.10');

  const withRealIp = new Headers({'x-real-ip': '198.51.100.4'});
  assert.equal(extractClientIpFromHeaders(withRealIp), '198.51.100.4');

  assert.equal(extractClientIpFromHeaders(new Headers()), 'unknown');
});

test('parseJsonBodyWithLimit enforces 32KB limit and rejects malformed JSON', () => {
  const oversized = 'a'.repeat(MAX_JSON_BODY_BYTES + 1);
  const tooLargeResult = parseJsonBodyWithLimit(oversized);
  assert.equal(tooLargeResult.ok, false);
  if (!tooLargeResult.ok) {
    assert.equal(tooLargeResult.status, 413);
  }

  const badJsonResult = parseJsonBodyWithLimit('{not-json');
  assert.equal(badJsonResult.ok, false);
  if (!badJsonResult.ok) {
    assert.equal(badJsonResult.status, 400);
  }

  const validResult = parseJsonBodyWithLimit('{"domainSlug":"dsa"}');
  assert.equal(validResult.ok, true);
  if (validResult.ok) {
    assert.deepEqual(validResult.data, {domainSlug: 'dsa'});
  }
});

test('readLimitedJsonRequest checks content-length header upfront', async () => {
  const req = new Request('https://example.vercel.app/api/questions/generate', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'content-length': String(MAX_JSON_BODY_BYTES + 100),
    },
    body: '{}',
  });
  const result = await readLimitedJsonRequest(req);
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.status, 413);
  }
});

test('InMemoryRateLimiter limits after threshold and isolates IPs', () => {
  const limiter = new InMemoryRateLimiter(60_000, 3);
  assert.equal(limiter.isLimited('1.1.1.1', 1000), false);
  assert.equal(limiter.isLimited('1.1.1.1', 1001), false);
  assert.equal(limiter.isLimited('1.1.1.1', 1002), false);
  assert.equal(limiter.isLimited('1.1.1.1', 1003), true);
  assert.equal(limiter.isLimited('2.2.2.2', 1004), false);
  assert.equal(limiter.isLimited('1.1.1.1', 62_000), false);
});

test('handleGenerateQuestionRequest validates payloads and returns 429 when rate limited', async () => {
  const limiter = new InMemoryRateLimiter(60_000, 1);

  const badBody = await handleGenerateQuestionRequest([], '10.0.0.5', limiter);
  assert.equal(badBody.status, 400);

  const limited = await handleGenerateQuestionRequest(
    {domainSlug: 'dsa'},
    '10.0.0.5',
    limiter,
  );
  assert.equal(limited.status, 429);

  const badDomain = await handleGenerateQuestionRequest(
    {domainSlug: 'not-a-domain'},
    '10.0.0.6',
    limiter,
  );
  assert.equal(badDomain.status, 400);
});

test('handleScoreAttemptRequest validates domain, questionText, and userAnswer', async () => {
  const limiter = new InMemoryRateLimiter(60_000, 10);

  const badDomain = await handleScoreAttemptRequest(
    {domainSlug: 'invalid', questionText: 'A valid question text', userAnswer: 'ans'},
    '10.0.0.7',
    limiter,
  );
  assert.equal(badDomain.status, 400);

  const shortQuestion = await handleScoreAttemptRequest(
    {domainSlug: 'dsa', questionText: 'short', userAnswer: 'My answer'},
    '10.0.0.7',
    limiter,
  );
  assert.equal(shortQuestion.status, 400);

  const emptyAnswer = await handleScoreAttemptRequest(
    {
      domainSlug: 'dsa',
      questionText: 'How does open addressing resolve hash collisions?',
      userAnswer: '   ',
    },
    '10.0.0.7',
    limiter,
  );
  assert.equal(emptyAnswer.status, 400);
});

test('Vercel POST handlers return no-store JSON responses for invalid requests', async () => {
  const questionReq = new Request(
    'https://interseva.vercel.app/api/questions/generate',
    {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({domainSlug: 'unknown-track'}),
    },
  );
  const questionRes = await generateQuestionPost(questionReq);
  assert.equal(questionRes.status, 400);
  assert.equal(questionRes.headers.get('cache-control'), 'no-store');
  const qJson = (await questionRes.json()) as {error: string};
  assert.match(qJson.error, /domain/i);

  const scoreReq = new Request(
    'https://interseva.vercel.app/api/attempts/score',
    {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        domainSlug: 'dsa',
        questionText: 'Explain Robin Hood hashing and probe variance.',
        userAnswer: '',
      }),
    },
  );
  const scoreRes = await scoreAttemptPost(scoreReq);
  assert.equal(scoreRes.status, 400);
  assert.equal(scoreRes.headers.get('cache-control'), 'no-store');
  const sJson = (await scoreRes.json()) as {error: string};
  assert.match(sJson.error, /answer/i);
});
