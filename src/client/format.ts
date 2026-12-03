export function formatKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  if (km < 100) return `${km.toFixed(1)} km`;
  return `${Math.round(km).toLocaleString('en-US')} km`;
}

export function getEmojiForDistance(distanceKm: number, timedOutNoPin: boolean): string {
  if (timedOutNoPin) return '⬛';
  if (distanceKm <= 100) return '\u{1F7E9}';
  if (distanceKm <= 750) return '\u{1F7E8}';
  if (distanceKm <= 2500) return '\u{1F7E7}';
  return '\u{1F7E5}';
}
