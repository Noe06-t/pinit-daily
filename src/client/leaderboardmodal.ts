import type { TranslationDict } from '../shared/i18n/translations';
import type { LeaderboardEntry } from '../shared/types/game';
import { buildAvatarSvgMarkup } from './avatar';
import { formatKm } from './format';
import { buildIconMarkup } from './icons';
import { soundEngine } from './sound';

export type LeaderboardModalOptions = {
  labels: TranslationDict;
  entries: LeaderboardEntry[];
};

function rankColorClass(index: number): string {
  if (index === 0) return 'rank-gold';
  if (index === 1) return 'rank-silver';
  if (index === 2) return 'rank-bronze';
  return 'rank-plain';
}

export function openLeaderboardModal(options: LeaderboardModalOptions): void {
  const labels = options.labels;

  const overlay = document.createElement('div');
  overlay.className = 'avatar-modal-overlay';

  const panel = document.createElement('div');
  panel.className = 'holo-panel holo-panel-blur holo-corners avatar-modal-panel';
  overlay.appendChild(panel);

  const header = document.createElement('div');
  header.className = 'avatar-modal-header';
  const headerText = document.createElement('div');
  const title = document.createElement('h2');
  title.textContent = labels.gameOver.dailyLeaderboardTitle;
  const subtitle = document.createElement('p');
  subtitle.textContent = labels.gameOver.dailyLeaderboardSub;
  headerText.appendChild(title);
  headerText.appendChild(subtitle);
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'holo-btn-secondary avatar-modal-close';
  closeButton.innerHTML = buildIconMarkup('x', 16);
  closeButton.setAttribute('aria-label', labels.avatarModal.close);
  header.appendChild(headerText);
  header.appendChild(closeButton);
  panel.appendChild(header);

  const body = document.createElement('div');
  body.className = 'avatar-modal-body';
  panel.appendChild(body);

  if (options.entries.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'gameover-leaderboard-empty';
    empty.textContent = labels.gameOver.noScoresYet;
    body.appendChild(empty);
  } else {
    const list = document.createElement('div');
    list.className = 'gameover-leaderboard-list';
    options.entries.forEach((entry, idx) => {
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
    body.appendChild(list);
  }

  function close(): void {
    overlay.remove();
  }

  closeButton.addEventListener('click', () => {
    soundEngine.playUiClick();
    close();
  });
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });

  document.body.appendChild(overlay);
}
