import type {MouseEvent, ReactNode} from 'react';
import {useAuth} from '../../contexts/AuthContext';
import {
  extractPracticeDomain,
  getPracticeRoute,
  type AppRoute,
} from '../../lib/routes';
import {Button} from '../ui';

export interface SiteLayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  children: ReactNode;
}

export function SiteLayout({currentRoute, onNavigate, children}: SiteLayoutProps) {
  const {user, profile, domainProfiles, isGuest, authReady, signOutUser} = useAuth();

  function handleLinkClick(event: MouseEvent<HTMLAnchorElement>, route: AppRoute) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    event.preventDefault();
    onNavigate(route);
  }

  const displayLabel = profile?.displayName ?? (isGuest ? 'Guest' : user?.email ?? '');
  const practiceRoute: AppRoute =
    domainProfiles.length > 0
      ? getPracticeRoute(domainProfiles[0].domainSlug)
      : '/onboarding/domain';
  const isPracticeArea =
    currentRoute === '/practice' ||
    extractPracticeDomain(currentRoute) !== null ||
    currentRoute === '/onboarding/domain' ||
    currentRoute === '/onboarding/level';

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <header className="border-b border-border bg-canvas">
        <div className="max-w-content mx-auto h-header px-2 sm:px-3 md:px-4 flex items-center justify-between gap-2 sm:gap-4">
          <a
            href="/"
            onClick={(event) => handleLinkClick(event, '/')}
            className="font-display text-h3 font-semibold text-ink tracking-tight whitespace-nowrap shrink-0 rounded-sm py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent hover:text-ink/80 active:text-ink/60 transition-colors duration-fast ease-settle"
          >
            Interseva
          </a>

          {authReady ? (
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              {user ? (
                <>
                  <span className="hidden md:inline text-caption font-mono text-ink-muted whitespace-nowrap">
                    {isGuest ? 'Guest session' : displayLabel}
                  </span>
                  <a
                    href="/dashboard"
                    onClick={(event) => handleLinkClick(event, '/dashboard')}
                    aria-current={currentRoute === '/dashboard' ? 'page' : undefined}
                    className={[
                      'inline-flex items-center h-5 px-1 sm:px-2 text-body-sm font-medium whitespace-nowrap shrink-0 rounded-sm transition-colors duration-fast ease-settle',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                      currentRoute === '/dashboard'
                        ? 'text-ink underline underline-offset-4 active:text-ink/70'
                        : 'text-ink-muted hover:text-ink active:text-ink/70',
                    ].join(' ')}
                  >
                    Dashboard
                  </a>
                  <a
                    href={practiceRoute}
                    onClick={(event) => handleLinkClick(event, practiceRoute)}
                    aria-current={isPracticeArea ? 'page' : undefined}
                    className={[
                      'inline-flex items-center h-5 px-1 sm:px-2 text-body-sm font-medium whitespace-nowrap shrink-0 rounded-sm transition-colors duration-fast ease-settle',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                      isPracticeArea
                        ? 'text-ink underline underline-offset-4 active:text-ink/70'
                        : 'text-ink-muted hover:text-ink active:text-ink/70',
                    ].join(' ')}
                  >
                    Practice
                  </a>
                  {isGuest ? (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => onNavigate('/signup')}
                    >
                      <span className="sm:hidden">Save</span>
                      <span className="hidden sm:inline">Save account</span>
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void signOutUser()}
                  >
                    Sign out
                  </Button>
                </>
              ) : (
                <>
                  <a
                    href="/login"
                    onClick={(event) => handleLinkClick(event, '/login')}
                    aria-current={currentRoute === '/login' ? 'page' : undefined}
                    className={[
                      'inline-flex items-center h-5 px-2 text-body-sm font-medium whitespace-nowrap shrink-0 rounded-sm transition-colors duration-fast ease-settle',
                      'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                      currentRoute === '/login'
                        ? 'text-ink underline underline-offset-4 active:text-ink/70'
                        : 'text-ink-muted hover:text-ink active:text-ink/70',
                    ].join(' ')}
                  >
                    Sign in
                  </a>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onNavigate('/signup')}
                  >
                    Create account
                  </Button>
                </>
              )}
            </div>
          ) : null}
        </div>
      </header>

      <main className="flex-1 w-full max-w-content mx-auto px-2 sm:px-3 md:px-4 py-4 md:py-5">
        {children}
      </main>

      <footer className="border-t border-border bg-canvas">
        <div className="max-w-content mx-auto px-2 sm:px-3 md:px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-caption text-ink-muted">
          <p className="whitespace-nowrap">Interseva · Technical interview preparation</p>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-2">
            <a
              href="/"
              onClick={(event) => handleLinkClick(event, '/')}
              aria-current={currentRoute === '/' ? 'page' : undefined}
              className={[
                'whitespace-nowrap rounded-sm py-1 transition-colors duration-fast ease-settle',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                currentRoute === '/'
                  ? 'text-ink font-medium underline underline-offset-4 active:text-ink/70'
                  : 'text-ink-muted hover:text-ink active:text-ink/70',
              ].join(' ')}
            >
              Home
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/dashboard"
              onClick={(event) => handleLinkClick(event, '/dashboard')}
              aria-current={currentRoute === '/dashboard' ? 'page' : undefined}
              className={[
                'whitespace-nowrap rounded-sm py-1 transition-colors duration-fast ease-settle',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                currentRoute === '/dashboard'
                  ? 'text-ink font-medium underline underline-offset-4 active:text-ink/70'
                  : 'text-ink-muted hover:text-ink active:text-ink/70',
              ].join(' ')}
            >
              Dashboard
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/login"
              onClick={(event) => handleLinkClick(event, '/login')}
              aria-current={currentRoute === '/login' ? 'page' : undefined}
              className={[
                'whitespace-nowrap rounded-sm py-1 transition-colors duration-fast ease-settle',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                currentRoute === '/login'
                  ? 'text-ink font-medium underline underline-offset-4 active:text-ink/70'
                  : 'text-ink-muted hover:text-ink active:text-ink/70',
              ].join(' ')}
            >
              Sign in
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/signup"
              onClick={(event) => handleLinkClick(event, '/signup')}
              aria-current={currentRoute === '/signup' ? 'page' : undefined}
              className={[
                'whitespace-nowrap rounded-sm py-1 transition-colors duration-fast ease-settle',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                currentRoute === '/signup'
                  ? 'text-ink font-medium underline underline-offset-4 active:text-ink/70'
                  : 'text-ink-muted hover:text-ink active:text-ink/70',
              ].join(' ')}
            >
              Sign up
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/style-preview"
              onClick={(event) => handleLinkClick(event, '/style-preview')}
              aria-current={currentRoute === '/style-preview' ? 'page' : undefined}
              className={[
                'whitespace-nowrap rounded-sm py-1 transition-colors duration-fast ease-settle',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                currentRoute === '/style-preview'
                  ? 'text-ink font-medium underline underline-offset-4 active:text-ink/70'
                  : 'text-ink-muted hover:text-ink active:text-ink/70',
              ].join(' ')}
            >
              Style preview
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
