import type { ClubSummary } from '@shared/domain';
import { useQueryClient } from '@tanstack/react-query';
import clsx from 'clsx';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ClubSearch } from '@/components/club-selector/ClubSearch';
import { ClubSetup } from '@/components/club-selector/ClubSetup';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { Page } from '@/components/layout/Page';
import { useClub, useSelectedClub } from '@/context/ClubContext';
import { useTheme, type Appearance } from '@/context/ThemeContext';
import { useProviderInfo } from '@/hooks/useFootballData';
import { useI18n } from '@/i18n';
import { countryName } from '@/i18n/country';
import { formatDate } from '@/utils/format';

export function SettingsPage() {
  const club = useSelectedClub();
  const { favourite, selectClub, clearClub } = useClub();
  const { appearance, setAppearance } = useTheme();
  const { data: provider } = useProviderInfo();
  const { t } = useI18n();
  const [changing, setChanging] = useState(false);
  const [setting, setSetting] = useState<ClubSummary | null>(null);
  const [confirming, setConfirming] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const appearances: Array<{ id: Appearance; label: string }> = [
    { id: 'light', label: t.settings.light },
    { id: 'dark', label: t.settings.dark },
  ];

  const change = (next: ClubSummary) => {
    selectClub(next, provider?.source ?? 'unknown');
    setChanging(false);
    setSetting(next);
  };

  const reset = () => {
    clearClub();
    queryClient.clear();
    navigate('/welcome', { replace: true });
  };

  const sourceText = provider?.isDemo ? t.settings.demoText : provider?.coverage.fullSeason === false ? t.settings.limitedText : t.settings.fullText;

  return (
    <Page title={t.settings.title}>
      <Card title={t.settings.yourClub} flush>
        <div className="flex flex-wrap items-center gap-3.5 px-4 py-4 sm:px-5">
          <ClubLogo src={club.logo} name={club.name} className="size-11" />
          <div className="min-w-0 flex-1 basis-[9rem]">
            <p className="truncate font-semibold">{club.name}</p>
            <p className="truncate text-[0.8rem] text-muted">
              {[
                countryName(club.country, t),
                club.league?.name,
                favourite ? t.settings.since(formatDate(favourite.selectedAt, { day: 'numeric', month: 'short', year: 'numeric' })) : null,
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setChanging((v) => !v)}
            className="touch-target h-9 shrink-0 rounded-full border border-line px-3.5 text-sm font-medium transition-colors hover:bg-card-hi"
            aria-expanded={changing}
          >
            {changing ? t.settings.cancel : t.settings.change}
          </button>
        </div>
      </Card>
      {changing && <ClubSearch onSelect={change} selected={club} />}

      <Card title={t.settings.appearance} flush>
        <div className="divide-y divide-line">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
            <span className="text-[0.95rem]">{t.settings.language}</span>
            <LanguageSwitcher compact />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-5">
            <span className="text-[0.95rem]">{t.settings.theme}</span>
            <div className="flex rounded-lg bg-card-hi p-0.5" role="radiogroup" aria-label={t.settings.theme}>
              {appearances.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  role="radio"
                  aria-checked={appearance === a.id}
                  onClick={() => setAppearance(a.id)}
                  className={clsx(
                    'touch-target h-8 rounded-md px-3.5 text-sm transition-colors',
                    appearance === a.id ? 'bg-card font-medium shadow-xs' : 'text-muted',
                  )}
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <Card title={t.settings.dataSource}>
        <p className="text-[0.95rem] font-medium">{provider ? (provider.isDemo ? t.settings.demoLabel : provider.label) : t.common.loading}</p>
        <p className="mt-1 text-sm text-muted">{sourceText}</p>
      </Card>

      <Card title={t.settings.device} flush>
        <p className="px-4 pt-4 text-sm text-muted sm:px-5">{t.settings.deviceText}</p>
        {confirming ? (
          // Confirmation sur place, comme une feuille d'action iOS : l'effacement ne se fait pas d'un seul toucher.
          <div className="mt-3 border-t border-line px-4 py-4 sm:px-5" role="group" aria-labelledby="clear-confirm">
            <p id="clear-confirm" className="text-[0.95rem]">
              {t.settings.clearConfirm}
            </p>
            <div className="mt-3.5 flex gap-2.5">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirming(false)}
                className="h-11 flex-1 rounded-full border border-line text-[0.95rem] font-medium transition-colors hover:bg-card-hi"
              >
                {t.settings.cancel}
              </button>
              <button
                type="button"
                onClick={reset}
                className="h-11 flex-1 rounded-full border border-loss/40 text-[0.95rem] font-semibold text-loss transition-colors hover:bg-card-hi"
              >
                {t.settings.clearConfirmAction}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="w-full px-4 py-3.5 text-left text-[0.95rem] text-loss transition-colors hover:bg-card-hi sm:px-5"
          >
            {t.settings.clear}
          </button>
        )}
      </Card>
      {setting && <ClubSetup club={setting} onDone={() => navigate('/', { state: { fromSetup: true } })} />}
    </Page>
  );
}
