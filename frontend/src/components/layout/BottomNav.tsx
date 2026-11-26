import clsx from 'clsx';
import { NavLink } from 'react-router';
import { useI18n } from '@/i18n';
import { NAV_ITEMS } from './navigation';

export function BottomNav() {
  const { t } = useI18n();
  return (
    <nav
      aria-label={t.nav.main}
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/90 backdrop-blur-xl supports-backdrop-filter:bg-surface/75 lg:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-6">
        {NAV_ITEMS.map(({ to, labelKey, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                clsx(
                  'flex min-h-14 flex-col items-center justify-center gap-1 text-[0.66rem] transition-colors active:opacity-60',
                  isActive ? 'font-medium text-accent' : 'text-muted',
                )
              }
            >
              <Icon className="size-[1.35rem]" strokeWidth={1.75} aria-hidden="true" />
              <span className="max-w-full truncate px-0.5">{t.nav[labelKey]}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
