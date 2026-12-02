import {useState} from 'react';
import {Badge, Button} from '../components/ui';
import {useAuth} from '../contexts/AuthContext';
import {getDomainById} from '../data/landingData';
import {
  getStatementById,
  getStatementsForDomain,
} from '../data/onboardingStatements';
import {formatAuthError} from '../lib/authErrors';
import {upsertUserDomainProfile} from '../lib/firestoreService';
import type {DomainSlug} from '../lib/firestoreValidation';
import {getPracticeRoute, type AppRoute} from '../lib/routes';

export interface OnboardingLevelPageProps {
  selectedDomainSlug: DomainSlug | null;
  selectedStatementId: string | undefined;
  onSelectStatement: (domainSlug: DomainSlug, statementId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

export function OnboardingLevelPage({
  selectedDomainSlug,
  selectedStatementId,
  onSelectStatement,
  onNavigate,
}: OnboardingLevelPageProps) {
  const {user, authReady, continueAsGuest, refreshDomainProfiles} = useAuth();
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (!selectedDomainSlug) {
    return (
      <div className="max-w-prose flex flex-col gap-3">
        <p className="font-mono text-code-sm text-ink-muted">
          Step 2 of 2 · Self-assessment
        </p>
        <h1 className="text-h1 text-ink">Choose a domain first</h1>
        <p className="text-body text-ink-muted">
          Pick which domain you want to practice so we can show statements tailored
          to that track.
        </p>
        <div>
          <Button
            variant="primary"
            size="md"
            onClick={() => onNavigate('/onboarding/domain')}
          >
            Choose a domain
          </Button>
        </div>
      </div>
    );
  }

  const domain = getDomainById(selectedDomainSlug);
  const statements = getStatementsForDomain(selectedDomainSlug);
  const activeStatement = getStatementById(selectedDomainSlug, selectedStatementId);

  async function handleStartSession() {
    if (!selectedDomainSlug || !activeStatement) {
      setErrorText('Select the statement that best describes where you are today.');
      return;
    }

    if (!authReady) {
      return;
    }

    setErrorText(null);
    setIsSaving(true);
    try {
      let targetUserId = user?.uid ?? null;
      if (!targetUserId) {
        const guest = await continueAsGuest();
        targetUserId = guest.uid;
      }

      await upsertUserDomainProfile(targetUserId, {
        domainSlug: selectedDomainSlug,
        selfRatedStatement: activeStatement.statement,
        selfRatedLevel: activeStatement.level,
        assessedLevel: '',
      });
      await refreshDomainProfiles();
      onNavigate(getPracticeRoute(selectedDomainSlug));
    } catch (error) {
      const authMessage = formatAuthError(error);
      const isAuthError =
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        typeof (error as {code: unknown}).code === 'string' &&
        (error as {code: string}).code.startsWith('auth/');
      setErrorText(
        isAuthError
          ? authMessage
          : error instanceof Error
            ? error.message
            : 'Unable to save your domain selection. Try again.',
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 max-w-prose">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-code-sm text-ink-muted">
            Step 2 of 2 · Self-assessment
          </span>
          <Badge variant="domain">{domain.name}</Badge>
        </div>
        <h1 className="text-h1 text-ink">
          Where are you right now in {domain.name}
        </h1>
        <p className="text-body text-ink-muted">
          Pick the statement that sounds most like your current experience. We use
          this to choose your opening questions.
        </p>
      </div>

      <div
        role="radiogroup"
        aria-label={`Current comfort level in ${domain.name}`}
        className="border border-border rounded-md bg-canvas divide-y divide-border overflow-hidden"
      >
        {statements.map((item, index) => {
          const isSelected = item.id === activeStatement?.id;
          return (
            <button
              key={item.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => {
                setErrorText(null);
                onSelectStatement(selectedDomainSlug, item.id);
              }}
              className={[
                'w-full p-3 text-left flex items-start justify-between gap-3 cursor-pointer relative',
                'transition-colors duration-fast ease-settle',
                'focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
                isSelected
                  ? 'bg-surface active:bg-border/40'
                  : 'bg-canvas hover:bg-surface/60 active:bg-surface',
              ].join(' ')}
            >
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="font-mono text-code-sm text-ink-muted shrink-0 tabular-nums">
                  0{index + 1}
                </span>
                <span className="text-body text-ink">{item.statement}</span>
              </div>

              <span
                className={[
                  'font-mono text-code-sm whitespace-nowrap shrink-0',
                  isSelected ? 'text-accent font-medium' : 'text-ink-muted',
                ].join(' ')}
              >
                {isSelected ? 'Selected' : 'Select'}
              </span>
            </button>
          );
        })}
      </div>

      {errorText ? (
        <p
          role="alert"
          className="p-2 rounded-sm border border-ink/30 bg-canvas text-body-sm text-ink"
        >
          {errorText}
        </p>
      ) : null}

      {authReady && !user ? (
        <p className="text-caption text-ink-muted">
          Not signed in yet. Starting your session creates a guest session you can
          save with email later, or{' '}
          <a
            href="/login"
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
              }
              event.preventDefault();
              onNavigate('/login');
            }}
            className="text-ink hover:text-ink/80 active:text-ink/60 underline underline-offset-4 rounded-sm transition-colors duration-fast ease-settle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            sign in with email
          </a>
          .
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
        <Button
          variant="secondary"
          size="md"
          disabled={isSaving}
          onClick={() => onNavigate('/onboarding/domain')}
        >
          Back
        </Button>
        <Button
          variant="primary"
          size="md"
          disabled={isSaving || !authReady}
          onClick={() => void handleStartSession()}
        >
          {isSaving ? 'Starting session' : 'Start first session'}
        </Button>
      </div>
    </div>
  );
}
