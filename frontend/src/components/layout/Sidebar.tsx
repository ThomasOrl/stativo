import clsx from 'clsx';
import { NavLink } from 'react-router';
import { ClubLogo } from '@/components/common/ClubLogo';
import { StativoLogo } from '@/components/common/StativoLogo';
import { useSelectedClub } from '@/context/ClubContext';
import { NAV_ITEMS } from './navigation';

export function Sidebar() {
  const club = useSelectedClub();
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
      <StativoLogo className="px-2" />

      <nav aria-label="Main" className="mt-10 flex flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              clsx(
                'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] font-medium transition-colors',
                isActive ? 'bg-card text-ink' : 'text-muted hover:bg-card/60 hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                <span
                  className={clsx('absolute inset-y-2 left-0 w-1 rounded-full bg-accent transition-opacity', isActive ? 'opacity-100' : 'opacity-0')}
                  aria-hidden="true"
                />
                <Icon className={clsx('size-[1.15rem]', isActive && 'text-accent')} aria-hidden="true" />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <NavLink to="/settings" className="mt-auto flex items-center gap-3 rounded-xl border border-line bg-card px-3 py-3 hover:bg-card-hi">
        <ClubLogo src={club.logo} name={club.name} className="size-9" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{club.name}</span>
          <span className="block truncate text-xs text-muted">Change club</span>
        </span>
      </NavLink>
    </aside>
  );
}
