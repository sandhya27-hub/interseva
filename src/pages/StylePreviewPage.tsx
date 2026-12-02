import {useState} from 'react';
import {Badge, Button, Card, Input} from '../components/ui';
import {colorCatalog, layout, spacing, typeScale} from '../styles/tokens';

const sampleCodeSnippet = `type RateLimiter interface {
  Allow(ctx context.Context, tenantID string) (Decision, error)
}

type Decision struct {
  Permitted  bool
  Remaining  int
  RetryAfter time.Duration
}`;

const typePreviewSamples: Record<keyof typeof typeScale, string> = {
  display: 'Distributed systems design review',
  h1: 'Session rubric and attempt analysis',
  h2: 'Consensus and fault tolerance',
  h3: 'Design a multi-region token bucket rate limiter',
  body: 'Explain how your design handles clock skew across availability zones while keeping p99 coordination overhead under 4 milliseconds.',
  'body-sm': 'Every score breakdown pairs a numeric calibration with concrete architectural feedback.',
  caption: 'Domain · Distributed systems · Senior level',
  code: 'func (tb *TokenBucket) Refill(now time.Time) int',
  'code-sm': 'tokens.color.accent · #1E5B47 · tabular-nums',
};

const typeUtilityClass: Record<keyof typeof typeScale, string> = {
  display: 'font-display text-display text-ink',
  h1: 'font-display text-h1 text-ink',
  h2: 'font-display text-h2 text-ink',
  h3: 'font-display text-h3 text-ink',
  body: 'font-sans text-body text-ink',
  'body-sm': 'font-sans text-body-sm text-ink',
  caption: 'font-sans text-caption text-ink-muted',
  code: 'font-mono text-code text-ink',
  'code-sm': 'font-mono text-code-sm text-ink-muted',
};

const spacingRows = Object.entries(spacing)
  .filter(([key]) => key !== '0' && key !== 'px')
  .sort((a, b) => Number.parseInt(a[1], 10) - Number.parseInt(b[1], 10));

export function StylePreviewPage() {
  const [selectedDomain, setSelectedDomain] = useState<'distributed' | 'databases'>('distributed');
  const [lastButtonAction, setLastButtonAction] = useState<string>('No action triggered yet');
  const [sessionTitle, setSessionTitle] = useState<string>('Consistent hashing ring');
  const [identifierInput, setIdentifierInput] = useState<string>('raft_log_compaction_v2');

  return (
    <div className="flex flex-col gap-8">
      <section className="border-b border-border pb-4">
        <div className="flex flex-col gap-2 max-w-prose">
          <p className="text-caption font-mono text-ink-muted">
            Interseva · Visual foundation
          </p>
          <h1 className="text-display text-ink">Style preview</h1>
          <p className="text-body text-ink-muted">
            Reference sheet for the Interseva color tokens, type scale, 8px spacing
            system, and hand-built interface components.
          </p>
        </div>
      </section>

      <section aria-labelledby="palette-heading" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="palette-heading" className="text-h2 text-ink">
            01. Color palette
          </h2>
          <p className="text-body-sm text-ink-muted max-w-prose">
            Six named tokens built around warm stone paper, carbon ink, and a single
            pine-slate accent used sparingly for scores and keyboard focus.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {colorCatalog.map((token) => (
            <div
              key={token.name}
              className="flex flex-col border border-border rounded-md overflow-hidden bg-canvas"
            >
              <div
                className="h-8 border-b border-border"
                style={{backgroundColor: token.hex}}
                aria-hidden="true"
              />
              <div className="p-2 flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-h3 font-display text-ink">{token.label}</span>
                  <code className="text-code-sm font-mono text-ink-muted tabular-nums">
                    {token.hex}
                  </code>
                </div>
                <code className="text-code-sm font-mono text-accent">
                  {token.cssVar}
                </code>
                <p className="text-body-sm text-ink-muted">{token.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="typography-heading" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="typography-heading" className="text-h2 text-ink">
            02. Typography and type scale
          </h2>
          <p className="text-body-sm text-ink-muted max-w-prose">
            Bricolage Grotesque handles structural headings, Public Sans handles prose
            and controls, and JetBrains Mono handles technical prompts and code.
          </p>
        </div>

        <div className="border border-border rounded-md divide-y divide-border bg-canvas">
          {(Object.entries(typeScale) as Array<[keyof typeof typeScale, (typeof typeScale)[keyof typeof typeScale]]>).map(
            ([key, spec]) => (
              <div
                key={key}
                className="p-3 grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-baseline"
              >
                <div className="md:col-span-4 flex flex-col gap-1">
                  <span className="text-body-sm font-medium text-ink">
                    {spec.label}
                  </span>
                  <span className="text-code-sm font-mono text-ink-muted tabular-nums">
                    {spec.size} · lh {spec.lineHeight} · ls {spec.letterSpacing} · wt{' '}
                    {spec.fontWeight}
                  </span>
                  <span className="text-caption text-ink-muted">{spec.usage}</span>
                </div>
                <div className="md:col-span-8 min-w-0">
                  <p className={typeUtilityClass[key]}>{typePreviewSamples[key]}</p>
                </div>
              </div>
            ),
          )}
        </div>

        <Card tone="surface" className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-caption text-ink-muted">
              Monospace prompt and code block specimen
            </span>
            <span className="text-code-sm font-mono text-accent tabular-nums">
              JetBrains Mono · 14px / 1.5
            </span>
          </div>
          <pre className="p-2 rounded-sm bg-canvas border border-border overflow-x-auto text-code font-mono text-ink">
            <code>{sampleCodeSnippet}</code>
          </pre>
        </Card>
      </section>

      <section aria-labelledby="spacing-heading" className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="spacing-heading" className="text-h2 text-ink">
            03. Spacing scale and content width
          </h2>
          <p className="text-body-sm text-ink-muted max-w-prose">
            Every margin, padding, and gap derives from an 8px grid (with a single 4px
            half-step for tight hairline badges). Maximum content column width is{' '}
            <code className="font-mono text-code-sm text-ink">
              {layout.maxContentWidth}
            </code>
            .
          </p>
        </div>

        <div className="border border-border rounded-md bg-canvas divide-y divide-border">
          {spacingRows.map(([tokenKey, pixelValue]) => (
            <div
              key={tokenKey}
              className="px-3 py-2 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <code className="text-code-sm font-mono text-ink w-8 shrink-0 tabular-nums">
                  space-{tokenKey}
                </code>
                <span className="text-code-sm font-mono text-ink-muted w-8 shrink-0 tabular-nums">
                  {pixelValue}
                </span>
                <div
                  className="h-2 bg-accent rounded-sm shrink-0"
                  style={{width: pixelValue}}
                  aria-hidden="true"
                />
              </div>
              <span className="hidden sm:inline text-caption text-ink-muted whitespace-nowrap">
                {tokenKey === '0.5' ? 'Half-step hairline gap' : '8px grid multiple'}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="components-heading" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="components-heading" className="text-h2 text-ink">
            04. Base components
          </h2>
          <p className="text-body-sm text-ink-muted max-w-prose">
            Hand-built controls with explicit hover, pressed, disabled, and keyboard
            focus-visible states. Tab through this section to verify focus visibility.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <Card tone="canvas" className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="text-h3 text-ink">Button</h3>
              <p className="text-body-sm text-ink-muted">
                Primary, secondary, and ghost variants in 40px and 48px heights.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setLastButtonAction('Primary action selected')}
              >
                Start session
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setLastButtonAction('Secondary action selected')}
              >
                Review attempt
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLastButtonAction('Ghost action selected')}
              >
                Reset prompt
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
              <Button
                variant="primary"
                size="md"
                onClick={() => setLastButtonAction('Medium primary button selected')}
              >
                Submit attempt
              </Button>
              <Button variant="secondary" size="md" disabled>
                Disabled state
              </Button>
            </div>

            <p className="text-caption font-mono text-accent tabular-nums">
              State: {lastButtonAction}
            </p>
          </Card>

          <Card tone="canvas" className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="text-h3 text-ink">Badge</h3>
              <p className="text-body-sm text-ink-muted">
                Sharp architectural tags for domain, difficulty, and calibrated scores.
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-1">
                <span className="text-caption text-ink-muted">Domain</span>
                <div className="flex flex-wrap gap-1">
                  <Badge variant="domain">Distributed systems</Badge>
                  <Badge variant="domain">Database internals</Badge>
                  <Badge variant="domain">Concurrency</Badge>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-caption text-ink-muted">Difficulty</span>
                <div className="flex flex-wrap gap-1">
                  <Badge variant="difficulty">Standard</Badge>
                  <Badge variant="difficulty">Senior</Badge>
                  <Badge variant="difficulty">Staff</Badge>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-caption text-ink-muted">Score</span>
                <div className="flex flex-wrap gap-1">
                  <Badge variant="score">Score 88 / 100</Badge>
                  <Badge variant="score">Feedback ready</Badge>
                </div>
              </div>
            </div>
          </Card>

          <Card tone="canvas" className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="text-h3 text-ink">Input</h3>
              <p className="text-body-sm text-ink-muted">
                Labeled fields supporting standard prose, monospace identifiers, errors,
                and disabled states.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <Input
                label="Session topic"
                value={sessionTitle}
                onChange={(event) => setSessionTitle(event.target.value)}
                helperText="Specify a technical area for the session prompt."
              />

              <Input
                label="Question identifier"
                monospace
                value={identifierInput}
                onChange={(event) => setIdentifierInput(event.target.value)}
                placeholder="raft_heartbeat_timeout"
              />

              <Input
                label="Target latency budget"
                defaultValue="invalid-budget"
                errorText="Enter a numeric threshold in milliseconds."
              />

              <Input
                label="Locked domain preset"
                value="Distributed systems"
                disabled
              />
            </div>
          </Card>

          <div className="flex flex-col gap-3">
            <Card tone="surface" className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="domain">Static card</Badge>
                <Badge variant="score">Score 91 / 100</Badge>
              </div>
              <h3 className="text-h3 text-ink">
                Write-ahead log recovery protocol
              </h3>
              <p className="text-body-sm text-ink-muted">
                Feedback: Your checkpointing sequence prevents torn writes, though the
                redo phase should bound dirty page replay with fuzzy checkpoints.
              </p>
            </Card>

            <Card
              tone="canvas"
              onClick={() =>
                setSelectedDomain((prev) =>
                  prev === 'distributed' ? 'databases' : 'distributed',
                )
              }
              aria-pressed={selectedDomain === 'databases'}
              className="flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge variant="difficulty">Interactive card</Badge>
                <span className="text-code-sm font-mono text-accent">
                  Active: {selectedDomain}
                </span>
              </div>
              <h3 className="text-h3 text-ink">
                Click or press Enter to toggle domain selection
              </h3>
              <p className="text-body-sm text-ink-muted">
                Interactive cards render as semantic button elements with clear hover,
                pressed, and keyboard focus states.
              </p>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}
