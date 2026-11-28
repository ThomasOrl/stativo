import type { FixtureDetail, MatchEvent, SquadPlayer, SquadReport } from '../../../shared/domain';

/*
 * Reconstitue l'effectif d'un club à partir des feuilles de match récentes :
 * titularisations, entrées en jeu, buts et cartons. Fonction pure, indépendante
 * du fournisseur, pour pouvoir la tester sans réseau.
 */

/** Les noms servent de clé quand la source ne donne pas d'identifiant (remplacements SportScore). */
const normalize = (name: string) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Un slug (« pau-cubarsi ») est un vrai identifiant ; sinon la source n'a donné que le nom. */
const isSlug = (id: string) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id);

export function buildSquadReport(details: Array<FixtureDetail | null>, clubId: string): SquadReport {
  const finished = details.filter((d): d is FixtureDetail => d !== null && d.status === 'finished');
  // Du plus ancien au plus récent : le dernier passage écrase numéro et poste, qui restent ainsi à jour.
  const ordered = [...finished].sort((a, b) => a.kickoff.localeCompare(b.kickoff));
  // Deux index vers les mêmes objets : par slug (fiable) et par nom normalisé (seul repère quand
  // la source ne donne que le nom). L'orthographe d'un nom varie parfois d'un match à l'autre
  // (« Álex Campos » puis « Álex Campos Camí ») : le slug fait alors le lien.
  const bySlug = new Map<string, SquadPlayer>();
  const byName = new Map<string, SquadPlayer>();
  const all = new Set<SquadPlayer>();
  // Les passes décisives ne comptent que si la source en fournit au moins une quelque part.
  const hasAssists = ordered.some((d) => d.events?.some((e) => (e.type === 'goal' || e.type === 'penalty-goal') && e.related));
  let matchesWithLineups = 0;

  for (const match of ordered) {
    const lineup = match.lineups?.find((l) => l.teamId === clubId);
    if (!lineup) continue;
    matchesWithLineups++;

    // Index du match : identifiant et nom normalisé pointent vers le même joueur.
    const inMatch = new Map<string, SquadPlayer>();
    const register = (p: (typeof lineup.startXI)[number], started: boolean) => {
      const key = normalize(p.name);
      const player = (isSlug(p.id) ? bySlug.get(p.id) : undefined) ??
        byName.get(key) ?? {
          id: p.id,
          name: p.name,
          number: null,
          position: null,
          starts: 0,
          cameOn: 0,
          unusedSub: 0,
          goals: 0,
          assists: hasAssists ? 0 : null,
          yellowCards: 0,
          redCards: 0,
          lastSeen: match.kickoff,
        };
      // On garde le slug dès qu'on le croise : c'est lui qui permet d'ouvrir la fiche du joueur.
      if (isSlug(p.id) || !isSlug(player.id)) player.id = p.id;
      player.name = p.name;
      player.number = p.number ?? player.number;
      player.position = p.position ?? player.position;
      player.lastSeen = match.kickoff;
      if (started) player.starts++;
      all.add(player);
      byName.set(key, player);
      if (isSlug(p.id)) bySlug.set(p.id, player);
      inMatch.set(p.id, player);
      inMatch.set(normalize(p.name), player);
    };
    lineup.startXI.forEach((p) => register(p, true));
    lineup.substitutes.forEach((p) => register(p, false));

    const find = (ref: MatchEvent['player']) => (ref ? (inMatch.get(ref.id) ?? inMatch.get(normalize(ref.name))) : undefined);
    const enteredIds = new Set<string>();

    for (const e of match.events ?? []) {
      const player = find(e.player);
      if (!player) continue;
      // Un but contre son camp est attribué à l'équipe qui en profite : on ne le compte pas au joueur.
      if (e.type === 'own-goal') continue;
      if (e.type === 'substitution') {
        if (!enteredIds.has(player.id) && e.teamId === clubId) {
          enteredIds.add(player.id);
          player.cameOn++;
        }
      } else if (e.type === 'goal' || e.type === 'penalty-goal') {
        player.goals++;
        const passer = find(e.related);
        if (passer && passer.assists !== null) passer.assists++;
      } else if (e.type === 'yellow') {
        player.yellowCards++;
      } else if (e.type === 'second-yellow' || e.type === 'red') {
        player.redCards++;
      }
    }

    // Un remplaçant qui n'est jamais entré est resté sur le banc tout le match.
    for (const p of lineup.substitutes) {
      const player = inMatch.get(p.id) ?? inMatch.get(normalize(p.name));
      if (player && !enteredIds.has(player.id)) player.unusedSub++;
    }
  }

  const list = [...all]
    // Les remplaçants jamais entrés gardent leur place dans l'effectif, mais après ceux qui ont joué.
    .sort((a, b) => b.starts + b.cameOn - (a.starts + a.cameOn) || b.starts - a.starts || (a.number ?? 999) - (b.number ?? 999));
  return { matchesWithLineups, matchesPlayed: finished.length, players: list };
}
