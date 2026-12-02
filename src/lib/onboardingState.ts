import {isValidDomainSlug, type DomainSlug} from './firestoreValidation';

export interface OnboardingDraft {
  domainSlug: DomainSlug | null;
  statementByDomain: Partial<Record<DomainSlug, string>>;
}

export const EMPTY_ONBOARDING_DRAFT: OnboardingDraft = {
  domainSlug: null,
  statementByDomain: {},
};

const STORAGE_KEY = 'interseva_onboarding_draft_v1';

export function selectDomainInDraft(
  draft: OnboardingDraft,
  domainSlug: DomainSlug,
): OnboardingDraft {
  return {
    ...draft,
    domainSlug,
  };
}

export function selectStatementInDraft(
  draft: OnboardingDraft,
  domainSlug: DomainSlug,
  statementId: string,
): OnboardingDraft {
  return {
    domainSlug,
    statementByDomain: {
      ...draft.statementByDomain,
      [domainSlug]: statementId,
    },
  };
}

export function loadOnboardingDraft(): OnboardingDraft {
  if (typeof window === 'undefined') {
    return EMPTY_ONBOARDING_DRAFT;
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return EMPTY_ONBOARDING_DRAFT;
    }
    const parsed = JSON.parse(raw) as {
      domainSlug?: unknown;
      statementByDomain?: Record<string, unknown>;
    };
    const domainSlug =
      typeof parsed.domainSlug === 'string' && isValidDomainSlug(parsed.domainSlug)
        ? parsed.domainSlug
        : null;
    const statementByDomain: Partial<Record<DomainSlug, string>> = {};
    if (parsed.statementByDomain && typeof parsed.statementByDomain === 'object') {
      for (const [key, value] of Object.entries(parsed.statementByDomain)) {
        if (isValidDomainSlug(key) && typeof value === 'string') {
          statementByDomain[key] = value;
        }
      }
    }
    return {domainSlug, statementByDomain};
  } catch {
    return EMPTY_ONBOARDING_DRAFT;
  }
}

export function saveOnboardingDraft(draft: OnboardingDraft): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}
