import type { TranslationDict } from '../shared/i18n/translations';
import type { AvatarConfig, ChampionRecord, CompletedRoundRecord, LeaderboardEntry } from '../shared/types/game';
import { animateCountUp } from './animate';
import { buildAvatarSvgMarkup } from './avatar';
import { formatKm, getEmojiForDistance } from './format';
import { setButtonContent } from './icons';
import { soundEngine } from './sound';
import { trpc } from './trpc';

export type GameOverData = {
  username: string;
  avatarConfig: AvatarConfig;
  date: string;
  completedRounds: CompletedRoundRecord[];
  totalDistanceKm: number;
  karmaEarned: number;
  totalKarma: number;
  streak: number;
  rank: number | null;
  leaderboard: LeaderboardEntry[];
  allTimeBest: ChampionRecord | null;
  /** Overrides the best-round computation when `completedRounds` is empty (e.g. reopening an already-played result). */
  bestRoundKm?: number;
};

export type GameOverOptions = {
  labels: TranslationDict;
  onBackToGlobe: () => void;
};

function buildShareText(data: GameOverData, labels: TranslationDict): string {
  const lines = [labels.share.header(data.date, data.username)];

  data.completedRounds.forEach((round) => {
    const emoji = getEmojiForDistance(round.guessResult.distanceKm, round.guessResult.lat === null);
    const distText = round.guessResult.lat === null ? labels.reveal.timeUp : formatKm(round.guessResult.distanceKm);
    lines.push(labels.share.roundLine(round.roundIndex + 1, distText, emoji));
  });

  lines.push(labels.share.footerStats(formatKm(data.totalDistanceKm), data.karmaEarned, Math.max(1, data.streak)));
  lines.push(labels.share.invite);
  return lines.filter(Boolean).join('\n');
}

function rankColorClass(index: number): string {
  if (index === 0) return 'rank-gold';
  if (index === 1) return 'rank-silver';
  if (index === 2) return 'rank-bronze';
  return 'rank-plain';
}

export function createGameOverView(container: HTMLElement, data: GameOverData, options: GameOverOptions): () => void {
  container.innerHTML = '';
  const labels = options.labels;

  const summaryPanel = document.createElement('div');
  summaryPanel.className = 'holo-panel holo-panel-blur holo-corners gameover-summary';

  const metaRow = document.createElement('div');
  metaRow.className = 'gameover-meta';
  const metaParts = [labels.hud.dailyChallenge(data.date), labels.gameOver.roundsCompleted];
  if (data.rank) metaParts.push(labels.gameOver.currentRank(data.rank));
  metaRow.textContent = metaParts.join(' · ');
  summaryPanel.appendChild(metaRow);

  const heading = document.createElement('h1');
  heading.className = 'gameover-heading';
  heading.textContent = `${labels.gameOver.totalDistance}: ${formatKm(data.totalDistanceKm)}`;
  summaryPanel.appendChild(heading);

  const statsGrid = document.createElement('div');
  statsGrid.className = 'holo-surface-inset gameover-stats';
  statsGrid.innerHTML = `
    <div>
      <p class="gameover-stat-label">${labels.gameOver.karmaEarned}</p>
      <p class="gameover-stat-value gameover-stat-amber">+${data.karmaEarned}</p>
    </div>
    <div>
      <p class="gameover-stat-label">${labels.gameOver.bestRound}</p>
      <p class="gameover-stat-value"><span id="gameover-best-round-value">0</span> km</p>
    </div>
    <div>
      <p class="gameover-stat-label">${labels.gameOver.streak}</p>
      <p class="gameover-stat-value gameover-stat-emerald">${Math.max(1, data.streak)}d</p>
    </div>
  `;
  summaryPanel.appendChild(statsGrid);

  const bestRoundKm =
    data.bestRoundKm ??
    (data.completedRounds.length > 0 ? Math.round(Math.min(...data.completedRounds.map((r) => r.guessResult.distanceKm))) : 0);
  const bestRoundValueElement = statsGrid.querySelector<HTMLSpanElement>('#gameover-best-round-value');
  if (bestRoundValueElement) animateCountUp(bestRoundValueElement, 0, bestRoundKm, 1100);

  const actionsRow = document.createElement('div');
  actionsRow.className = 'gameover-actions';

  const copyButton = document.createElement('button');
  copyButton.type = 'button';
  copyButton.className = 'holo-btn-primary gameover-action-btn';
  setButtonContent(copyButton, 'copy', labels.gameOver.copyResult);
  copyButton.addEventListener('click', () => {
    soundEngine.playUiClick();
    void navigator.clipboard
      .writeText(buildShareText(data, labels))
      .then(() => {
        setButtonContent(copyButton, 'check', labels.gameOver.copied);
        setTimeout(() => {
          setButtonContent(copyButton, 'copy', labels.gameOver.copyResult);
        }, 2500);
      })
      .catch(() => {
        /* clipboard unavailable, ignore */
      });
  });
  actionsRow.appendChild(copyButton);

  const postCommentButton = document.createElement('button');
  postCommentButton.type = 'button';
  postCommentButton.className = 'holo-btn-accent gameover-action-btn';
  setButtonContent(postCommentButton, 'send', labels.gameOver.postComment);
  postCommentButton.addEventListener('click', () => {
    soundEngine.playUiClick();
    postCommentButton.disabled = true;
    setButtonContent(postCommentButton, 'send', labels.gameOver.posting);

    trpc.daily.postResultComment
      .mutate({ text: buildShareText(data, labels) })
      .then(() => {
        setButtonContent(postCommentButton, 'check', labels.gameOver.posted);
      })
      .catch((err) => {
        console.error('[PinIt] postResultComment failed:', err);
        setButtonContent(postCommentButton, 'send', labels.gameOver.postFailed);
        postCommentButton.disabled = false;
      });
  });
  actionsRow.appendChild(postCommentButton);

  const backButton = document.createElement('button');
  backButton.type = 'button';
  backButton.className = 'holo-btn-secondary gameover-action-btn';
  setButtonContent(backButton, 'arrow-left', 'Back to globe');
  backButton.addEventListener('click', () => {
    soundEngine.playUiClick();
    options.onBackToGlobe();
  });
  actionsRow.appendChild(backButton);

  summaryPanel.appendChild(actionsRow);
  container.appendChild(summaryPanel);

  const roundsPanel = document.createElement('div');
  roundsPanel.className = 'holo-panel holo-panel-blur holo-corners gameover-rounds';

  for (const round of data.completedRounds) {
    const roundCard = document.createElement('div');
    roundCard.className = 'holo-surface-inset gameover-round-card';

    const image = document.createElement('img');
    image.className = 'gameover-round-image';
    image.src = round.imageUrl;
    image.alt = round.target.name;
    image.referrerPolicy = 'no-referrer';
    roundCard.appendChild(image);

    const info = document.createElement('div');
    info.className = 'gameover-round-info';

    const line1 = document.createElement('p');
    line1.className = 'gameover-round-line1';
    line1.textContent = labels.gameOver.roundSummaryLine(round.roundIndex + 1, round.clue);
    info.appendChild(line1);

    const line2 = document.createElement('p');
    line2.className = 'gameover-round-line2';
    line2.textContent = `${round.target.name}, ${round.target.country}`;
    info.appendChild(line2);

    const line3 = document.createElement('p');
    line3.className = 'gameover-round-line3';
    const distText = round.guessResult.lat === null ? labels.reveal.timeUp : formatKm(round.guessResult.distanceKm);
    line3.textContent = distText;
    info.appendChild(line3);

    roundCard.appendChild(info);
    roundsPanel.appendChild(roundCard);
  }

  if (data.completedRounds.length > 0) {
    container.appendChild(roundsPanel);
  }

  const leaderboardPanel = document.createElement('div');
  leaderboardPanel.className = 'holo-panel holo-panel-blur holo-corners gameover-leaderboard';

  const leaderboardHeader = document.createElement('div');
  leaderboardHeader.className = 'gameover-leaderboard-header';
  const leaderboardTitle = document.createElement('h2');
  leaderboardTitle.textContent = labels.gameOver.dailyLeaderboardTitle;
  const leaderboardSub = document.createElement('p');
  leaderboardSub.textContent = labels.gameOver.dailyLeaderboardSub;
  const leaderboardCount = document.createElement('span');
  leaderboardCount.className = 'gameover-leaderboard-count';
  leaderboardCount.textContent = labels.gameOver.playersCount(data.leaderboard.length);
  const leaderboardTitleWrap = document.createElement('div');
  leaderboardTitleWrap.appendChild(leaderboardTitle);
  leaderboardTitleWrap.appendChild(leaderboardSub);
  leaderboardHeader.appendChild(leaderboardTitleWrap);
  leaderboardHeader.appendChild(leaderboardCount);
  leaderboardPanel.appendChild(leaderboardHeader);

  if (data.leaderboard.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'gameover-leaderboard-empty';
    empty.textContent = labels.gameOver.noScoresYet;
    leaderboardPanel.appendChild(empty);
  } else {
    const list = document.createElement('div');
    list.className = 'gameover-leaderboard-list';
    data.leaderboard.forEach((entry, idx) => {
      const row = document.createElement('div');
      row.className = 'gameover-leaderboard-row';

      const left = document.createElement('div');
      left.className = 'gameover-leaderboard-left';

      const rank = document.createElement('span');
      rank.className = `gameover-leaderboard-rank ${rankColorClass(idx)}`;
      rank.textContent = `#${idx + 1}`;
      left.appendChild(rank);

      const avatar = document.createElement('span');
      avatar.className = 'gameover-leaderboard-avatar';
      avatar.innerHTML = buildAvatarSvgMarkup(entry.avatarConfig, 30);
      left.appendChild(avatar);

      const name = document.createElement('span');
      name.className = 'gameover-leaderboard-name';
      name.textContent = entry.username;
      left.appendChild(name);

      const right = document.createElement('div');
      right.className = 'gameover-leaderboard-right';
      const dist = document.createElement('span');
      dist.className = 'gameover-leaderboard-distance';
      dist.textContent = formatKm(entry.totalDistanceKm);
      const karma = document.createElement('span');
      karma.className = 'gameover-leaderboard-karma';
      karma.textContent = `+${entry.karmaEarned} ${labels.hero.karmaLabel}`;
      right.appendChild(dist);
      right.appendChild(karma);

      row.appendChild(left);
      row.appendChild(right);
      list.appendChild(row);
    });
    leaderboardPanel.appendChild(list);
  }

  container.appendChild(leaderboardPanel);

  return () => {
    container.innerHTML = '';
  };
}
