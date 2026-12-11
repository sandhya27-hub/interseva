import {useState} from 'react';
import {DomainCardGrid} from '../components/landing/DomainCardGrid';
import {Button} from '../components/ui';
import {useAuth} from '../contexts/AuthContext';
import {getDomainById, questionDomains} from '../data/landingData';
import type {DomainSlug} from '../lib/firestoreValidation';
import type {AppRoute} from '../lib/routes';

export interface OnboardingDomainPageProps {
  selectedDomainSlug: DomainSlug | null;
  onSelectDomain: (slug: DomainSlug) => void;
  onNavigate: (route: AppRoute) => void;
}

export function OnboardingDomainPage({
  selectedDomainSlug,
  onSelectDomain,
  onNavigate,
}: OnboardingDomainPageProps) {
  const {user, authReady} = useAuth();
  const [errorText, setErrorText] = useState<string | null>(null);

  const selectedDomain = selectedDomainSlug
    ? getDomainById(selectedDomainSlug)
    : null;

  function handleContinue() {
    if (!selectedDomainSlug) {
      setErrorText('Select one domain before continuing.');
      return;
    }
    setErrorText(null);
    onNavigate('/onboarding/level');
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-2">
        <div className="flex flex-col gap-1 max-w-prose">
          <p className="font-mono text-code-sm text-ink-muted">
            Step 1 of 2 · Domain selection
          </p>
          <h1 className="text-h1 text-ink">
            Choose one domain to start practicing
          </h1>
          <p className="text-body text-ink-muted">
            Pick the area you want to test first. You can add other domains once
            your baseline is set.
          </p>
        </div>

        {authReady && !user ? (
          <a
            href="/login"
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
              }
              event.preventDefault();
              onNavigate('/login');
            }}
            className="text-body-sm text-ink-muted hover:text-ink active:text-ink/70 underline underline-offset-4 rounded-sm px-1 py-1 self-start md:self-auto whitespace-nowrap transition-colors duration-fast ease-settle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Already have an account? Sign in
          </a>
        ) : null}
      </div>

      <DomainCardGrid
        domains={questionDomains}
        selectedDomainId={selectedDomainSlug}
        onSelectDomain={(id) => {
          setErrorText(null);
          onSelectDomain(id as DomainSlug);
        }}
        trailingCell={
          <div className="sm:col-span-1 lg:col-span-2 p-3 bg-surface flex flex-col justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-mono text-code-sm text-accent">
                {selectedDomain
                  ? `Selected · ${selectedDomain.codeKey}`
                  : 'No domain selected'}
              </span>
              <p className="text-body font-medium text-ink">
                {selectedDomain
                  ? selectedDomain.name
                  : 'Select one domain card to continue to self-assessment.'}
              </p>
              {selectedDomain ? (
                <p className="text-body-sm text-ink-muted">
                  {selectedDomain.rubricFocus}
                </p>
              ) : null}
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t border-border">
              {errorText ? (
                <p
                  role="alert"
                  className="p-2 rounded-sm border border-ink/30 bg-canvas text-body-sm text-ink break-words"
                >
                  {errorText}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-caption text-ink-muted">
                  Next: pick the statement that matches your current level.
                </span>
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleContinue}
                >
                  Continue
                </Button>
              </div>
            </div>
          </div>
        }
      />
    </div>
  );
}
