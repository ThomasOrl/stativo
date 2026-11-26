import type { ClubSummary } from '@shared/domain';
import { useQueryClient } from '@tanstack/react-query';
import { Database, LogOut } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ClubSearch } from '@/components/club-selector/ClubSearch';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { useClub, useSelectedClub } from '@/context/ClubContext';
import { useProviderInfo } from '@/hooks/useFootballData';
import { formatDate } from '@/utils/format';

export function SettingsPage() {
  const club = useSelectedClub();
  const { favourite, selectClub, clearClub } = useClub();
  const { data: provider } = useProviderInfo();
  const [changing, setChanging] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const change = (next: ClubSummary) => {
    selectClub(next, provider?.source ?? 'unknown');
    setChanging(false);
    setSaved(`${next.name} is now your club.`);
  };

  const reset = () => {
    clearClub();
    queryClient.clear();
    navigate('/welcome', { replace: true });
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <h1 className="font-display text-4xl font-bold">Settings</h1>

      <Card title="Your club">
        <div className="flex flex-wrap items-center gap-4">
          <ClubLogo src={club.logo} name={club.name} className="size-14" />
          <div className="min-w-0 flex-1">
            <p className="font-display text-2xl font-semibold">{club.name}</p>
            <p className="text-sm text-muted">
              {[club.country, club.league?.name].filter(Boolean).join(', ')}
              {favourite && `. Chosen ${formatDate(favourite.selectedAt, { day: 'numeric', month: 'long', year: 'numeric' })}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setChanging((v) => !v);
              setSaved(null);
            }}
            className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-on-accent hover:brightness-110"
            aria-expanded={changing}
          >
            {changing ? 'Keep current club' : 'Change club'}
          </button>
        </div>
        {saved && (
          <p role="status" className="mt-4 text-sm text-win">
            {saved}
          </p>
        )}
        {changing && (
          <div className="mt-5 border-t border-line pt-5">
            <ClubSearch onSelect={change} selectedId={club.id} autoFocus="desktop" />
          </div>
        )}
      </Card>

      <Card title="Data source">
        <div className="flex items-start gap-3 text-sm">
          <Database className="mt-0.5 size-4 shrink-0 text-muted" aria-hidden="true" />
          <div>
            <p className="font-medium">{provider?.label ?? 'Loading…'}</p>
            <p className="mt-1 text-muted">
              {provider?.isDemo
                ? 'You are viewing fictional demo data: every club, player and result is invented to preview STATIVO. Real data arrives once a football data provider is connected on the server.'
                : 'Live data from the football data provider. Information the provider does not supply is shown as unavailable.'}
            </p>
          </div>
        </div>
      </Card>

      <Card title="Saved on this device">
        <p className="text-sm text-muted">
          STATIVO stores your club in this browser only. Accounts and sync across devices will come later.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-4 inline-flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-medium hover:border-loss hover:text-loss"
        >
          <LogOut className="size-4" aria-hidden="true" />
          Clear my preferences
        </button>
      </Card>
    </div>
  );
}
