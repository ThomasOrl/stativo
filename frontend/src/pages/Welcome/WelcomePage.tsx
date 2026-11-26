import type { ClubSummary } from '@shared/domain';
import { useNavigate } from 'react-router';
import { ClubSearch } from '@/components/club-selector/ClubSearch';
import { DemoNotice } from '@/components/common/DemoNotice';
import { StativoLogo } from '@/components/common/StativoLogo';
import { useClub } from '@/context/ClubContext';
import { useProviderInfo } from '@/hooks/useFootballData';

export function WelcomePage() {
  const { selectClub, club } = useClub();
  const { data: provider } = useProviderInfo();
  const navigate = useNavigate();

  const choose = (selected: ClubSummary) => {
    selectClub(selected, provider?.source ?? 'unknown');
    navigate('/', { replace: true });
  };

  return (
    <div className="relative min-h-dvh overflow-hidden">
      {/* Goal-net texture: the only decoration on this screen. */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(45deg, #7CC4FF 1px, transparent 1px), linear-gradient(-45deg, #7CC4FF 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black, transparent 75%)',
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto grid min-h-dvh max-w-6xl content-start gap-6 px-4 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-10 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:content-center lg:items-center lg:gap-16 lg:py-16">
        <section className="flex flex-col gap-4 lg:gap-6">
          <span className="lg:hidden">
            <StativoLogo />
          </span>
          <span className="hidden lg:block">
            <StativoLogo size="lg" />
          </span>
          <div>
            <h1 className="font-display text-[2.6rem] leading-[0.95] font-bold sm:text-6xl lg:text-7xl">Welcome to STATIVO</h1>
            <p className="mt-2 font-display text-xl font-medium text-brand-2 sm:text-3xl lg:mt-4">Your club. Your stats. Your passion.</p>
          </div>
          <p className="max-w-md text-muted lg:text-lg">Everything about your favorite club, in one place.</p>
          {/* Desktop only: on phones the club search must sit above the fold. */}
          <ul className="mt-2 hidden max-w-md gap-3 text-sm text-muted lg:grid">
            <li className="rounded-xl border border-line px-3 py-2.5">Next match and live score</li>
            <li className="rounded-xl border border-line px-3 py-2.5">Form and season record</li>
            <li className="rounded-xl border border-line px-3 py-2.5">Every competition you play in</li>
          </ul>
          <div className="w-fit">
            <DemoNotice expanded />
          </div>
        </section>

        <section aria-labelledby="choose-club" className="sm:rounded-hero sm:border sm:border-line sm:bg-surface/80 sm:p-7 sm:backdrop-blur">
          <h2 id="choose-club" className="text-xl font-semibold">
            Choose your club
          </h2>
          <p className="mt-1 mb-4 text-sm text-muted">STATIVO builds your dashboard around it. You can change it at any time in Settings.</p>
          <ClubSearch onSelect={choose} selectedId={club?.id} autoFocus="desktop" scrollList="desktop" />
        </section>
      </div>
    </div>
  );
}
