import type {DomainSlug, SelfRatedLevel} from '../lib/firestoreValidation';

export interface DomainAssessmentStatement {
  id: string;
  domainSlug: DomainSlug;
  statement: string;
  level: SelfRatedLevel;
}

export const DOMAIN_STATEMENTS: Record<
  DomainSlug,
  readonly DomainAssessmentStatement[]
> = {
  dsa: [
    {
      id: 'dsa-1',
      domainSlug: 'dsa',
      statement:
        'I can explain Big-O notation, but I freeze on follow-up optimization questions.',
      level: 'beginner',
    },
    {
      id: 'dsa-2',
      domainSlug: 'dsa',
      statement:
        'I can solve most medium problems in code, but I struggle to explain my approach out loud.',
      level: 'intermediate',
    },
    {
      id: 'dsa-3',
      domainSlug: 'dsa',
      statement:
        'I reach working solutions on common patterns, though I miss memory layout or edge-case bounds.',
      level: 'intermediate',
    },
    {
      id: 'dsa-4',
      domainSlug: 'dsa',
      statement:
        'I am comfortable explaining trade-offs, invariants, and edge cases unprompted.',
      level: 'advanced',
    },
  ],
  'system-design': [
    {
      id: 'sys-1',
      domainSlug: 'system-design',
      statement:
        'I know building blocks like caches and queues, but I am unsure how to combine them under real load.',
      level: 'beginner',
    },
    {
      id: 'sys-2',
      domainSlug: 'system-design',
      statement:
        'I can sketch a working architecture, though I gloss over capacity math and failure recovery.',
      level: 'intermediate',
    },
    {
      id: 'sys-3',
      domainSlug: 'system-design',
      statement:
        'I handle storage and API trade-offs well, but follow-up questions on replication or sharding trip me up.',
      level: 'intermediate',
    },
    {
      id: 'sys-4',
      domainSlug: 'system-design',
      statement:
        'I can drive a structured design, quantify bottlenecks early, and defend consistency trade-offs.',
      level: 'advanced',
    },
  ],
  frontend: [
    {
      id: 'fe-1',
      domainSlug: 'frontend',
      statement:
        'I build UI features daily, but I rarely reason about browser rendering or DOM scheduling.',
      level: 'beginner',
    },
    {
      id: 'fe-2',
      domainSlug: 'frontend',
      statement:
        'I structure components and state cleanly, though questions on re-renders or accessibility slow me down.',
      level: 'intermediate',
    },
    {
      id: 'fe-3',
      domainSlug: 'frontend',
      statement:
        'I fix async UI bugs and performance issues in practice, but struggle to explain browser mechanics clearly.',
      level: 'intermediate',
    },
    {
      id: 'fe-4',
      domainSlug: 'frontend',
      statement:
        'I can trace reconciliation, event loops, state boundaries, and accessibility constraints under follow-up probing.',
      level: 'advanced',
    },
  ],
  backend: [
    {
      id: 'be-1',
      domainSlug: 'backend',
      statement:
        'I write endpoints and SQL queries regularly, but I have not defended transaction isolation or retries out loud.',
      level: 'beginner',
    },
    {
      id: 'be-2',
      domainSlug: 'backend',
      statement:
        'I can design schemas and services, though questions on lock contention or idempotency catch me off guard.',
      level: 'intermediate',
    },
    {
      id: 'be-3',
      domainSlug: 'backend',
      statement:
        'I debug query plans and latency at work, but my verbal explanations lack structure in interviews.',
      level: 'intermediate',
    },
    {
      id: 'be-4',
      domainSlug: 'backend',
      statement:
        'I am comfortable reasoning through MVCC isolation, backpressure, durability, and tail-latency trade-offs.',
      level: 'advanced',
    },
  ],
  behavioral: [
    {
      id: 'beh-1',
      domainSlug: 'behavioral',
      statement:
        'I have real project stories, but I spend too long on background context before reaching what I did.',
      level: 'beginner',
    },
    {
      id: 'beh-2',
      domainSlug: 'behavioral',
      statement:
        'I walk through past wins cleanly, though I struggle when pressed on disagreements or mistakes.',
      level: 'intermediate',
    },
    {
      id: 'beh-3',
      domainSlug: 'behavioral',
      statement:
        'I recall technical incident details well, but I leave out scope trade-offs and what changed afterward.',
      level: 'intermediate',
    },
    {
      id: 'beh-4',
      domainSlug: 'behavioral',
      statement:
        'I can deliver concise, evidence-backed stories covering trade-offs, ownership, and measurable outcomes.',
      level: 'advanced',
    },
  ],
  javascript: [
    {
      id: 'js-1',
      domainSlug: 'javascript',
      statement:
        'I write modern JavaScript daily, but event loop ordering, closures, and binding rules still surprise me.',
      level: 'beginner',
    },
    {
      id: 'js-2',
      domainSlug: 'javascript',
      statement:
        'I avoid async bugs in production code, though explaining microtasks or memory retention clearly is harder.',
      level: 'intermediate',
    },
    {
      id: 'js-3',
      domainSlug: 'javascript',
      statement:
        'I understand promises and closures in isolation, but trickier execution-order edge cases trip me up.',
      level: 'intermediate',
    },
    {
      id: 'js-4',
      domainSlug: 'javascript',
      statement:
        'I can trace microtask queues, lexical retention, prototypes, and runtime edge cases without guessing.',
      level: 'advanced',
    },
  ],
  python: [
    {
      id: 'py-1',
      domainSlug: 'python',
      statement:
        'I build Python scripts and APIs regularly, but I rarely think about the GIL, generators, or the object model.',
      level: 'beginner',
    },
    {
      id: 'py-2',
      domainSlug: 'python',
      statement:
        'I use asyncio, decorators, and context managers in projects, though explaining how they work internally is shaky.',
      level: 'intermediate',
    },
    {
      id: 'py-3',
      domainSlug: 'python',
      statement:
        'I spot slow Python code in practice, but struggle to articulate memory layout and concurrency limits.',
      level: 'intermediate',
    },
    {
      id: 'py-4',
      domainSlug: 'python',
      statement:
        'I am comfortable explaining GIL contention, asyncio scheduling, descriptors, and iterator trade-offs clearly.',
      level: 'advanced',
    },
  ],
};

export function getStatementsForDomain(
  domainSlug: DomainSlug,
): readonly DomainAssessmentStatement[] {
  return DOMAIN_STATEMENTS[domainSlug];
}

export function getStatementById(
  domainSlug: DomainSlug,
  statementId: string | undefined,
): DomainAssessmentStatement | undefined {
  if (!statementId) {
    return undefined;
  }
  return DOMAIN_STATEMENTS[domainSlug].find((item) => item.id === statementId);
}
