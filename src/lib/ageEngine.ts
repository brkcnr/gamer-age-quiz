import { GLOBAL_GAMES } from '../data/games';
import type { GameItem } from '../data/games';

const CURRENT_YEAR = 2026;
export const TOTAL_ROUNDS = 10;
export const GAMES_PER_ROUND = 9;

export interface AgePredictionResult {
  estimatedAge: number;
  birthYear: number;
  ageRange: [number, number];
  confidence: number;
  eraArchetypeKey: 'arcade_pioneer' | '90s_legend' | 'internet_cafe_king' | 'hd_generation' | 'esports_native' | 'gen_z_pro';
  dominantEraLabel: string;
  selectedGames: GameItem[];
  oldestGame: GameItem | null;
  newestGame: GameItem | null;
  eraDistribution: {
    label: string;
    percentage: number;
  }[];
}

/**
 * Creates a random seed for one quiz session.
 * A different seed means a different 90-game selection out of the 193-game pool.
 */
export function createSessionSeed(): number {
  return Math.floor(Math.random() * 0x7fffffff);
}

/** Small deterministic PRNG so a single run stays reproducible but runs differ. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function random() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Weighted random pick without replacement. */
function weightedSample(items: { game: GameItem; score: number }[], count: number, random: () => number): GameItem[] {
  const pool = [...items];
  const picked: GameItem[] = [];

  while (picked.length < count && pool.length > 0) {
    const totalWeight = pool.reduce((acc, item) => acc + Math.pow(Math.max(item.score, 0.05), 2), 0);
    let ticket = random() * totalWeight;
    let index = pool.length - 1;

    for (let i = 0; i < pool.length; i++) {
      ticket -= Math.pow(Math.max(pool[i].score, 0.05), 2);
      if (ticket <= 0) {
        index = i;
        break;
      }
    }

    picked.push(pool[index].game);
    pool.splice(index, 1);
  }

  return picked;
}

/**
 * Computes current estimated birth year based on picked games so far.
 * If no games picked yet, returns default pivot (1996 -> age 30).
 */
export function estimateCurrentBirthYear(pickedIds: Set<string>, shownIds: Set<string>): {
  birthYear: number;
  spread: number;
} {
  const pickedGames = GLOBAL_GAMES.filter((g) => pickedIds.has(g.id));

  if (pickedGames.length === 0) {
    // If user skipped everything shown so far, check if we showed old games that they skipped
    const shownGames = GLOBAL_GAMES.filter((g) => shownIds.has(g.id));
    if (shownGames.length > 0) {
      const avgShownBirth = shownGames.reduce((acc, g) => acc + g.peakBirthYear, 0) / shownGames.length;
      // Nudge toward younger if they skipped older games
      return {
        birthYear: avgShownBirth < 1995 ? 2002 : 1995,
        spread: 14,
      };
    }
    return { birthYear: 1995, spread: 15 };
  }

  let weightedSum = 0;
  let totalWeight = 0;

  // Sort picked games by peakBirthYear (oldest first)
  const sortedByAge = [...pickedGames].sort((a, b) => a.peakBirthYear - b.peakBirthYear);

  sortedByAge.forEach((game, idx) => {
    // Give slightly higher weight to a person's earliest formative games!
    // Because an older gamer still plays Elden Ring or GTA 5,
    // but a 16-year-old almost never played Red Alert 2, Sensible Soccer or Monkey Island.
    const formativeMultiplier = idx < Math.ceil(sortedByAge.length * 0.45) ? 1.55 : 0.85;
    const weight = game.specificity * formativeMultiplier;

    weightedSum += game.peakBirthYear * weight;
    totalWeight += weight;
  });

  const meanBirthYear = weightedSum / totalWeight;

  // Calculate standard deviation / spread to know how wide to cast the next round
  const variance =
    pickedGames.reduce((acc, g) => acc + Math.pow(g.peakBirthYear - meanBirthYear, 2), 0) /
    pickedGames.length;
  const stdDev = Math.sqrt(variance);

  return {
    birthYear: Math.round(meanBirthYear),
    spread: Math.max(4, Math.min(12, stdDev || 8)),
  };
}

const ERA_ORDER: GameItem['eraTag'][] = [
  '80s',
  '90s',
  '00s-early',
  '00s-late',
  '10s-early',
  '10s-late',
  '20s',
];

/**
 * Selects 9 games for the next screen (roundIndex 0..9)
 * Round 0: broad, recognizable anchors — one per era — so the era is detected fast.
 * Round 1..6: adaptive narrowing around the estimated birth year + boundary probes.
 * Round 7..9: high-specificity "tie-breaker" games within their generation.
 *
 * `seed` makes each playthrough show a different selection out of the full pool.
 */
export function getNextRoundGames(
  roundIndex: number,
  pickedIds: Set<string>,
  shownIds: Set<string>,
  seed: number = 1
): GameItem[] {
  const available = GLOBAL_GAMES.filter((g) => !shownIds.has(g.id));
  if (available.length <= GAMES_PER_ROUND) {
    return [...available].sort((a, b) => a.year - b.year);
  }

  const random = mulberry32((seed ^ Math.imul(roundIndex + 1, 0x9e3779b1)) >>> 0);

  // ---------------------------------------------------------------
  // Round 0: one recognizable game from every era + 2 random extras
  // ---------------------------------------------------------------
  if (roundIndex === 0) {
    const selected: GameItem[] = [];
    const usedIds = new Set<string>();

    for (const era of shuffle(ERA_ORDER, random)) {
      if (selected.length >= GAMES_PER_ROUND) break;
      const eraPool = available.filter((g) => g.eraTag === era && !usedIds.has(g.id));
      if (eraPool.length === 0) continue;

      // Prefer widely-known games (lower specificity = broad appeal) for the first screen
      const recognizable = eraPool.filter((g) => g.specificity <= 2.2);
      const pool = recognizable.length > 0 ? recognizable : eraPool;
      const game = pool[Math.floor(random() * pool.length)];

      selected.push(game);
      usedIds.add(game.id);
    }

    // Fill any remaining slots with random picks across the whole pool
    const rest = shuffle(
      available.filter((g) => !usedIds.has(g.id)),
      random
    );
    for (const game of rest) {
      if (selected.length >= GAMES_PER_ROUND) break;
      selected.push(game);
      usedIds.add(game.id);
    }

    return selected.sort((a, b) => a.year - b.year);
  }

  const { birthYear, spread } = estimateCurrentBirthYear(pickedIds, shownIds);

  // Dynamic target window narrows as rounds progress
  const roundProgress = roundIndex / (TOTAL_ROUNDS - 1); // 0.0 to 1.0
  const windowWidth = Math.max(4, spread * (1.25 - roundProgress * 0.65));

  // Score each available game for how informative it is at this stage
  const scored = available.map((game) => {
    const distance = Math.abs(game.peakBirthYear - birthYear);
    // Gaussian proximity score
    const proximityScore = Math.exp(-(distance * distance) / (2 * windowWidth * windowWidth));
    // Specificity bonus increases in later rounds
    const specificityBonus = game.specificity * (0.4 + roundProgress * 0.6);
    // Seeded jitter keeps repeated runs fresh without hurting accuracy
    const jitter = random() * 0.7;

    return {
      game,
      distance,
      score: proximityScore * 2.2 + specificityBonus + jitter,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  const selected: GameItem[] = [];
  const usedIds = new Set<string>();

  // 7 games sampled from a wider band of good candidates, so two playthroughs
  // with similar picks still surface a noticeably different set of games.
  const candidatePool = scored.slice(0, 36);
  for (const game of weightedSample(candidatePool, 7, random)) {
    if (selected.length >= GAMES_PER_ROUND) break;
    if (usedIds.has(game.id)) continue;
    selected.push(game);
    usedIds.add(game.id);
  }

  // Probe 1: slightly older than the current estimate (are they older than we think?)
  const olderTarget = birthYear - (4 + Math.floor(random() * 4));
  const olderProbe = shuffle(
    available.filter((g) => !usedIds.has(g.id) && g.peakBirthYear < birthYear - 2),
    random
  ).sort(
    (a, b) => Math.abs(a.peakBirthYear - olderTarget) - Math.abs(b.peakBirthYear - olderTarget)
  )[0];

  if (olderProbe && selected.length < GAMES_PER_ROUND) {
    selected.push(olderProbe);
    usedIds.add(olderProbe.id);
  }

  // Probe 2: slightly younger than the current estimate
  const youngerTarget = birthYear + (4 + Math.floor(random() * 4));
  const youngerProbe = shuffle(
    available.filter((g) => !usedIds.has(g.id) && g.peakBirthYear > birthYear + 2),
    random
  ).sort(
    (a, b) => Math.abs(a.peakBirthYear - youngerTarget) - Math.abs(b.peakBirthYear - youngerTarget)
  )[0];

  if (youngerProbe && selected.length < GAMES_PER_ROUND) {
    selected.push(youngerProbe);
    usedIds.add(youngerProbe.id);
  }

  // Fill remaining slots from the remaining candidate pool
  for (const item of scored) {
    if (selected.length >= GAMES_PER_ROUND) break;
    if (!usedIds.has(item.game.id)) {
      selected.push(item.game);
      usedIds.add(item.game.id);
    }
  }

  // Final safety fill from anything left, so a screen never shows fewer than 9 cards
  if (selected.length < GAMES_PER_ROUND) {
    for (const game of shuffle(available, random)) {
      if (selected.length >= GAMES_PER_ROUND) break;
      if (!usedIds.has(game.id)) {
        selected.push(game);
        usedIds.add(game.id);
      }
    }
  }

  // Sort the 9 cards by release year so the grid feels chronological
  return selected.sort((a, b) => a.year - b.year);
}

/**
 * Final calculation after 10 rounds
 */
export function calculateFinalGameAge(
  pickedIds: Set<string>,
  shownIds: Set<string>
): AgePredictionResult {
  const selectedGames = GLOBAL_GAMES.filter((g) => pickedIds.has(g.id));
  const { birthYear: rawBirthYear } = estimateCurrentBirthYear(pickedIds, shownIds);

  // Fine-tune based on total game count & earliest classics picked
  let finalBirthYear = rawBirthYear;

  if (selectedGames.length > 0) {
    const sortedByPeak = [...selectedGames].sort((a, b) => a.peakBirthYear - b.peakBirthYear);
    // Take the 25th percentile birth year (formative childhood era) and blend with weighted mean
    const p25Index = Math.floor(sortedByPeak.length * 0.25);
    const formativeBirthYear = sortedByPeak[p25Index].peakBirthYear;

    finalBirthYear = Math.round(rawBirthYear * 0.58 + formativeBirthYear * 0.42);
  }

  // Clamp reasonable gamer age between 13 and 56
  const estimatedAge = Math.max(13, Math.min(56, CURRENT_YEAR - finalBirthYear));
  const clampedBirthYear = CURRENT_YEAR - estimatedAge;

  // Confidence calculation
  const countFactor = Math.min(1, selectedGames.length / 12);
  const confidence = Math.round(72 + countFactor * 24);

  const margin = selectedGames.length >= 10 ? 2 : 3;
  const ageRange: [number, number] = [
    Math.max(12, estimatedAge - margin),
    Math.min(60, estimatedAge + margin),
  ];

  // Determine Archetype Key
  let eraArchetypeKey: AgePredictionResult['eraArchetypeKey'] = 'internet_cafe_king';
  let dominantEraLabel = '2000s Golden Era';

  if (estimatedAge >= 42) {
    eraArchetypeKey = 'arcade_pioneer';
    dominantEraLabel = '80s & Early 90s Pioneer';
  } else if (estimatedAge >= 35) {
    eraArchetypeKey = '90s_legend';
    dominantEraLabel = '90s Console & DOS Legend';
  } else if (estimatedAge >= 29) {
    eraArchetypeKey = 'internet_cafe_king';
    dominantEraLabel = 'Early 2000s LAN & PS2 Era';
  } else if (estimatedAge >= 25) {
    eraArchetypeKey = 'hd_generation';
    dominantEraLabel = 'Late 2000s HD & MMORPG Era';
  } else if (estimatedAge >= 20) {
    eraArchetypeKey = 'esports_native';
    dominantEraLabel = '2010s Esports & Open-World Era';
  } else {
    eraArchetypeKey = 'gen_z_pro';
    dominantEraLabel = 'Modern Battle Royale & Gen-Z Era';
  }

  // Oldest & Newest picked games
  const sortedByRelease = [...selectedGames].sort((a, b) => a.year - b.year);
  const oldestGame = sortedByRelease[0] ?? null;
  const newestGame = sortedByRelease[sortedByRelease.length - 1] ?? null;

  // Era breakdown percentages
  const buckets = {
    '1980 - 1995': 0,
    '1996 - 2004': 0,
    '2005 - 2013': 0,
    '2014 - 2026': 0,
  };

  selectedGames.forEach((g) => {
    if (g.year <= 1995) buckets['1980 - 1995']++;
    else if (g.year <= 2004) buckets['1996 - 2004']++;
    else if (g.year <= 2013) buckets['2005 - 2013']++;
    else buckets['2014 - 2026']++;
  });

  const totalPicked = Math.max(1, selectedGames.length);
  const eraDistribution = Object.entries(buckets).map(([label, count]) => ({
    label,
    percentage: Math.round((count / totalPicked) * 100),
  }));

  return {
    estimatedAge,
    birthYear: clampedBirthYear,
    ageRange,
    confidence,
    eraArchetypeKey,
    dominantEraLabel,
    selectedGames,
    oldestGame,
    newestGame,
    eraDistribution,
  };
}
