import type { ClubSummary } from '@shared/domain';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ClubSearch } from '@/components/club-selector/ClubSearch';
import { ClubSetup } from '@/components/club-selector/ClubSetup';
import { Attribution } from '@/components/common/Attribution';
import { DemoNotice } from '@/components/common/DemoNotice';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { GoalFrame, StativoLogo } from '@/components/common/StativoLogo';
import { useClub } from '@/context/ClubContext';
import { useProviderInfo } from '@/hooks/useFootballData';
import { useI18n } from '@/i18n';

export function WelcomePage() {
  const { selectClub, club } = useClub();
  const { data: provider } = useProviderInfo();
  const navigate = useNavigate();
  const { t } = useI18n();
  const [setting, setSetting] = useState<ClubSummary | null>(null);

  // Le club est enregistré tout de suite (ses couleurs s'appliquent sous l'écran de
  // configuration) ; on n'entre dans l'app qu'une fois les premières données chargées.
  const choose = (selected: ClubSummary) => {
    selectClub(selected, provider?.source ?? 'unknown');
    setSetting(selected);
  };

  return (
    <div className="min-h-dvh overflow-x-clip">
      <div className="mx-auto grid max-w-5xl gap-10 px-5 pt-[calc(1.75rem+env(safe-area-inset-top))] pb-12 sm:px-8 lg:grid-cols-[1fr_minmax(0,26rem)] lg:items-start lg:gap-20 lg:pt-24">
        <header className="flex flex-col lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-4">
            <StativoLogo />
            <LanguageSwitcher compact />
          </div>
          {/* La ligne de but déborde jusqu'au bord de l'écran, mais jamais dans la liste des clubs sur desktop. */}
          <div className="mt-10 lg:mt-20 lg:-ml-[50vw] lg:overflow-x-clip lg:pl-[50vw]">
            <GoalFrame className="block h-auto w-full max-w-[26rem] text-ink" />
          </div>
          <h1 className="mt-7 text-[2rem] leading-[1.1] font-semibold tracking-[-0.03em] sm:text-5xl">{t.welcome.title}</h1>
          <p className="mt-3 text-lg text-ink/75 sm:text-xl">{t.welcome.tagline}</p>
          <p className="mt-1 text-[0.95rem] text-muted">{t.welcome.description}</p>
          <div className="mt-6">
            <DemoNotice expanded />
          </div>
        </header>

        <main aria-labelledby="choose-club">
          <h2 id="choose-club" className="text-lg font-semibold">
            {t.welcome.chooseClub}
          </h2>
          <p className="mt-1 mb-5 text-sm text-muted">{t.welcome.chooseHint}</p>
          <ClubSearch onSelect={choose} selected={club} autoFocus="desktop" />
          <Attribution className="mt-6 px-1" />
        </main>
      </div>
      {setting && <ClubSetup club={setting} onDone={() => navigate('/', { replace: true, state: { fromSetup: true } })} />}
    </div>
  );
}
