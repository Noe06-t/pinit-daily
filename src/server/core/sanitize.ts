import type { AvatarAntenna, AvatarColor, AvatarConfig, AvatarEyes, AvatarHat } from '../../shared/types/game';
import { DEFAULT_AVATAR_CONFIG } from '../../shared/types/game';

const ALLOWED_COLORS: AvatarColor[] = [
  '#FF4500',
  '#2563EB',
  '#059669',
  '#D97706',
  '#7C3AED',
  '#334155',
  '#EC4899',
  '#14B8A6',
  '#EAB308',
  '#DC2626',
  '#4F46E5',
  '#65A30D',
  '#0EA5E9',
  '#78350F',
];
const ALLOWED_ANTENNAS: AvatarAntenna[] = ['classic', 'compass', 'bolt', 'leaf', 'heart', 'satellite', 'flower', 'comet'];
const ALLOWED_HATS: AvatarHat[] = ['none', 'explorer', 'beanie', 'crown', 'headphones', 'cap', 'wizard', 'trophy'];
const ALLOWED_EYES: AvatarEyes[] = ['classic', 'shades', 'monocle', 'happy', 'wink', 'sleepy', 'stars', 'hearts'];

type UnknownAvatarFields = {
  color?: unknown;
  antenna?: unknown;
  hat?: unknown;
  eyes?: unknown;
};

export function sanitizeAvatarConfig(input: UnknownAvatarFields | undefined): AvatarConfig {
  const color = ALLOWED_COLORS.find((value) => value === input?.color) ?? DEFAULT_AVATAR_CONFIG.color;
  const antenna = ALLOWED_ANTENNAS.find((value) => value === input?.antenna) ?? DEFAULT_AVATAR_CONFIG.antenna;
  const hat = ALLOWED_HATS.find((value) => value === input?.hat) ?? DEFAULT_AVATAR_CONFIG.hat;
  const eyes = ALLOWED_EYES.find((value) => value === input?.eyes) ?? DEFAULT_AVATAR_CONFIG.eyes;
  return { color, antenna, hat, eyes };
}

export function clampLat(value: number): number {
  return Math.max(-85, Math.min(85, value));
}

export function clampLng(value: number): number {
  return Math.max(-180, Math.min(180, value));
}

export function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getNextResetUtc(): string {
  const now = new Date();
  const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
  return next.toISOString();
}
