import clsx from 'clsx';
import { LANGUAGE_ORDER, LANGUAGES, useI18n } from '@/i18n';

/** Choix de langue segmenté. `compact` affiche les codes (FR/EN/ES), sinon les noms complets. */
export function LanguageSwitcher({ compact = false, className }: { compact?: boolean; className?: string }) {
  const { lang, setLang, t } = useI18n();
  return (
    <div className={clsx('flex rounded-lg bg-card-hi p-0.5', className)} role="radiogroup" aria-label={t.settings.language}>
      {LANGUAGE_ORDER.map((code) => (
        <button
          key={code}
          type="button"
          role="radio"
          aria-checked={lang === code}
          lang={code}
          onClick={() => setLang(code)}
          className={clsx(
            'touch-target rounded-md text-sm transition-colors',
            compact ? 'h-8 min-w-10 px-2 text-xs' : 'h-8 px-3',
            lang === code ? 'bg-card font-medium text-ink shadow-xs' : 'text-muted',
          )}
          aria-label={LANGUAGES[code].name}
        >
          {compact ? code.toUpperCase() : LANGUAGES[code].name}
        </button>
      ))}
    </div>
  );
}
