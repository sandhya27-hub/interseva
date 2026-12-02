import {useEffect, useState} from 'react';
import {MotionConfig} from 'motion/react';
import {ErrorBoundary} from './components/ErrorBoundary';
import {SiteLayout} from './components/layout/SiteLayout';
import {AuthProvider} from './contexts/AuthContext';
import type {DomainSlug} from './lib/firestoreValidation';
import {
  loadOnboardingDraft,
  saveOnboardingDraft,
  selectDomainInDraft,
  selectStatementInDraft,
  type OnboardingDraft,
} from './lib/onboardingState';
import {
  extractPracticeDomain,
  type AppRoute,
  resolveRoute,
} from './lib/routes';
import {DashboardPage} from './pages/DashboardPage';
import {HomePage} from './pages/HomePage';
import {LoginPage} from './pages/LoginPage';
import {OnboardingDomainPage} from './pages/OnboardingDomainPage';
import {OnboardingLevelPage} from './pages/OnboardingLevelPage';
import {PracticeSessionPage} from './pages/PracticeSessionPage';
import {SignupPage} from './pages/SignupPage';
import {StylePreviewPage} from './pages/StylePreviewPage';

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    resolveRoute(window.location.pathname),
  );
  const [onboardingDraft, setOnboardingDraft] = useState<OnboardingDraft>(() =>
    loadOnboardingDraft(),
  );

  useEffect(() => {
    function handlePopState() {
      setRoute(resolveRoute(window.location.pathname));
    }

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  function handleNavigate(nextRoute: AppRoute) {
    if (nextRoute === route) {
      return;
    }
    window.history.pushState({}, '', nextRoute);
    setRoute(nextRoute);
    window.scrollTo({top: 0, behavior: 'auto'});
  }

  function handleSelectDomain(domainSlug: DomainSlug) {
    setOnboardingDraft((prev) => {
      const next = selectDomainInDraft(prev, domainSlug);
      saveOnboardingDraft(next);
      return next;
    });
  }

  function handleSelectStatement(domainSlug: DomainSlug, statementId: string) {
    setOnboardingDraft((prev) => {
      const next = selectStatementInDraft(prev, domainSlug, statementId);
      saveOnboardingDraft(next);
      return next;
    });
  }

  function renderPage() {
    const practiceDomainFromRoute = extractPracticeDomain(route);
    if (practiceDomainFromRoute || route === '/practice') {
      const statementDomain = practiceDomainFromRoute ?? onboardingDraft.domainSlug;
      return (
        <PracticeSessionPage
          routeDomainSlug={practiceDomainFromRoute}
          draftDomainSlug={onboardingDraft.domainSlug}
          draftStatementId={
            statementDomain
              ? onboardingDraft.statementByDomain[statementDomain]
              : undefined
          }
          onNavigate={handleNavigate}
        />
      );
    }

    switch (route) {
      case '/style-preview':
        return <StylePreviewPage />;
      case '/login':
        return <LoginPage onNavigate={handleNavigate} />;
      case '/signup':
        return <SignupPage onNavigate={handleNavigate} />;
      case '/dashboard':
        return <DashboardPage onNavigate={handleNavigate} />;
      case '/onboarding/domain':
        return (
          <OnboardingDomainPage
            selectedDomainSlug={onboardingDraft.domainSlug}
            onSelectDomain={handleSelectDomain}
            onNavigate={handleNavigate}
          />
        );
      case '/onboarding/level':
        return (
          <OnboardingLevelPage
            selectedDomainSlug={onboardingDraft.domainSlug}
            selectedStatementId={
              onboardingDraft.domainSlug
                ? onboardingDraft.statementByDomain[onboardingDraft.domainSlug]
                : undefined
            }
            onSelectStatement={handleSelectStatement}
            onNavigate={handleNavigate}
          />
        );
      default:
        return <HomePage onNavigate={handleNavigate} />;
    }
  }

  return (
    <ErrorBoundary>
      <AuthProvider>
        <MotionConfig reducedMotion="user">
          <SiteLayout currentRoute={route} onNavigate={handleNavigate}>
            {renderPage()}
          </SiteLayout>
        </MotionConfig>
      </AuthProvider>
    </ErrorBoundary>
  );
}
