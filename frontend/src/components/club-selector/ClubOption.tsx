import type { ClubSummary } from '@shared/domain';
import clsx from 'clsx';
import { Check } from 'lucide-react';
import { ClubLogo } from '@/components/common/ClubLogo';
import { CountryFlag } from '@/components/common/CountryFlag';
import { useI18n } from '@/i18n';
import { countryName } from '@/i18n/country';

interface Props {
  club: ClubSummary;
  selected: boolean;
  onSelect: (club: ClubSummary) => void;
  /** Masque la ligne pays/championnat quand le championnat parent l'indique déjà. */
  showMeta?: boolean;
}

/** Une ligne de liste groupée. Les séparateurs viennent de la liste parente. */
export function ClubOption({ club, selected, onSelect, showMeta = true }: Props) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={() => onSelect(club)}
      aria-pressed={selected}
      className={clsx(
        'flex min-h-13 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-card-hi active:bg-card-hi',
        selected && 'bg-card-hi',
      )}
    >
      <ClubLogo src={club.logo} name={club.name} className="size-7" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.95rem]">{club.name}</span>
        {showMeta && (
          <span className="flex items-center gap-1.5 truncate text-[0.8rem] text-muted">
            <CountryFlag flag={club.countryFlag} />
            <span className="truncate">{[countryName(club.country, t), club.league?.name].filter(Boolean).join(', ') || t.picker.countryUnavailable}</span>
          </span>
        )}
      </span>
      {selected && <Check className="size-4.5 shrink-0 text-accent" strokeWidth={2.4} aria-label={t.common.selected} />}
    </button>
  );
}
