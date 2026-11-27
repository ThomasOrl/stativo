import { Link } from 'react-router';
import { useSelectedClub } from '@/context/ClubContext';
import { useI18n } from '@/i18n';

interface Props {
  /** La section concernée, pour tirer son titre et son contenu prévu du dictionnaire. */
  section: 'squad';
}

/** Page d'attente honnête pour les sections prévues dans une phase ultérieure. */
export function UpcomingPage({ section }: Props) {
  const club = useSelectedClub();
  const { t } = useI18n();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div className="px-1">
        <h1 className="text-[1.75rem] font-semibold">{t.nav[section]}</h1>
        <p className="mt-1 text-[0.95rem] text-muted">{t.upcoming.intro(club.name)}</p>
      </div>
      <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card">
        {t.upcoming[section].map((f) => (
          <li key={f} className="flex min-h-12 items-center px-4 py-3 text-[0.95rem]">
            {f}
          </li>
        ))}
      </ul>
      <Link to="/" className="px-1 text-sm font-medium text-accent">
        {t.common.backToDashboard}
      </Link>
    </div>
  );
}
