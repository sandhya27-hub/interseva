import {isValidDomainSlug, type DomainSlug} from './firestoreValidation';

export type PracticeDomainRoute = `/practice/${DomainSlug}`;

export type AppRoute =
  | '/'
  | '/style-preview'
  | '/login'
  | '/signup'
  | '/dashboard'
  | '/onboarding/domain'
  | '/onboarding/level'
  | '/practice'
  | PracticeDomainRoute;

export function getPracticeRoute(domainSlug: DomainSlug): PracticeDomainRoute {
  return `/practice/${domainSlug}`;
}

export function extractPracticeDomain(route: string): DomainSlug | null {
  const normalized = route.replace(/\/+$/, '');
  if (!normalized.startsWith('/practice/')) {
    return null;
  }
  const slug = normalized.slice('/practice/'.length);
  return isValidDomainSlug(slug) ? slug : null;
}

export function resolveRoute(pathname: string): AppRoute {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  switch (normalized) {
    case '/style-preview':
    case '/login':
    case '/signup':
    case '/dashboard':
    case '/onboarding/domain':
    case '/onboarding/level':
    case '/practice':
      return normalized;
    default: {
      const domainSlug = extractPracticeDomain(normalized);
      if (domainSlug) {
        return getPracticeRoute(domainSlug);
      }
      return '/';
    }
  }
}

export function isStylePreviewRoute(pathname: string): boolean {
  return resolveRoute(pathname) === '/style-preview';
}
