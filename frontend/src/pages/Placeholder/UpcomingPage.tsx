import { Link } from 'react-router';
import { useSelectedClub } from '@/context/ClubContext';

interface Props {
  title: string;
  /** What the page will offer, in the user's terms. */
  features: string[];
}

/** Honest placeholder for sections scheduled for a later build phase. */
export function UpcomingPage({ title, features }: Props) {
  const club = useSelectedClub();
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div className="px-1">
        <h1 className="text-[1.75rem] font-semibold">{title}</h1>
        <p className="mt-1 text-[0.95rem] text-muted">This section is in progress. Soon it will show {club.name}:</p>
      </div>
      <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-card">
        {features.map((f) => (
          <li key={f} className="flex min-h-12 items-center px-4 py-3 text-[0.95rem]">
            {f}
          </li>
        ))}
      </ul>
      <Link to="/" className="px-1 text-sm font-medium text-accent">
        Back to the dashboard
      </Link>
    </div>
  );
}
