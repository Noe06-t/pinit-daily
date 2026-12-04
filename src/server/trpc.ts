import { initTRPC, TRPCError } from '@trpc/server';
import { context, media, reddit } from '@devvit/web/server';
import type {
  AvatarConfig,
  ChampionRecord,
  CommunityPin,
  CompleteRoundResponse,
  DailyChallengeResponse,
  GuessRevealResponse,
  LeaderboardEntry,
  LeaderboardResponse,
  LocationEntry,
  SubmittedLocation,
  TrainingChallengeResponse,
} from '../shared/types/game';
import { DEFAULT_AVATAR_CONFIG } from '../shared/types/game';
import { enforceAvatarUnlocks } from '../shared/avatar-unlocks';
import { CATALOG_SIZE, catalogEntryForSlot, dayIndexSinceEpoch, pickRandomCatalogEntry, refreshFromWikipedia } from './core/locations';
import { enforceRateLimit } from './core/rate-limit';
import { haversineKm, pickAllTimeChampion, rankLeaderboard } from './core/scoring';
import { clampLat, clampLng, getNextResetUtc, getTodayUtc, sanitizeAvatarConfig } from './core/sanitize';
import {
  addKarma,
  addSubmission,
  getAllLeaderboardDates,
  getAndUpdateStreak,
  getAvatarConfig,
  getKarma,
  getLeaderboard,
  getRareFlags,
  getRoundGuesses,
  getSubmissions,
  getTrainingSession,
  markRareFlag,
  markRoundStart,
  saveTrainingSession,
  setAvatarConfig,
  upsertLeaderboardEntry,
  upsertRoundGuess,
} from './core/store';

const ROUND_TIME_LIMIT_SECONDS = 60;
const ROUND_TIME_GRACE_SECONDS = 5;

async function getPlayerAvatar(username: string): Promise<AvatarConfig> {
  return (await getAvatarConfig(username)) ?? DEFAULT_AVATAR_CONFIG;
}

export type TrpcContext = {
  postId: string;
  username: string;
};

export const createContext = async (): Promise<TrpcContext> => {
  const { postId } = context;
  if (!postId) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'postId is required but missing from context',
    });
  }
  const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
  return { postId, username };
};

const t = initTRPC.context<TrpcContext>().create();

export const router = t.router;
export const publicProcedure = t.procedure;

function parseRoundIndex(value: unknown): 0 | 1 {
  return Number(value) === 1 ? 1 : 0;
}

type GuessInput = {
  roundIndex: 0 | 1;
  lat: number | null;
  lng: number | null;
};

function parseGuessInput(raw: unknown): GuessInput {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const lat = typeof body.lat === 'number' && Number.isFinite(body.lat) ? clampLat(body.lat) : null;
  const lng = typeof body.lng === 'number' && Number.isFinite(body.lng) ? clampLng(body.lng) : null;
  return {
    roundIndex: parseRoundIndex(body.roundIndex),
    lat,
    lng,
  };
}

/**
 * Server-authoritative timing for a round: elapsed time is derived from the
 * Redis-recorded start timestamp (set on `daily.get`/round transition), never
 * from client input, so a tampered client can't fake a fast or on-time guess.
 */
async function resolveServerTiming(scope: string): Promise<{ elapsedSec: number; timedOut: boolean }> {
  const startedAt = await markRoundStart(scope);
  const elapsedSec = Math.max(0, (Date.now() - startedAt) / 1000);
  const timedOut = elapsedSec > ROUND_TIME_LIMIT_SECONDS + ROUND_TIME_GRACE_SECONDS;
  return { elapsedSec: Math.min(elapsedSec, ROUND_TIME_LIMIT_SECONDS), timedOut };
}

type TrainingGuessInput = GuessInput & { sessionId: string };

function parseTrainingGuessInput(raw: unknown): TrainingGuessInput {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    ...parseGuessInput(raw),
    sessionId: String(body.sessionId ?? ''),
  };
}

function trainingRoundScope(sessionId: string, username: string, roundIndex: number): string {
  return `training:${sessionId}:${roundIndex}:${username.toLowerCase()}`;
}

type CompleteInput = {
  totalDistanceKm: number;
  roundDistances: [number, number];
};

function parseCompleteInput(raw: unknown): CompleteInput {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawDistances = Array.isArray(body.roundDistances) ? body.roundDistances : [0, 0];
  const d0 = Math.max(0, Math.round((Number(rawDistances[0]) || 0) * 10) / 10);
  const d1 = Math.max(0, Math.round((Number(rawDistances[1]) || 0) * 10) / 10);
  return {
    totalDistanceKm: Math.max(0, Math.round((Number(body.totalDistanceKm) || 0) * 10) / 10),
    roundDistances: [d0, d1],
  };
}

type SubmissionInput = {
  name: string;
  country: string;
  lat: number;
  lng: number;
  imageUrl: string;
  funFact: string;
};

function parseSubmissionInput(raw: unknown): SubmissionInput {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    name: String(body.name ?? '').trim().slice(0, 60),
    country: String(body.country ?? '').trim().slice(0, 50) || 'World',
    lat: clampLat(Number(body.lat)),
    lng: clampLng(Number(body.lng)),
    imageUrl: String(body.imageUrl ?? '').trim(),
    funFact: String(body.funFact ?? '').trim().slice(0, 220),
  };
}

const MAX_UPLOAD_DATA_URL_LENGTH = 28_000_000; // ~20MB file, base64-inflated

function parseUploadPhotoInput(raw: unknown): { image: string } {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const image = String(body.image ?? '');
  if (!image.startsWith('data:image/')) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid image data.' });
  }
  if (image.length > MAX_UPLOAD_DATA_URL_LENGTH) {
    throw new TRPCError({ code: 'BAD_REQUEST', message: 'Image is too large (max ~20MB).' });
  }
  return { image };
}

function parseSetAvatarInput(raw: unknown): AvatarConfig {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return sanitizeAvatarConfig(body);
}

const MAX_COMMENT_LENGTH = 2000;

function parsePostCommentInput(raw: unknown): { text: string } {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return { text: String(body.text ?? '').trim().slice(0, MAX_COMMENT_LENGTH) };
}

function isPostId(value: string): value is `t3_${string}` {
  return value.startsWith('t3_');
}

function safeModulo(value: number, size: number): number {
  return ((value % size) + size) % size;
}

/** Catalog/admin entries use the Wikimedia-only image proxy; player-submitted photos are hosted on Reddit's own media CDN via `media.upload()`. */
function isAllowedSubmissionImageUrl(url: string): boolean {
  if (url.startsWith('/api/image-proxy?url=')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.redd.it');
  } catch {
    return false;
  }
}

/**
 * Hybrid location source for the daily challenge, in priority order:
 *   1. Validated player submissions (tier 1) — rotated so every submission is
 *      eventually surfaced, reserved for round 0 whenever any exist.
 *   2. The static 120-location Wikidata catalog (tier 3 safety net), cycled
 *      sequentially two-per-day so a full 60-day rotation never repeats.
 * Round 1 always comes from the catalog so the zero-repeat cycle holds even
 * when the community submission pool is empty.
 */
/** Community-submitted locations take priority over the Wikipedia/catalog pool; falls back to catalog when there aren't enough distinct submissions to fill both slots without repeating the same one twice in a day. */
function dueSubmissionForSlot(submissions: SubmittedLocation[], dayIndex: number, slot: 0 | 1): SubmittedLocation | undefined {
  if (submissions.length === 0) return undefined;
  if (slot === 1 && submissions.length < 2) return undefined;
  return submissions[safeModulo(dayIndex * 2 + slot, submissions.length)];
}

async function getDailyTargets(date: string): Promise<[LocationEntry, LocationEntry]> {
  const submissions = await getSubmissions();
  const dayIndex = dayIndexSinceEpoch(date);

  const dueFirst = dueSubmissionForSlot(submissions, dayIndex, 0);
  const dueSecond = dueSubmissionForSlot(submissions, dayIndex, 1);
  const first = dueFirst ? submissionToLocation(dueFirst) : catalogEntryForSlot(dayIndex, 0);
  const second = dueSecond ? submissionToLocation(dueSecond) : catalogEntryForSlot(dayIndex, 1);

  return [first, second];
}

function submissionToLocation(submission: SubmittedLocation): LocationEntry {
  return {
    id: submission.id,
    name: submission.name,
    country: submission.country,
    lat: submission.lat,
    lng: submission.lng,
    imageUrl: submission.imageUrl,
    funFact: submission.funFact,
    sourceLabel: `u/${submission.submittedBy}`,
    submittedBy: submission.submittedBy,
  };
}

async function getAllEntriesByDate(): Promise<Map<string, LeaderboardEntry[]>> {
  const dates = await getAllLeaderboardDates();
  const entriesByDate = new Map<string, LeaderboardEntry[]>();
  await Promise.all(
    dates.map(async (date) => {
      entriesByDate.set(date, await getLeaderboard(date));
    })
  );
  return entriesByDate;
}

function computeAllTimeBest(entriesByDate: Map<string, LeaderboardEntry[]>): ChampionRecord | null {
  const rankedByDate = new Map<string, LeaderboardEntry[]>();
  for (const [date, entries] of entriesByDate) {
    rankedByDate.set(date, rankLeaderboard(entries));
  }
  return pickAllTimeChampion(rankedByDate);
}

export const appRouter = router({
  init: publicProcedure.query(async ({ ctx }) => {
    const [karma, avatarConfig, rareFlags] = await Promise.all([
      getKarma(ctx.username),
      getPlayerAvatar(ctx.username),
      getRareFlags(ctx.username),
    ]);
    return { postId: ctx.postId, username: ctx.username, karma, avatarConfig, rareFlags };
  }),

  profile: router({
    get: publicProcedure.query(async ({ ctx }) => {
      const [karma, avatarConfig, rareFlags] = await Promise.all([
        getKarma(ctx.username),
        getPlayerAvatar(ctx.username),
        getRareFlags(ctx.username),
      ]);
      return { username: ctx.username, karma, avatarConfig, rareFlags };
    }),

    setAvatar: publicProcedure.input(parseSetAvatarInput).mutation(async ({ ctx, input }) => {
      await enforceRateLimit(ctx.username, { action: 'profile.setAvatar', limit: 20, windowSeconds: 60 });
      const [karma, rareFlags] = await Promise.all([getKarma(ctx.username), getRareFlags(ctx.username)]);
      const avatarConfig = enforceAvatarUnlocks(input, karma, rareFlags);
      await setAvatarConfig(ctx.username, avatarConfig);
      return { avatarConfig, karma };
    }),
  }),

  daily: router({
    get: publicProcedure.query(async ({ ctx }): Promise<DailyChallengeResponse> => {
      const date = getTodayUtc();
      const [first, second] = await getDailyTargets(date);
      const submissions = await getSubmissions();

      // One attempt per player per day: if they've already completed today,
      // skip starting a new round clock and hand back their locked-in result
      // instead so the client can show it rather than letting them replay.
      const existingEntries = await getLeaderboard(date);
      const myEntry = existingEntries.find((e) => e.username.toLowerCase() === ctx.username.toLowerCase());

      let alreadyPlayedResult: CompleteRoundResponse | null = null;
      if (myEntry) {
        const ranked = rankLeaderboard(existingEntries).map(({ rankKarmaBonus, ...entry }) => ({
          ...entry,
          karmaEarned: rankKarmaBonus,
        }));
        const rank = ranked.findIndex((e) => e.username.toLowerCase() === ctx.username.toLowerCase()) + 1;
        alreadyPlayedResult = {
          date,
          entries: ranked,
          allTimeBest: computeAllTimeBest(await getAllEntriesByDate()),
          karmaEarned: myEntry.karmaEarned,
          totalKarma: myEntry.totalKarma,
          rank,
        };
      }

      // Marks the server-authoritative clock for round 0; a no-op if the
      // player already started it (e.g. a page refresh mid-round) — in that
      // case the original start time is returned so the client's own
      // countdown can stay in sync with the server instead of resetting to
      // a fresh 60s on every reopen.
      const roundStartedAtMs = myEntry ? 0 : await markRoundStart(`${ctx.username}:${date}:0`);
      const rounds = [first, second].map((loc, idx) => ({
        id: loc.id,
        roundIndex: idx,
        imageUrl: loc.imageUrl,
        sourceLabel: loc.sourceLabel,
        submittedBy: loc.submittedBy,
      }));

      const [round0Guesses, round1Guesses] = await Promise.all([
        getRoundGuesses(date, 0),
        getRoundGuesses(date, 1),
      ]);
      const uniquePlayers = new Set<string>();
      [...round0Guesses, ...round1Guesses].forEach((g) => uniquePlayers.add(g.username.toLowerCase()));

      return {
        date,
        nextResetUtc: getNextResetUtc(),
        rounds,
        totalPlayersToday: uniquePlayers.size,
        communityPoolCount: CATALOG_SIZE + submissions.length,
        roundStartedAtMs,
        alreadyPlayed: Boolean(myEntry),
        result: alreadyPlayedResult,
      };
    }),

    guess: publicProcedure.input(parseGuessInput).mutation(async ({ ctx, input }): Promise<GuessRevealResponse> => {
      await enforceRateLimit(ctx.username, { action: 'daily.guess', limit: 20, windowSeconds: 60 });

      const date = getTodayUtc();
      const [first, second] = await getDailyTargets(date);
      const target = input.roundIndex === 0 ? first : second;

      const { elapsedSec, timedOut } = await resolveServerTiming(`${ctx.username}:${date}:${input.roundIndex}`);
      const hasCoords = input.lat !== null && input.lng !== null && !timedOut;
      const distanceKm = hasCoords ? haversineKm(input.lat as number, input.lng as number, target.lat, target.lng) : 20015;

      if (hasCoords) {
        const guess: CommunityPin = {
          id: `${ctx.username}-${Date.now()}`,
          username: ctx.username,
          avatarConfig: await getPlayerAvatar(ctx.username),
          lat: input.lat as number,
          lng: input.lng as number,
          distanceKm,
          timedOut,
          createdAt: new Date().toISOString(),
        };
        await upsertRoundGuess(date, input.roundIndex, guess);
      }

      if (input.roundIndex === 0) {
        // Start round 1's server clock the moment round 0 resolves, matching
        // the client's immediate transition to the next round.
        await markRoundStart(`${ctx.username}:${date}:1`);
      }

      const communityPins = await getRoundGuesses(date, input.roundIndex);
      const communityAverageDistanceKm =
        communityPins.length > 0
          ? Math.round((communityPins.reduce((acc, g) => acc + g.distanceKm, 0) / communityPins.length) * 10) / 10
          : null;

      return {
        yourResult: {
          lat: hasCoords ? input.lat : null,
          lng: hasCoords ? input.lng : null,
          distanceKm,
          elapsedSec,
          timedOut,
        },
        target: {
          name: target.name,
          country: target.country,
          lat: target.lat,
          lng: target.lng,
          funFact: target.funFact,
        },
        communityPins,
        communityAverageDistanceKm,
      };
    }),

    complete: publicProcedure
      .input(parseCompleteInput)
      .mutation(async ({ ctx, input }): Promise<CompleteRoundResponse> => {
        await enforceRateLimit(ctx.username, { action: 'daily.complete', limit: 10, windowSeconds: 60 });

        const date = getTodayUtc();
        const existingEntries = await getLeaderboard(date);
        const alreadyPlayedToday = existingEntries.some((e) => e.username.toLowerCase() === ctx.username.toLowerCase());
        if (alreadyPlayedToday) {
          throw new TRPCError({ code: 'FORBIDDEN', message: "You've already played today's challenge." });
        }
        const streak = await getAndUpdateStreak(ctx.username, date);
        const avatarConfig = await getPlayerAvatar(ctx.username);

        const record: LeaderboardEntry = {
          username: ctx.username,
          avatarConfig,
          totalDistanceKm: input.totalDistanceKm,
          roundDistances: input.roundDistances,
          streak,
          karmaEarned: 0,
          totalKarma: await getKarma(ctx.username),
          completedAt: new Date().toISOString(),
        };

        const merged = [...existingEntries.filter((e) => e.username.toLowerCase() !== ctx.username.toLowerCase()), record];
        const ranked = rankLeaderboard(merged);
        const playerRank = ranked.findIndex((e) => e.username.toLowerCase() === ctx.username.toLowerCase());
        const karmaEarned = playerRank >= 0 ? (ranked[playerRank]?.rankKarmaBonus ?? 25) : 25;

        await addKarma(ctx.username, karmaEarned);

        if (streak >= 7) {
          await markRareFlag(ctx.username, 'streak7');
        }
        if (playerRank === 0) {
          await markRareFlag(ctx.username, 'dailyRankOne');
        }

        const finalized: LeaderboardEntry[] = ranked.map(({ rankKarmaBonus, ...entry }) => ({
          ...entry,
          karmaEarned: rankKarmaBonus,
          totalKarma: Math.max(entry.totalKarma, rankKarmaBonus),
        }));

        await Promise.all(finalized.map((entry) => upsertLeaderboardEntry(date, entry)));
        const allTimeBest = computeAllTimeBest(await getAllEntriesByDate());
        const totalKarma = await getKarma(ctx.username);

        return {
          date,
          entries: finalized,
          allTimeBest,
          karmaEarned,
          totalKarma,
          rank: playerRank + 1,
        };
      }),

    postResultComment: publicProcedure.input(parsePostCommentInput).mutation(async ({ ctx, input }) => {
      await enforceRateLimit(ctx.username, { action: 'daily.postResultComment', limit: 5, windowSeconds: 3600 });

      if (!input.text) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Nothing to post.' });
      }
      if (!isPostId(ctx.postId)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid post context.' });
      }

      // Prefer posting as the player; if the user hasn't granted (or the
      // platform rejects) the runAs:'USER' permission, fall back to posting
      // as the app so the action still visibly succeeds either way.
      try {
        const comment = await reddit.submitComment({ id: ctx.postId, text: input.text, runAs: 'USER' });
        return { commentId: comment.id, postedAs: 'user' as const };
      } catch (err) {
        console.error('submitComment runAs:USER failed, falling back to APP:', err);
        const comment = await reddit.submitComment({ id: ctx.postId, text: input.text, runAs: 'APP' });
        return { commentId: comment.id, postedAs: 'app' as const };
      }
    }),
  }),

  leaderboard: router({
    get: publicProcedure.query(async (): Promise<LeaderboardResponse> => {
      const date = getTodayUtc();
      const entries = await getLeaderboard(date);
      const ranked = rankLeaderboard(entries).map(({ rankKarmaBonus, ...entry }) => ({
        ...entry,
        karmaEarned: rankKarmaBonus,
      }));
      const allTimeBest = computeAllTimeBest(await getAllEntriesByDate());
      return { date, entries: ranked, allTimeBest };
    }),
  }),

  training: router({
    start: publicProcedure.mutation(async ({ ctx }): Promise<TrainingChallengeResponse> => {
      await enforceRateLimit(ctx.username, { action: 'training.start', limit: 10, windowSeconds: 60 });

      const sessionId = `tr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      // Training sessions favor variety: try a live Wikipedia refresh (tier 2)
      // of a random catalog pick first, falling back to the static (tier 3)
      // entry unchanged if the free API is slow or unreachable.
      const picks = [pickRandomCatalogEntry(), pickRandomCatalogEntry()];
      const rounds = await Promise.all(picks.map((entry) => refreshFromWikipedia(entry)));

      await saveTrainingSession(sessionId, rounds);
      await markRoundStart(trainingRoundScope(sessionId, ctx.username, 0));

      return {
        sessionId,
        autoFedCount: CATALOG_SIZE,
        rounds: rounds.map((loc, idx) => ({
          id: loc.id,
          roundIndex: idx,
          imageUrl: loc.imageUrl,
          sourceLabel: loc.sourceLabel,
          submittedBy: loc.submittedBy,
        })),
      };
    }),

    guess: publicProcedure
      .input(parseTrainingGuessInput)
      .mutation(async ({ ctx, input }): Promise<GuessRevealResponse> => {
        await enforceRateLimit(ctx.username, { action: 'training.guess', limit: 30, windowSeconds: 60 });

        const rounds = await getTrainingSession(input.sessionId);
        const target = rounds?.[input.roundIndex];
        if (!target) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Training session not found' });
        }

        const { elapsedSec, timedOut } = await resolveServerTiming(
          trainingRoundScope(input.sessionId, ctx.username, input.roundIndex)
        );
        const hasCoords = input.lat !== null && input.lng !== null && !timedOut;
        const distanceKm = hasCoords
          ? haversineKm(input.lat as number, input.lng as number, target.lat, target.lng)
          : 20015;

        if (input.roundIndex === 0) {
          await markRoundStart(trainingRoundScope(input.sessionId, ctx.username, 1));
        }

        return {
          yourResult: {
            lat: hasCoords ? input.lat : null,
            lng: hasCoords ? input.lng : null,
            distanceKm,
            elapsedSec,
            timedOut,
          },
          target: {
            name: target.name,
            country: target.country,
            lat: target.lat,
            lng: target.lng,
            funFact: target.funFact,
          },
          communityPins: [],
          communityAverageDistanceKm: null,
        };
      }),
  }),

  submissions: router({
    list: publicProcedure.query(async (): Promise<SubmittedLocation[]> => {
      const submissions = await getSubmissions();
      return submissions.slice().reverse();
    }),

    uploadPhoto: publicProcedure.input(parseUploadPhotoInput).mutation(async ({ ctx, input }) => {
      await enforceRateLimit(ctx.username, { action: 'submissions.uploadPhoto', limit: 5, windowSeconds: 3600 });
      try {
        const uploaded = await media.upload({ url: input.image, type: 'image' });
        return { mediaUrl: uploaded.mediaUrl };
      } catch {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Unable to upload that image.' });
      }
    }),

    create: publicProcedure.input(parseSubmissionInput).mutation(async ({ ctx, input }) => {
      await enforceRateLimit(ctx.username, { action: 'submissions.create', limit: 5, windowSeconds: 3600 });

      if (!input.name || !Number.isFinite(input.lat) || !Number.isFinite(input.lng)) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Location name and coordinates are required.',
        });
      }
      if (!isAllowedSubmissionImageUrl(input.imageUrl)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid image URL.' });
      }

      const entry: SubmittedLocation = {
        id: `ugc-${Date.now()}`,
        name: input.name,
        country: input.country,
        lat: input.lat,
        lng: input.lng,
        imageUrl: input.imageUrl,
        funFact: input.funFact || `Submitted by u/${ctx.username}.`,
        submittedBy: ctx.username,
        createdAt: new Date().toISOString(),
      };

      await addSubmission(entry);
      const totalKarma = await addKarma(ctx.username, 5);

      return { submission: entry, karmaBonus: 5, totalKarma };
    }),
  }),
});

export type AppRouter = typeof appRouter;
