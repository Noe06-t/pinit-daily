import type { LocationEntry } from '../../shared/types/game';
import { WIKIDATA_CATALOG } from './catalog';

export const CATALOG_SIZE = WIKIDATA_CATALOG.length;

const CATALOG_EPOCH_UTC = Date.parse('2024-01-01T00:00:00Z');

export function dayIndexSinceEpoch(dateUtc: string): number {
  const dayMs = Date.parse(`${dateUtc}T00:00:00Z`);
  return Math.floor((dayMs - CATALOG_EPOCH_UTC) / 86400000);
}

/**
 * Tier 3 safety net: a static 120-location pack sourced from Wikidata, cycled
 * sequentially two-per-day with zero repeats across a 60-day rotation.
 */
export function catalogEntryForSlot(dayIndex: number, slot: 0 | 1): LocationEntry {
  const index = (((dayIndex * 2 + slot) % CATALOG_SIZE) + CATALOG_SIZE) % CATALOG_SIZE;
  return WIKIDATA_CATALOG[index] ?? WIKIDATA_CATALOG[0] ?? FALLBACK_LOCATION;
}

export function pickRandomCatalogEntry(): LocationEntry {
  const index = Math.floor(Math.random() * CATALOG_SIZE);
  return WIKIDATA_CATALOG[index] ?? WIKIDATA_CATALOG[0] ?? FALLBACK_LOCATION;
}

const FALLBACK_LOCATION: LocationEntry = {
  id: 'fallback-null-island',
  name: 'Null Island',
  country: 'International Waters',
  clue: 'Origin',
  lat: 0,
  lng: 0,
  imageUrl: '',
  funFact: 'The catalog was briefly empty, so you landed at the equator-meridian intersection.',
  sourceLabel: 'PinIt Daily',
};

/**
 * Tier 2 "free API" refresh: re-fetches a live Wikipedia summary for the given
 * location's title to pick up a fresher image/coordinates. Falls back to the
 * static (tier 3) entry unchanged if Wikipedia is slow or unreachable.
 */
export async function refreshFromWikipedia(entry: LocationEntry): Promise<LocationEntry> {
  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(entry.name)}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(url, {
      headers: { 'User-Agent': 'PinItDaily/1.0 (Devvit app)' },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return entry;

    const data = (await res.json()) as {
      coordinates?: { lat?: number; lon?: number };
      thumbnail?: { source?: string };
    };
    const lat = data.coordinates?.lat;
    const lng = data.coordinates?.lon;
    const imgSrc = data.thumbnail?.source;
    if (typeof lat !== 'number' || typeof lng !== 'number' || !imgSrc) return entry;

    return {
      ...entry,
      lat,
      lng,
      imageUrl: `/api/image-proxy?url=${encodeURIComponent(imgSrc)}`,
      sourceLabel: 'Wikipedia',
    };
  } catch {
    return entry;
  }
}

/**
 * Tier 2 "free API" lookup for a specific Wikipedia page, used by the player
 * submission flow when someone searches Wikipedia for a place to submit.
 */
export async function resolveWikiSearchLocation(pageTitle: string): Promise<LocationEntry | null> {
  try {
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pageTitle)}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const res = await fetch(url, {
      headers: { 'User-Agent': 'PinItDaily/1.0 (Devvit app)' },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return null;

    const data = (await res.json()) as {
      title?: string;
      coordinates?: { lat?: number; lon?: number };
      thumbnail?: { source?: string };
      originalimage?: { source?: string };
    };
    const lat = data.coordinates?.lat;
    const lng = data.coordinates?.lon;
    const imgSrc = data.thumbnail?.source ?? data.originalimage?.source;
    if (typeof lat !== 'number' || typeof lng !== 'number' || !imgSrc) return null;

    return {
      id: `wiki-${pageTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      name: data.title ?? pageTitle,
      country: '',
      clue: pageTitle.split(/\s+/)[0] ?? pageTitle,
      lat,
      lng,
      imageUrl: `/api/image-proxy?url=${encodeURIComponent(imgSrc)}`,
      funFact: '',
      sourceLabel: 'Wikipedia',
    };
  } catch {
    return null;
  }
}
