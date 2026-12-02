import 'dotenv/config';
import express, {type Request, type Response} from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  evaluateInterviewAnswer,
  generateInterviewQuestion,
  QuestionGenerationError,
} from './src/lib/ai-client.ts';
import {INITIAL_DOMAINS} from './src/data/firestoreSeed.ts';
import {
  isValidDomainSlug,
  VALID_SELF_RATED_LEVELS,
  type SelfRatedLevel,
} from './src/lib/firestoreValidation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Lightweight per-IP rate limit to protect the server-side Gemini endpoint
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const rateBuckets = new Map<string, {count: number; resetAt: number}>();

function isRateLimited(ipKey: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 2000) {
    for (const [key, bucket] of rateBuckets.entries()) {
      if (now > bucket.resetAt) {
        rateBuckets.delete(key);
      }
    }
  }
  const entry = rateBuckets.get(ipKey);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(ipKey, {count: 1, resetAt: now + RATE_WINDOW_MS});
    return false;
  }
  entry.count += 1;
  return entry.count > RATE_MAX_REQUESTS;
}

function sanitizeStringArray(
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

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({limit: '32kb'}));

  app.post('/api/questions/generate', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Too many question requests. Wait a moment and try again.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({error: 'Invalid request body.'});
      return;
    }

    const rawDomainSlug = body.domainSlug;
    if (typeof rawDomainSlug !== 'string' || !isValidDomainSlug(rawDomainSlug)) {
      res.status(400).json({error: 'Select a valid interview domain.'});
      return;
    }

    const domainMeta = INITIAL_DOMAINS.find((d) => d.slug === rawDomainSlug);
    if (!domainMeta) {
      res.status(400).json({error: 'Unknown interview domain.'});
      return;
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

      res.json({
        domainSlug: domainMeta.slug,
        questionText: generated.questionText,
        difficulty: generated.difficulty,
        topicTags: generated.topicTags,
        generatedBy: 'ai',
      });
    } catch (error) {
      if (error instanceof QuestionGenerationError) {
        res.status(error.statusCode).json({error: error.message});
        return;
      }
      console.error('Unexpected error generating interview question:', error);
      res.status(500).json({
        error: 'Unable to generate a question right now. Please try again.',
      });
    }
  });

  app.post('/api/attempts/score', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Too many scoring requests. Wait a moment and try again.',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({error: 'Invalid request body.'});
      return;
    }

    const rawDomainSlug = body.domainSlug;
    if (typeof rawDomainSlug !== 'string' || !isValidDomainSlug(rawDomainSlug)) {
      res.status(400).json({error: 'Select a valid interview domain.'});
      return;
    }

    const domainMeta = INITIAL_DOMAINS.find((d) => d.slug === rawDomainSlug);
    if (!domainMeta) {
      res.status(400).json({error: 'Unknown interview domain.'});
      return;
    }

    const questionText =
      typeof body.questionText === 'string'
        ? body.questionText.trim().slice(0, 4000)
        : '';
    if (questionText.length < 10) {
      res.status(400).json({error: 'Question text is required for scoring.'});
      return;
    }

    const userAnswer =
      typeof body.userAnswer === 'string'
        ? body.userAnswer.trim().slice(0, 10000)
        : '';
    if (userAnswer.length < 1) {
      res.status(400).json({error: 'Write an answer before submitting.'});
      return;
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

      res.json(scored);
    } catch (error) {
      if (error instanceof QuestionGenerationError) {
        res.status(error.statusCode).json({error: error.message});
        return;
      }
      console.error('Unexpected error scoring answer:', error);
      res.status(500).json({
        error: 'Unable to score your answer right now. Please try again.',
      });
    }
  });

  if (!IS_PRODUCTION) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Interseva server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
