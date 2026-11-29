/**
 * Les règles de fin de partie (sans React ni dessin).
 *
 *   - à deux : le premier qui atteint l'objectif (600 m par défaut, réglable dans OPTIONS) gagne ;
 *   - en solo : pas d'objectif de distance, on va le plus loin possible avant la fin du temps ;
 *   - en solo, la partie s'arrête quand le temps est écoulé (3:00 par défaut) ;
 *   - à deux, il n'y a pas de limite de temps : on court jusqu'à l'objectif.
 */

export const WIN_DISTANCE_MULTI = 600; // objectif à deux par défaut (mètres)
// L'objectif à deux se règle dans OPTIONS (4 chiffres au plus) : entre ces deux valeurs.
export const MIN_WIN_DISTANCE = 600;
export const MAX_WIN_DISTANCE = 9999; // 4 chiffres au plus

/** Remet un objectif choisi dans les bornes (nombre entier de mètres). */
export function clampGoal(meters: number): number {
  if (!Number.isFinite(meters)) return WIN_DISTANCE_MULTI;
  return Math.min(MAX_WIN_DISTANCE, Math.max(MIN_WIN_DISTANCE, Math.round(meters)));
}
/**
 * Longueur de la piste générée (mètres). En solo, il n'y a pas de ligne d'arrivée :
 * sans aucun choc, on fait environ 5 400 m en 3 minutes (vitesse max x6,2 après 1500 m).
 */
export const TRACK_LENGTH_M = 12000; // assez pour 9999 m à deux, et pour 5 minutes en solo

/** L'objectif de distance selon le mode de jeu (null = pas d'objectif, en solo). */
export function winDistance(multi: boolean, goal = WIN_DISTANCE_MULTI): number | null {
  return multi ? goal : null;
}
export const MAX_DURATION_SOLO_MS = 3 * 60 * 1000; // 3 minutes en solo (par défaut)
// Le temps en solo se règle dans OPTIONS SOLO : de 3:00 à 5:00, par pas de 30 secondes.
export const MIN_SOLO_MS = 3 * 60 * 1000;
export const MAX_SOLO_MS = 5 * 60 * 1000;
export const SOLO_STEP_MS = 30 * 1000;

/** Remet un temps solo choisi dans les bornes (multiple de 30 s). */
export function clampSoloTime(ms: number): number {
  if (!Number.isFinite(ms)) return MAX_DURATION_SOLO_MS;
  const rounded = Math.round(ms / SOLO_STEP_MS) * SOLO_STEP_MS;
  return Math.min(MAX_SOLO_MS, Math.max(MIN_SOLO_MS, rounded));
}
/** Le temps maximum : celui choisi en solo (3:00 par défaut), aucun à deux (null). */
export function maxDuration(multi: boolean, solo = MAX_DURATION_SOLO_MS): number | null {
  return multi ? null : solo;
}

/** Pixels parcourus -> mètres affichés (10 pixels = 1 mètre). */
export function toMeters(x: number): number {
  return Math.floor(x / 10);
}

/** Les chiffres d'un joueur, affichés sur l'écran de fin. */
export interface Racer {
  id: string;
  distance: number; // mètres
  thrown: number; // pièges jetés
  dodged: number; // pièges esquivés
  trapped: number; // pièges pris
}

export interface MatchResult {
  /** Pourquoi la partie s'est arrêtée. */
  reason: 'distance' | 'time';
  durationMs: number;
  /** null = égalité. */
  winnerId: string | null;
  racers: Racer[];
}

/** Renvoie le résultat si la partie est finie, sinon null. */
export function checkEnd(
  racers: Racer[],
  elapsedMs: number,
  goal: number | null,
  maxMs: number | null,
): MatchResult | null {
  const reached = goal !== null && racers.some((r) => r.distance >= goal);
  const timeUp = maxMs !== null && elapsedMs >= maxMs;
  if (!reached && !timeUp) return null;
  return {
    reason: reached ? 'distance' : 'time',
    durationMs: Math.round(elapsedMs),
    winnerId: leader(racers),
    racers,
  };
}

/** Le joueur le plus loin, ou null en cas d'égalité. */
function leader(racers: Racer[]): string | null {
  const sorted = [...racers].sort((a, b) => b.distance - a.distance);
  if (sorted.length === 0) return null;
  if (sorted.length > 1 && sorted[0].distance === sorted[1].distance) return null;
  return sorted[0].id;
}

/** 83500 ms -> "1:23" */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
