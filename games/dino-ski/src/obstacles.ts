/**
 * Les obstacles sur la piste : génération déterministe et collisions.
 * Pas de React ni de dessin ici.
 */
import { createRandom } from '@gamebovh/sdk';
import {
  DINO_HEIGHT,
  DINO_WIDTH,
  GRAVITY,
  JUMP_SPEED,
  RUN_SPEED,
  speedMultiplierAt,
  type Dino,
  type SpeedUp,
} from './dino.ts';
import { TRACK_LENGTH_M } from './match.ts';

export interface Obstacle {
  id: number;
  /** 0 = Tas_neige.png, 1 = Snowman.png, 2 = Oiseau.png (volant) */
  kind: number;
  /** Position horizontale dans le monde (en pixels, comme dino.x). */
  x: number;
  width: number;
  height: number;
  /** Hauteur du bas de l'obstacle au-dessus du sol (0 = posé au sol, > 0 = il vole). */
  fly: number;
  /** Déjà touché ou esquivé ? (évite de compter deux fois le même obstacle). */
  resolved: boolean;
}

// Tailles adaptées aux proportions des sprites (en pixels).
// `margin` : pixels ignorés à gauche et à droite pour les collisions (bords vides, bras fins) ;
// `top`    : pixels ignorés en haut (sommet arrondi, chapeau, ailes).
// `fly`    : hauteur du bas de l'obstacle au-dessus du sol (0 = au sol).
// Ces valeurs sont réglées pour que chaque obstacle soit sautable SANS toucher la croix.
const OBSTACLE_VARIANTS = [
  { width: 20, height: 15, margin: 4, top: 3, fly: 0 }, // 0 : Tas de neige (large et bas)
  { width: 24, height: 22, margin: 7, top: 5, fly: 0 }, // 1 : Bonhomme de neige (plus haut)
  // 2 : Oiseau volant, juste au-dessus de la tête du dino : il passe dessous s'il reste au sol,
  // mais s'il saute (ou si une boule de neige le fait sauter), il le prend en pleine tête.
  { width: 25, height: 11, margin: 3, top: 2, fly: DINO_HEIGHT + 3 },
  { width: 38, height: 19, margin: 6, top: 4, fly: 0 }, // 3 : Banc (long et bas)
];
// Les obstacles au sol, parmi lesquels on tire au hasard : tas de neige, bonhomme, banc.
const GROUND_KINDS = [0, 1, 3];
const BENCH_KIND = 3;
// Le banc est long : au départ, le dino ne va pas assez vite pour le sauter en entier.
// Il n'apparaît qu'une fois le dino à 1,4 fois sa vitesse de départ (200 M en solo, 400 M à deux).
const BENCH_MIN_SPEED = 1.4;
const FLYING_KIND = 2;
const FLYING_CHANCE = 0.25; // environ 1 obstacle sur 4 est un oiseau
// Hauteur d'un oiseau (bas de l'image au-dessus du sol), tirée au hasard pour chacun.
// Minimum : il passe toujours au-dessus d'un dino resté au sol (sa tête est à 22 px).
// Maximum : il reste sous le sommet d'un saut (52 px), donc sauter dessous le fait toucher.
const FLY_MIN = 22;
const FLY_MAX = 40;

/** Haut de la tête du dino, mesuré depuis le bas de son image (la 1re ligne du sprite est vide). */
const DINO_HEAD = DINO_HEIGHT - 2;

// Espace libre entre deux obstacles (du bord droit de l'un au bord gauche du suivant).
// Minimum : assez pour retomber après un saut et ressauter tranquillement.
// Maximum : pas trop, pour qu'il se passe toujours quelque chose.
const MIN_GAP = 100; // 10 m, environ 1,4 s à pleine vitesse
const MAX_GAP = 190; // 19 m, environ 2,7 s

// LOTS : parfois 2 ou 3 obstacles au sol (tas de neige et bonhommes mélangés) arrivent ensemble.
// Jamais le banc (toujours seul), jamais d'oiseau, et jamais deux lots à la suite.
//   - lot "rapproché" (dès le départ) : les obstacles sont proches, on les saute un par un, vite ;
//   - lot "collé" (quand le dino va assez vite) : les obstacles se touchent presque, un seul saut suffit.
const GROUP_KINDS = [0, 1]; // tas de neige et bonhomme
const GROUP_CHANCE = 0.2; // environ 1 obstacle au sol sur 5 vient en lot (sans abuser)
const TRIPLE_CHANCE = 0.35; // dans un lot : 3 obstacles environ une fois sur 3, sinon 2
// Lot rapproché : espace entre deux obstacles (à la vitesse de départ, puis étiré avec la vitesse).
// Mesuré par simulation : de 35 à 75 px, on a le temps de retomber et de ressauter.
const CLOSE_GAP_MIN = 40;
const CLOSE_GAP_MAX = 70;
// Lot collé : espace entre deux obstacles (pixels).
const TIGHT_GAP_MIN = 2;
const TIGHT_GAP_MAX = 6;
// Un lot collé n'apparaît que si un saut le passe sans peine : il doit tenir dans 80 % du temps
// où le dino est assez haut.
const TIGHT_JUMP_MARGIN = 0.8;
// Après un lot : un peu plus d'espace que d'habitude (et jamais un autre lot juste derrière).
const AFTER_GROUP_GAP = 60;

/**
 * Génère tous les obstacles de la course à partir de la graine `seed`.
 * `speedUp` : l'accélération du mode de jeu (voir dino.ts). Plus le dino va vite,
 * plus les écarts sont grands : l'espace entre deux obstacles reste le même EN TEMPS.
 */
export function generateObstacles(seed: number, speedUp?: SpeedUp): Obstacle[] {
  const rand = createRandom(seed);
  const obstacles: Obstacle[] = [];
  const maxPixels = TRACK_LENGTH_M * 10; // 10 px = 1 m

  // Premier obstacle vers 35 mètres (350 px), puis espacés aléatoirement
  let currentX = 350;
  let id = 1;
  let afterGroup = false; // l'obstacle précédent était un lot

  while (currentX < maxPixels - 100) {
    // Un oiseau de temps en temps, sinon un obstacle au sol (tas, bonhomme ou banc).
    const speed = speedUp ? speedMultiplierAt(currentX / 10, speedUp) : 1;
    let kind = rand() < FLYING_CHANCE ? FLYING_KIND : GROUND_KINDS[Math.floor(rand() * GROUND_KINDS.length)];
    if (kind === BENCH_KIND && speed < BENCH_MIN_SPEED) kind = Math.floor(rand() * 2); // trop tôt : tas ou bonhomme

    // Un lot de 2 ou 3 (jamais juste après un autre lot).
    const wantGroup = GROUP_KINDS.includes(kind) && rand() < GROUP_CHANCE;
    if (wantGroup && !afterGroup) {
      const kinds = [kind];
      const count = rand() < TRIPLE_CHANCE ? 3 : 2;
      while (kinds.length < count) kinds.push(GROUP_KINDS[Math.floor(rand() * GROUP_KINDS.length)]);
      const tightGap = TIGHT_GAP_MIN + rand() * (TIGHT_GAP_MAX - TIGHT_GAP_MIN);
      const closeGap = (CLOSE_GAP_MIN + rand() * (CLOSE_GAP_MAX - CLOSE_GAP_MIN)) * speed;
      // Collé si un seul saut suffit, sinon rapproché.
      const gap = tightJumpable(kinds, tightGap, speed) ? tightGap : closeGap;
      for (const k of kinds) {
        const v = OBSTACLE_VARIANTS[k];
        obstacles.push({ id: id++, kind: k, x: Math.round(currentX), width: v.width, height: v.height, fly: 0, resolved: false });
        currentX += v.width + gap;
      }
      currentX -= gap; // currentX = bord droit du dernier obstacle du lot
      afterGroup = true;
      // Puis l'espace habituel, plus un peu, pour retomber et ressauter tranquillement.
      const stretch = speedUp ? speedMultiplierAt(currentX / 10, speedUp) : 1;
      currentX += (AFTER_GROUP_GAP + MIN_GAP + rand() * (MAX_GAP - MIN_GAP)) * stretch;
      continue;
    }
    afterGroup = false;

    const size = OBSTACLE_VARIANTS[kind];
    // Un oiseau vole à une hauteur au hasard, entre FLY_MIN et FLY_MAX.
    const fly = kind === FLYING_KIND ? Math.round(FLY_MIN + rand() * (FLY_MAX - FLY_MIN)) : size.fly;

    obstacles.push({
      id: id++,
      kind,
      x: Math.round(currentX),
      width: size.width,
      height: size.height,
      fly,
      resolved: false,
    });

    // Espace libre aléatoire entre MIN_GAP et MAX_GAP : jamais deux obstacles collés.
    const stretch = speedUp ? speedMultiplierAt(currentX / 10, speedUp) : 1;
    currentX += size.width + (MIN_GAP + rand() * (MAX_GAP - MIN_GAP)) * stretch;
  }

  return obstacles;
}

/**
 * Un lot collé (obstacles séparés de `gap` pixels) se passe-t-il d'un seul saut, à `speed` fois
 * la vitesse de base ? Le dino doit rester plus haut que le plus haut obstacle pendant qu'il passe
 * au-dessus du lot entier (avec la marge TIGHT_JUMP_MARGIN).
 */
function tightJumpable(kinds: number[], gap: number, speed: number): boolean {
  const first = OBSTACLE_VARIANTS[kinds[0]];
  const last = OBSTACLE_VARIANTS[kinds[kinds.length - 1]];
  let width = gap * (kinds.length - 1);
  let top = 0;
  for (const k of kinds) {
    width += OBSTACLE_VARIANTS[k].width;
    top = Math.max(top, OBSTACLE_VARIANTS[k].height - OBSTACLE_VARIANTS[k].top);
  }
  // Distance à parcourir en l'air : la partie qui fait mal du lot, plus la largeur du dino.
  const hitWidth = width - first.margin - last.margin + (DINO_WIDTH - 6);
  // Temps pendant lequel le saut est plus haut que `top` (hauteur = JUMP_SPEED t - GRAVITY t² / 2).
  const delta = JUMP_SPEED * JUMP_SPEED - 2 * GRAVITY * top;
  if (delta <= 0) return false;
  const airTime = (2 * Math.sqrt(delta)) / GRAVITY;
  return hitWidth <= RUN_SPEED * speed * airTime * TIGHT_JUMP_MARGIN;
}

/**
 * Vérifie les collisions et esquives pour un dino sur sa liste d'obstacles.
 * Renvoie le nombre de nouveaux impacts (`hits`) et de nouvelles esquives (`dodged`).
 */
export function checkObstacles(dino: Dino, obstacles: Obstacle[]): { hits: number; dodged: number } {
  let hits = 0;
  let dodged = 0;

  // Position réelle du dino dans le monde (avec légère marge de tolérance de 3 px sur la hitbox)
  const dinoLeft = dino.x + dino.offsetX + 3;
  const dinoRight = dino.x + dino.offsetX + DINO_WIDTH - 3;
  const dinoBottom = dino.height;

  for (const obs of obstacles) {
    if (obs.resolved) continue;

    // Marge de tolérance (bords vides du sprite, branches fines du bonhomme de neige)
    const variant = OBSTACLE_VARIANTS[obs.kind] ?? OBSTACLE_VARIANTS[0];
    const obsLeft = obs.x + variant.margin;
    const obsRight = obs.x + obs.width - variant.margin;

    // 1. Test de collision : chevauchement horizontal ET vertical.
    //    Au sol : le dino touche s'il n'est pas assez haut.
    //    En l'air (oiseau) : le dino touche si sa tête monte jusqu'à l'oiseau.
    const overlapX = dinoRight > obsLeft && dinoLeft < obsRight;
    const obsBottom = obs.fly + (obs.fly > 0 ? 2 : 0); // 2 px de tolérance sous les ailes
    const obsTop = obs.fly + obs.height - variant.top;
    const overlapY = dinoBottom < obsTop && dinoBottom + DINO_HEAD > obsBottom;

    if (overlapX && overlapY) {
      obs.resolved = true;
      hits++;
    }
    // 2. Test d'esquive (l'obstacle est complètement passé derrière le dino sans impact)
    else if (obsRight < dinoLeft) {
      obs.resolved = true;
      dodged++;
    }
  }

  return { hits, dodged };
}