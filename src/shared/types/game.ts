export type AvatarColor =
  | '#FF4500'
  | '#2563EB'
  | '#059669'
  | '#D97706'
  | '#7C3AED'
  | '#334155'
  | '#EC4899'
  | '#14B8A6'
  | '#EAB308'
  | '#DC2626'
  | '#4F46E5'
  | '#65A30D'
  | '#0EA5E9'
  | '#78350F';
export type AvatarAntenna = 'classic' | 'compass' | 'bolt' | 'leaf' | 'heart' | 'satellite' | 'flower' | 'comet';
export type AvatarHat = 'none' | 'explorer' | 'beanie' | 'crown' | 'headphones' | 'cap' | 'wizard' | 'trophy';
export type AvatarEyes = 'classic' | 'shades' | 'monocle' | 'happy' | 'wink' | 'sleepy' | 'stars' | 'hearts';

export type AvatarConfig = {
  color: AvatarColor;
  antenna: AvatarAntenna;
  hat: AvatarHat;
  eyes: AvatarEyes;
};

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  color: '#FF4500',
  antenna: 'classic',
  hat: 'none',
  eyes: 'classic',
};

/** Rare cosmetic unlocks earned through gameplay achievements rather than Karma thresholds. */
export type RareUnlockFlags = {
  streak7: boolean;
  dailyRankOne: boolean;
};

export const DEFAULT_RARE_UNLOCK_FLAGS: RareUnlockFlags = {
  streak7: false,
  dailyRankOne: false,
};

export type MapTheme = 'osm' | 'atlas' | 'paper' | 'night';

export type LatLng = {
  lat: number;
  lng: number;
};

export type CommunityPin = {
  id: string;
  username: string;
  avatarConfig: AvatarConfig;
  lat: number;
  lng: number;
  distanceKm: number;
  timedOut: boolean;
  createdAt: string;
};

export type TargetReveal = {
  name: string;
  country: string;
  lat: number;
  lng: number;
  funFact: string;
  clue: string;
};

export type LocationEntry = {
  id: string;
  name: string;
  country: string;
  clue: string;
  lat: number;
  lng: number;
  imageUrl: string;
  funFact: string;
  sourceLabel: string;
  submittedBy?: string;
  createdAt?: string;
};

export type DailyRoundPublic = {
  id: string;
  roundIndex: number;
  clue: string;
  imageUrl: string;
  sourceLabel: string;
  submittedBy?: string;
};

export type DailyChallengeResponse = {
  date: string;
  nextResetUtc: string;
  rounds: DailyRoundPublic[];
  totalPlayersToday: number;
  communityPoolCount: number;
  /** Server-authoritative epoch ms when round 0's clock actually started — may predate this response if the player reopened the challenge. */
  roundStartedAtMs: number;
  /** True if this player already completed today's challenge — only one attempt per day is allowed. */
  alreadyPlayed: boolean;
  /** The player's locked-in result from earlier today, present only when `alreadyPlayed` is true. */
  result: CompleteRoundResponse | null;
};

export type TrainingChallengeResponse = {
  sessionId: string;
  rounds: DailyRoundPublic[];
  autoFedCount: number;
};

export type GuessRevealResponse = {
  yourResult: {
    lat: number | null;
    lng: number | null;
    distanceKm: number;
    elapsedSec: number;
    timedOut: boolean;
  };
  target: TargetReveal;
  communityPins: CommunityPin[];
  communityAverageDistanceKm: number | null;
};

export type LeaderboardEntry = {
  username: string;
  avatarConfig: AvatarConfig;
  totalDistanceKm: number;
  roundDistances: number[];
  streak: number;
  karmaEarned: number;
  totalKarma: number;
  completedAt: string;
};

export type ChampionRecord = LeaderboardEntry & { date: string };

export type LeaderboardResponse = {
  date: string;
  entries: LeaderboardEntry[];
  allTimeBest: ChampionRecord | null;
};

export type CompletedRoundRecord = {
  roundIndex: number;
  clue: string;
  imageUrl: string;
  guessResult: GuessRevealResponse['yourResult'];
  target: TargetReveal;
  communityPins: CommunityPin[];
  communityAverageDistanceKm: number | null;
};

export type CompleteRoundResponse = {
  date: string;
  entries: LeaderboardEntry[];
  allTimeBest: ChampionRecord | null;
  karmaEarned: number;
  totalKarma: number;
  rank: number;
};

export type SubmittedLocation = {
  id: string;
  name: string;
  country: string;
  clue: string;
  lat: number;
  lng: number;
  imageUrl: string;
  funFact: string;
  submittedBy: string;
  createdAt: string;
};
