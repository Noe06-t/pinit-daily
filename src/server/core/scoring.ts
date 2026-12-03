import type { ChampionRecord, LeaderboardEntry } from '../../shared/types/game';

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(earthRadiusKm * c * 10) / 10;
}

/**
 * Daily-challenge Karma stays deliberately small (10-20 total) — it is the
 * only source of Karma in the game; public/private multiplayer rooms never
 * award any, by design.
 */
function computeRankKarmaBonus(rankIndex: number, totalDistanceKm: number): number {
  let karma = 10;
  if (totalDistanceKm < 250) karma += 5;
  else if (totalDistanceKm < 1000) karma += 2;

  if (rankIndex === 0) karma += 5;
  else if (rankIndex === 1) karma += 3;
  else if (rankIndex === 2) karma += 1;
  return karma;
}

export function rankLeaderboard(entries: LeaderboardEntry[]): Array<LeaderboardEntry & { rankKarmaBonus: number }> {
  const sorted = entries.slice().sort((a, b) => {
    if (a.totalDistanceKm !== b.totalDistanceKm) return a.totalDistanceKm - b.totalDistanceKm;
    return Date.parse(a.completedAt) - Date.parse(b.completedAt);
  });

  return sorted.map((entry, index) => ({
    ...entry,
    rankKarmaBonus: computeRankKarmaBonus(index, entry.totalDistanceKm),
  }));
}

export function pickAllTimeChampion(entriesByDate: Map<string, LeaderboardEntry[]>): ChampionRecord | null {
  let best: ChampionRecord | null = null;
  for (const [date, entries] of entriesByDate) {
    for (const entry of entries) {
      if (
        !best ||
        entry.totalDistanceKm < best.totalDistanceKm ||
        (entry.totalDistanceKm === best.totalDistanceKm && Date.parse(entry.completedAt) < Date.parse(best.completedAt))
      ) {
        best = { ...entry, date };
      }
    }
  }
  return best;
}
