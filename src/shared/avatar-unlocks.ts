import {
  DEFAULT_AVATAR_CONFIG,
  type AvatarAntenna,
  type AvatarColor,
  type AvatarConfig,
  type AvatarEyes,
  type AvatarHat,
  type RareUnlockFlags,
} from './types/game';

/** An option unlocks either at a Karma threshold, or through a rare gameplay achievement. */
export type UnlockRequirement = { type: 'karma'; amount: number } | { type: 'rare'; flag: keyof RareUnlockFlags };

function karma(amount: number): UnlockRequirement {
  return { type: 'karma', amount };
}

function rare(flag: keyof RareUnlockFlags): UnlockRequirement {
  return { type: 'rare', flag };
}

export const COLOR_UNLOCKS: Record<AvatarColor, UnlockRequirement> = {
  '#FF4500': karma(0),
  '#2563EB': karma(50),
  '#059669': karma(100),
  '#D97706': karma(150),
  '#7C3AED': karma(200),
  '#334155': karma(250),
  '#EC4899': karma(300),
  '#14B8A6': karma(350),
  '#EAB308': karma(400),
  '#DC2626': karma(450),
  '#4F46E5': karma(500),
  '#65A30D': karma(550),
  '#0EA5E9': karma(600),
  '#78350F': karma(650),
};

export const ANTENNA_UNLOCKS: Record<AvatarAntenna, UnlockRequirement> = {
  classic: karma(0),
  compass: karma(100),
  bolt: karma(200),
  leaf: karma(300),
  heart: karma(150),
  satellite: karma(250),
  flower: karma(350),
  comet: rare('streak7'),
};

export const HAT_UNLOCKS: Record<AvatarHat, UnlockRequirement> = {
  none: karma(0),
  explorer: karma(150),
  beanie: karma(300),
  crown: karma(500),
  headphones: karma(100),
  cap: karma(200),
  wizard: karma(400),
  trophy: rare('dailyRankOne'),
};

export const EYES_UNLOCKS: Record<AvatarEyes, UnlockRequirement> = {
  classic: karma(0),
  shades: karma(75),
  monocle: karma(150),
  happy: karma(250),
  wink: karma(50),
  sleepy: karma(100),
  stars: karma(200),
  hearts: karma(300),
};

export function isRequirementMet(requirement: UnlockRequirement, karmaAmount: number, rareFlags: RareUnlockFlags): boolean {
  return requirement.type === 'karma' ? karmaAmount >= requirement.amount : rareFlags[requirement.flag];
}

export function isColorUnlocked(value: AvatarColor, karmaAmount: number, rareFlags: RareUnlockFlags): boolean {
  return isRequirementMet(COLOR_UNLOCKS[value], karmaAmount, rareFlags);
}

export function isAntennaUnlocked(value: AvatarAntenna, karmaAmount: number, rareFlags: RareUnlockFlags): boolean {
  return isRequirementMet(ANTENNA_UNLOCKS[value], karmaAmount, rareFlags);
}

export function isHatUnlocked(value: AvatarHat, karmaAmount: number, rareFlags: RareUnlockFlags): boolean {
  return isRequirementMet(HAT_UNLOCKS[value], karmaAmount, rareFlags);
}

export function isEyesUnlocked(value: AvatarEyes, karmaAmount: number, rareFlags: RareUnlockFlags): boolean {
  return isRequirementMet(EYES_UNLOCKS[value], karmaAmount, rareFlags);
}

export function isAvatarConfigUnlocked(config: AvatarConfig, karmaAmount: number, rareFlags: RareUnlockFlags): boolean {
  return (
    isColorUnlocked(config.color, karmaAmount, rareFlags) &&
    isAntennaUnlocked(config.antenna, karmaAmount, rareFlags) &&
    isHatUnlocked(config.hat, karmaAmount, rareFlags) &&
    isEyesUnlocked(config.eyes, karmaAmount, rareFlags)
  );
}

/**
 * Downgrades any field the player hasn't unlocked yet back to its default,
 * so a save request can never persist a karma- or achievement-gated option
 * they don't actually have.
 */
export function enforceAvatarUnlocks(config: AvatarConfig, karmaAmount: number, rareFlags: RareUnlockFlags): AvatarConfig {
  return {
    color: isColorUnlocked(config.color, karmaAmount, rareFlags) ? config.color : DEFAULT_AVATAR_CONFIG.color,
    antenna: isAntennaUnlocked(config.antenna, karmaAmount, rareFlags) ? config.antenna : DEFAULT_AVATAR_CONFIG.antenna,
    hat: isHatUnlocked(config.hat, karmaAmount, rareFlags) ? config.hat : DEFAULT_AVATAR_CONFIG.hat,
    eyes: isEyesUnlocked(config.eyes, karmaAmount, rareFlags) ? config.eyes : DEFAULT_AVATAR_CONFIG.eyes,
  };
}
