import {useState, type FormEvent} from 'react';
import {Badge, Button, Card, Input} from '../components/ui';
import {useAuth} from '../contexts/AuthContext';
import {getDomainById} from '../data/landingData';
import {formatAuthError} from '../lib/authErrors';
import {getPracticeRoute, type AppRoute} from '../lib/routes';

export interface LoginPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function LoginPage({onNavigate}: LoginPageProps) {
  const {
    user,
    profile,
    domainProfiles,
    isGuest,
    authReady,
    syncError,
    signInWithEmail,
    continueAsGuest,
    signOutUser,
  } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorText(null);

    if (!email.trim()) {
      setErrorText('Enter your email address.');
      return;
    }
    if (!password) {
      setErrorText('Enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signInWithEmail(email, password);
      onNavigate(result.hasDomainProfiles ? '/practice' : '/onboarding/domain');
    } catch (error) {
      setErrorText(formatAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGuestSignIn() {
    setErrorText(null);
    setIsSubmitting(true);
    try {
      const result = await continueAsGuest();
      onNavigate(result.hasDomainProfiles ? '/practice' : '/onboarding/domain');
    } catch (error) {
      setErrorText(formatAuthError(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!authReady) {
    return (
      <div
        aria-busy="true"
        role="status"
        aria-label="Checking session"
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start"
      >
        <div className="lg:col-span-5 flex flex-col gap-2">
          <div className="h-4 w-40 rounded-sm bg-surface animate-pulse" />
          <div className="h-3 w-full max-w-sm rounded-sm bg-surface animate-pulse" />
          <div className="h-3 w-4/5 max-w-sm rounded-sm bg-surface animate-pulse" />
        </div>
        <Card tone="surface" className="lg:col-span-7 flex flex-col gap-3">
          <div className="h-5 w-full rounded-sm bg-canvas border border-border animate-pulse" />
          <div className="h-5 w-full rounded-sm bg-canvas border border-border animate-pulse" />
          <div className="h-5 w-full rounded-sm bg-canvas border border-border animate-pulse" />
        </Card>
      </div>
    );
  }

  if (user) {
    const configuredDomainNames = domainProfiles.map(
      (item) => getDomainById(item.domainSlug).name,
    );

    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
        <div className="lg:col-span-5 flex flex-col gap-2">
          <h1 className="text-h1 text-ink">Active session</h1>
          <p className="text-body text-ink-muted">
            {isGuest
              ? 'You are signed in as a guest. Your practice attempts stay linked to this browser session until you attach an email and password.'
              : 'You are signed in and your interview domains and attempt history are synced.'}
          </p>
        </div>

        <Card tone="surface" className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-h3 font-display text-ink">
              {profile?.displayName ?? (isGuest ? 'Guest' : user.email ?? 'Signed in')}
            </span>
            <Badge variant={isGuest ? 'difficulty' : 'score'}>
              {isGuest ? 'Guest session' : 'Registered account'}
            </Badge>
          </div>

          <div className="border-t border-border pt-2 flex flex-col gap-1 text-body-sm text-ink-muted">
            <p>
              Email:{' '}
              <span className="text-ink">
                {user.email ?? 'Not linked (guest session)'}
              </span>
            </p>
            <p>
              Account type:{' '}
              <span className="text-ink">
                {isGuest ? 'Guest session' : 'Email and password'}
              </span>
            </p>
            <p>
              Domains configured:{' '}
              <span className="text-ink">
                {configuredDomainNames.length > 0
                  ? configuredDomainNames.join(', ')
                  : 'None yet'}
              </span>
            </p>
          </div>

          {syncError ? (
            <p
              role="alert"
              className="p-2 rounded-sm border border-ink/30 bg-canvas text-body-sm text-ink"
            >
              {syncError}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                onNavigate(
                  domainProfiles.length > 0
                    ? getPracticeRoute(domainProfiles[0].domainSlug)
                    : '/onboarding/domain',
                )
              }
            >
              {domainProfiles.length > 0 ? 'Continue practicing' : 'Start practicing'}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onNavigate('/dashboard')}
            >
              View dashboard
            </Button>
            {isGuest ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onNavigate('/signup')}
              >
                Save progress with email
              </Button>
            ) : null}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void signOutUser()}
            >
              Sign out
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
      <div className="lg:col-span-5 flex flex-col gap-2">
        <h1 className="text-h1 text-ink">Sign in to Interseva</h1>
        <p className="text-body text-ink-muted">
          Use your email and password to pick up your previous attempts, or start
          as a guest to try a few questions before creating an account.
        </p>
        <p className="text-body-sm text-ink-muted">
          Guest sessions preserve all attempts if you create an account later from
          the same browser.
        </p>
      </div>

      <Card tone="surface" className="lg:col-span-7 flex flex-col gap-3">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="engineer@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={isSubmitting}
          />

          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={isSubmitting}
          />

          {errorText ? (
            <p
              role="alert"
              className="p-2 rounded-sm border border-ink/30 bg-canvas text-body-sm text-ink break-words"
            >
              {errorText}
            </p>
          ) : null}

          <div className="flex flex-col gap-2 pt-1">
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? 'Signing in' : 'Sign in'}
            </Button>

            <div className="flex items-center gap-2 py-1" aria-hidden="true">
              <div className="h-px flex-1 bg-border" />
              <span className="text-caption font-mono text-ink-muted">or</span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={isSubmitting}
              onClick={handleGuestSignIn}
              className="w-full"
            >
              Continue as guest
            </Button>
          </div>
        </form>

        <div className="border-t border-border pt-2 flex flex-wrap items-center justify-between gap-2 text-body-sm text-ink-muted">
          <span>New to Interseva?</span>
          <a
            href="/signup"
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
              }
              event.preventDefault();
              onNavigate('/signup');
            }}
            className="font-medium text-ink hover:text-ink/80 active:text-ink/60 underline underline-offset-4 rounded-sm px-1 py-1 transition-colors duration-fast ease-settle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Create an account
          </a>
        </div>
      </Card>
    </div>
  );
}
