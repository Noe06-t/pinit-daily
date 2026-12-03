import type { AvatarAntenna, AvatarConfig, AvatarEyes, AvatarHat } from '../shared/types/game';

export const AVATAR_COLORS: Array<{ value: AvatarConfig['color']; label: string }> = [
  { value: '#FF4500', label: 'Solar Orange' },
  { value: '#2563EB', label: 'Cobalt' },
  { value: '#059669', label: 'Emerald' },
  { value: '#D97706', label: 'Amber' },
  { value: '#7C3AED', label: 'Violet' },
  { value: '#334155', label: 'Slate' },
  { value: '#EC4899', label: 'Rose' },
  { value: '#14B8A6', label: 'Teal' },
  { value: '#EAB308', label: 'Gold' },
  { value: '#DC2626', label: 'Crimson' },
  { value: '#4F46E5', label: 'Indigo' },
  { value: '#65A30D', label: 'Lime' },
  { value: '#0EA5E9', label: 'Sky' },
  { value: '#78350F', label: 'Umber' },
];

export const AVATAR_ANTENNAS: Array<{ value: AvatarAntenna; label: string }> = [
  { value: 'classic', label: 'Sphere' },
  { value: 'compass', label: 'Star' },
  { value: 'bolt', label: 'Bolt' },
  { value: 'leaf', label: 'Leaf' },
  { value: 'heart', label: 'Heart' },
  { value: 'satellite', label: 'Satellite' },
  { value: 'flower', label: 'Flower' },
  { value: 'comet', label: 'Comet' },
];

export const AVATAR_HATS: Array<{ value: AvatarHat; label: string }> = [
  { value: 'none', label: 'None' },
  { value: 'explorer', label: 'Explorer' },
  { value: 'beanie', label: 'Beanie' },
  { value: 'crown', label: 'Crown' },
  { value: 'headphones', label: 'Headphones' },
  { value: 'cap', label: 'Cap' },
  { value: 'wizard', label: 'Wizard Hat' },
  { value: 'trophy', label: 'Trophy' },
];

export const AVATAR_EYES: Array<{ value: AvatarEyes; label: string }> = [
  { value: 'classic', label: 'Classic' },
  { value: 'shades', label: 'Shades' },
  { value: 'monocle', label: 'Monocle' },
  { value: 'happy', label: 'Happy' },
  { value: 'wink', label: 'Wink' },
  { value: 'sleepy', label: 'Sleepy' },
  { value: 'stars', label: 'Stars' },
  { value: 'hearts', label: 'Hearts' },
];

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildAvatarSvgMarkup(config: AvatarConfig, size = 44): string {
  const accent = config.color || '#FF4500';

  let antennaTop = `<circle cx="32" cy="7" r="3.5" fill="${accent}" stroke="#111827" stroke-width="2" />`;
  if (config.antenna === 'compass') {
    antennaTop = `<polygon points="32,2 34.2,6.5 38.8,7.2 35.4,10.4 36.2,15 32,12.8 27.8,15 28.6,10.4 25.2,7.2 29.8,6.5" fill="#F59E0B" stroke="#111827" stroke-width="1.5" />`;
  } else if (config.antenna === 'bolt') {
    antennaTop = `<polygon points="34,2 28,9.5 32.5,9.5 30,15.5 37,8 32.5,8" fill="#FACC15" stroke="#111827" stroke-width="1.4" />`;
  } else if (config.antenna === 'leaf') {
    antennaTop = `<path d="M32 11 C32 5, 39 3, 41 7 C39 11, 35 12, 32 11 Z" fill="#10B981" stroke="#111827" stroke-width="1.6" />`;
  } else if (config.antenna === 'heart') {
    antennaTop = `<path d="M32 13 C27 7, 24 2, 28.5 1 C31 0.4, 32 3, 32 3 C32 3, 33 0.4, 35.5 1 C40 2, 37 7, 32 13 Z" fill="#F472B6" stroke="#111827" stroke-width="1.5" />`;
  } else if (config.antenna === 'satellite') {
    antennaTop = `<g stroke="#111827" stroke-width="1.5"><path d="M32 2 L32 10" stroke="#111827" stroke-width="2" /><circle cx="32" cy="2.5" r="2.2" fill="#E2E8F0" /><rect x="25" y="4.5" width="5.5" height="2.4" rx="1" fill="#94A3B8" transform="rotate(-25 27.75 5.7)" /><rect x="33.5" y="4.5" width="5.5" height="2.4" rx="1" fill="#94A3B8" transform="rotate(25 36.25 5.7)" /></g>`;
  } else if (config.antenna === 'flower') {
    antennaTop = `<g stroke="#111827" stroke-width="1.3"><circle cx="32" cy="5" r="2.1" fill="#FACC15" /><circle cx="28.3" cy="7" r="2.1" fill="#F472B6" /><circle cx="35.7" cy="7" r="2.1" fill="#F472B6" /><circle cx="28.3" cy="11" r="2.1" fill="#F472B6" /><circle cx="35.7" cy="11" r="2.1" fill="#F472B6" /><circle cx="32" cy="8.3" r="2.4" fill="#FDE68A" stroke-width="1" /></g>`;
  } else if (config.antenna === 'comet') {
    antennaTop = `<g><path d="M40 2 L25 13" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round" opacity="0.55" /><path d="M37 4 L27 11" stroke="#BAE6FD" stroke-width="1.4" stroke-linecap="round" opacity="0.8" /><circle cx="40" cy="2" r="3.3" fill="#38BDF8" stroke="#111827" stroke-width="1.5" /></g>`;
  }

  let hatMarkup = '';
  if (config.hat === 'explorer') {
    hatMarkup = `
      <ellipse cx="32" cy="22" rx="18" ry="4" fill="#D4A373" stroke="#111827" stroke-width="2" />
      <path d="M21 21 C21 13, 43 13, 43 21 Z" fill="#C68B59" stroke="#111827" stroke-width="2" />
      <path d="M21 19.5 H43" stroke="#7F4F24" stroke-width="2.2" />
    `;
  } else if (config.hat === 'beanie') {
    hatMarkup = `
      <path d="M18 23 C18 12, 46 12, 46 23 Z" fill="${accent}" stroke="#111827" stroke-width="2" />
      <rect x="16" y="20" width="32" height="5" rx="2.5" fill="#FFFFFF" stroke="#111827" stroke-width="2" />
    `;
  } else if (config.hat === 'crown') {
    hatMarkup = `
      <polygon points="21,21 23,11 28.5,16 32,9 35.5,16 41,11 43,21" fill="#FBBF24" stroke="#111827" stroke-width="1.8" stroke-linejoin="round" />
    `;
  } else if (config.hat === 'headphones') {
    hatMarkup = `
      <path d="M17 24 C17 11, 47 11, 47 24" fill="none" stroke="#1F2937" stroke-width="3" />
      <rect x="12" y="22" width="7" height="11" rx="3" fill="#1F2937" stroke="#111827" stroke-width="1.5" />
      <rect x="45" y="22" width="7" height="11" rx="3" fill="#1F2937" stroke="#111827" stroke-width="1.5" />
    `;
  } else if (config.hat === 'cap') {
    hatMarkup = `
      <path d="M18 22 C18 12, 46 12, 46 22 Z" fill="${accent}" stroke="#111827" stroke-width="2" />
      <path d="M40 21 C47 21, 52 23, 52 25.5 C52 27, 47 27, 41 25.5 Z" fill="${accent}" stroke="#111827" stroke-width="1.8" />
    `;
  } else if (config.hat === 'wizard') {
    hatMarkup = `
      <ellipse cx="32" cy="23" rx="17" ry="3.3" fill="#4F46E5" stroke="#111827" stroke-width="1.8" />
      <path d="M26 22 L31 2 C31.5 0.5 33 0.8 33.3 2 L32 22 Z" fill="#6D28D9" stroke="#111827" stroke-width="1.8" stroke-linejoin="round" />
      <circle cx="30.5" cy="10" r="1.6" fill="#FACC15" />
      <circle cx="29" cy="16" r="1.3" fill="#FACC15" />
    `;
  } else if (config.hat === 'trophy') {
    hatMarkup = `
      <path d="M26 10 H38 V17 C38 21.5 34.5 24 32 24 C29.5 24 26 21.5 26 17 Z" fill="#FBBF24" stroke="#111827" stroke-width="1.8" />
      <path d="M26 11 C21 11 20 17 25.5 18.5" fill="none" stroke="#111827" stroke-width="1.8" />
      <path d="M38 11 C43 11 44 17 38.5 18.5" fill="none" stroke="#111827" stroke-width="1.8" />
      <rect x="30" y="24" width="4" height="3" fill="#FBBF24" stroke="#111827" stroke-width="1.2" />
    `;
  }

  let eyesMarkup = `
    <circle cx="25.5" cy="32.5" r="2.8" fill="${accent}" />
    <circle cx="38.5" cy="32.5" r="2.8" fill="${accent}" />
    <path d="M26 39 Q32 43 38 39" fill="none" stroke="#111827" stroke-width="2.1" stroke-linecap="round" />
  `;
  if (config.eyes === 'shades') {
    eyesMarkup = `
      <rect x="19" y="29" width="11.5" height="7" rx="2" fill="#111827" />
      <rect x="33.5" y="29" width="11.5" height="7" rx="2" fill="#111827" />
      <line x1="30.5" y1="31.5" x2="33.5" y2="31.5" stroke="#111827" stroke-width="2" />
      <path d="M27 39.5 Q32 42.5 37 39.5" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" />
    `;
  } else if (config.eyes === 'monocle') {
    eyesMarkup = `
      <circle cx="25.5" cy="32.5" r="2.6" fill="${accent}" />
      <circle cx="38.5" cy="32.5" r="2.6" fill="${accent}" />
      <circle cx="38.5" cy="32.5" r="5.3" fill="none" stroke="#D97706" stroke-width="2" />
      <line x1="43.8" y1="34" x2="45.5" y2="42" stroke="#D97706" stroke-width="1.5" />
      <path d="M26 39.5 Q32 42 37.5 39" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" />
    `;
  } else if (config.eyes === 'happy') {
    eyesMarkup = `
      <path d="M22.5 33 Q25.5 29.5 28.5 33" fill="none" stroke="#111827" stroke-width="2.3" stroke-linecap="round" />
      <path d="M35.5 33 Q38.5 29.5 41.5 33" fill="none" stroke="#111827" stroke-width="2.3" stroke-linecap="round" />
      <path d="M25 38.5 Q32 44 39 38.5" fill="none" stroke="#111827" stroke-width="2.2" stroke-linecap="round" />
    `;
  } else if (config.eyes === 'wink') {
    eyesMarkup = `
      <circle cx="25.5" cy="32.5" r="2.8" fill="${accent}" />
      <path d="M35.5 32.5 Q38.5 30 41.5 32.5" fill="none" stroke="#111827" stroke-width="2.3" stroke-linecap="round" />
      <path d="M26 39 Q32 43 38 39" fill="none" stroke="#111827" stroke-width="2.1" stroke-linecap="round" />
    `;
  } else if (config.eyes === 'sleepy') {
    eyesMarkup = `
      <path d="M22.5 32.5 H28.5" stroke="#111827" stroke-width="2.3" stroke-linecap="round" />
      <path d="M35.5 32.5 H41.5" stroke="#111827" stroke-width="2.3" stroke-linecap="round" />
      <path d="M27 40 Q32 41.5 37 40" fill="none" stroke="#111827" stroke-width="2" stroke-linecap="round" />
    `;
  } else if (config.eyes === 'stars') {
    eyesMarkup = `
      <polygon points="25.5,29.3 26.8,32 29.7,32.4 27.6,34.3 28.1,37.2 25.5,35.7 22.9,37.2 23.4,34.3 21.3,32.4 24.2,32" fill="#FACC15" stroke="#111827" stroke-width="1" />
      <polygon points="38.5,29.3 39.8,32 42.7,32.4 40.6,34.3 41.1,37.2 38.5,35.7 35.9,37.2 36.4,34.3 34.3,32.4 37.2,32" fill="#FACC15" stroke="#111827" stroke-width="1" />
      <path d="M26 39 Q32 43 38 39" fill="none" stroke="#111827" stroke-width="2.1" stroke-linecap="round" />
    `;
  } else if (config.eyes === 'hearts') {
    eyesMarkup = `
      <path d="M25.5 35 C21 31, 20 27.5, 23.5 26.4 C25 25.9, 25.5 27.8, 25.5 27.8 C25.5 27.8, 26 25.9, 27.5 26.4 C31 27.5, 30 31, 25.5 35 Z" fill="#F472B6" stroke="#111827" stroke-width="1.2" />
      <path d="M38.5 35 C34 31, 33 27.5, 36.5 26.4 C38 25.9, 38.5 27.8, 38.5 27.8 C38.5 27.8, 39 25.9, 40.5 26.4 C44 27.5, 43 31, 38.5 35 Z" fill="#F472B6" stroke="#111827" stroke-width="1.2" />
      <path d="M26 39 Q32 43 38 39" fill="none" stroke="#111827" stroke-width="2.1" stroke-linecap="round" />
    `;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none">
    <path d="M32 20 L35 12 L32 8" stroke="#111827" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />
    ${antennaTop}
    <path d="M18 57 C18 46.5, 46 46.5, 46 57 Z" fill="${accent}" stroke="#111827" stroke-width="2.2" stroke-linejoin="round" />
    <path d="M24 47.5 Q32 51.5 40 47.5" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" />
    <circle cx="14.5" cy="32.5" r="4.5" fill="#FFFFFF" stroke="#111827" stroke-width="2.2" />
    <circle cx="49.5" cy="32.5" r="4.5" fill="#FFFFFF" stroke="#111827" stroke-width="2.2" />
    <ellipse cx="32" cy="34" rx="16.5" ry="13.5" fill="#FFFFFF" stroke="#111827" stroke-width="2.3" />
    ${eyesMarkup}
    ${hatMarkup}
  </svg>`;
}

export type MapPinOptions = {
  isSelf?: boolean;
  distanceKm?: number;
  compact?: boolean;
};

export function buildMapPinHtml(username: string, config: AvatarConfig, options?: MapPinOptions): string {
  const safeName = escapeHtml(username);
  const isSelf = options?.isSelf ?? false;
  const compact = options?.compact ?? false;
  const avatarSize = compact ? 36 : 44;
  const badgeBg = isSelf ? '#111827' : '#FFFFFF';
  const badgeText = isSelf ? '#FFFFFF' : '#111827';
  const badgeBorder = isSelf ? config.color : 'rgba(17,24,39,0.22)';
  const distText =
    typeof options?.distanceKm === 'number'
      ? ` <span style="opacity:0.75;font-family:'JetBrains Mono',monospace;">· ${Math.round(options.distanceKm)} km</span>`
      : '';

  return `<div class="${isSelf ? 'animate-pin-drop' : ''}" style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);pointer-events:auto;">
    <div style="background:${badgeBg};color:${badgeText};border:1.5px solid ${badgeBorder};border-radius:6px;padding:2px 7px;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 3px 10px rgba(0,0,0,0.28);margin-bottom:2px;line-height:1.25;">
      ${safeName}${distText}
    </div>
    <div style="filter:drop-shadow(0 4px 6px rgba(0,0,0,0.32));line-height:0;">
      ${buildAvatarSvgMarkup(config, avatarSize)}
    </div>
    <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:7px solid ${isSelf ? config.color : '#111827'};margin-top:-2px;"></div>
    <div style="width:8px;height:8px;border-radius:999px;background:${isSelf ? config.color : '#FFFFFF'};border:2px solid #111827;box-shadow:0 0 0 3px rgba(15,23,42,0.22);margin-top:-1px;"></div>
  </div>`;
}

export function buildPlacementPinHtml(accentColor = '#38BDF8'): string {
  return `<div class="animate-pin-drop" style="position:relative;width:0;height:0;pointer-events:none;">
    <div style="position:absolute;left:0;top:0;width:24px;height:24px;transform:translate(-50%,-50%);border-radius:999px;border:2px solid rgba(56,189,248,0.65);background:rgba(56,189,248,0.14);box-shadow:0 0 12px rgba(56,189,248,0.45);"></div>
    <div style="position:absolute;left:0;top:0;transform:translate(-50%,-100%);filter:drop-shadow(0 5px 8px rgba(0,0,0,0.45));line-height:0;">
      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40" fill="none">
        <path d="M16 2C8.82 2 3 7.82 3 15C3 24.4 16 38 16 38C16 38 29 24.4 29 15C29 7.82 23.18 2 16 2Z" fill="${accentColor}" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="16" cy="14.5" r="5" fill="#0B1220" stroke="#FFFFFF" stroke-width="1.8"/>
        <circle cx="16" cy="14.5" r="2" fill="#FFFFFF"/>
      </svg>
    </div>
    <div style="position:absolute;left:0;top:0;width:7px;height:7px;transform:translate(-50%,-50%);border-radius:999px;background:#FFFFFF;border:2px solid #0B1220;"></div>
  </div>`;
}

export function mountRedditAvatar(container: HTMLElement, config: AvatarConfig, size = 40): void {
  container.innerHTML = buildAvatarSvgMarkup(config, size);
}
