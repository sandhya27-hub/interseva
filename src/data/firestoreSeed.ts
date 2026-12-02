import type {DomainSlug, QuestionDifficulty, QuestionOrigin} from '../lib/firestoreValidation';

/**
 * Firestore Seed Catalog
 *
 * Collections documented here and in README.md ("Data model"):
 * - domains/{domainSlug}: { name, description, order }
 * - questions/{questionId}: { domainSlug, difficulty, questionText, topicTags, generatedBy, createdAt }
 */

export interface SeedDomainDoc {
  slug: DomainSlug;
  name: string;
  description: string;
  order: number;
}

export interface SeedQuestionDoc {
  id: string;
  domainSlug: DomainSlug;
  difficulty: QuestionDifficulty;
  questionText: string;
  topicTags: string[];
  generatedBy: QuestionOrigin;
}

export const INITIAL_DOMAINS: readonly SeedDomainDoc[] = [
  {
    slug: 'dsa',
    name: 'Data Structures and Algorithms',
    description:
      'Complexity trade-offs, invariant proofs, cache behavior, and data structure selection under constraints.',
    order: 1,
  },
  {
    slug: 'system-design',
    name: 'System Design',
    description:
      'Distributed storage, failure modes, capacity math, and consistency trade-offs under partial outages.',
    order: 2,
  },
  {
    slug: 'frontend',
    name: 'Frontend',
    description:
      'Rendering pipelines, state synchronization, browser scheduling, and accessible interaction mechanics.',
    order: 3,
  },
  {
    slug: 'backend',
    name: 'Backend',
    description:
      'Database transactions, API durability, retry safety, connection exhaustion, and backpressure.',
    order: 4,
  },
  {
    slug: 'behavioral',
    name: 'Behavioral',
    description:
      'Structured accounts of production incidents, technical disagreements, and ambiguous engineering decisions.',
    order: 5,
  },
  {
    slug: 'javascript',
    name: 'JavaScript',
    description:
      'Runtime execution semantics, async queue ordering, memory retention, and structural typing pitfalls.',
    order: 6,
  },
  {
    slug: 'python',
    name: 'Python',
    description:
      'Interpreter concurrency limits, object model hooks, iterator protocols, and I/O-bound service tuning.',
    order: 7,
  },
] as const;

export const INITIAL_QUESTIONS: readonly SeedQuestionDoc[] = [
  {
    id: 'seed-dsa-open-addressing',
    domainSlug: 'dsa',
    difficulty: 'medium',
    questionText:
      'How does open addressing handle hash collisions differently from separate chaining, and why do resizing thresholds differ between the two?',
    topicTags: ['hash-tables', 'open-addressing', 'cache-locality'],
    generatedBy: 'seed',
  },
  {
    id: 'seed-sys-rate-limiter',
    domainSlug: 'system-design',
    difficulty: 'hard',
    questionText:
      'Design a multi-region token bucket rate limiter that enforces per-tenant quotas while keeping p99 check latency under 5 milliseconds.',
    topicTags: ['rate-limiting', 'distributed-state', 'replication'],
    generatedBy: 'seed',
  },
  {
    id: 'seed-fe-context-renders',
    domainSlug: 'frontend',
    difficulty: 'medium',
    questionText:
      'A parent component renders a Context.Provider with an inline object value. Which children re-render on state updates, and how do you isolate expensive subtrees?',
    topicTags: ['react', 'reconciliation', 'context'],
    generatedBy: 'seed',
  },
  {
    id: 'seed-be-read-committed',
    domainSlug: 'backend',
    difficulty: 'medium',
    questionText:
      'Why does READ COMMITTED allow non-repeatable reads, and how do you guarantee idempotency across a multi-step ledger transfer?',
    topicTags: ['postgres', 'isolation-levels', 'idempotency'],
    generatedBy: 'seed',
  },
  {
    id: 'seed-beh-arch-pushback',
    domainSlug: 'behavioral',
    difficulty: 'medium',
    questionText:
      'Describe a time you pushed back on a proposed technical architecture after implementation had already started. What evidence did you bring and how did the team resolve it?',
    topicTags: ['technical-leadership', 'trade-offs', 'alignment'],
    generatedBy: 'seed',
  },
  {
    id: 'seed-js-stale-closure',
    domainSlug: 'javascript',
    difficulty: 'medium',
    questionText:
      'Explain how a stale closure inside a long-lived event listener retains memory and how cleanup hooks or WeakRef change reachability.',
    topicTags: ['closures', 'memory', 'event-listeners'],
    generatedBy: 'seed',
  },
  {
    id: 'seed-py-gil-asyncio',
    domainSlug: 'python',
    difficulty: 'medium',
    questionText:
      'Why does multiprocessing bypass the GIL for CPU-bound tasks while asyncio can still stall an entire service if a single coroutine blocks?',
    topicTags: ['gil', 'asyncio', 'concurrency'],
    generatedBy: 'seed',
  },
] as const;
