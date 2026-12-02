import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';
import {
  buildQuestionPrompt,
  parseGeneratedQuestionJson,
  type GeneratedQuestionResult,
  type QuestionGenerationContext,
} from './questionPrompt.ts';
import {
  buildScoringPrompt,
  parseScoredAttemptJson,
  type AnswerScoringContext,
  type ScoredAttemptResult,
} from './scoringPrompt.ts';

/**
 * Single server-side module for AI model configuration and Gemini calls.
 * Switch models later by updating AI_MODEL_NAME here.
 */
export const AI_MODEL_NAME = 'gemini-4-hydrogen';

export class QuestionGenerationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.name = 'QuestionGenerationError';
    this.statusCode = statusCode;
  }
}

let cachedClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new QuestionGenerationError(
      'The AI service is missing its server API key. Set GEMINI_API_KEY in the server environment, then reload.',
      503,
    );
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedClient;
}

const QUESTION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    questionText: {
      type: Type.STRING,
      description: 'The complete technical interview question prompt.',
    },
    difficulty: {
      type: Type.STRING,
      description: 'One of: easy, medium, or hard.',
    },
    topicTags: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
      },
      description: '1 to 4 concise lowercase topic tags.',
    },
  },
  required: ['questionText', 'difficulty', 'topicTags'],
};

const SCORING_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    score: {
      type: Type.INTEGER,
      description: 'Whole number score from 0 to 100.',
    },
    strengths: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
      },
      description: '1 to 4 specific strengths demonstrated in the answer.',
    },
    gaps: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
      },
      description: '1 to 4 specific missing points or inaccuracies.',
    },
    improvedAnswer: {
      type: Type.STRING,
      description:
        'A realistic, well-articulated answer one level above the candidate current response.',
    },
    followUpQuestion: {
      type: Type.STRING,
      description:
        'A natural next interviewer question tailored to what the candidate wrote.',
    },
  },
  required: [
    'score',
    'strengths',
    'gaps',
    'improvedAnswer',
    'followUpQuestion',
  ],
};

async function requestJsonOnce(
  ai: GoogleGenAI,
  systemInstruction: string,
  userPrompt: string,
  responseSchema: Record<string, unknown>,
): Promise<string> {
  const response = await ai.models.generateContent({
    model: AI_MODEL_NAME,
    contents: userPrompt,
    config: {
      systemInstruction,
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.LOW,
      },
      responseMimeType: 'application/json',
      responseSchema,
    },
  });

  return response.text ?? '';
}

function extractUpstreamStatus(error: unknown): number {
  if (typeof error === 'object' && error !== null) {
    if (
      'status' in error &&
      typeof (error as {status: unknown}).status === 'number'
    ) {
      return (error as {status: number}).status;
    }
    if (
      'code' in error &&
      typeof (error as {code: unknown}).code === 'number'
    ) {
      return (error as {code: number}).code;
    }
  }
  return 502;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function requestWithTransientRetry(
  ai: GoogleGenAI,
  systemInstruction: string,
  userPrompt: string,
  responseSchema: Record<string, unknown>,
): Promise<string> {
  const maxUpstreamRetries = 3;
  for (let attempt = 1; attempt <= maxUpstreamRetries; attempt++) {
    try {
      return await requestJsonOnce(
        ai,
        systemInstruction,
        userPrompt,
        responseSchema,
      );
    } catch (error) {
      const status = extractUpstreamStatus(error);
      const isServerTransient =
        status === 500 || status === 502 || status === 503;
      if (isServerTransient && attempt < maxUpstreamRetries) {
        await sleep(600 * attempt);
        continue;
      }
      throw error;
    }
  }
  return '';
}

function mapUpstreamError(error: unknown, actionLabel: string): QuestionGenerationError {
  const rawStatus = extractUpstreamStatus(error);
  const errMsg = error instanceof Error ? error.message : String(error);
  console.error(`Gemini ${actionLabel} error:`, {
    status: rawStatus,
    message: errMsg,
  });

  if (rawStatus === 429) {
    return new QuestionGenerationError(
      'The AI request limit was reached for now. Wait about 15 seconds, then submit or request the question again.',
      429,
    );
  }
  if (rawStatus === 503) {
    return new QuestionGenerationError(
      'The AI model is temporarily overloaded. Wait a few seconds and retry—your current draft stays in place.',
      503,
    );
  }
  if (rawStatus === 404) {
    return new QuestionGenerationError(
      `Configured AI model (${AI_MODEL_NAME}) was not found by the Gemini API. Update AI_MODEL_NAME in src/lib/ai-client.ts.`,
      502,
    );
  }
  if (rawStatus === 400 || rawStatus === 403) {
    return new QuestionGenerationError(
      'The server API key was rejected by the Gemini API. Verify GEMINI_API_KEY and reload.',
      502,
    );
  }
  return new QuestionGenerationError(
    `Could not complete ${actionLabel} due to an upstream connection error. Retry now or switch domains.`,
    502,
  );
}

export async function generateInterviewQuestion(
  context: QuestionGenerationContext,
): Promise<GeneratedQuestionResult> {
  const ai = getAiClient();
  const {systemInstruction, userPrompt} = buildQuestionPrompt(context);

  const maxJsonAttempts = 2;
  let lastRawText = '';

  for (let attempt = 1; attempt <= maxJsonAttempts; attempt++) {
    const promptForAttempt =
      attempt === 1
        ? userPrompt
        : `${userPrompt}\n\nIMPORTANT RETRY NOTE: Your previous output was not valid JSON matching the required keys. Return ONLY raw JSON with "questionText" (string), "difficulty" ("easy" | "medium" | "hard"), and "topicTags" (non-empty array of strings).`;

    try {
      lastRawText = await requestWithTransientRetry(
        ai,
        systemInstruction,
        promptForAttempt,
        QUESTION_RESPONSE_SCHEMA,
      );
    } catch (error) {
      throw mapUpstreamError(error, 'question generation');
    }

    const parsed = parseGeneratedQuestionJson(lastRawText);
    if (parsed) {
      return parsed;
    }
  }

  throw new QuestionGenerationError(
    'The generated question returned an unexpected structure after retrying. Request another question to continue.',
    502,
  );
}

export async function evaluateInterviewAnswer(
  context: AnswerScoringContext,
): Promise<ScoredAttemptResult> {
  const ai = getAiClient();
  const {systemInstruction, userPrompt} = buildScoringPrompt(context);

  const maxJsonAttempts = 2;
  let lastRawText = '';

  for (let attempt = 1; attempt <= maxJsonAttempts; attempt++) {
    const promptForAttempt =
      attempt === 1
        ? userPrompt
        : `${userPrompt}\n\nIMPORTANT RETRY NOTE: Your previous output was not valid JSON matching the required keys. Return ONLY raw JSON with "score" (integer 0-100), "strengths" (string[]), "gaps" (string[]), "improvedAnswer" (string), and "followUpQuestion" (string).`;

    try {
      lastRawText = await requestWithTransientRetry(
        ai,
        systemInstruction,
        promptForAttempt,
        SCORING_RESPONSE_SCHEMA,
      );
    } catch (error) {
      throw mapUpstreamError(error, 'answer scoring');
    }

    const parsed = parseScoredAttemptJson(lastRawText);
    if (parsed) {
      return parsed;
    }
  }

  throw new QuestionGenerationError(
    'The evaluation response returned an unexpected structure after retrying. Your answer is intact—submit again to re-score.',
    502,
  );
}
