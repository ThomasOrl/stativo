import { Link } from 'react-router';
import { Card } from '@/components/common/Card';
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
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <h1 className="font-display text-4xl font-bold">{title}</h1>
      <Card>
        <p className="text-muted">
          This section is being built. Soon it will show {club.name}:
        </p>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {features.map((f) => (
            <li key={f} className="flex items-center gap-2.5 rounded-xl bg-card-hi px-3 py-2.5 text-sm">
              <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
              {f}
            </li>
          ))}
        </ul>
        <Link to="/" className="mt-6 inline-block text-sm font-medium text-accent hover:underline">
          Back to the dashboard
        </Link>
      </Card>
    </div>
  );
}
