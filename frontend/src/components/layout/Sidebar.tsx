import clsx from 'clsx';
import { NavLink } from 'react-router';
import { ClubLogo } from '@/components/common/ClubLogo';
import { StativoLogo } from '@/components/common/StativoLogo';
import { useSelectedClub } from '@/context/ClubContext';
import { useI18n } from '@/i18n';
import { NAV_ITEMS } from './navigation';

export function Sidebar() {
  const club = useSelectedClub();
  const { t } = useI18n();
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface px-3 py-6 lg:flex">
      <StativoLogo className="px-3" />

      <nav aria-label={t.nav.main} className="mt-10 flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ to, labelKey, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              clsx(
                'flex h-10 items-center gap-3 rounded-lg px-3 text-[0.9rem] transition-colors',
                isActive ? 'bg-accent/10 font-medium text-ink' : 'text-muted hover:bg-card-hi hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={clsx('size-[1.1rem]', isActive && 'text-accent')} strokeWidth={1.75} aria-hidden="true" />
                {t.nav[labelKey]}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Le bloc club ouvre la page de son équipe ; changer de club se fait dans Réglages, déjà dans la navigation. */}
      <NavLink
        to={`/team/${encodeURIComponent(club.id)}`}
        className={({ isActive }) => clsx('mt-auto flex min-h-12 items-center gap-3 rounded-lg px-3 py-2.5', isActive ? 'bg-accent/10' : 'hover:bg-card-hi')}
        aria-label={t.team.open(club.name)}
      >
        <ClubLogo src={club.logo} name={club.name} className="size-8" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{club.name}</span>
          <span className="block truncate text-xs text-muted">{t.team.yourClub}</span>
        </span>
      </NavLink>
    </aside>
  );
}
