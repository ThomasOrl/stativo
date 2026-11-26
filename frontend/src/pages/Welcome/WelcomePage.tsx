import type { ClubSummary } from '@shared/domain';
import { useNavigate } from 'react-router';
import { ClubSearch } from '@/components/club-selector/ClubSearch';
import { Attribution } from '@/components/common/Attribution';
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
    <div className="min-h-dvh">
      <div className="mx-auto grid max-w-5xl gap-10 px-5 pt-[calc(1.75rem+env(safe-area-inset-top))] pb-12 sm:px-8 lg:grid-cols-[1fr_minmax(0,26rem)] lg:items-start lg:gap-20 lg:pt-24">
        <header className="flex flex-col lg:sticky lg:top-24">
          <StativoLogo />
          <h1 className="mt-10 text-[2rem] leading-[1.1] font-semibold sm:text-5xl lg:mt-16">Welcome to STATIVO</h1>
          <p className="mt-3 text-lg text-ink/75 sm:text-xl">Your club. Your stats. Your passion.</p>
          <p className="mt-1 text-[0.95rem] text-muted">Everything about your favorite club, in one place.</p>
          <div className="mt-6">
            <DemoNotice expanded />
          </div>
        </header>

        <main aria-labelledby="choose-club">
          <h2 id="choose-club" className="text-lg font-semibold">
            Choose your club
          </h2>
          <p className="mt-1 mb-5 text-sm text-muted">Your dashboard is built around it. You can change it at any time.</p>
          <ClubSearch onSelect={choose} selected={club} autoFocus="desktop" />
          <Attribution className="mt-6 px-1" />
        </main>
      </div>
    </div>
  );
}
