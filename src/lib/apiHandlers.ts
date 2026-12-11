import {
  evaluateInterviewAnswer,
  generateInterviewQuestion,
  QuestionGenerationError,
} from './ai-client.ts';
import {INITIAL_DOMAINS} from '../data/firestoreSeed.ts';
import {
  isValidDomainSlug,
  VALID_SELF_RATED_LEVELS,
  type SelfRatedLevel,
} from './firestoreValidation.ts';

export const MAX_JSON_BODY_BYTES = 32 * 1024;
export const RATE_WINDOW_MS = 60_000;
export const RATE_MAX_REQUESTS = 30;

export interface RateBucket {
  count: number;
  resetAt: number;
}

export class InMemoryRateLimiter {
  private readonly buckets = new Map<string, RateBucket>();
  private readonly windowMs: number;
  private readonly maxRequests: number;

  constructor(
    windowMs = RATE_WINDOW_MS,
    maxRequests = RATE_MAX_REQUESTS,
  ) {
    this.windowMs = windowMs;
    this.maxRequests = maxRequests;
  }

  isLimited(ipKey: string, now = Date.now()): boolean {
    if (this.buckets.size > 2000) {
      for (const [key, bucket] of this.buckets.entries()) {
        if (now > bucket.resetAt) {
          this.buckets.delete(key);
        }
      }
    }
    const entry = this.buckets.get(ipKey);
    if (!entry || now > entry.resetAt) {
      this.buckets.set(ipKey, {count: 1, resetAt: now + this.windowMs});
      return false;
    }
    entry.count += 1;
    return entry.count > this.maxRequests;
  }
}

// Per-instance lightweight rate limit protecting AI endpoints in both
// Express (server.ts) and warm Vercel serverless function instances.
const defaultRateLimiter = new InMemoryRateLimiter();

export function extractClientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const firstIp = forwarded.split(',')[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) {
    return realIp;
  }
  return 'unknown';
}

export function parseJsonBodyWithLimit(
  rawBody: string,
  maxBytes = MAX_JSON_BODY_BYTES,
): {ok: true; data: unknown} | {ok: false; status: number; error: string} {
  if (Buffer.byteLength(rawBody, 'utf8') > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: 'Request payload is too large.',
    };
  }
  if (!rawBody.trim()) {
    return {
      ok: false,
      status: 400,
      error: 'Invalid request body.',
    };
  }
  try {
    return {ok: true, data: JSON.parse(rawBody) as unknown};
  } catch {
    return {
      ok: false,
      status: 400,
      error: 'Invalid JSON request body.',
    };
  }
}

export async function readLimitedJsonRequest(
  request: Request,
): Promise<{ok: true; data: unknown} | {ok: false; status: number; error: string}> {
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader) {
    const parsedLength = Number(contentLengthHeader);
    if (Number.isFinite(parsedLength) && parsedLength > MAX_JSON_BODY_BYTES) {
      return {
        ok: false,
        status: 413,
        error: 'Request payload is too large.',
      };
    }
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return {
      ok: false,
      status: 400,
      error: 'Unable to read request body.',
    };
  }

  return parseJsonBodyWithLimit(rawBody, MAX_JSON_BODY_BYTES);
}

export function sanitizeStringArray(
  value: unknown,
  maxItems: number,
  maxLength: number,
): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') {
      continue;
    }
    const clean = item.trim().slice(0, maxLength);
    if (clean.length > 0) {
      result.push(clean);
    }
    if (result.length >= maxItems) {
      break;
    }
  }
  return result;
}

export interface ApiJsonResponse {
  status: number;
  data: Record<string, unknown>;
}

export async function handleGenerateQuestionRequest(
  rawBody: unknown,
  clientIp: string,
  rateLimiter: InMemoryRateLimiter = defaultRateLimiter,
): Promise<ApiJsonResponse> {
  if (rateLimiter.isLimited(clientIp)) {
    return {
      status: 429,
      data: {
        error: 'Too many question requests. Wait a moment and try again.',
      },
    };
  }

  const body = rawBody as Record<string, unknown> | undefined;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {status: 400, data: {error: 'Invalid request body.'}};
  }

  const rawDomainSlug = body.domainSlug;
  if (typeof rawDomainSlug !== 'string' || !isValidDomainSlug(rawDomainSlug)) {
    return {status: 400, data: {error: 'Select a valid interview domain.'}};
  }

  const domainMeta = INITIAL_DOMAINS.find((d) => d.slug === rawDomainSlug);
  if (!domainMeta) {
    return {status: 400, data: {error: 'Unknown interview domain.'}};
  }

  const rawLevel = body.selfRatedLevel;
  const selfRatedLevel: SelfRatedLevel | undefined =
    typeof rawLevel === 'string' &&
    (VALID_SELF_RATED_LEVELS as readonly string[]).includes(rawLevel)
      ? (rawLevel as SelfRatedLevel)
      : undefined;

  const selfRatedStatement =
    typeof body.selfRatedStatement === 'string'
      ? body.selfRatedStatement.trim().slice(0, 500)
      : undefined;

  const recentScoresSummary =
    typeof body.recentScoresSummary === 'string'
      ? body.recentScoresSummary.trim().slice(0, 300)
      : undefined;

  const usedTopicTags = sanitizeStringArray(body.usedTopicTags, 40, 40);
  const previousQuestionSnippets = sanitizeStringArray(
    body.previousQuestionSnippets,
    6,
    140,
  );

  try {
    const generated = await generateInterviewQuestion({
      domainSlug: domainMeta.slug,
      domainName: domainMeta.name,
      domainDescription: domainMeta.description,
      selfRatedLevel,
      selfRatedStatement,
      recentScoresSummary,
      usedTopicTags,
      previousQuestionSnippets,
    });

    return {
      status: 200,
      data: {
        domainSlug: domainMeta.slug,
        questionText: generated.questionText,
        difficulty: generated.difficulty,
        topicTags: generated.topicTags,
        generatedBy: 'ai',
      },
    };
  } catch (error) {
    if (error instanceof QuestionGenerationError) {
      return {status: error.statusCode, data: {error: error.message}};
    }
    console.error('Unexpected error generating interview question:', error);
    return {
      status: 500,
      data: {
        error: 'Unable to generate a question right now. Please try again.',
      },
    };
  }
}

export async function handleScoreAttemptRequest(
  rawBody: unknown,
  clientIp: string,
  rateLimiter: InMemoryRateLimiter = defaultRateLimiter,
): Promise<ApiJsonResponse> {
  if (rateLimiter.isLimited(clientIp)) {
    return {
      status: 429,
      data: {
        error: 'Too many scoring requests. Wait a moment and try again.',
      },
    };
  }

  const body = rawBody as Record<string, unknown> | undefined;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {status: 400, data: {error: 'Invalid request body.'}};
  }

  const rawDomainSlug = body.domainSlug;
  if (typeof rawDomainSlug !== 'string' || !isValidDomainSlug(rawDomainSlug)) {
    return {status: 400, data: {error: 'Select a valid interview domain.'}};
  }

  const domainMeta = INITIAL_DOMAINS.find((d) => d.slug === rawDomainSlug);
  if (!domainMeta) {
    return {status: 400, data: {error: 'Unknown interview domain.'}};
  }

  const questionText =
    typeof body.questionText === 'string'
      ? body.questionText.trim().slice(0, 4000)
      : '';
  if (questionText.length < 10) {
    return {
      status: 400,
      data: {error: 'Question text is required for scoring.'},
    };
  }

  const userAnswer =
    typeof body.userAnswer === 'string'
      ? body.userAnswer.trim().slice(0, 10000)
      : '';
  if (userAnswer.length < 1) {
    return {status: 400, data: {error: 'Write an answer before submitting.'}};
  }

  const rawLevel = body.selfRatedLevel;
  const selfRatedLevel: SelfRatedLevel | undefined =
    typeof rawLevel === 'string' &&
    (VALID_SELF_RATED_LEVELS as readonly string[]).includes(rawLevel)
      ? (rawLevel as SelfRatedLevel)
      : undefined;

  const selfRatedStatement =
    typeof body.selfRatedStatement === 'string'
      ? body.selfRatedStatement.trim().slice(0, 500)
      : undefined;

  const topicTags = sanitizeStringArray(body.topicTags, 8, 40);

  try {
    const scored = await evaluateInterviewAnswer({
      domainSlug: domainMeta.slug,
      domainName: domainMeta.name,
      questionText,
      userAnswer,
      topicTags,
      selfRatedLevel,
      selfRatedStatement,
    });

    return {
      status: 200,
      data: {...scored},
    };
  } catch (error) {
    if (error instanceof QuestionGenerationError) {
      return {status: error.statusCode, data: {error: error.message}};
    }
    console.error('Unexpected error scoring answer:', error);
    return {
      status: 500,
      data: {
        error: 'Unable to score your answer right now. Please try again.',
      },
    };
  }
}
