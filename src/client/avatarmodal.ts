import type { TranslationDict } from '../shared/i18n/translations';
import type { AvatarConfig, RareUnlockFlags } from '../shared/types/game';
import { ANTENNA_UNLOCKS, COLOR_UNLOCKS, EYES_UNLOCKS, HAT_UNLOCKS, isRequirementMet, type UnlockRequirement } from '../shared/avatar-unlocks';
import { AVATAR_ANTENNAS, AVATAR_COLORS, AVATAR_EYES, AVATAR_HATS, buildAvatarSvgMarkup } from './avatar';
import { buildIconMarkup, setButtonContent } from './icons';
import { soundEngine } from './sound';

export type AvatarModalOptions = {
  labels: TranslationDict['avatarModal'];
  username: string;
  avatarConfig: AvatarConfig;
  karma: number;
  rareFlags: RareUnlockFlags;
  onSave: (config: AvatarConfig) => void | Promise<void>;
};

const RARE_FLAG_LABELS: Record<keyof RareUnlockFlags, string> = {
  streak7: '7-day streak',
  dailyRankOne: 'win a daily round',
};

function lockLabel(label: string, requirement: UnlockRequirement): string {
  const reason = requirement.type === 'karma' ? `${requirement.amount} karma` : RARE_FLAG_LABELS[requirement.flag];
  return `${label} — requires ${reason}`;
}

function buildOptionButton(
  label: string,
  requirement: UnlockRequirement,
  karma: number,
  rareFlags: RareUnlockFlags,
  selected: boolean,
  onPick: () => void
): HTMLButtonElement {
  const unlocked = isRequirementMet(requirement, karma, rareFlags);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `avatar-option-btn${selected ? ' avatar-option-selected' : ''}${unlocked ? '' : ' avatar-option-locked'}`;
  button.textContent = unlocked ? label : lockLabel(label, requirement);
  button.disabled = !unlocked;
  if (unlocked) {
    button.addEventListener('click', () => {
      soundEngine.playUiClick();
      onPick();
    });
  }
  return button;
}

export function openAvatarModal(options: AvatarModalOptions): void {
  const labels = options.labels;
  let draft: AvatarConfig = { ...options.avatarConfig };

  const overlay = document.createElement('div');
  overlay.className = 'avatar-modal-overlay';

  const panel = document.createElement('div');
  panel.className = 'holo-panel holo-panel-blur holo-corners avatar-modal-panel';
  overlay.appendChild(panel);

  const header = document.createElement('div');
  header.className = 'avatar-modal-header';
  const headerText = document.createElement('div');
  const title = document.createElement('h2');
  title.textContent = labels.title;
  const subtitle = document.createElement('p');
  subtitle.textContent = labels.subtitle;
  headerText.appendChild(title);
  headerText.appendChild(subtitle);
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'holo-btn-secondary avatar-modal-close';
  closeButton.innerHTML = buildIconMarkup('x', 16);
  closeButton.setAttribute('aria-label', labels.close);
  header.appendChild(headerText);
  header.appendChild(closeButton);
  panel.appendChild(header);

  const body = document.createElement('div');
  body.className = 'avatar-modal-body';
  panel.appendChild(body);

  const previewRow = document.createElement('div');
  previewRow.className = 'holo-surface-inset avatar-modal-preview';
  const previewAvatar = document.createElement('div');
  previewAvatar.className = 'avatar-modal-preview-avatar animate-hero-float';
  const previewName = document.createElement('div');
  previewName.className = 'avatar-modal-preview-name';
  previewName.textContent = options.username;
  previewAvatar.appendChild(previewName);
  const previewSvg = document.createElement('div');
  previewSvg.innerHTML = buildAvatarSvgMarkup(draft, 68);
  previewAvatar.appendChild(previewSvg);
  previewRow.appendChild(previewAvatar);

  const karmaNote = document.createElement('p');
  karmaNote.className = 'avatar-modal-karma-note';
  karmaNote.textContent = `${labels.nameLabel} · ${options.username} · ${options.karma} karma`;
  previewRow.appendChild(karmaNote);
  body.appendChild(previewRow);

  function refreshPreview(): void {
    previewSvg.innerHTML = buildAvatarSvgMarkup(draft, 68);
  }

  const colorSection = document.createElement('div');
  const colorLabel = document.createElement('p');
  colorLabel.className = 'avatar-modal-section-label';
  colorLabel.textContent = labels.suitColor;
  colorSection.appendChild(colorLabel);
  const colorRow = document.createElement('div');
  colorRow.className = 'avatar-modal-option-row';
  colorSection.appendChild(colorRow);
  body.appendChild(colorSection);

  const columns = document.createElement('div');
  columns.className = 'avatar-modal-columns';
  body.appendChild(columns);

  function makeColumn(labelText: string): HTMLDivElement {
    const col = document.createElement('div');
    const label = document.createElement('p');
    label.className = 'avatar-modal-section-label';
    label.textContent = labelText;
    col.appendChild(label);
    const list = document.createElement('div');
    list.className = 'avatar-modal-option-list';
    col.appendChild(list);
    columns.appendChild(col);
    return list;
  }

  const antennaList = makeColumn(labels.antenna);
  const hatList = makeColumn(labels.hat);
  const eyesList = makeColumn(labels.eyes);

  function render(): void {
    colorRow.innerHTML = '';
    for (const option of AVATAR_COLORS) {
      const swatch = document.createElement('span');
      swatch.className = 'avatar-color-swatch';
      swatch.style.backgroundColor = option.value;
      const button = buildOptionButton(
        labels.colors[option.value] ?? option.label,
        COLOR_UNLOCKS[option.value],
        options.karma,
        options.rareFlags,
        draft.color === option.value,
        () => {
          draft = { ...draft, color: option.value };
          refreshPreview();
          render();
        }
      );
      button.prepend(swatch);
      colorRow.appendChild(button);
    }

    antennaList.innerHTML = '';
    for (const option of AVATAR_ANTENNAS) {
      antennaList.appendChild(
        buildOptionButton(
          labels.antennas[option.value] ?? option.label,
          ANTENNA_UNLOCKS[option.value],
          options.karma,
          options.rareFlags,
          draft.antenna === option.value,
          () => {
            draft = { ...draft, antenna: option.value };
            refreshPreview();
            render();
          }
        )
      );
    }

    hatList.innerHTML = '';
    for (const option of AVATAR_HATS) {
      hatList.appendChild(
        buildOptionButton(
          labels.hats[option.value] ?? option.label,
          HAT_UNLOCKS[option.value],
          options.karma,
          options.rareFlags,
          draft.hat === option.value,
          () => {
            draft = { ...draft, hat: option.value };
            refreshPreview();
            render();
          }
        )
      );
    }

    eyesList.innerHTML = '';
    for (const option of AVATAR_EYES) {
      eyesList.appendChild(
        buildOptionButton(
          labels.eyesList[option.value] ?? option.label,
          EYES_UNLOCKS[option.value],
          options.karma,
          options.rareFlags,
          draft.eyes === option.value,
          () => {
            draft = { ...draft, eyes: option.value };
            refreshPreview();
            render();
          }
        )
      );
    }
  }

  render();

  const footer = document.createElement('div');
  footer.className = 'avatar-modal-footer';
  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'holo-btn-secondary avatar-modal-footer-btn';
  setButtonContent(cancelButton, 'x', labels.cancel);
  const saveButton = document.createElement('button');
  saveButton.type = 'button';
  saveButton.className = 'holo-btn-primary avatar-modal-footer-btn';
  setButtonContent(saveButton, 'check', labels.save);
  footer.appendChild(cancelButton);
  footer.appendChild(saveButton);
  panel.appendChild(footer);

  function close(): void {
    overlay.remove();
  }

  closeButton.addEventListener('click', () => {
    soundEngine.playUiClick();
    close();
  });
  cancelButton.addEventListener('click', () => {
    soundEngine.playUiClick();
    close();
  });
  saveButton.addEventListener('click', () => {
    soundEngine.playUiClick();
    void options.onSave(draft);
    close();
  });
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });

  document.body.appendChild(overlay);
}
