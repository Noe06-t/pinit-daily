import { navigateTo } from '@devvit/client';
import { trpc } from './trpc';
import { createEarthHero } from './earth-hero';
import { createGameMap } from './map';
import { createGameOverView } from './gameover';
import { openAvatarModal } from './avatarmodal';
import { openLeaderboardModal } from './leaderboardmodal';
import { openSubmitModal } from './submitmodal';
import { buildAvatarSvgMarkup } from './avatar';
import { formatKm } from './format';
import { buildIconMarkup, setButtonContent } from './icons';
import { soundEngine } from './sound';
import {
  DEFAULT_AVATAR_CONFIG,
  DEFAULT_RARE_UNLOCK_FLAGS,
  type AvatarConfig,
  type CompleteRoundResponse,
  type CompletedRoundRecord,
  type DailyRoundPublic,
  type LatLng,
  type MapTheme,
  type RareUnlockFlags,
} from '../shared/types/game';
import { TRANSLATIONS } from '../shared/i18n/translations';

const titleElement = document.getElementById('title') as HTMLHeadingElement;
const counterValueElement = document.getElementById('counter-value') as HTMLSpanElement;
const avatarLauncherButton = document.getElementById('avatar-launcher-btn') as HTMLButtonElement;
const avatarLauncherPreview = document.getElementById('avatar-launcher-preview') as HTMLSpanElement;
const leaderboardLauncherButton = document.getElementById('leaderboard-launcher-btn') as HTMLButtonElement;
const submitLauncherButton = document.getElementById('submit-launcher-btn') as HTMLButtonElement;

const docsLink = document.getElementById('docs-link');
const playtestLink = document.getElementById('playtest-link');
const discordLink = document.getElementById('discord-link');

docsLink?.addEventListener('click', () => navigateTo('https://developers.reddit.com/docs'));
playtestLink?.addEventListener('click', () => navigateTo('https://www.reddit.com/r/Devvit'));
discordLink?.addEventListener('click', () => navigateTo('https://discord.com/invite/R7yu2wh9Qz'));

const labels = TRANSLATIONS.en;

let currentUsername = 'guest';
let currentKarma = 0;
let currentAvatarConfig: AvatarConfig = DEFAULT_AVATAR_CONFIG;
let currentRareFlags: RareUnlockFlags = DEFAULT_RARE_UNLOCK_FLAGS;

function refreshAvatarLauncherPreview(): void {
  avatarLauncherPreview.innerHTML = buildAvatarSvgMarkup(currentAvatarConfig, 28);
}

leaderboardLauncherButton.insertAdjacentHTML('afterbegin', buildIconMarkup('trophy', 16));
submitLauncherButton.insertAdjacentHTML('afterbegin', buildIconMarkup('map-pin', 16));

avatarLauncherButton.addEventListener('click', () => {
  soundEngine.playUiClick();
  openAvatarModal({
    labels: labels.avatarModal,
    username: currentUsername,
    avatarConfig: currentAvatarConfig,
    karma: currentKarma,
    rareFlags: currentRareFlags,
    onSave: async (config) => {
      try {
        const result = await trpc.profile.setAvatar.mutate(config);
        currentAvatarConfig = result.avatarConfig;
        refreshAvatarLauncherPreview();
      } catch (err) {
        console.error('Error saving avatar:', err);
      }
    },
  });
});

leaderboardLauncherButton.addEventListener('click', () => {
  soundEngine.playUiClick();
  trpc.leaderboard.get.query()
    .then((leaderboard) => {
      openLeaderboardModal({ labels, entries: leaderboard.entries });
    })
    .catch((err) => {
      console.error('Error fetching leaderboard:', err);
    });
});

submitLauncherButton.addEventListener('click', () => {
  soundEngine.playUiClick();
  openSubmitModal({
    labels: labels.submitModal,
    mapLabels: labels.map,
    username: currentUsername,
    avatarConfig: currentAvatarConfig,
    uploadPhoto: async (dataUrl) => {
      const result = await trpc.submissions.uploadPhoto.mutate({ image: dataUrl });
      return result.mediaUrl;
    },
    submitLocation: async (input) => {
      const result = await trpc.submissions.create.mutate(input);
      return { karmaBonus: result.karmaBonus };
    },
  });
});

async function fetchInitialData(): Promise<void> {
  try {
    const data = await trpc.init.query();
    currentUsername = data.username;
    currentKarma = data.karma;
    currentAvatarConfig = data.avatarConfig;
    currentRareFlags = data.rareFlags;
    refreshAvatarLauncherPreview();
    titleElement.textContent = `Hey ${data.username}`;
    const leaderboard = await trpc.leaderboard.get.query();
    counterValueElement.textContent = leaderboard.allTimeBest
      ? formatKm(leaderboard.allTimeBest.totalDistanceKm)
      : '—';
  } catch (err) {
    console.error('Error fetching initial data:', err);
    counterValueElement.textContent = 'Error';
  }
}

const earthHeroContainer = document.getElementById('earth-hero') as HTMLDivElement;
const overlayElement = document.querySelector('.overlay') as HTMLDivElement;
const mapViewElement = document.getElementById('map-view') as HTMLDivElement;
const mapContainerElement = document.getElementById('map-container') as HTMLDivElement;
const mapStatusElement = document.getElementById('map-status') as HTMLSpanElement;
const mapConfirmButton = document.getElementById('map-confirm-btn') as HTMLButtonElement;
const mapTimerElement = document.getElementById('map-timer') as HTMLSpanElement;
const mapHudElement = document.getElementById('map-hud') as HTMLDivElement;
const roundClueScreen = document.getElementById('round-clue-screen') as HTMLDivElement;
const roundClueImage = document.getElementById('round-clue-image') as HTMLImageElement;
const roundClueText = document.getElementById('round-clue-text') as HTMLParagraphElement;
const roundClueTimerElement = document.getElementById('round-clue-timer') as HTMLSpanElement;
const roundClueGuessButton = document.getElementById('round-clue-guess-btn') as HTMLButtonElement;
const gameOverView = document.getElementById('game-over-view') as HTMLDivElement;

roundClueGuessButton.insertAdjacentHTML('afterbegin', buildIconMarkup('map-pin', 16));

const mapLabels = labels.map;

let mapTheme: MapTheme = 'night';
let pendingGuess: LatLng | null = null;
let gameMap: ReturnType<typeof createGameMap> | null = null;
let disposeGameOverView: (() => void) | null = null;

type RoundPhase = 'loading' | 'clue' | 'placing' | 'revealed' | 'finished';

let dailyDate = '';
let dailyRounds: DailyRoundPublic[] = [];
let roundIndex: 0 | 1 = 0;
let roundStartedAt = 0;
let roundDistances: [number, number] = [0, 0];
let completedRounds: CompletedRoundRecord[] = [];
let phase: RoundPhase = 'loading';

const ROUND_DURATION_MS = 60000;
let roundTimerHandle: ReturnType<typeof setInterval> | null = null;

function clearRoundTimer(): void {
  if (roundTimerHandle !== null) {
    clearInterval(roundTimerHandle);
    roundTimerHandle = null;
  }
}

function updateTimerDisplay(remainingMs: number): void {
  const remainingSec = Math.ceil(Math.max(0, remainingMs) / 1000);
  const urgent = remainingSec <= 10;
  mapTimerElement.textContent = `${remainingSec}s`;
  mapTimerElement.classList.toggle('map-timer-urgent', urgent);
  roundClueTimerElement.textContent = `${remainingSec}s`;
  roundClueTimerElement.classList.toggle('round-clue-timer-urgent', urgent);
}

function startRoundTimer(): void {
  clearRoundTimer();
  updateTimerDisplay(ROUND_DURATION_MS);
  roundTimerHandle = setInterval(() => {
    const remainingMs = ROUND_DURATION_MS - (Date.now() - roundStartedAt);
    updateTimerDisplay(remainingMs);
    if (remainingMs <= 0) {
      clearRoundTimer();
      if (phase === 'clue') {
        beginPlacing();
      }
      if (phase === 'placing') {
        void confirmGuess();
      }
    }
  }, 250);
}

function ensureMap(): ReturnType<typeof createGameMap> {
  if (!gameMap) {
    gameMap = createGameMap(mapContainerElement, {
      theme: mapTheme,
      interactive: true,
      username: currentUsername,
      avatarConfig: currentAvatarConfig,
      labels: mapLabels,
      onSelectCoords: (coords) => {
        if (phase !== 'placing') return;
        pendingGuess = coords;
        mapConfirmButton.disabled = false;
        mapStatusElement.textContent = `Pin at ${coords.lat.toFixed(2)}, ${coords.lng.toFixed(2)}`;
        gameMap?.setGuess(coords, false);
      },
      onChangeTheme: (theme) => {
        mapTheme = theme;
        gameMap?.setTheme(theme);
      },
    });
  }
  return gameMap;
}

function startRound(index: 0 | 1, startedAtMs?: number): void {
  roundIndex = index;
  phase = 'clue';
  pendingGuess = null;
  // Round 0's clock is anchored server-side (persists across reopens so the
  // budget can't be reset by refreshing); round 1 always starts fresh within
  // the same live session, so Date.now() is accurate there.
  roundStartedAt = startedAtMs ?? Date.now();

  const map = ensureMap();
  map.setRevealTarget(null);
  map.setInteractive(false);
  map.setGuess(null, false);
  map.resetView();

  setButtonContent(mapConfirmButton, 'check', 'Confirm pin');
  mapConfirmButton.disabled = true;
  mapStatusElement.textContent = `Round ${index + 1}/2 · Place your pin!`;

  const round = dailyRounds[index];
  roundClueImage.src = round?.imageUrl ?? '';
  roundClueText.textContent = round ? `Round ${index + 1}/2` : '';

  mapHudElement.classList.add('map-hud-hidden');
  roundClueScreen.classList.remove('round-clue-screen-hidden');

  startRoundTimer();
}

function beginPlacing(): void {
  if (phase !== 'clue') return;
  phase = 'placing';
  roundClueScreen.classList.add('round-clue-screen-hidden');
  mapHudElement.classList.remove('map-hud-hidden');
  gameMap?.setInteractive(true);
}

roundClueGuessButton.addEventListener('click', () => {
  soundEngine.playUiClick();
  beginPlacing();
});

async function confirmGuess(): Promise<void> {
  if (!gameMap || phase !== 'placing') return;
  clearRoundTimer();
  if (pendingGuess) soundEngine.playUiClick();

  mapConfirmButton.disabled = true;
  mapStatusElement.textContent = 'Validating…';

  try {
    const result = await trpc.daily.guess.mutate({
      roundIndex,
      lat: pendingGuess?.lat ?? null,
      lng: pendingGuess?.lng ?? null,
    });

    phase = 'revealed';
    roundDistances[roundIndex] = result.yourResult.distanceKm;

    const round = dailyRounds[roundIndex];
    completedRounds.push({
      roundIndex,
      imageUrl: round?.imageUrl ?? '',
      guessResult: result.yourResult,
      target: result.target,
      communityPins: result.communityPins,
      communityAverageDistanceKm: result.communityAverageDistanceKm,
    });

    gameMap.setInteractive(false);
    gameMap.setGuess(pendingGuess, true);
    gameMap.setRevealTarget(result.target, result.communityPins);

    mapStatusElement.textContent = `${result.target.name}, ${result.target.country} · ${formatKm(result.yourResult.distanceKm)}`;
    mapConfirmButton.disabled = false;
    setButtonContent(mapConfirmButton, 'check', roundIndex === 0 ? 'Next round' : 'See results');
  } catch (err) {
    console.error('Error submitting guess:', err);
    mapStatusElement.textContent = 'Something went wrong, try again.';
    mapConfirmButton.disabled = false;
  }
}

async function finishDaily(): Promise<void> {
  phase = 'finished';
  mapConfirmButton.disabled = true;
  mapStatusElement.textContent = 'Saving your result…';

  try {
    const totalDistanceKm = roundDistances[0] + roundDistances[1];
    const result = await trpc.daily.complete.mutate({
      totalDistanceKm,
      roundDistances,
    });

    soundEngine.playVictory();
    showGameOver(result);
  } catch (err) {
    console.error('Error completing daily challenge:', err);
    mapStatusElement.textContent = 'Could not save your result.';
    mapConfirmButton.disabled = false;
    setButtonContent(mapConfirmButton, 'arrow-left', 'Back to globe');
  }
}

function showGameOver(result: Awaited<ReturnType<typeof trpc.daily.complete.mutate>>): void {
  mapViewElement.classList.add('map-view-hidden');
  gameOverView.classList.remove('game-over-view-hidden');

  disposeGameOverView?.();
  disposeGameOverView = createGameOverView(
    gameOverView,
    {
      username: currentUsername,
      avatarConfig: currentAvatarConfig,
      date: dailyDate,
      completedRounds,
      totalDistanceKm: roundDistances[0] + roundDistances[1],
      karmaEarned: result.karmaEarned,
      totalKarma: result.totalKarma,
      streak: result.entries.find((e) => e.username.toLowerCase() === currentUsername.toLowerCase())?.streak ?? 1,
      rank: result.rank,
      leaderboard: result.entries,
      allTimeBest: result.allTimeBest,
    },
    {
      labels,
      onBackToGlobe: () => {
        gameOverView.classList.add('game-over-view-hidden');
        closeMapView();
      },
    }
  );
}

function showAlreadyPlayed(result: CompleteRoundResponse): void {
  mapViewElement.classList.add('map-view-hidden');
  gameOverView.classList.remove('game-over-view-hidden');

  const myEntry = result.entries.find((e) => e.username.toLowerCase() === currentUsername.toLowerCase());

  disposeGameOverView?.();
  disposeGameOverView = createGameOverView(
    gameOverView,
    {
      username: currentUsername,
      avatarConfig: currentAvatarConfig,
      date: dailyDate,
      completedRounds: [],
      totalDistanceKm: myEntry?.totalDistanceKm ?? 0,
      bestRoundKm: myEntry?.roundDistances.length ? Math.round(Math.min(...myEntry.roundDistances)) : 0,
      karmaEarned: result.karmaEarned,
      totalKarma: result.totalKarma,
      streak: myEntry?.streak ?? 1,
      rank: result.rank,
      leaderboard: result.entries,
      allTimeBest: result.allTimeBest,
    },
    {
      labels,
      onBackToGlobe: () => {
        gameOverView.classList.add('game-over-view-hidden');
        closeMapView();
      },
    }
  );
}

mapConfirmButton.addEventListener('click', () => {
  if (phase === 'placing') {
    void confirmGuess();
    return;
  }
  if (phase === 'revealed') {
    soundEngine.playUiClick();
    if (roundIndex === 0) {
      startRound(1);
    } else {
      void finishDaily();
    }
  }
});

function closeMapView(): void {
  clearRoundTimer();
  roundClueScreen.classList.add('round-clue-screen-hidden');
  mapHudElement.classList.remove('map-hud-hidden');
  mapViewElement.classList.add('map-view-hidden');
  earthHeroContainer.style.display = '';
  overlayElement.style.display = '';
}

async function openMapView(): Promise<void> {
  earthHeroContainer.style.display = 'none';
  overlayElement.style.display = 'none';
  mapViewElement.classList.remove('map-view-hidden');

  gameOverView.classList.add('game-over-view-hidden');
  disposeGameOverView?.();
  disposeGameOverView = null;

  phase = 'loading';
  roundDistances = [0, 0];
  completedRounds = [];
  mapStatusElement.textContent = 'Loading today’s challenge…';
  mapConfirmButton.disabled = true;

  try {
    const daily = await trpc.daily.get.query();
    dailyDate = daily.date;
    dailyRounds = daily.rounds;
    if (daily.alreadyPlayed && daily.result) {
      showAlreadyPlayed(daily.result);
      return;
    }
    startRound(0, daily.roundStartedAtMs);
  } catch (err) {
    console.error('Error loading daily challenge:', err);
    mapStatusElement.textContent = 'Could not load today’s challenge.';
  }

  requestAnimationFrame(() => gameMap?.invalidateSize());
}

createEarthHero(earthHeroContainer, {
  onEarthClick: () => {
    void openMapView();
  },
});

void fetchInitialData();
