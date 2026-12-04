import { GLOBAL_GAMES, GameItem } from '../data/games';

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
    // but a 16-year-old almost never played Red Alert 2, Midtown Madness 2, or Sensible Soccer.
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

/**
 * Selects 9 games for the next screen (roundIndex 0..9)
 * Round 0 & 1: Broad spectrum across all decades to detect the player's era quickly.
 * Round 2..6: Adaptive narrowing around the player's estimated birth year + boundary probes.
 * Round 7..9: High-specificity "tie-breaker" games within their generation.
 */
export function getNextRoundGames(
  roundIndex: number,
  pickedIds: Set<string>,
  shownIds: Set<string>
): GameItem[] {
  const available = GLOBAL_GAMES.filter((g) => !shownIds.has(g.id));
  if (available.length <= GAMES_PER_ROUND) {
    return available;
  }

  // Round 0: Broad anchor games spanning 1985 to 2023
  if (roundIndex === 0) {
    const anchorIds = [
      'super-mario-bros',
      'doom-1993',
      'age-of-empires-2',
      'counter-strike-16',
      'gta-san-andreas',
      'cod-4-mw',
      'minecraft',
      'fortnite',
      'valorant',
    ];
    const anchors = anchorIds
      .map((id) => available.find((g) => g.id === id))
      .filter((g): g is GameItem => Boolean(g));
    if (anchors.length === GAMES_PER_ROUND) return anchors;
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
    // Small deterministic-like jitter for variety
    const jitter = (Math.sin(game.year * 17 + roundIndex * 31) + 1) * 0.08;

    return {
      game,
      distance,
      score: proximityScore * 2.2 + specificityBonus + jitter,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  // Pick top 7 closest/most informative games, plus 2 boundary probe games (1 slightly older, 1 slightly younger)
  const selected: GameItem[] = [];
  const usedIds = new Set<string>();

  for (const item of scored) {
    if (selected.length >= 7) break;
    selected.push(item.game);
    usedIds.add(item.game.id);
  }

  // Probe 1: slightly older than current estimate (to test if they are older than we think)
  const olderProbe = available
    .filter((g) => !usedIds.has(g.id) && g.peakBirthYear < birthYear - 2)
    .sort((a, b) => Math.abs(a.peakBirthYear - (birthYear - 5)) - Math.abs(b.peakBirthYear - (birthYear - 5)))[0];

  if (olderProbe && selected.length < GAMES_PER_ROUND) {
    selected.push(olderProbe);
    usedIds.add(olderProbe.id);
  }

  // Probe 2: slightly younger than current estimate
  const youngerProbe = available
    .filter((g) => !usedIds.has(g.id) && g.peakBirthYear > birthYear + 2)
    .sort((a, b) => Math.abs(a.peakBirthYear - (birthYear + 5)) - Math.abs(b.peakBirthYear - (birthYear + 5)))[0];

  if (youngerProbe && selected.length < GAMES_PER_ROUND) {
    selected.push(youngerProbe);
    usedIds.add(youngerProbe.id);
  }

  // Fill remaining slots if needed
  for (const item of scored) {
    if (selected.length >= GAMES_PER_ROUND) break;
    if (!usedIds.has(item.game.id)) {
      selected.push(item.game);
      usedIds.add(item.game.id);
    }
  }

  // Sort the 9 cards nicely by release year or mixed so it doesn't look biased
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
