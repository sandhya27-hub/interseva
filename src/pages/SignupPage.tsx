import {useState, type FormEvent} from 'react';
import {Badge, Button, Card, Input} from '../components/ui';
import {useAuth} from '../contexts/AuthContext';
import {formatAuthError} from '../lib/authErrors';
import {getPracticeRoute, type AppRoute} from '../lib/routes';

export interface SignupPageProps {
  onNavigate: (route: AppRoute) => void;
}

export function SignupPage({onNavigate}: SignupPageProps) {
  const {
    user,
    domainProfiles,
    isGuest,
    authReady,
    signUpWithEmail,
    continueAsGuest,
    signOutUser,
  } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorText(null);

    if (!displayName.trim()) {
      setErrorText('Enter a display name.');
      return;
    }
    if (!email.trim()) {
      setErrorText('Enter an email address.');
      return;
    }
    if (password.length < 6) {
      setErrorText('Use a password with at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await signUpWithEmail(displayName, email, password);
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
          <div className="h-4 w-44 rounded-sm bg-surface animate-pulse" />
          <div className="h-3 w-full max-w-sm rounded-sm bg-surface animate-pulse" />
        </div>
        <Card tone="surface" className="lg:col-span-7 flex flex-col gap-3">
          <div className="h-5 w-full rounded-sm bg-canvas border border-border animate-pulse" />
          <div className="h-5 w-full rounded-sm bg-canvas border border-border animate-pulse" />
          <div className="h-5 w-full rounded-sm bg-canvas border border-border animate-pulse" />
        </Card>
      </div>
    );
  }

  if (user && !isGuest) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
        <div className="lg:col-span-5 flex flex-col gap-2">
          <h1 className="text-h1 text-ink">Account ready</h1>
          <p className="text-body text-ink-muted">
            You are already signed in with a permanent account.
          </p>
        </div>

        <Card tone="surface" className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-h3 font-display text-ink">
              {user.displayName || user.email}
            </span>
            <Badge variant="score">Registered account</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
        <h1 className="text-h1 text-ink">
          {isGuest ? 'Save your guest progress' : 'Create an Interseva account'}
        </h1>
        <p className="text-body text-ink-muted">
          {isGuest
            ? 'Linking an email and password converts your current guest session so all existing attempts and domain ratings stay attached to your account.'
            : 'Keep your domain baseline, attempt history, and score progression across sessions and devices.'}
        </p>
      </div>

      <Card tone="surface" className="lg:col-span-7 flex flex-col gap-3">
        {isGuest ? (
          <div className="p-2 rounded-sm border border-accent/30 bg-accent/10 flex flex-wrap items-center justify-between gap-2">
            <span className="text-body-sm text-ink">
              Guest session active. Existing attempts will be preserved.
            </span>
            <Badge variant="score">Keep guest data</Badge>
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
          <Input
            label="Display name"
            type="text"
            autoComplete="name"
            placeholder="Ada Lovelace"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            disabled={isSubmitting}
          />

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
            autoComplete="new-password"
            placeholder="At least 6 characters"
            helperText="Minimum 6 characters."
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
              {isSubmitting
                ? 'Saving account'
                : isGuest
                  ? 'Save guest account'
                  : 'Create account'}
            </Button>

            {!isGuest ? (
              <>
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
              </>
            ) : null}
          </div>
        </form>

        <div className="border-t border-border pt-2 flex flex-wrap items-center justify-between gap-2 text-body-sm text-ink-muted">
          <span>Already have an account?</span>
          <a
            href="/login"
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                return;
              }
              event.preventDefault();
              onNavigate('/login');
            }}
            className="font-medium text-ink hover:text-ink/80 active:text-ink/60 underline underline-offset-4 rounded-sm px-1 py-1 transition-colors duration-fast ease-settle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Sign in
          </a>
        </div>
      </Card>
    </div>
  );
}
