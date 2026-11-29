import type { ClubCompetition, StandingTable, TopScorer } from '@shared/domain';
import clsx from 'clsx';
import { useState } from 'react';
import { Card } from '@/components/common/Card';
import { ClubLogo } from '@/components/common/ClubLogo';
import { EmptyState } from '@/components/common/States';
import { useI18n } from '@/i18n';
import { compareWithLeague } from '@/services/statisticsService';
import { formatDecimal } from '@/utils/format';

type Criterion = 'attack' | 'defense';

function Tile({ value, label, note }: { value: string; label: string; note: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5 bg-card px-4 py-3.5 sm:px-5">
      <span className="figure text-[1.9rem]">{value}</span>
      <span className="text-[0.75rem] text-muted">{label}</span>
      <span className="text-[0.75rem] text-ink">{note}</span>
    </div>
  );
}

/** Barres classées : le club à sa couleur, toutes les autres équipes en gris (mise en avant, pas des catégories). */
function Ranking({ table, clubId, league }: { table: StandingTable; clubId: string; league: string }) {
  const { t } = useI18n();
  const [criterion, setCriterion] = useState<Criterion>('attack');
  const [expanded, setExpanded] = useState(false);
  const value = (r: StandingTable['rows'][number]) => (criterion === 'attack' ? r.goalsFor : r.goalsAgainst);
  const sorted = [...table.rows].sort((a, b) => (criterion === 'attack' ? b.goalsFor - a.goalsFor : a.goalsAgainst - b.goalsAgainst));
  const max = Math.max(1, ...sorted.map(value));
  // Replié : les cinq premiers, plus le club à sa place s'il est plus bas.
  const visible = expanded ? sorted : sorted.filter((r, i) => i < 5 || r.team.id === clubId);

  const toggle = (
    <div className="flex rounded-lg bg-card-hi p-0.5 text-xs" role="group" aria-label={t.stats.rankingCriterion}>
      {(['attack', 'defense'] as const).map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => setCriterion(c)}
          aria-pressed={criterion === c}
          className={clsx('h-8 rounded-md px-3 transition-colors', criterion === c ? 'bg-card font-medium text-ink shadow-xs' : 'text-muted')}
        >
          {c === 'attack' ? t.stats.rankingAttack : t.stats.rankingDefense}
        </button>
      ))}
    </div>
  );

  return (
    <Card title={t.stats.ranking(league)} action={toggle} flush>
      <ol className="flex flex-col gap-3 px-4 py-4 sm:px-5">
        {visible.map((r) => {
          const isClub = r.team.id === clubId;
          const rank = 1 + sorted.filter((o) => (criterion === 'attack' ? o.goalsFor > r.goalsFor : o.goalsAgainst < r.goalsAgainst)).length;
          return (
            <li key={r.team.id} aria-current={isClub ? 'true' : undefined}>
              <div className={clsx('flex items-center gap-2.5 text-sm', isClub ? 'font-semibold' : 'text-ink/80')}>
                <span className={clsx('w-5 text-right tabular', isClub ? 'text-accent' : 'text-muted')}>{rank}</span>
                <ClubLogo src={r.team.logo} name={r.team.name} className="size-4" />
                <span className="min-w-0 flex-1 truncate">{r.team.name}</span>
                <span className="tabular">{value(r)}</span>
              </div>
              <div className="mt-1.5 ml-7 h-1.5 overflow-hidden rounded-full bg-card-hi">
                <div className={clsx('h-full rounded-full', isClub ? 'bg-accent' : 'bg-faint/60')} style={{ width: `${(value(r) / max) * 100}%` }} />
              </div>
            </li>
          );
        })}
      </ol>
      {sorted.length > 5 && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="flex min-h-12 w-full items-center justify-center border-t border-line text-sm font-medium text-accent transition-colors hover:bg-card-hi"
          aria-expanded={expanded}
        >
          {expanded ? t.stats.showLess : t.stats.showAll(sorted.length)}
        </button>
      )}
    </Card>
  );
}

function Scorers({ scorers, clubId, league }: { scorers: TopScorer[] | null; clubId: string; league: string }) {
  const { t } = useI18n();
  const mine = (scorers ?? []).filter((s) => s.team.id === clubId);
  return (
    <Card title={t.stats.scorers} flush>
      <p className="border-b border-line px-4 py-2.5 text-[0.8rem] text-muted sm:px-5">{t.stats.scorersHint(league)}</p>
      {mine.length === 0 ? (
        <div className="px-4 py-3 sm:px-5">
          <EmptyState>{t.stats.noScorer}</EmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {mine.map((s) => (
            <li key={s.player.id} className="flex min-h-16 items-center gap-3 px-4 py-3 sm:px-5">
              <ClubLogo src={s.player.photo} name={s.player.name} className="size-10 rounded-full bg-card-hi" />
              <div className="min-w-0 flex-1">
                <p className="text-[0.95rem] font-medium">{s.player.name}</p>
                <p className="mt-0.5 text-[0.8rem] text-muted">{t.stats.scorerLine(s.goals, s.assists, s.matches)}</p>
              </div>
              <p className="text-right">
                <span className="figure block text-2xl">{s.goals}</span>
                <span className="text-[0.7rem] text-muted">{t.stats.scorerRank(s.rank)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

interface Props {
  competition: ClubCompetition;
  table: StandingTable;
  scorers: TopScorer[] | null;
  clubId: string;
}

export function LeagueView({ competition, table, scorers, clubId }: Props) {
  const { t } = useI18n();
  const c = compareWithLeague(table, clubId);
  if (!c) {
    return (
      <Card>
        <EmptyState>{t.stats.noLeague}</EmptyState>
      </Card>
    );
  }
  const avg = (v: number | null) => formatDecimal(v) ?? '–';

  return (
    <div className="flex flex-col gap-7">
      <section>
        <p className="mb-2 px-1 text-[0.8rem] text-muted">{t.stats.leagueCaption(competition.name, c.row.played)}</p>
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-line bg-line xl:grid-cols-4">
          <Tile value={String(c.row.goalsFor)} label={t.stats.goalsScored} note={t.stats.attackRank(c.attackRank, c.teams)} />
          <Tile value={String(c.row.goalsAgainst)} label={t.stats.goalsConceded} note={t.stats.defenseRank(c.defenseRank, c.teams)} />
          <Tile value={avg(c.pointsPerMatch)} label={t.stats.pointsPerMatch} note={t.stats.leagueAverage(avg(c.leaguePointsPerMatch))} />
          <Tile value={avg(c.goalsPerMatch)} label={t.stats.goalsPerMatch} note={t.stats.leagueAverage(avg(c.leagueGoalsPerMatch))} />
        </dl>
      </section>
      {/* Sur desktop, le classement attaque/défense à côté des buteurs du club. */}
      <div className="flex flex-col gap-7 xl:grid xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] xl:items-start xl:gap-x-6">
        <Ranking table={table} clubId={clubId} league={competition.name} />
        {/* Le sélecteur Attaque/Défense rend le titre du classement 8 px plus haut : même décalage ici pour aligner les cartes. */}
        <div className="xl:pt-2">
          <Scorers scorers={scorers} clubId={clubId} league={competition.name} />
        </div>
      </div>
    </div>
  );
}
