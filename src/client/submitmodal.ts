import type { TranslationDict } from '../shared/i18n/translations';
import type { AvatarConfig, LatLng, MapTheme } from '../shared/types/game';
import { createGameMap } from './map';
import { buildIconMarkup, setButtonContent } from './icons';
import { soundEngine } from './sound';

export type SubmitModalOptions = {
  labels: TranslationDict['submitModal'];
  mapLabels: TranslationDict['map'];
  username: string;
  avatarConfig: AvatarConfig;
  uploadPhoto: (dataUrl: string) => Promise<string>;
  submitLocation: (input: {
    name: string;
    country: string;
    lat: number;
    lng: number;
    imageUrl: string;
    funFact: string;
  }) => Promise<{ karmaBonus: number }>;
};

const STEP_COUNT = 3;

export function openSubmitModal(options: SubmitModalOptions): void {
  const labels = options.labels;
  let photoDataUrl: string | null = null;
  let coords: LatLng | null = null;
  let mapTheme: MapTheme = 'night';
  let submitting = false;
  let stepIndex = 0;

  const overlay = document.createElement('div');
  overlay.className = 'avatar-modal-overlay';

  const panel = document.createElement('div');
  panel.className = 'holo-panel holo-panel-blur holo-corners submit-modal-panel';
  overlay.appendChild(panel);

  const header = document.createElement('div');
  header.className = 'avatar-modal-header';
  const headerText = document.createElement('div');
  const title = document.createElement('h2');
  title.textContent = labels.title;
  const subtitle = document.createElement('p');
  subtitle.textContent = labels.subtitle;
  const progress = document.createElement('p');
  progress.className = 'submit-modal-progress';
  headerText.appendChild(title);
  headerText.appendChild(subtitle);
  headerText.appendChild(progress);
  const closeButton = document.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'holo-btn-secondary avatar-modal-close';
  closeButton.innerHTML = buildIconMarkup('x', 16);
  closeButton.setAttribute('aria-label', labels.close);
  header.appendChild(headerText);
  header.appendChild(closeButton);
  panel.appendChild(header);

  const body = document.createElement('div');
  body.className = 'avatar-modal-body submit-modal-body';
  panel.appendChild(body);

  // Step 1: photo
  const photoSection = document.createElement('div');
  photoSection.className = 'submit-modal-step';
  const photoLabel = document.createElement('p');
  photoLabel.className = 'avatar-modal-section-label';
  photoLabel.textContent = labels.stepPhoto;
  photoSection.appendChild(photoLabel);

  const photoPreview = document.createElement('div');
  photoPreview.className = 'holo-surface-inset submit-modal-photo-preview';
  photoSection.appendChild(photoPreview);

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'image/*';
  fileInput.style.display = 'none';
  photoSection.appendChild(fileInput);

  const photoButton = document.createElement('button');
  photoButton.type = 'button';
  photoButton.className = 'holo-btn-secondary submit-modal-photo-btn';
  photoButton.textContent = labels.pickPhoto;
  photoSection.appendChild(photoButton);

  const privacyTip = document.createElement('p');
  privacyTip.className = 'submit-modal-hint';
  privacyTip.textContent = labels.privacyTip;
  photoSection.appendChild(privacyTip);

  body.appendChild(photoSection);

  photoButton.addEventListener('click', () => {
    soundEngine.playUiClick();
    fileInput.click();
  });

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file || !file.type.startsWith('image/')) {
      showError(labels.errors.invalidImage);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      photoDataUrl = typeof reader.result === 'string' ? reader.result : null;
      if (!photoDataUrl) {
        showError(labels.errors.invalidImage);
        return;
      }
      photoPreview.style.backgroundImage = `url(${photoDataUrl})`;
      photoPreview.classList.add('submit-modal-photo-preview-filled');
      photoButton.textContent = labels.changePhoto;
      clearError();
    };
    reader.onerror = () => showError(labels.errors.invalidImage);
    reader.readAsDataURL(file);
  });

  // Step 2: location (full-size interactive map with a style switcher)
  const locationSection = document.createElement('div');
  locationSection.className = 'submit-modal-step submit-modal-step-map';
  const locationLabel = document.createElement('p');
  locationLabel.className = 'avatar-modal-section-label';
  locationLabel.textContent = labels.stepLocation;
  locationSection.appendChild(locationLabel);

  const mapContainer = document.createElement('div');
  mapContainer.className = 'submit-modal-map';
  locationSection.appendChild(mapContainer);

  const coordsHint = document.createElement('p');
  coordsHint.className = 'submit-modal-hint';
  coordsHint.textContent = labels.coordsHint;
  locationSection.appendChild(coordsHint);

  body.appendChild(locationSection);

  const gameMap = createGameMap(mapContainer, {
    theme: mapTheme,
    interactive: true,
    username: options.username,
    avatarConfig: options.avatarConfig,
    labels: options.mapLabels,
    onSelectCoords: (next) => {
      coords = next;
      gameMap.setGuess(next, true);
      coordsHint.textContent = labels.coordsLocked(next.lat.toFixed(2), next.lng.toFixed(2));
      clearError();
    },
    onChangeTheme: (next) => {
      mapTheme = next;
      gameMap.setTheme(next);
    },
  });

  // Step 3: details
  const detailsSection = document.createElement('div');
  detailsSection.className = 'submit-modal-step';
  const detailsLabel = document.createElement('p');
  detailsLabel.className = 'avatar-modal-section-label';
  detailsLabel.textContent = labels.stepDetails;
  detailsSection.appendChild(detailsLabel);

  const fieldsSection = document.createElement('div');
  fieldsSection.className = 'submit-modal-fields';

  function buildField(labelText: string, placeholder: string): HTMLInputElement {
    const wrap = document.createElement('div');
    const label = document.createElement('p');
    label.className = 'avatar-modal-section-label';
    label.textContent = labelText;
    wrap.appendChild(label);
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'holo-surface-inset submit-modal-input';
    input.placeholder = placeholder;
    wrap.appendChild(input);
    fieldsSection.appendChild(wrap);
    return input;
  }

  const nameInput = buildField(labels.placeLabel, labels.placePlaceholder);
  const countryInput = buildField(labels.countryLabel, labels.countryPlaceholder);

  detailsSection.appendChild(fieldsSection);
  body.appendChild(detailsSection);

  const errorText = document.createElement('p');
  errorText.className = 'submit-modal-error';
  errorText.style.display = 'none';
  body.appendChild(errorText);

  const successText = document.createElement('p');
  successText.className = 'submit-modal-success';
  successText.style.display = 'none';
  body.appendChild(successText);

  function showError(message: string): void {
    errorText.textContent = message;
    errorText.style.display = '';
  }
  function clearError(): void {
    errorText.style.display = 'none';
  }

  const steps = [photoSection, locationSection, detailsSection];

  function renderStep(): void {
    steps.forEach((section, index) => {
      section.style.display = index === stepIndex ? '' : 'none';
    });
    progress.textContent = labels.stepOf(stepIndex + 1, STEP_COUNT);
    backButton.style.visibility = stepIndex === 0 ? 'hidden' : 'visible';
    setButtonContent(nextButton, 'check', stepIndex === STEP_COUNT - 1 ? labels.publishPersonal : labels.next);
    if (stepIndex === 1) requestAnimationFrame(() => gameMap.invalidateSize());
  }

  const footer = document.createElement('div');
  footer.className = 'avatar-modal-footer submit-modal-footer';
  const backButton = document.createElement('button');
  backButton.type = 'button';
  backButton.className = 'holo-btn-secondary avatar-modal-footer-btn';
  setButtonContent(backButton, 'arrow-left', labels.back);
  const nextButton = document.createElement('button');
  nextButton.type = 'button';
  nextButton.className = 'holo-btn-primary avatar-modal-footer-btn';
  footer.appendChild(backButton);
  footer.appendChild(nextButton);
  panel.appendChild(footer);

  function close(): void {
    gameMap.dispose();
    overlay.remove();
  }

  closeButton.addEventListener('click', () => {
    soundEngine.playUiClick();
    close();
  });
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });

  backButton.addEventListener('click', () => {
    soundEngine.playUiClick();
    if (stepIndex === 0) return;
    clearError();
    stepIndex -= 1;
    renderStep();
  });

  nextButton.addEventListener('click', () => {
    soundEngine.playUiClick();
    if (submitting) return;
    clearError();

    if (stepIndex === 0) {
      if (!photoDataUrl) {
        showError(labels.errors.needPhoto);
        return;
      }
      stepIndex += 1;
      renderStep();
      return;
    }

    if (stepIndex === 1) {
      if (!coords) {
        showError(labels.errors.needCoords);
        return;
      }
      stepIndex += 1;
      renderStep();
      return;
    }

    const name = nameInput.value.trim();
    if (!name) {
      showError(labels.errors.needName);
      return;
    }

    submitting = true;
    nextButton.disabled = true;
    setButtonContent(nextButton, 'check', labels.publishing);

    (async () => {
      const mediaUrl = await options.uploadPhoto(photoDataUrl as string);
      const result = await options.submitLocation({
        name,
        country: countryInput.value.trim(),
        lat: coords!.lat,
        lng: coords!.lng,
        imageUrl: mediaUrl,
        funFact: '',
      });
      successText.textContent = labels.successPersonal(name, result.karmaBonus);
      successText.style.display = '';
      steps.forEach((section) => (section.style.display = 'none'));
      progress.style.display = 'none';
      footer.style.display = 'none';
    })().catch((err: unknown) => {
      console.error('Error submitting location:', err);
      submitting = false;
      nextButton.disabled = false;
      setButtonContent(nextButton, 'check', labels.publishPersonal);
      showError(labels.errors.networkError);
    });
  });

  renderStep();
  requestAnimationFrame(() => gameMap.invalidateSize());
  document.body.appendChild(overlay);
}
