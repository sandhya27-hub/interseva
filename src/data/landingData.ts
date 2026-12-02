export interface HeroExchange {
  id: 'hash-tables' | 'react-rendering';
  tabLabel: string;
  domain: string;
  difficulty: string;
  score: number;
  promptTitle: string;
  question: string;
  codeContext: string;
  attempt: string;
  feedback: {
    strengths: string;
    gaps: string;
    nextFocus: string;
  };
}

export interface WorkflowStep {
  number: '01' | '02' | '03' | '04';
  title: string;
  summary: string;
}

export interface DomainBank {
  id: string;
  codeKey: string;
  name: string;
  trackType: 'Core domain' | 'Language track';
  questionCount: number;
  topics: string;
  description: string;
  sampleQuestion: string;
  rubricFocus: string;
}

export interface SoloPracticeGap {
  title: string;
  detail: string;
}

export const heroExchanges: readonly HeroExchange[] = [
  {
    id: 'hash-tables',
    tabLabel: 'Hash table collisions',
    domain: 'Data Structures and Algorithms',
    difficulty: 'Senior',
    score: 82,
    promptTitle: 'Collision handling and load factor bounds',
    question:
      'How does open addressing handle hash collisions differently from separate chaining, and why do resizing thresholds differ between the two?',
    codeContext: `// Linear probing lookup loop (simplified)
int idx = hash(key) % capacity;
while (table[idx].state != EMPTY) {
  if (table[idx].state == OCCUPIED && table[idx].key == key) {
    return idx;
  }
  idx = (idx + 1) % capacity;
}`,
    attempt:
      'Separate chaining stores colliding keys in a linked list or bucket array, so load factors near 0.75 degrade linearly per bucket. Open addressing keeps every entry in the main array via probing. Once load factor passes roughly 0.7, clustering causes probe sequences to grow sharply, so it resizes earlier while gaining better cache locality.',
    feedback: {
      strengths:
        'Contrasts pointer-chasing buckets against contiguous array probing accurately, names primary clustering, and links array layout to CPU cache locality.',
      gaps:
        'Omitted deletion tombstones. Removing a key in open addressing cannot reset a slot to EMPTY without breaking probe chains for downstream keys.',
      nextFocus:
        'Trace a delete followed by a lookup on a linear-probed table and explain why accumulated tombstones force rehashing even when live entry count stays flat.',
    },
  },
  {
    id: 'react-rendering',
    tabLabel: 'React re-renders',
    domain: 'Frontend',
    difficulty: 'Senior',
    score: 86,
    promptTitle: 'Provider value references and subtree isolation',
    question:
      'A parent component renders a Context.Provider with an inline object value. Which children re-render when parent state changes, and how do you isolate expensive subtrees?',
    codeContext: `function WorkspaceShell({ children }: { children: ReactNode }) {
  const [filter, setFilter] = useState('all');
  return (
    <FilterContext.Provider value={{ filter, setFilter }}>
      <ExpensiveTree />
      {children}
    </FilterContext.Provider>
  );
}`,
    attempt:
      'Every child inside WorkspaceShell re-renders when filter updates unless wrapped in React.memo, and any consumer reading FilterContext re-renders because the inline value object gets a fresh reference on each render. I would memoize the provider value with useMemo and split volatile state into its own context.',
    feedback: {
      strengths:
        'Separates parent-to-child render propagation from context reference equality, and proposes memoizing the context value plus splitting fast-changing state.',
      gaps:
        'Missed children prop composition: elements passed in through children were already created by the caller above WorkspaceShell, so React bails out on them without React.memo.',
      nextFocus:
        'Distinguish when lifting state and passing children avoids memoization entirely versus when leaf context consumers still need selector splitting.',
    },
  },
] as const;

export const workflowSteps: readonly WorkflowStep[] = [
  {
    number: '01',
    title: 'Pick a domain',
    summary:
      'Select a question bank and target seniority level to start a focused 15 to 30 minute session.',
  },
  {
    number: '02',
    title: 'Answer questions',
    summary:
      'Write or speak through constraints, edge cases, and code structure without hints or auto-complete crutches.',
  },
  {
    number: '03',
    title: 'Get scored feedback',
    summary:
      'Receive a calibrated score alongside the exact assumptions you proved, the edge cases you skipped, and a follow-up drill.',
  },
  {
    number: '04',
    title: 'Track improvement',
    summary:
      'Compare attempts across sessions to see whether your explanations tighten under pressure over time.',
  },
] as const;

export const questionDomains: readonly DomainBank[] = [
  {
    id: 'dsa',
    codeKey: 'bank/dsa',
    name: 'Data Structures and Algorithms',
    trackType: 'Core domain',
    questionCount: 48,
    topics: 'trees · graphs · heaps · amortized bounds',
    description:
      'Complexity trade-offs, invariant proofs, cache behavior, and data structure selection under constraints.',
    sampleQuestion:
      'When would you choose an open-addressed hash table with Robin Hood probing over a balanced tree or separate chaining?',
    rubricFocus: 'Memory layout, worst-case bounds, and amortized resize cost.',
  },
  {
    id: 'system-design',
    codeKey: 'bank/system-design',
    name: 'System Design',
    trackType: 'Core domain',
    questionCount: 36,
    topics: 'sharding · replication · rate limits',
    description:
      'Distributed storage, failure modes, capacity math, and consistency trade-offs under partial outages.',
    sampleQuestion:
      'Design a multi-region token bucket rate limiter that enforces per-tenant quotas within 5 ms p99 overhead.',
    rubricFocus: 'State locality, clock skew tolerance, and fallback behavior during partition.',
  },
  {
    id: 'frontend',
    codeKey: 'bank/frontend',
    name: 'Frontend',
    trackType: 'Core domain',
    questionCount: 40,
    topics: 'reconciliation · dom · event loop · a11y',
    description:
      'Rendering pipelines, state synchronization, browser scheduling, and accessible interaction mechanics.',
    sampleQuestion:
      'How does the browser schedule microtasks, animation frames, and layout work during a heavy scroll handler?',
    rubricFocus: 'Frame budget awareness, compositor properties, and state batching.',
  },
  {
    id: 'backend',
    codeKey: 'bank/backend',
    name: 'Backend',
    trackType: 'Core domain',
    questionCount: 42,
    topics: 'isolation · locks · idempotency',
    description:
      'Database transactions, API durability, retry safety, connection exhaustion, and backpressure.',
    sampleQuestion:
      'Why does READ COMMITTED allow non-repeatable reads, and how do you make a multi-step ledger transfer idempotent?',
    rubricFocus: 'MVCC visibility rules, idempotency keys, and deadlock avoidance.',
  },
  {
    id: 'behavioral',
    codeKey: 'bank/behavioral',
    name: 'Behavioral',
    trackType: 'Core domain',
    questionCount: 30,
    topics: 'incidents · trade-offs · scope · alignment',
    description:
      'Structured accounts of production incidents, technical disagreements, and ambiguous engineering decisions.',
    sampleQuestion:
      'Tell me about a time you pushed back on a proposed architecture after implementation had already started.',
    rubricFocus: 'Concrete evidence, personal ownership, and measurable outcome without blame.',
  },
  {
    id: 'javascript',
    codeKey: 'track/js',
    name: 'JavaScript',
    trackType: 'Language track',
    questionCount: 34,
    topics: 'closures · prototypes · promises · gc',
    description:
      'Runtime execution semantics, async queue ordering, memory retention, and structural typing pitfalls.',
    sampleQuestion:
      'Explain how a stale closure inside a long-lived listener retains memory and how WeakRef or cleanup hooks change it.',
    rubricFocus: 'Lexical environment retention, microtask starvation, and lifecycle cleanup.',
  },
  {
    id: 'python',
    codeKey: 'track/py',
    name: 'Python',
    trackType: 'Language track',
    questionCount: 32,
    topics: 'gil · asyncio · descriptors · generators',
    description:
      'Interpreter concurrency limits, object model hooks, iterator protocols, and I/O-bound service tuning.',
    sampleQuestion:
      'Why does multiprocessing bypass the GIL for CPU-bound work while asyncio can still stall if a single handler blocks?',
    rubricFocus: 'Bytecode lock release, event loop blocking, and IPC serialization overhead.',
  },
] as const;

export const soloPracticeGaps: readonly SoloPracticeGap[] = [
  {
    title: 'Silent reading hides skipped steps',
    detail:
      'In your head, you jump past lock ordering or error handling because it feels obvious. Out loud, an interviewer hears a gap in your reasoning.',
  },
  {
    title: 'Pass-or-fail tests miss verbal clarity',
    detail:
      'Unit tests tell you whether code compiled, not whether you explained time complexity, failure modes, and alternatives clearly in ninety seconds.',
  },
  {
    title: 'No one asks the uncomfortable follow-up',
    detail:
      'When you practice alone, nobody interrupts at minute four to ask what happens if the primary node drops mid-write.',
  },
] as const;

export function getHeroExchangeById(id: HeroExchange['id']): HeroExchange {
  return heroExchanges.find((item) => item.id === id) ?? heroExchanges[0];
}

export function getDomainById(id: string): DomainBank {
  return questionDomains.find((item) => item.id === id) ?? questionDomains[0];
}
