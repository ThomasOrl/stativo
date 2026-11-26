import clsx from 'clsx';
import { NavLink } from 'react-router';
import { ClubLogo } from '@/components/common/ClubLogo';
import { StativoLogo } from '@/components/common/StativoLogo';
import { useSelectedClub } from '@/context/ClubContext';
import { NAV_ITEMS } from './navigation';

export function Sidebar() {
  const club = useSelectedClub();
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface px-3 py-6 lg:flex">
      <StativoLogo className="px-3" />

      <nav aria-label="Main" className="mt-10 flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              clsx(
                'flex h-10 items-center gap-3 rounded-lg px-3 text-[0.9rem] transition-colors',
                isActive ? 'bg-card-hi font-medium text-ink' : 'text-muted hover:bg-card-hi hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={clsx('size-[1.1rem]', isActive && 'text-accent')} strokeWidth={1.75} aria-hidden="true" />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <NavLink to="/settings" className="mt-auto flex items-center gap-3 rounded-lg px-3 py-2.5 hover:bg-card-hi">
        <ClubLogo src={club.logo} name={club.name} className="size-8" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{club.name}</span>
          <span className="block truncate text-xs text-muted">Change club</span>
        </span>
      </NavLink>
    </aside>
  );
}
