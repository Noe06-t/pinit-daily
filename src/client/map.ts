import L from 'leaflet';
import type { AvatarConfig, CommunityPin, LatLng, MapTheme, TargetReveal } from '../shared/types/game';
import type { TranslationDict } from '../shared/i18n/translations';
import { buildMapPinHtml, buildPlacementPinHtml } from './avatar';
import { soundEngine } from './sound';

const TILE_LAYERS: Record<MapTheme, { url: string; attribution: string; className?: string }> = {
  osm: {
    url: 'https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap France &copy; OpenStreetMap contributors',
  },
  atlas: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
  },
  paper: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
  },
  // PinIt Daily's branded default: a plain dark basemap re-tinted with a CSS
  // filter (see .pinit-tile-branded) toward the navy/gold palette, since
  // self-hosting real custom vector tiles isn't viable for a Devvit app.
  night: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ',
    className: 'pinit-tile-branded',
  },
};

const MAP_THEMES: MapTheme[] = ['osm', 'atlas', 'paper', 'night'];

function escapePopup(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export type GameMapOptions = {
  theme: MapTheme;
  interactive: boolean;
  username: string;
  avatarConfig: AvatarConfig;
  labels: TranslationDict['map'];
  initialCenter?: [number, number];
  initialZoom?: number;
  onSelectCoords?: (coords: LatLng) => void;
  onChangeTheme?: (theme: MapTheme) => void;
};

export type GameMap = {
  setTheme(theme: MapTheme): void;
  setInteractive(interactive: boolean): void;
  setGuess(coords: LatLng | null, confirmed: boolean): void;
  setRevealTarget(target: TargetReveal | null, communityPins?: CommunityPin[]): void;
  resetView(): void;
  invalidateSize(): void;
  dispose(): void;
};

export function createGameMap(container: HTMLElement, options: GameMapOptions): GameMap {
  let theme = options.theme;
  let interactive = options.interactive;
  let guessCoords: LatLng | null = null;
  let guessConfirmed = false;

  const mapContainer = document.createElement('div');
  mapContainer.className = `pinit-map-canvas map-theme-${theme}`;
  mapContainer.style.width = '100%';
  mapContainer.style.height = '100%';
  mapContainer.style.cursor = interactive ? 'crosshair' : 'grab';
  container.appendChild(mapContainer);

  const map = L.map(mapContainer, {
    center: options.initialCenter ?? [24, 12],
    zoom: options.initialZoom ?? 2,
    minZoom: 2,
    maxZoom: 18,
    worldCopyJump: true,
    zoomControl: false,
  });

  L.control.zoom({ position: 'bottomright' }).addTo(map);
  // Drops Leaflet's default branding prefix (incl. the Ukraine-flag link) from
  // the attribution control while keeping the tile providers' required credit.
  map.attributionControl.setPrefix(false);

  let tileLayer = L.tileLayer(TILE_LAYERS[theme].url, {
    attribution: TILE_LAYERS[theme].attribution,
    className: TILE_LAYERS[theme].className,
    maxZoom: 19,
  }).addTo(map);

  const overlayGroup = L.layerGroup().addTo(map);
  let guessMarker: L.Marker | null = null;

  map.on('click', (e: L.LeafletMouseEvent) => {
    if (!interactive || !options.onSelectCoords) return;
    const wrapped = e.latlng.wrap();
    soundEngine.playPinDrop();
    options.onSelectCoords({ lat: wrapped.lat, lng: wrapped.lng });
  });

  let themeSwitcher: HTMLDivElement | null = null;
  if (options.onChangeTheme) {
    themeSwitcher = document.createElement('div');
    themeSwitcher.className =
      'holo-panel holo-panel-blur pinit-map-theme-switcher';
    themeSwitcher.setAttribute('role', 'group');
    themeSwitcher.setAttribute('aria-label', options.labels.styleAria);

    for (const themeKey of MAP_THEMES) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = options.labels[themeKey];
      button.className = `pinit-map-theme-btn${themeKey === theme ? ' holo-btn-accent' : ''}`;
      button.addEventListener('click', () => {
        soundEngine.playUiClick();
        options.onChangeTheme?.(themeKey);
      });
      themeSwitcher.appendChild(button);
    }
    container.appendChild(themeSwitcher);
  }

  function refreshThemeSwitcher(): void {
    if (!themeSwitcher) return;
    const buttons = themeSwitcher.querySelectorAll('button');
    buttons.forEach((button, index) => {
      const themeKey = MAP_THEMES[index];
      button.classList.toggle('holo-btn-accent', themeKey === theme);
    });
  }

  const resizeObserver = new ResizeObserver(() => {
    map.invalidateSize();
  });
  resizeObserver.observe(mapContainer);

  function renderGuessMarker(): void {
    if (guessMarker) {
      map.removeLayer(guessMarker);
      guessMarker = null;
    }
    if (!guessCoords) return;

    const showConfirmedAvatar = guessConfirmed || !interactive;
    const icon = L.divIcon({
      className: 'pinit-avatar-marker',
      html: showConfirmedAvatar
        ? buildMapPinHtml(options.username, options.avatarConfig, { isSelf: true })
        : buildPlacementPinHtml(options.avatarConfig.color),
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });
    guessMarker = L.marker([guessCoords.lat, guessCoords.lng], {
      icon,
      zIndexOffset: 1000,
    }).addTo(map);
  }

  return {
    setTheme(nextTheme: MapTheme): void {
      theme = nextTheme;
      mapContainer.classList.remove('map-theme-osm', 'map-theme-atlas', 'map-theme-paper', 'map-theme-night');
      mapContainer.classList.add(`map-theme-${theme}`);
      map.removeLayer(tileLayer);
      tileLayer = L.tileLayer(TILE_LAYERS[theme].url, {
        attribution: TILE_LAYERS[theme].attribution,
        className: TILE_LAYERS[theme].className,
        maxZoom: 19,
      }).addTo(map);
      tileLayer.bringToBack();
      refreshThemeSwitcher();
    },

    setInteractive(nextInteractive: boolean): void {
      interactive = nextInteractive;
      mapContainer.style.cursor = interactive ? 'crosshair' : 'grab';
      renderGuessMarker();
    },

    setGuess(coords: LatLng | null, confirmed: boolean): void {
      guessCoords = coords;
      guessConfirmed = confirmed;
      renderGuessMarker();
    },

    setRevealTarget(target: TargetReveal | null, communityPins: CommunityPin[] = []): void {
      overlayGroup.clearLayers();
      if (!target) return;

      const targetLatLng = L.latLng(target.lat, target.lng);
      const boundsPoints: L.LatLng[] = [targetLatLng];

      const targetHtml = `<div class="animate-pin-drop" style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div style="background:#10B981;color:#052E16;border:2px solid #FFFFFF;border-radius:7px;padding:3px 10px;font-size:12px;font-weight:800;white-space:nowrap;box-shadow:0 6px 16px rgba(16,185,129,0.45);margin-bottom:4px;">
          ${escapePopup(target.name)}
        </div>
        <div style="width:22px;height:22px;border-radius:999px;background:#10B981;border:3px solid #FFFFFF;box-shadow:0 3px 10px rgba(0,0,0,0.45);"></div>
      </div>`;

      const targetIcon = L.divIcon({
        className: 'pinit-target-marker',
        html: targetHtml,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });
      L.marker(targetLatLng, { icon: targetIcon, zIndexOffset: 900 }).addTo(overlayGroup);

      if (guessCoords) {
        const guessLatLng = L.latLng(guessCoords.lat, guessCoords.lng);
        boundsPoints.push(guessLatLng);
        L.polyline([guessLatLng, targetLatLng], {
          color: '#F59E0B',
          weight: 3,
          dashArray: '7 7',
          opacity: 0.92,
        }).addTo(overlayGroup);
      }

      for (const pin of communityPins) {
        if (pin.username.toLowerCase() === options.username.toLowerCase()) continue;
        const pinLatLng = L.latLng(pin.lat, pin.lng);
        boundsPoints.push(pinLatLng);

        const icon = L.divIcon({
          className: 'pinit-avatar-marker',
          html: buildMapPinHtml(pin.username, pin.avatarConfig, {
            isSelf: false,
            distanceKm: pin.distanceKm,
            compact: true,
          }),
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });

        const marker = L.marker(pinLatLng, { icon, zIndexOffset: 500 }).addTo(overlayGroup);
        marker.bindPopup(
          `<div><strong>${escapePopup(pin.username)}</strong><br/>${escapePopup(options.labels.distance)}: <span style="font-family:'JetBrains Mono',monospace;color:#F59E0B;">${pin.distanceKm} km</span></div>`
        );
      }

      const firstBoundsPoint = boundsPoints[0];
      if (boundsPoints.length === 1 && firstBoundsPoint) {
        map.setView(firstBoundsPoint, 6, { animate: true });
      } else {
        const bounds = L.latLngBounds(boundsPoints);
        map.fitBounds(bounds, { padding: [64, 64], maxZoom: 8, animate: true });
      }
    },

    resetView(): void {
      map.setView(options.initialCenter ?? [24, 12], options.initialZoom ?? 2, { animate: true });
    },

    invalidateSize(): void {
      map.invalidateSize();
    },

    dispose(): void {
      resizeObserver.disconnect();
      map.remove();
      themeSwitcher?.remove();
      mapContainer.remove();
    },
  };
}
