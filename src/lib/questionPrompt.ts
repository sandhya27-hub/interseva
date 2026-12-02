import type {
  DomainSlug,
  QuestionDifficulty,
  SelfRatedLevel,
} from './firestoreValidation.ts';

export interface QuestionGenerationContext {
  domainSlug: DomainSlug;
  domainName: string;
  domainDescription: string;
  selfRatedStatement?: string;
  selfRatedLevel?: SelfRatedLevel;
  recentScoresSummary?: string | null;
  usedTopicTags: readonly string[];
  previousQuestionSnippets?: readonly string[];
}

export interface GeneratedQuestionResult {
  questionText: string;
  difficulty: QuestionDifficulty;
  topicTags: string[];
}

export const PENDING_SCORING_MARKER = 'Submitted — scoring not enabled yet.';

const DOMAIN_INTERVIEW_GUIDANCE: Record<DomainSlug, string> = {
  dsa: 'Focus on concrete algorithmic reasoning: data structure selection, time/space bounds, invariants, cache locality, or edge-case behavior under constraints. Ask the candidate to reason through an approach or compare two structures rather than reciting textbook trivia.',
  'system-design':
    'Focus on realistic distributed architecture trade-offs: failure modes, data partitioning, backpressure, replication lag, idempotency, or capacity constraints for a concrete workload.',
  frontend:
    'Focus on real browser and UI engineering mechanics: rendering pipelines, reconciliation, state synchronization, async race conditions, memory leaks, or keyboard/screen-reader accessibility constraints.',
  backend:
    'Focus on production service internals: SQL transaction isolation, lock contention, retry storms, idempotency keys, connection pool exhaustion, or API durability under partial failure.',
  behavioral:
    'Ask one specific, grounded engineering behavioral question about a real production incident, technical disagreement, ambiguous scope trade-off, or post-incident ownership. Ask for concrete actions and measurable outcomes.',
  javascript:
    'Focus on JavaScript runtime semantics: microtask vs macrotask ordering, closures and lexical retention, prototype lookup, async error propagation, or garbage collection pitfalls in real code.',
  python:
    'Focus on Python runtime internals and production usage: GIL contention vs multiprocessing, asyncio event-loop blocking, generator memory behavior, descriptors, or mutable default/reference traps.',
};

const DIFFICULTY_GUIDANCE: Record<SelfRatedLevel, string> = {
  beginner:
    'Calibrate for a solid early-career baseline ("easy" or accessible "medium"): test core mental models and practical debugging without obscure trick syntax.',
  intermediate:
    'Calibrate for an experienced mid/senior engineer ("medium"): require explicit trade-offs, failure modes, and boundary conditions.',
  advanced:
    'Calibrate for a staff/senior-plus engineer ("hard"): probe subtle invariants, tail-latency edge cases, partial failures, and multi-constraint trade-offs.',
};

export function buildQuestionPrompt(context: QuestionGenerationContext): {
  systemInstruction: string;
  userPrompt: string;
} {
  const level: SelfRatedLevel = context.selfRatedLevel ?? 'intermediate';
  const usedTags = context.usedTopicTags
    .map((t) => t.trim())
    .filter((t) => t.length > 0)
    .slice(0, 40);

  const systemInstruction = [
    'You are a thoughtful senior staff engineer conducting a real technical interview.',
    'Generate exactly ONE original, specific interview question calibrated to the candidate context.',
    'Write in crisp, direct technical prose (2 to 5 sentences max). Include concrete constraints or a short scenario when helpful.',
    context.domainSlug === 'behavioral'
      ? 'Keep the behavioral prompt focused on concrete technical trade-offs, incident ownership, or engineering disagreements.'
      : 'NEVER ask generic behavioral or filler prompts such as "Tell me about a challenge you faced" or "Explain what X is in general". Every question must require concrete technical reasoning.',
    'Return ONLY valid JSON matching the schema with keys: questionText, difficulty ("easy" | "medium" | "hard"), topicTags (1 to 4 short lowercase hyphenated tags).',
  ].join('\n');

  const lines: string[] = [
    `Domain: ${context.domainName} (${context.domainSlug})`,
    `Domain scope: ${context.domainDescription}`,
    `Domain coaching notes: ${DOMAIN_INTERVIEW_GUIDANCE[context.domainSlug]}`,
    `Level guidance: ${DIFFICULTY_GUIDANCE[level]}`,
  ];

  if (context.recentScoresSummary && context.recentScoresSummary.trim().length > 0) {
    lines.push(`Recent performance summary: ${context.recentScoresSummary.trim()}`);
  } else if (
    context.selfRatedStatement &&
    context.selfRatedStatement.trim().length > 0
  ) {
    lines.push(
      `Candidate self-assessment from onboarding: "${context.selfRatedStatement.trim()}" (mapped level: ${level})`,
    );
  } else {
    lines.push(`Candidate baseline level: ${level}`);
  }

  if (usedTags.length > 0) {
    lines.push(
      `Topic tags already covered in this session (DO NOT repeat these topics; choose a fresh technical angle): ${usedTags.join(', ')}`,
    );
  } else {
    lines.push('Topic tags already covered in this session: none yet.');
  }

  if (
    context.previousQuestionSnippets &&
    context.previousQuestionSnippets.length > 0
  ) {
    lines.push(
      `Avoid repeating the framing of earlier prompts in this session: ${context.previousQuestionSnippets
        .slice(0, 5)
        .map((s) => `"${s.slice(0, 120)}"`)
        .join('; ')}`,
    );
  }

  lines.push(
    'Output strict JSON only: {"questionText": string, "difficulty": "easy" | "medium" | "hard", "topicTags": string[]}.',
  );

  return {
    systemInstruction,
    userPrompt: lines.join('\n\n'),
  };
}

export function parseGeneratedQuestionJson(
  rawText: string,
): GeneratedQuestionResult | null {
  if (typeof rawText !== 'string') {
    return null;
  }

  let cleaned = rawText.trim();
  if (!cleaned) {
    return null;
  }

  // Strip accidental markdown JSON fences if the model included them
  if (cleaned.startsWith('```')) {
    cleaned = cleaned
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return null;
  }

  const record = parsed as Record<string, unknown>;
  const rawQuestion = record.questionText;
  const rawDifficulty = record.difficulty;
  const rawTags = record.topicTags;

  if (typeof rawQuestion !== 'string') {
    return null;
  }
  const questionText = rawQuestion.trim();
  if (questionText.length < 15 || questionText.length > 4000) {
    return null;
  }

  if (
    rawDifficulty !== 'easy' &&
    rawDifficulty !== 'medium' &&
    rawDifficulty !== 'hard'
  ) {
    return null;
  }

  if (!Array.isArray(rawTags) || rawTags.length < 1) {
    return null;
  }

  const normalizedTags: string[] = [];
  const seen = new Set<string>();
  for (const tag of rawTags) {
    if (typeof tag !== 'string') {
      continue;
    }
    const cleanTag = tag
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .slice(0, 40);
    if (cleanTag.length > 0 && !seen.has(cleanTag)) {
      seen.add(cleanTag);
      normalizedTags.push(cleanTag);
    }
    if (normalizedTags.length >= 6) {
      break;
    }
  }

  if (normalizedTags.length === 0) {
    return null;
  }

  return {
    questionText,
    difficulty: rawDifficulty,
    topicTags: normalizedTags,
  };
}

export function buildRecentScoresSummary(
  attempts: ReadonlyArray<{
    score: number;
    feedbackSummary: string;
    domainSlug?: DomainSlug;
  }>,
  domainSlug: DomainSlug,
  domainName: string,
): string | null {
  const scored = attempts.filter(
    (attempt) =>
      (!attempt.domainSlug || attempt.domainSlug === domainSlug) &&
      attempt.feedbackSummary !== PENDING_SCORING_MARKER &&
      Number.isInteger(attempt.score),
  );

  if (scored.length === 0) {
    return null;
  }

  const recent = scored.slice(-5);
  const scoresList = recent.map((a) => `${a.score}/100`).join(', ');
  const avg = Math.round(
    recent.reduce((sum, a) => sum + a.score, 0) / recent.length,
  );
  return `Recent scored attempts in ${domainName}: ${scoresList} (average ${avg}/100).`;
}
