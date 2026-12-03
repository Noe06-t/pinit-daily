import { redis } from '@devvit/web/server';
import {
  DEFAULT_RARE_UNLOCK_FLAGS,
  type AvatarConfig,
  type CommunityPin,
  type LeaderboardEntry,
  type LocationEntry,
  type RareUnlockFlags,
  type SubmittedLocation,
} from '../../shared/types/game';

const MAX_SUBMISSIONS = 200;
const MAX_TRAINING_SESSIONS_TTL_SECONDS = 60 * 60 * 6;

function karmaKey(username: string): string {
  return `pinit:karma:${username.toLowerCase()}`;
}

function guessesKey(date: string, roundIndex: number): string {
  return `pinit:guesses:${date}:${roundIndex}`;
}

function leaderboardKey(date: string): string {
  return `pinit:leaderboard:${date}`;
}

const SUBMISSIONS_KEY = 'pinit:submissions';
const LEADERBOARD_DATES_KEY = 'pinit:leaderboard-dates';

export async function getKarma(username: string): Promise<number> {
  const raw = await redis.get(karmaKey(username));
  return raw ? parseInt(raw, 10) : 0;
}

export async function addKarma(username: string, amount: number): Promise<number> {
  return redis.incrBy(karmaKey(username), amount);
}

export async function getSubmissions(): Promise<SubmittedLocation[]> {
  const raw = await redis.get(SUBMISSIONS_KEY);
  if (!raw) return [];
  const parsed = JSON.parse(raw) as SubmittedLocation[];
  return Array.isArray(parsed) ? parsed : [];
}

export async function addSubmission(entry: SubmittedLocation): Promise<void> {
  const current = await getSubmissions();
  current.push(entry);
  const trimmed = current.slice(-MAX_SUBMISSIONS);
  await redis.set(SUBMISSIONS_KEY, JSON.stringify(trimmed));
}

export async function getRoundGuesses(date: string, roundIndex: number): Promise<CommunityPin[]> {
  const all = await redis.hGetAll(guessesKey(date, roundIndex));
  return Object.values(all).map((raw) => JSON.parse(raw) as CommunityPin);
}

export async function upsertRoundGuess(date: string, roundIndex: number, guess: CommunityPin): Promise<void> {
  await redis.hSet(guessesKey(date, roundIndex), {
    [guess.username.toLowerCase()]: JSON.stringify(guess),
  });
}

export async function getLeaderboard(date: string): Promise<LeaderboardEntry[]> {
  const all = await redis.hGetAll(leaderboardKey(date));
  return Object.values(all).map((raw) => JSON.parse(raw) as LeaderboardEntry);
}

export async function upsertLeaderboardEntry(date: string, entry: LeaderboardEntry): Promise<void> {
  await redis.hSet(leaderboardKey(date), {
    [entry.username.toLowerCase()]: JSON.stringify(entry),
  });
  await redis.zAdd(LEADERBOARD_DATES_KEY, { member: date, score: Date.parse(`${date}T00:00:00Z`) });
}

export async function getAllLeaderboardDates(): Promise<string[]> {
  const members = await redis.zRange(LEADERBOARD_DATES_KEY, 0, -1);
  return members.map((entry) => entry.member);
}

/** Dev/testing helper: clears one player's leaderboard entry, round guesses and round-start clocks for a given day so they can replay it. */
export async function devResetPlayerDay(username: string, date: string): Promise<void> {
  const lower = username.toLowerCase();
  await Promise.all([
    redis.hDel(leaderboardKey(date), [lower]),
    redis.hDel(guessesKey(date, 0), [lower]),
    redis.hDel(guessesKey(date, 1), [lower]),
    redis.del(roundStartKey(`${username}:${date}:0`)),
    redis.del(roundStartKey(`${username}:${date}:1`)),
  ]);
}

function streakKey(username: string): string {
  return `pinit:streak:${username.toLowerCase()}`;
}

export async function getAndUpdateStreak(username: string, todayUtc: string): Promise<number> {
  const raw = await redis.get(streakKey(username));
  const stored = raw ? (JSON.parse(raw) as { lastDate: string; streak: number }) : null;

  if (stored?.lastDate === todayUtc) {
    return stored.streak;
  }

  const yesterday = new Date(Date.parse(`${todayUtc}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  const nextStreak = stored?.lastDate === yesterday ? stored.streak + 1 : 1;
  await redis.set(streakKey(username), JSON.stringify({ lastDate: todayUtc, streak: nextStreak }));
  return nextStreak;
}

function avatarKey(username: string): string {
  return `pinit:avatar:${username.toLowerCase()}`;
}

export async function getAvatarConfig(username: string): Promise<AvatarConfig | null> {
  const raw = await redis.get(avatarKey(username));
  if (!raw) return null;
  return JSON.parse(raw) as AvatarConfig;
}

export async function setAvatarConfig(username: string, config: AvatarConfig): Promise<void> {
  await redis.set(avatarKey(username), JSON.stringify(config));
}

function rareFlagsKey(username: string): string {
  return `pinit:rare-unlocks:${username.toLowerCase()}`;
}

export async function getRareFlags(username: string): Promise<RareUnlockFlags> {
  const raw = await redis.get(rareFlagsKey(username));
  if (!raw) return DEFAULT_RARE_UNLOCK_FLAGS;
  const parsed = JSON.parse(raw) as Partial<RareUnlockFlags>;
  return { ...DEFAULT_RARE_UNLOCK_FLAGS, ...parsed };
}

/** Sets a rare achievement flag (idempotent) and returns the player's updated flags. */
export async function markRareFlag(username: string, flag: keyof RareUnlockFlags): Promise<RareUnlockFlags> {
  const current = await getRareFlags(username);
  if (current[flag]) return current;
  const next = { ...current, [flag]: true };
  await redis.set(rareFlagsKey(username), JSON.stringify(next));
  return next;
}

const ROUND_START_TTL_SECONDS = 60 * 10;

function roundStartKey(scope: string): string {
  return `pinit:round-start:${scope}`;
}

/** Records "now" as a round's start time the first time it's called for a given scope; later calls are no-ops and return the original timestamp. */
export async function markRoundStart(scope: string): Promise<number> {
  const key = roundStartKey(scope);
  const existing = await redis.get(key);
  if (existing) return parseInt(existing, 10);

  const startedAt = Date.now();
  await redis.set(key, String(startedAt));
  await redis.expire(key, ROUND_START_TTL_SECONDS);
  return startedAt;
}

export async function getRoundStart(scope: string): Promise<number | null> {
  const raw = await redis.get(roundStartKey(scope));
  return raw ? parseInt(raw, 10) : null;
}

export async function saveTrainingSession(sessionId: string, rounds: LocationEntry[]): Promise<void> {
  await redis.set(`pinit:training:${sessionId}`, JSON.stringify(rounds));
  await redis.expire(`pinit:training:${sessionId}`, MAX_TRAINING_SESSIONS_TTL_SECONDS);
}

export async function getTrainingSession(sessionId: string): Promise<LocationEntry[] | null> {
  const raw = await redis.get(`pinit:training:${sessionId}`);
  if (!raw) return null;
  return JSON.parse(raw) as LocationEntry[];
}
