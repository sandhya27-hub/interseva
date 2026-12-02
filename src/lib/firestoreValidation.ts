export const VALID_DOMAIN_SLUGS = [
  'dsa',
  'system-design',
  'frontend',
  'backend',
  'behavioral',
  'javascript',
  'python',
] as const;

export type DomainSlug = (typeof VALID_DOMAIN_SLUGS)[number];

export const VALID_SELF_RATED_LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export type SelfRatedLevel = (typeof VALID_SELF_RATED_LEVELS)[number];

export const VALID_ASSESSED_LEVELS = ['', 'beginner', 'intermediate', 'advanced'] as const;
export type AssessedLevel = (typeof VALID_ASSESSED_LEVELS)[number];

export const VALID_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type QuestionDifficulty = (typeof VALID_DIFFICULTIES)[number];

export const VALID_GENERATED_BY = ['ai', 'seed'] as const;
export type QuestionOrigin = (typeof VALID_GENERATED_BY)[number];

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const FIELD_LIMITS = {
  idMaxLength: 128,
  displayNameMin: 1,
  displayNameMax: 80,
  domainNameMax: 80,
  domainDescriptionMax: 400,
  selfRatedStatementMax: 500,
  questionTextMin: 10,
  questionTextMax: 4000,
  topicTagsMin: 1,
  topicTagsMax: 8,
  topicTagTextMax: 40,
  userAnswerMin: 1,
  userAnswerMax: 10000,
  scoreMin: 0,
  scoreMax: 100,
  feedbackSummaryMin: 1,
  feedbackSummaryMax: 1000,
  feedbackDetailFieldMax: 3000,
} as const;

export interface FeedbackDetailPayload {
  strengths: string;
  gaps: string;
  improvedAnswer: string;
  followUpQuestion: string;
}

export interface AttemptPayloadInput {
  userId: string;
  questionId: string;
  userAnswer: string;
  score: number;
  feedbackSummary: string;
  feedbackDetail: FeedbackDetailPayload;
}

export interface UserDomainProfilePayloadInput {
  userId: string;
  domainSlug: DomainSlug;
  selfRatedStatement: string;
  selfRatedLevel: SelfRatedLevel;
  assessedLevel: AssessedLevel;
}

export function isValidFirestoreId(id: string): boolean {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= FIELD_LIMITS.idMaxLength &&
    ID_PATTERN.test(id)
  );
}

export function isValidDomainSlug(slug: string): slug is DomainSlug {
  return (VALID_DOMAIN_SLUGS as readonly string[]).includes(slug);
}

export function validateProfilePayload(
  payload: Record<string, unknown>,
  uid: string,
  targetDocId: string,
): {valid: boolean; reason?: string} {
  if (!isValidFirestoreId(targetDocId) || targetDocId !== uid) {
    return {valid: false, reason: 'Profile document ID must match authenticated user ID.'};
  }
  const allowed = new Set(['displayName', 'createdAt']);
  for (const key of Object.keys(payload)) {
    if (!allowed.has(key)) {
      return {valid: false, reason: `Unexpected field "${key}" in profile payload.`};
    }
  }
  if (
    typeof payload.displayName !== 'string' ||
    payload.displayName.trim().length < FIELD_LIMITS.displayNameMin ||
    payload.displayName.length > FIELD_LIMITS.displayNameMax
  ) {
    return {valid: false, reason: 'Display name must be 1 to 80 characters.'};
  }
  return {valid: true};
}

export function validateUserDomainProfilePayload(
  payload: Record<string, unknown>,
  uid: string,
): {valid: boolean; reason?: string} {
  const required = [
    'userId',
    'domainSlug',
    'selfRatedStatement',
    'selfRatedLevel',
    'assessedLevel',
    'createdAt',
  ];
  const allowed = new Set(required);
  for (const key of required) {
    if (!(key in payload)) {
      return {valid: false, reason: `Missing required field "${key}".`};
    }
  }
  for (const key of Object.keys(payload)) {
    if (!allowed.has(key)) {
      return {valid: false, reason: `Unexpected field "${key}".`};
    }
  }
  if (typeof payload.userId !== 'string' || payload.userId !== uid || !isValidFirestoreId(payload.userId)) {
    return {valid: false, reason: 'userId must match the authenticated user.'};
  }
  if (typeof payload.domainSlug !== 'string' || !isValidDomainSlug(payload.domainSlug)) {
    return {valid: false, reason: 'Invalid domainSlug.'};
  }
  if (
    typeof payload.selfRatedStatement !== 'string' ||
    payload.selfRatedStatement.length > FIELD_LIMITS.selfRatedStatementMax
  ) {
    return {valid: false, reason: 'selfRatedStatement exceeds 500 characters.'};
  }
  if (
    typeof payload.selfRatedLevel !== 'string' ||
    !(VALID_SELF_RATED_LEVELS as readonly string[]).includes(payload.selfRatedLevel)
  ) {
    return {valid: false, reason: 'Invalid selfRatedLevel.'};
  }
  if (
    typeof payload.assessedLevel !== 'string' ||
    !(VALID_ASSESSED_LEVELS as readonly string[]).includes(payload.assessedLevel)
  ) {
    return {valid: false, reason: 'Invalid assessedLevel.'};
  }
  return {valid: true};
}

export function validateQuestionPayload(
  payload: Record<string, unknown>,
): {valid: boolean; reason?: string} {
  const required = [
    'domainSlug',
    'difficulty',
    'questionText',
    'topicTags',
    'generatedBy',
    'createdAt',
  ];
  const allowed = new Set(required);
  for (const key of required) {
    if (!(key in payload)) {
      return {valid: false, reason: `Missing required field "${key}".`};
    }
  }
  for (const key of Object.keys(payload)) {
    if (!allowed.has(key)) {
      return {valid: false, reason: `Unexpected field "${key}".`};
    }
  }
  if (typeof payload.domainSlug !== 'string' || !isValidDomainSlug(payload.domainSlug)) {
    return {valid: false, reason: 'Invalid domainSlug.'};
  }
  if (
    typeof payload.difficulty !== 'string' ||
    !(VALID_DIFFICULTIES as readonly string[]).includes(payload.difficulty)
  ) {
    return {valid: false, reason: 'Invalid difficulty.'};
  }
  if (
    typeof payload.questionText !== 'string' ||
    payload.questionText.length < FIELD_LIMITS.questionTextMin ||
    payload.questionText.length > FIELD_LIMITS.questionTextMax
  ) {
    return {valid: false, reason: 'questionText must be 10 to 4000 characters.'};
  }
  if (
    !Array.isArray(payload.topicTags) ||
    payload.topicTags.length < FIELD_LIMITS.topicTagsMin ||
    payload.topicTags.length > FIELD_LIMITS.topicTagsMax ||
    payload.topicTags.some(
      (tag) => typeof tag !== 'string' || tag.length === 0 || tag.length > FIELD_LIMITS.topicTagTextMax,
    )
  ) {
    return {valid: false, reason: 'topicTags must have 1 to 8 short non-empty strings.'};
  }
  if (
    typeof payload.generatedBy !== 'string' ||
    !(VALID_GENERATED_BY as readonly string[]).includes(payload.generatedBy)
  ) {
    return {valid: false, reason: 'Invalid generatedBy origin.'};
  }
  return {valid: true};
}

export function validateAttemptPayload(
  payload: Record<string, unknown>,
  uid: string,
): {valid: boolean; reason?: string} {
  const required = [
    'userId',
    'questionId',
    'userAnswer',
    'score',
    'feedbackSummary',
    'feedbackDetail',
    'createdAt',
  ];
  const allowed = new Set(required);
  for (const key of required) {
    if (!(key in payload)) {
      return {valid: false, reason: `Missing required field "${key}".`};
    }
  }
  for (const key of Object.keys(payload)) {
    if (!allowed.has(key)) {
      return {valid: false, reason: `Unexpected field "${key}".`};
    }
  }
  if (typeof payload.userId !== 'string' || payload.userId !== uid || !isValidFirestoreId(payload.userId)) {
    return {valid: false, reason: 'userId must match authenticated user.'};
  }
  if (typeof payload.questionId !== 'string' || !isValidFirestoreId(payload.questionId)) {
    return {valid: false, reason: 'Invalid questionId.'};
  }
  if (
    typeof payload.userAnswer !== 'string' ||
    payload.userAnswer.length < FIELD_LIMITS.userAnswerMin ||
    payload.userAnswer.length > FIELD_LIMITS.userAnswerMax
  ) {
    return {valid: false, reason: 'userAnswer must be 1 to 10000 characters.'};
  }
  if (
    typeof payload.score !== 'number' ||
    !Number.isInteger(payload.score) ||
    payload.score < FIELD_LIMITS.scoreMin ||
    payload.score > FIELD_LIMITS.scoreMax
  ) {
    return {valid: false, reason: 'score must be a whole number from 0 to 100.'};
  }
  if (
    typeof payload.feedbackSummary !== 'string' ||
    payload.feedbackSummary.length < FIELD_LIMITS.feedbackSummaryMin ||
    payload.feedbackSummary.length > FIELD_LIMITS.feedbackSummaryMax
  ) {
    return {valid: false, reason: 'feedbackSummary must be 1 to 1000 characters.'};
  }
  const detail = payload.feedbackDetail;
  if (!detail || typeof detail !== 'object' || Array.isArray(detail)) {
    return {valid: false, reason: 'feedbackDetail must be an object.'};
  }
  const detailKeys = ['strengths', 'gaps', 'improvedAnswer', 'followUpQuestion'];
  const detailAllowed = new Set(detailKeys);
  const detailRecord = detail as Record<string, unknown>;
  for (const key of detailKeys) {
    const value = detailRecord[key];
    if (
      typeof value !== 'string' ||
      value.length < 1 ||
      value.length > FIELD_LIMITS.feedbackDetailFieldMax
    ) {
      return {valid: false, reason: `feedbackDetail.${key} must be a non-empty string.`};
    }
  }
  for (const key of Object.keys(detailRecord)) {
    if (!detailAllowed.has(key)) {
      return {valid: false, reason: `Unexpected feedbackDetail field "${key}".`};
    }
  }
  return {valid: true};
}
