import type {DomainSlug, SelfRatedLevel} from './firestoreValidation.ts';

export interface DomainScoringRubric {
  criteria: readonly string[];
  focusGuidance: string;
}

export const DOMAIN_SCORING_RUBRICS: Record<DomainSlug, DomainScoringRubric> = {
  dsa: {
    criteria: [
      'Algorithmic correctness and sound invariants',
      'Awareness of time and space complexity bounds',
      'Handling of edge cases and boundary inputs',
      'Clarity and structure of technical explanation',
    ],
    focusGuidance:
      'Reward candidates who state explicit complexity bounds, data-layout trade-offs, and boundary cases (empty inputs, duplicates, skew, overflow, or out-of-order data) rather than hand-waving.',
  },
  'system-design': {
    criteria: [
      'Trade-off reasoning between competing architectures',
      'Scalability, bottleneck, and capacity awareness',
      'Failure-mode, durability, and consistency handling',
      'Ability to justify decisions against concrete constraints',
    ],
    focusGuidance:
      'Reward concrete justification tied to workload numbers, read/write ratios, failure recovery, and why an alternative was rejected rather than listing buzzword components.',
  },
  frontend: {
    criteria: [
      'Accuracy of browser rendering, DOM, and state mechanics',
      'Async race-condition and lifecycle correctness',
      'Accessibility, keyboard navigation, and UI edge cases',
      'Clarity and practical maintainability of the approach',
    ],
    focusGuidance:
      'Look for precise reasoning about reconciliation, event-loop timing, stale closures, focus/ARIA behavior, and real browser constraints rather than framework slogans.',
  },
  backend: {
    criteria: [
      'Data consistency, transaction isolation, and lock safety',
      'Concurrency, retry idempotency, and backpressure awareness',
      'Failure recovery and resource exhaustion prevention',
      'Operational clarity and concrete reasoning',
    ],
    focusGuidance:
      'Look for exact handling of concurrent writes, partial failures, connection pools, idempotency keys, and tail-latency risks rather than surface-level CRUD descriptions.',
  },
  behavioral: {
    criteria: [
      'Clear personal ownership versus vague team attribution',
      'Specificity of technical constraints and trade-offs faced',
      'Candid reflection on disagreements, mistakes, or trade-offs',
      'Concrete actions and measurable engineering outcomes',
    ],
    focusGuidance:
      'Reward concise, candid ownership with verifiable engineering impact and follow-through; penalize vague storytelling or dodging accountability.',
  },
  javascript: {
    criteria: [
      'Accuracy on runtime execution semantics (event loop, closures, binding)',
      'Edge-case handling for async errors and type coercion',
      'Awareness of memory retention and reference pitfalls',
      'Clarity of step-by-step trace explanation',
    ],
    focusGuidance:
      'Check whether the candidate traces microtask/macrotask ordering, lexical scope, prototype lookup, or GC retention accurately instead of guessing.',
  },
  python: {
    criteria: [
      'Accuracy on Python runtime internals (GIL, asyncio, object model)',
      'Performance, memory, and concurrency trade-off awareness',
      'Edge-case handling for mutability, iterators, or exceptions',
      'Clarity and precision of explanation',
    ],
    focusGuidance:
      'Check whether the candidate distinguishes CPU-bound vs I/O-bound concurrency, generator laziness, descriptors, or reference semantics accurately.',
  },
};

export interface AnswerScoringContext {
  domainSlug: DomainSlug;
  domainName: string;
  questionText: string;
  userAnswer: string;
  topicTags?: readonly string[];
  selfRatedLevel?: SelfRatedLevel;
  selfRatedStatement?: string;
}

export interface ScoredAttemptResult {
  score: number;
  strengths: string[];
  gaps: string[];
  improvedAnswer: string;
  followUpQuestion: string;
}

export interface ScoreBand {
  label: string;
  guidance: string;
}

export function getScoreBand(score: number): ScoreBand {
  if (score >= 90) {
    return {
      label: 'Strong signal',
      guidance: 'Thorough reasoning with well-defended edge cases and trade-offs.',
    };
  }
  if (score >= 80) {
    return {
      label: 'Interview ready',
      guidance: 'Clear technical depth; tighten one or two finer edge cases.',
    };
  }
  if (score >= 60) {
    return {
      label: 'Solid baseline',
      guidance: 'Sound core direction with concrete gaps to address under probing.',
    };
  }
  if (score >= 40) {
    return {
      label: 'Early traction',
      guidance: 'Core idea is visible, but key trade-offs or constraints were skipped.',
    };
  }
  return {
    label: 'Needs foundation',
    guidance: 'Important mechanics or assumptions are missing or inaccurate.',
  };
}

export function buildScoringPrompt(context: AnswerScoringContext): {
  systemInstruction: string;
  userPrompt: string;
} {
  const rubric = DOMAIN_SCORING_RUBRICS[context.domainSlug];
  const level = context.selfRatedLevel ?? 'intermediate';
  const tagsLine =
    context.topicTags && context.topicTags.length > 0
      ? context.topicTags.join(', ')
      : 'general';

  const systemInstruction = [
    'You are an experienced senior staff engineer grading a candidate interview answer.',
    'Grade honestly and specifically. Avoid vague praise or inflated scores.',
    'Evaluate strictly against the domain rubric criteria provided.',
    'Write strengths and gaps as concise, concrete bullet strings referencing what the candidate actually wrote or omitted.',
    'For improvedAnswer: write a realistic, well-articulated response that is ONE level stronger than the candidate current attempt—preserving their core direction when reasonable and tightening the missing mechanics. Do NOT write an intimidating, exhaustive textbook essay or use patronizing language.',
    'For followUpQuestion: write the exact next question a sharp interviewer would naturally ask based on what the candidate actually said (probing an unstated assumption, edge case, or failure mode they left open).',
    'Return ONLY valid JSON with keys: score (integer 0-100), strengths (string[]), gaps (string[]), improvedAnswer (string), followUpQuestion (string).',
  ].join('\n');

  const lines: string[] = [
    `Domain: ${context.domainName} (${context.domainSlug})`,
    `Topic tags: ${tagsLine}`,
    `Candidate baseline level: ${level}`,
    `Domain scoring rubric:\n- ${rubric.criteria.join('\n- ')}`,
    `Calibration note: ${rubric.focusGuidance}`,
  ];

  if (
    context.selfRatedStatement &&
    context.selfRatedStatement.trim().length > 0
  ) {
    lines.push(
      `Candidate self-assessment context: "${context.selfRatedStatement.trim()}"`,
    );
  }

  lines.push(`Interview question:\n${context.questionText.trim()}`);
  lines.push(`Candidate answer:\n${context.userAnswer.trim()}`);
  lines.push(
    'Output strict JSON only: {"score": number, "strengths": string[], "gaps": string[], "improvedAnswer": string, "followUpQuestion": string}.',
  );

  return {
    systemInstruction,
    userPrompt: lines.join('\n\n'),
  };
}

function normalizeStringList(raw: unknown, maxItems = 5): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const items: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'string') {
      continue;
    }
    const clean = entry.trim().replace(/^[•*-]\s*/, '').slice(0, 500);
    if (clean.length >= 4) {
      items.push(clean);
    }
    if (items.length >= maxItems) {
      break;
    }
  }
  return items;
}

export function parseScoredAttemptJson(
  rawText: string,
): ScoredAttemptResult | null {
  if (typeof rawText !== 'string') {
    return null;
  }

  let cleaned = rawText.trim();
  if (!cleaned) {
    return null;
  }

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
  const rawScore = record.score;
  if (typeof rawScore !== 'number' || !Number.isFinite(rawScore)) {
    return null;
  }
  const score = Math.max(0, Math.min(100, Math.round(rawScore)));

  const strengths = normalizeStringList(record.strengths);
  const gaps = normalizeStringList(record.gaps);
  if (strengths.length === 0 || gaps.length === 0) {
    return null;
  }

  if (typeof record.improvedAnswer !== 'string') {
    return null;
  }
  const improvedAnswer = record.improvedAnswer.trim().slice(0, 3000);
  if (improvedAnswer.length < 20) {
    return null;
  }

  if (typeof record.followUpQuestion !== 'string') {
    return null;
  }
  const followUpQuestion = record.followUpQuestion.trim().slice(0, 3000);
  if (followUpQuestion.length < 15) {
    return null;
  }

  return {
    score,
    strengths,
    gaps,
    improvedAnswer,
    followUpQuestion,
  };
}

export function buildFeedbackSummary(result: ScoredAttemptResult): string {
  const band = getScoreBand(result.score);
  const topStrength = result.strengths[0] ?? '';
  const topGap = result.gaps[0] ?? '';
  const summary = `${band.label} (${result.score}/100). Strength: ${topStrength} Next focus: ${topGap}`;
  return summary.slice(0, 1000);
}
