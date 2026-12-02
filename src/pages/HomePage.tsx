import {Button} from '../components/ui';
import {DomainsGrid} from '../components/landing/DomainsGrid';
import {HeroExchange} from '../components/landing/HeroExchange';
import {RevealSection} from '../components/landing/RevealSection';
import {useAuth} from '../contexts/AuthContext';
import {soloPracticeGaps, workflowSteps} from '../data/landingData';
import {getPracticeRoute, type AppRoute} from '../lib/routes';

export interface HomePageProps {
  onNavigate: (route: AppRoute) => void;
}

export function HomePage({onNavigate}: HomePageProps) {
  const {user, domainProfiles} = useAuth();
  const hasDomainSetup = Boolean(user && domainProfiles.length > 0);
  const practiceRoute: AppRoute = hasDomainSetup
    ? getPracticeRoute(domainProfiles[0].domainSlug)
    : '/onboarding/domain';
  const practiceLabel = hasDomainSetup ? 'Continue practicing' : 'Start practicing';

  function scrollToSection(sectionId: string) {
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({behavior: 'auto', block: 'start'});
    }
  }

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <HeroExchange
        practiceLabel={practiceLabel}
        onStartPractice={() => onNavigate(practiceRoute)}
        onJumpToDomains={() => scrollToSection('domains')}
      />

      <RevealSection
        id="how-it-works"
        aria-labelledby="workflow-heading"
        className="flex flex-col gap-3 pt-4 border-t border-border"
      >
        <div className="flex flex-col gap-1 max-w-prose">
          <h2 id="workflow-heading" className="text-h2 text-ink">
            How it works
          </h2>
          <p className="text-body-sm text-ink-muted">
            Each session follows four steps built to surface blind spots early and
            measure whether your answers sharpen across attempts.
          </p>
        </div>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-border border border-border rounded-md overflow-hidden">
          {workflowSteps.map((step) => (
            <li
              key={step.number}
              className="bg-canvas p-3 flex flex-col gap-2"
            >
              <span className="font-mono text-code-sm text-accent tabular-nums">
                {step.number}
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="text-h3 font-display text-ink">{step.title}</h3>
                <p className="text-body-sm text-ink-muted">{step.summary}</p>
              </div>
            </li>
          ))}
        </ol>
      </RevealSection>

      <RevealSection
        id="domains"
        aria-labelledby="domains-heading"
        className="pt-4 border-t border-border"
      >
        <DomainsGrid />
      </RevealSection>

      <RevealSection
        id="practice-gap"
        aria-labelledby="pain-heading"
        className="pt-4 border-t border-border"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
          <div className="lg:col-span-5 flex flex-col gap-2">
            <h2 id="pain-heading" className="text-h2 text-ink">
              Practicing alone leaves the hardest part ungraded
            </h2>
            <p className="text-body text-ink-muted">
              You can read twenty architecture write-ups, solve fifty algorithm
              problems, and still stall when someone asks you to defend a trade-off
              out loud. In your own head, an explanation always sounds complete
              because your brain quietly skips past the steps you assume you know.
            </p>
            <p className="text-body text-ink-muted">
              Without immediate, specific pushback on the weak link in your
              attempt, you keep rehearsing the same shortcuts until a live
              interviewer catches them.
            </p>
          </div>

          <div className="lg:col-span-7 border border-border rounded-md bg-canvas divide-y divide-border self-start">
            {soloPracticeGaps.map((gap, index) => (
              <div key={gap.title} className="p-3 flex flex-col gap-1">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-code-sm text-ink-muted tabular-nums">
                    0{index + 1}
                  </span>
                  <h3 className="text-h3 font-display text-ink">{gap.title}</h3>
                </div>
                <p className="text-body-sm text-ink-muted">{gap.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </RevealSection>

      <RevealSection
        aria-labelledby="closing-cta-heading"
        className="border border-border rounded-md bg-surface p-3 sm:p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
      >
        <div className="flex flex-col gap-1 max-w-prose">
          <h2 id="closing-cta-heading" className="text-h2 text-ink">
            Start with the domain you have been putting off
          </h2>
          <p className="text-body-sm text-ink-muted">
            One fifteen-minute attempt with a concrete score breakdown reveals more
            than another evening of passive review.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="primary"
            size="md"
            onClick={() => onNavigate(practiceRoute)}
          >
            {practiceLabel}
          </Button>
          <Button
            variant="secondary"
            size="md"
            onClick={() => scrollToSection('hero-exchange')}
          >
            Inspect sample feedback
          </Button>
        </div>
      </RevealSection>
    </div>
  );
}
