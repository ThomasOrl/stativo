import type { ReactNode } from 'react';
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, Unavailable } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { useI18n } from '@/i18n';
import type { ClubPerspective, SeasonStats } from '@/services/statisticsService';
import { formatDate, formatDecimal } from '@/utils/format';

interface Datum {
  id: string;
  scored: number;
  /** Négatif, pour que la barre pende sous la ligne de base. */
  conceded: number;
  match: ClubPerspective;
}

function Tile({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 bg-card px-4 py-3.5 sm:px-5">
      <span className="figure text-[1.9rem]">{value}</span>
      <span className="text-[0.75rem] text-muted">{label}</span>
    </div>
  );
}

function MatchTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: Datum }> }) {
  const { t } = useI18n();
  const d = payload?.[0]?.payload;
  if (!active || !d) return null;
  const { match } = d;
  return (
    <div className="rounded-xl border border-line bg-card px-3 py-2.5 text-sm shadow-hero">
      <p className="flex items-center gap-2">
        <ClubLogo src={match.opponent.logo} name={match.opponent.name} className="size-4" />
        <span>
          <span className="text-muted">{match.isHome ? t.common.vs : t.common.at} </span>
          <span className="font-medium">{match.opponent.name}</span>
        </span>
      </p>
      <p className="mt-1 text-[0.8rem] text-muted">
        <span className="font-medium text-ink tabular">
          {match.goalsFor}–{match.goalsAgainst}
        </span>
        , {formatDate(match.fixture.kickoff, { day: 'numeric', month: 'short' })}, {match.fixture.competition.name}
      </p>
    </div>
  );
}

export function GoalsView({ stats, matches }: { stats: SeasonStats; matches: ClubPerspective[] }) {
  const { t } = useI18n();
  const dash = <Unavailable label="–" />;
  const data: Datum[] = matches.map((m) => ({ id: m.fixture.id, scored: m.goalsFor, conceded: -m.goalsAgainst, match: m }));
  const top = Math.max(1, ...matches.map((m) => Math.max(m.goalsFor, m.goalsAgainst)));
  const failed = matches.filter((m) => m.goalsFor === 0).length;

  return (
    <div className="flex flex-col gap-7">
      <section>
        <p className="mb-2 px-1 text-[0.8rem] text-muted">{t.stats.recentCaption(stats.played)}</p>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line sm:grid-cols-4">
          <Tile value={formatDecimal(stats.avgScored) ?? dash} label={t.stats.scoredPer} />
          <Tile value={formatDecimal(stats.avgConceded) ?? dash} label={t.stats.concededPer} />
          <Tile value={stats.played ? stats.cleanSheets : dash} label={t.stats.cleanSheets} />
          <Tile value={stats.played ? failed : dash} label={t.stats.failedToScore} />
        </dl>
      </section>

      <Card
        title={t.stats.byMatch}
        action={
          <span className="flex items-center gap-3 text-[0.75rem] text-muted">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] bg-ink" aria-hidden="true" />
              {t.stats.scored}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-[3px] bg-faint" aria-hidden="true" />
              {t.stats.conceded}
            </span>
          </span>
        }
      >
        {/* Buts marqués au-dessus de la ligne, encaissés en dessous : un seul axe, une seule échelle, lu du plus ancien au plus récent. */}
        <div className="h-56 sm:h-64 xl:h-80" role="img" aria-label={t.stats.chartLabel(matches.length)}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} stackOffset="sign" barCategoryGap={2} margin={{ top: 4, right: 0, bottom: 4, left: 0 }}>
              <XAxis dataKey="id" hide />
              <YAxis
                width={22}
                domain={[-top, top]}
                ticks={[-top, 0, top]}
                allowDecimals={false}
                tickFormatter={(v: number) => String(Math.abs(v))}
                tick={{ fill: 'var(--faint)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <ReferenceLine y={0} stroke="var(--line)" />
              <Tooltip content={<MatchTooltip />} cursor={{ fill: 'var(--card-hi)' }} isAnimationActive={false} />
              <Bar dataKey="scored" stackId="g" fill="var(--ink)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="conceded" stackId="g" fill="var(--faint)" radius={[0, 0, 4, 4]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Les mêmes chiffres sous forme de tableau, pour les lecteurs d'écran. */}
        {/* Un tableau ignore la largeur de 1 px de sr-only : c'est l'enveloppe qui la porte. */}
        <div className="sr-only">
          <table>
            <caption>{t.stats.chartLabel(matches.length)}</caption>
            <thead>
              <tr>
                <th scope="col">{t.stats.date}</th>
                <th scope="col">{t.stats.opponent}</th>
                <th scope="col">{t.stats.score}</th>
              </tr>
            </thead>
            <tbody>
              {matches.map((m) => (
                <tr key={m.fixture.id}>
                  <td>{formatDate(m.fixture.kickoff)}</td>
                  <td>{m.opponent.name}</td>
                  <td>
                    {m.goalsFor}–{m.goalsAgainst}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
