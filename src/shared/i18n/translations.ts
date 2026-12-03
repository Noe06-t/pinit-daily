export type LanguageCode = 'en' | 'fr' | 'es' | 'de';
export type LanguagePreference = 'auto' | LanguageCode;

export function detectBrowserLanguage(): LanguageCode {
  if (typeof navigator === 'undefined') return 'en';
  const candidates =
    Array.isArray(navigator.languages) && navigator.languages.length > 0
      ? navigator.languages
      : [navigator.language || 'en'];

  for (const raw of candidates) {
    const code = String(raw || '').toLowerCase().slice(0, 2);
    if (code === 'fr' || code === 'es' || code === 'de' || code === 'en') {
      return code;
    }
  }
  return 'en';
}

export function resolveLanguage(pref: LanguagePreference): LanguageCode {
  return pref === 'auto' ? detectBrowserLanguage() : pref;
}

export const LANGUAGE_LABELS: Record<LanguagePreference, string> = {
  auto: 'Auto (Browser)',
  en: 'English',
  fr: 'Français',
  es: 'Español',
  de: 'Deutsch',
};

export type TranslationDict = {
  locale: string;
  htmlTitle: string;
  nav: {
    daily: string;
    training: string;
    leaderboard: string;
    submit: string;
  };
  hero: {
    meta: (date: string, roundsCount: number) => string;
    title: string;
    tapToStart: string;
    tapToReview: string;
    readyLine: (username: string) => string;
    promptLine: string;
    karmaLabel: string;
    streakUnit: string;
    placesUnit: string;
    trainingBtn: string;
    loadingBtn: string;
    myPhotoBtn: (count: number) => string;
    playDailyBtn: string;
    languageLabel: string;
  };
  hud: {
    roundLabel: (current: number, total: number) => string;
    dailyChallenge: (date: string) => string;
    trainingMode: string;
    timerLabel: string;
    pinLocked: string;
    mute: string;
    unmute: string;
    backToGlobe: string;
  };
  play: {
    clueLabel: string;
    instructions: (username: string) => string;
    placedCoords: string;
    awaitingClick: string;
    zoomBtn: string;
    photoUnavailable: string;
    photoFallbackHint: string;
    validating: string;
    confirmPin: string;
    placeCharacterHint: string;
  };
  reveal: {
    timeUp: string;
    bullseye: string;
    greatAccuracy: string;
    goodLead: string;
    exploreCloser: string;
    yourDistance: string;
    noPin: string;
    accuracy: string;
    explorersPlaced: (count: number) => string;
    avgShort: string;
    nextRound: (next: number, total: number) => string;
    seeRankKarma: string;
  };
  gameOver: {
    roundsCompleted: string;
    currentRank: (rank: number) => string;
    totalDistance: string;
    karmaEarned: string;
    bestRound: string;
    streak: string;
    copyResult: string;
    copied: string;
    postComment: string;
    posting: string;
    posted: string;
    postFailed: string;
    replayTraining: string;
    submitPhotoCta: string;
    roundSummaryLine: (idx: number, clue: string) => string;
    dailyLeaderboardTitle: string;
    dailyLeaderboardSub: string;
    playersCount: (count: number) => string;
    noScoresYet: string;
  };
  leaderboard: {
    meta: (date: string) => string;
    title: string;
    viewResult: string;
    playNow: string;
    emptyTitle: string;
    emptyBody: string;
    streakLine: (days: number, score: string) => string;
  };
  champion: {
    badge: string;
    allTimeTitle: string;
    dailyTitle: string;
    distanceLabel: string;
    scoreLabel: string;
    emptyTitle: string;
    emptySubtitle: string;
  };
  share: {
    header: (dateOrMode: string, username: string) => string;
    roundLine: (idx: number, distOrTimeout: string, emoji: string) => string;
    footerStats: (totalDist: string, karma: number, streakDays: number) => string;
    invite: string;
  };
  map: {
    osm: string;
    atlas: string;
    paper: string;
    night: string;
    styleAria: string;
    distance: string;
  };
  avatarModal: {
    title: string;
    subtitle: string;
    close: string;
    nameLabel: string;
    defaultName: string;
    suitColor: string;
    antenna: string;
    hat: string;
    eyes: string;
    languageTitle: string;
    languageAutoNote: (resolved: string) => string;
    cancel: string;
    save: string;
    colors: Record<string, string>;
    antennas: Record<string, string>;
    hats: Record<string, string>;
    eyesList: Record<string, string>;
  };
  submitModal: {
    title: string;
    subtitle: string;
    close: string;
    tabPersonal: string;
    tabWiki: string;
    stepPhoto: string;
    changePhoto: string;
    pickPhoto: string;
    privacyTip: string;
    stepLocation: string;
    locating: string;
    useGps: string;
    addressPlaceholder: string;
    centerBtn: string;
    coordsLocked: (lat: string, lng: string) => string;
    coordsHint: string;
    placeLabel: string;
    placePlaceholder: string;
    countryLabel: string;
    countryPlaceholder: string;
    clueLabel: string;
    cluePlaceholder: string;
    publishing: string;
    publishPersonal: string;
    wikiPlaceholder: string;
    searching: string;
    searchBtn: string;
    changePlace: string;
    wikiCluePlaceholder: string;
    wikiCountryPlaceholder: string;
    sending: string;
    publishWiki: string;
    errors: {
      invalidImage: string;
      gpsUnavailable: string;
      gpsDenied: string;
      gpsTimeout: string;
      addressNotFound: string;
      addressError: string;
      needPhoto: string;
      needCoords: string;
      needNameClue: string;
      submitError: string;
      networkError: string;
      wikiNotFound: string;
      wikiNetwork: string;
      needWikiClue: string;
    };
    successPersonal: (name: string, bonus: number) => string;
    successWiki: (title: string, bonus: number) => string;
  };
  lightbox: {
    close: string;
    alt: string;
  };
};

const en: TranslationDict = {
  locale: 'en-US',
  htmlTitle: 'PinIt Daily — Daily Community Geography Game',
  nav: {
    daily: 'Daily',
    training: 'Training',
    leaderboard: 'Leaderboard',
    submit: 'Submit Place',
  },
  hero: {
    meta: (date, count) => `Daily Challenge · ${date} · ${count} Rounds · 60s Each`,
    title: 'Explore Earth in 2 Rounds',
    tapToStart: 'Tap to Start Game',
    tapToReview: 'Tap to View Results',
    readyLine: (username) => `${username} ready for drop`,
    promptLine: 'Tap the 3D globe to begin',
    karmaLabel: 'Karma',
    streakUnit: 'd streak',
    placesUnit: 'places',
    trainingBtn: 'Training',
    loadingBtn: 'Loading...',
    myPhotoBtn: (count) => `Submit (${count})`,
    playDailyBtn: 'Play Daily',
    languageLabel: 'Language',
  },
  hud: {
    roundLabel: (cur, tot) => `ROUND ${cur}/${tot}`,
    dailyChallenge: (date) => `Daily · ${date}`,
    trainingMode: 'Training',
    timerLabel: 'Time',
    pinLocked: 'Position locked',
    mute: 'Mute sound',
    unmute: 'Enable sound',
    backToGlobe: 'Globe Menu',
  },
  play: {
    clueLabel: 'Clue Word',
    instructions: (username) =>
      `Drop ${username} anywhere on the map. Lower total distance across both rounds earns more Karma.`,
    placedCoords: 'Dropped pin',
    awaitingClick: 'Awaiting click',
    zoomBtn: 'Zoom',
    photoUnavailable: 'Photo unavailable',
    photoFallbackHint: 'Use the clue word to drop your explorer on the map.',
    validating: 'Confirming...',
    confirmPin: 'Confirm Position',
    placeCharacterHint: 'Click the map to place your pin',
  },
  reveal: {
    timeUp: 'Time expired',
    bullseye: 'Dead center!',
    greatAccuracy: 'Pinpoint accuracy!',
    goodLead: 'Solid guess!',
    exploreCloser: 'Keep exploring',
    yourDistance: 'Your distance',
    noPin: 'No pin',
    accuracy: 'Precision',
    explorersPlaced: (count) => `Explorers dropped (${count})`,
    avgShort: 'Avg.',
    nextRound: (next, total) => `Next Round (${next}/${total})`,
    seeRankKarma: 'View Rank & Karma',
  },
  gameOver: {
    roundsCompleted: '2 rounds completed',
    currentRank: (rank) => `Current Rank: #${rank}`,
    totalDistance: 'Total Distance',
    karmaEarned: 'Karma Earned',
    bestRound: 'Best Round',
    streak: 'Streak',
    copyResult: 'Copy Result',
    copied: 'Summary Copied',
    postComment: 'Post as Comment',
    posting: 'Posting…',
    posted: 'Posted!',
    postFailed: 'Could not post',
    replayTraining: 'Play Training',
    submitPhotoCta: 'Submit Photo (+5 Karma)',
    roundSummaryLine: (idx, clue) => `Round ${idx} · Clue "${clue}"`,
    dailyLeaderboardTitle: 'Daily Leaderboard · Lowest Distance Wins',
    dailyLeaderboardSub: '#1 earns +250 Karma · #2 earns +150 Karma · #3 earns +75 Karma',
    playersCount: (count) => `${count} ${count === 1 ? 'player' : 'players'}`,
    noScoresYet: 'No scores recorded today yet.',
  },
  leaderboard: {
    meta: (date) => `Leaderboard · ${date} · Lowest total distance wins Karma`,
    title: 'Daily Champions',
    viewResult: 'View My Result',
    playNow: 'Play Now',
    emptyTitle: 'Claim #1 Today (+250 Karma)',
    emptyBody:
      'Finish both daily rounds with the smallest combined distance to earn bonus Karma and lead the board.',
    streakLine: (days, score) => `${days}d streak · ${score} pts`,
  },
  champion: {
    badge: 'Best Score',
    allTimeTitle: 'All-Time Record Holder',
    dailyTitle: 'Today’s #1 Leader',
    distanceLabel: 'Distance',
    scoreLabel: 'Score',
    emptyTitle: 'No Champion Yet',
    emptySubtitle: 'Play the daily challenge to claim the #1 spot.',
  },
  share: {
    header: (dateOrMode, username) => `PinIt Daily — ${dateOrMode} (${username})`,
    roundLine: (idx, distOrTimeout, emoji) => `Round ${idx}: ${distOrTimeout} ${emoji}`,
    footerStats: (totalDist, karma, streakDays) =>
      `Total: ${totalDist} · +${karma} Karma · ${streakDays}d streak`,
    invite: 'Drop your explorer on the map and beat my distance!',
  },
  map: {
    osm: 'OpenStreetMap',
    atlas: 'Atlas',
    paper: 'Light',
    night: 'Night',
    styleAria: 'Map style',
    distance: 'Distance',
  },
  avatarModal: {
    title: 'Explorer Setup',
    subtitle: 'Customize your badge, explorer gear, and display language.',
    close: 'Close',
    nameLabel: 'Display callsign above your explorer',
    defaultName: 'Explorer',
    suitColor: 'Suit Accent',
    antenna: 'Antenna',
    hat: 'Headgear',
    eyes: 'Visor',
    languageTitle: 'Game Language',
    languageAutoNote: (resolved) => `Browser match: ${resolved}`,
    cancel: 'Cancel',
    save: 'Save Explorer',
    colors: {
      '#FF4500': 'Solar Flare',
      '#2563EB': 'Cobalt',
      '#059669': 'Emerald',
      '#D97706': 'Amber',
      '#7C3AED': 'Prism Violet',
      '#334155': 'Obsidian',
    },
    antennas: {
      classic: 'Orb',
      compass: 'Star',
      bolt: 'Bolt',
      leaf: 'Leaf',
    },
    hats: {
      none: 'None',
      explorer: 'Explorer',
      beanie: 'Beanie',
      crown: 'Crown',
    },
    eyesList: {
      classic: 'Classic',
      shades: 'Shades',
      monocle: 'Monocle',
      happy: 'Smile',
    },
  },
  submitModal: {
    title: 'Submit a Location (+20 Karma)',
    subtitle: 'Share your own outdoor photo with live GPS, or add a landmark from Wikipedia.',
    close: 'Close',
    tabPersonal: 'My Photo & GPS',
    tabWiki: 'Wikipedia Place',
    stepPhoto: '1. Outdoor Photo',
    changePhoto: 'Change Photo',
    pickPhoto: 'Take / Choose Photo',
    privacyTip: 'Privacy tip: avoid street numbers or license plates.',
    stepLocation: '2. Live GPS or Address',
    locating: 'Locating...',
    useGps: 'Use Live GPS',
    addressPlaceholder: 'Or search city / street (e.g. Lyon Bellecour)...',
    centerBtn: 'Locate',
    coordsLocked: (lat, lng) => `Locked: ${lat}°, ${lng}°`,
    coordsHint: 'Click the mini-map or use GPS to lock coordinates.',
    placeLabel: 'District / City',
    placePlaceholder: 'e.g. Old Town',
    countryLabel: 'Country',
    countryPlaceholder: 'e.g. France',
    clueLabel: 'Clue (1 word)',
    cluePlaceholder: 'e.g. Lantern',
    publishing: 'Publishing...',
    publishPersonal: 'Publish Challenge (+20 Karma)',
    wikiPlaceholder: 'e.g. Mont-Saint-Michel, Petra, Reykjavik...',
    searching: 'Searching...',
    searchBtn: 'Search',
    changePlace: 'Change',
    wikiCluePlaceholder: 'e.g. Tide, Basalt...',
    wikiCountryPlaceholder: 'e.g. France, Iceland...',
    sending: 'Submitting...',
    publishWiki: 'Publish Location (+20 Karma)',
    errors: {
      invalidImage: 'Unable to load that image. Please try a JPG or PNG file.',
      gpsUnavailable: 'Live geolocation is not supported in this browser.',
      gpsDenied: 'GPS permission denied. Search an address or click directly on the mini-map.',
      gpsTimeout: 'Could not lock GPS right now. Use address search or click the mini-map.',
      addressNotFound: 'Address not found. Click directly on the mini-map to set your pin.',
      addressError: 'Address search failed.',
      needPhoto: 'Please add an outdoor photo first.',
      needCoords: 'Use live GPS, search an address, or click on the mini-map.',
      needNameClue: 'Enter both a location name and a 1-word clue.',
      submitError: 'Submission failed.',
      networkError: 'Network error while publishing.',
      wikiNotFound: 'No geotagged Wikipedia place with an image found.',
      wikiNetwork: 'Could not reach Wikipedia right now.',
      needWikiClue: 'Please enter a 1-word clue.',
    },
    successPersonal: (name, bonus) => `"${name}" is live! You earned +${bonus} Karma.`,
    successWiki: (title, bonus) => `"${title}" joined the challenge pool! (+${bonus} Karma)`,
  },
  lightbox: {
    close: 'Close preview',
    alt: 'Enlarged mystery location preview',
  },
};

const fr: TranslationDict = {
  locale: 'fr-FR',
  htmlTitle: 'PinIt Daily — Jeu communautaire de géographie',
  nav: {
    daily: 'Défi du jour',
    training: 'Entraînement',
    leaderboard: 'Classement',
    submit: 'Proposer un lieu',
  },
  hero: {
    meta: (date, count) => `Défi du ${date} · ${count} manches · 60 s par manche`,
    title: 'Explore la Terre en 2 manches',
    tapToStart: 'Tapez pour commencer',
    tapToReview: 'Voir mes résultats',
    readyLine: (username) => `${username} prêt au départ`,
    promptLine: 'Touche le globe 3D pour lancer',
    karmaLabel: 'Karma',
    streakUnit: 'j de série',
    placesUnit: 'lieux',
    trainingBtn: 'Entraînement',
    loadingBtn: 'Chargement...',
    myPhotoBtn: (count) => `Proposer (${count})`,
    playDailyBtn: 'Jouer',
    languageLabel: 'Langue',
  },
  hud: {
    roundLabel: (cur, tot) => `MANCHE ${cur}/${tot}`,
    dailyChallenge: (date) => `Défi · ${date}`,
    trainingMode: 'Entraînement',
    timerLabel: 'Chrono',
    pinLocked: 'Position enregistrée',
    mute: 'Couper le son',
    unmute: 'Activer le son',
    backToGlobe: 'Menu Globe',
  },
  play: {
    clueLabel: 'Mot-indice',
    instructions: (username) =>
      `Pose ${username} sur la carte. Moins tu cumules de kilomètres sur les 2 manches, plus tu gagnes de Karma.`,
    placedCoords: 'Coordonnées posées',
    awaitingClick: 'En attente de clic',
    zoomBtn: 'Zoomer',
    photoUnavailable: 'Photo indisponible',
    photoFallbackHint: 'Appuie-toi sur le mot-indice pour placer ton explorateur.',
    validating: 'Validation...',
    confirmPin: 'Valider ma position',
    placeCharacterHint: 'Clique sur la carte pour poser ton point',
  },
  reveal: {
    timeUp: 'Temps écoulé',
    bullseye: 'En plein dans le mille !',
    greatAccuracy: 'Superbe précision !',
    goodLead: 'Bonne piste !',
    exploreCloser: 'À explorer de plus près',
    yourDistance: 'Ta distance',
    noPin: 'Aucun clic',
    accuracy: 'Précision',
    explorersPlaced: (count) => `Explorateurs posés (${count})`,
    avgShort: 'Moy.',
    nextRound: (next, total) => `Manche suivante (${next}/${total})`,
    seeRankKarma: 'Voir rang & Karma',
  },
  gameOver: {
    roundsCompleted: '2 manches complètes',
    currentRank: (rank) => `Rang actuel : #${rank}`,
    totalDistance: 'Distance cumulée',
    karmaEarned: 'Karma gagnés',
    bestRound: 'Meilleure manche',
    streak: 'Série',
    copyResult: 'Copier le résultat',
    copied: 'Résumé copié',
    postComment: 'Publier en commentaire',
    posting: 'Publication…',
    posted: 'Publié !',
    postFailed: 'Échec de la publication',
    replayTraining: 'Rejouer en Entraînement',
    submitPhotoCta: 'Proposer ma photo (+5 Karma)',
    roundSummaryLine: (idx, clue) => `Manche ${idx} · Indice « ${clue} »`,
    dailyLeaderboardTitle: 'Classement du jour · Plus petite distance gagnante',
    dailyLeaderboardSub: '#1 gagne +250 Karma · #2 gagne +150 Karma · #3 gagne +75 Karma',
    playersCount: (count) => `${count} joueur${count > 1 ? 's' : ''}`,
    noScoresYet: 'Aucun score enregistré aujourd’hui.',
  },
  leaderboard: {
    meta: (date) => `Classement · ${date} · Le moins de km remporte les Karmas`,
    title: 'Champions du jour',
    viewResult: 'Voir mon résultat',
    playNow: 'Jouer maintenant',
    emptyTitle: 'Prends la 1ère place aujourd’hui (+250 Karma)',
    emptyBody:
      'Cumule la plus petite distance sur les 2 lieux du jour pour gagner le bonus de Karma et mener le classement.',
    streakLine: (days, score) => `Série ${days} j · ${score} pts`,
  },
  champion: {
    badge: 'Meilleur score',
    allTimeTitle: 'Record absolu',
    dailyTitle: 'Leader du jour (#1)',
    distanceLabel: 'Distance',
    scoreLabel: 'Score',
    emptyTitle: 'Aucun champion pour l’instant',
    emptySubtitle: 'Joue le défi du jour pour prendre la 1ère place.',
  },
  share: {
    header: (dateOrMode, username) => `PinIt Daily — ${dateOrMode} (${username})`,
    roundLine: (idx, distOrTimeout, emoji) => `Manche ${idx} : ${distOrTimeout} ${emoji}`,
    footerStats: (totalDist, karma, streakDays) =>
      `Distance : ${totalDist} · +${karma} Karma · Série ${streakDays} j`,
    invite: 'Pose ton explorateur sur la carte et bats ma distance !',
  },
  map: {
    osm: 'OpenStreetMap',
    atlas: 'Atlas',
    paper: 'Clair',
    night: 'Nuit',
    styleAria: 'Style de carte',
    distance: 'Distance',
  },
  avatarModal: {
    title: 'Atelier d’explorateur',
    subtitle: 'Personnalise ton profil, ton équipement et la langue du jeu.',
    close: 'Fermer',
    nameLabel: 'Pseudo affiché au-dessus de ton personnage',
    defaultName: 'Explorateur',
    suitColor: 'Couleur de tenue',
    antenna: 'Antenne',
    hat: 'Chapeau',
    eyes: 'Regard',
    languageTitle: 'Langue du jeu',
    languageAutoNote: (resolved) => `Détection navigateur : ${resolved}`,
    cancel: 'Annuler',
    save: 'Sauvegarder',
    colors: {
      '#FF4500': 'Orange Solaire',
      '#2563EB': 'Cobalt',
      '#059669': 'Émeraude',
      '#D97706': 'Ambre',
      '#7C3AED': 'Violet Prisme',
      '#334155': 'Obsidienne',
    },
    antennas: {
      classic: 'Sphère',
      compass: 'Étoile',
      bolt: 'Éclair',
      leaf: 'Feuille',
    },
    hats: {
      none: 'Aucun',
      explorer: 'Explorateur',
      beanie: 'Bonnet',
      crown: 'Couronne',
    },
    eyesList: {
      classic: 'Classique',
      shades: 'Solaires',
      monocle: 'Monocle',
      happy: 'Sourire',
    },
  },
  submitModal: {
    title: 'Proposer un lieu (+20 Karma)',
    subtitle: 'Ajoute ta photo extérieure avec GPS en direct ou cherche un monument Wikipédia.',
    close: 'Fermer',
    tabPersonal: 'Ma photo & GPS',
    tabWiki: 'Lieu Wikipédia',
    stepPhoto: '1. Photo prise dehors',
    changePhoto: 'Changer la photo',
    pickPhoto: 'Prendre / Choisir une photo',
    privacyTip: 'Astuce vie privée : évite numéros de rue et plaques.',
    stepLocation: '2. GPS en direct ou adresse',
    locating: 'Localisation...',
    useGps: 'Ma position GPS',
    addressPlaceholder: 'Ou tape une ville / rue (ex : Lyon Bellecour)...',
    centerBtn: 'Centrer',
    coordsLocked: (lat, lng) => `Point fixé : ${lat}°, ${lng}°`,
    coordsHint: 'Clique sur la mini-carte ou utilise le GPS.',
    placeLabel: 'Quartier / Ville',
    placePlaceholder: 'Ex : Croix-Rousse',
    countryLabel: 'Pays',
    countryPlaceholder: 'Ex : France',
    clueLabel: 'Mot-indice (1 mot)',
    cluePlaceholder: 'Ex : Lanterne',
    publishing: 'Publication...',
    publishPersonal: 'Publier ce défi (+20 Karma)',
    wikiPlaceholder: 'Ex : Mont-Saint-Michel, Petra, Reykjavik...',
    searching: 'Recherche...',
    searchBtn: 'Chercher',
    changePlace: 'Changer',
    wikiCluePlaceholder: 'Ex : Marée, Basalte...',
    wikiCountryPlaceholder: 'Ex : France, Islande...',
    sending: 'Envoi...',
    publishWiki: 'Publier ce lieu (+20 Karma)',
    errors: {
      invalidImage: 'Impossible de charger cette photo (JPG ou PNG requis).',
      gpsUnavailable: 'Géolocalisation indisponible sur ce navigateur.',
      gpsDenied: 'GPS refusé. Cherche une adresse ou clique sur la mini-carte.',
      gpsTimeout: 'Position introuvable. Utilise la recherche ou la mini-carte.',
      addressNotFound: 'Adresse introuvable. Clique sur la mini-carte.',
      addressError: 'Erreur de recherche d’adresse.',
      needPhoto: 'Ajoute d’abord une photo extérieure.',
      needCoords: 'Utilise le GPS, une adresse ou clique sur la mini-carte.',
      needNameClue: 'Renseigne le nom du lieu et un mot-indice.',
      submitError: 'Erreur lors de l’envoi.',
      networkError: 'Erreur réseau lors de la publication.',
      wikiNotFound: 'Aucun lieu Wikipédia avec photo et coordonnées trouvé.',
      wikiNetwork: 'Impossible de joindre Wikipédia.',
      needWikiClue: 'Ajoute un indice en un mot.',
    },
    successPersonal: (name, bonus) => `« ${name} » est en ligne ! Tu gagnes +${bonus} Karma.`,
    successWiki: (title, bonus) => `« ${title} » rejoint les défis ! (+${bonus} Karma)`,
  },
  lightbox: {
    close: 'Fermer l’aperçu',
    alt: 'Aperçu agrandi du lieu mystère',
  },
};

const es: TranslationDict = {
  ...en,
  locale: 'es-ES',
  htmlTitle: 'PinIt Daily — Juego diario de geografía',
  nav: {
    daily: 'Desafío diario',
    training: 'Entrenamiento',
    leaderboard: 'Clasificación',
    submit: 'Proponer lugar',
  },
  hero: {
    ...en.hero,
    meta: (date, count) => `Desafío ${date} · ${count} rondas · 60s cada una`,
    title: 'Explora la Tierra en 2 rondas',
    tapToStart: 'Toca para empezar',
    tapToReview: 'Ver mis resultados',
    readyLine: (username) => `${username} listo para jugar`,
    promptLine: 'Toca el globo 3D para comenzar',
    streakUnit: 'd racha',
    placesUnit: 'lugares',
    trainingBtn: 'Entrenar',
    loadingBtn: 'Cargando...',
    myPhotoBtn: (count) => `Subir (${count})`,
    playDailyBtn: 'Jugar',
    languageLabel: 'Idioma',
  },
  hud: {
    ...en.hud,
    roundLabel: (cur, tot) => `RONDA ${cur}/${tot}`,
    dailyChallenge: (date) => `Diario · ${date}`,
    trainingMode: 'Entrenamiento',
    timerLabel: 'Tiempo',
    pinLocked: 'Posición guardada',
    backToGlobe: 'Menú Globo',
  },
  play: {
    ...en.play,
    clueLabel: 'Pista',
    instructions: (username) =>
      `Coloca a ${username} en el mapa. Menos kilómetros en las 2 rondas te darán más Karma.`,
    placedCoords: 'Coordenadas',
    awaitingClick: 'Esperando clic',
    zoomBtn: 'Ampliar',
    confirmPin: 'Confirmar posición',
    placeCharacterHint: 'Haz clic en el mapa para marcar',
  },
  reveal: {
    ...en.reveal,
    timeUp: 'Tiempo agotado',
    bullseye: '¡En el blanco!',
    greatAccuracy: '¡Gran precisión!',
    goodLead: '¡Buena pista!',
    exploreCloser: 'Sigue explorando',
    yourDistance: 'Tu distancia',
    accuracy: 'Precisión',
    nextRound: (next, total) => `Siguiente ronda (${next}/${total})`,
    seeRankKarma: 'Ver puesto y Karma',
  },
  gameOver: {
    ...en.gameOver,
    roundsCompleted: '2 rondas completas',
    currentRank: (rank) => `Puesto actual: #${rank}`,
    totalDistance: 'Distancia total',
    karmaEarned: 'Karma ganado',
    bestRound: 'Mejor ronda',
    streak: 'Racha',
    copyResult: 'Copiar resultado',
    copied: 'Copiado',
    replayTraining: 'Entrenar de nuevo',
    submitPhotoCta: 'Subir foto (+5 Karma)',
    dailyLeaderboardTitle: 'Clasificación diaria · Menor distancia gana',
  },
  leaderboard: {
    ...en.leaderboard,
    title: 'Campeones del día',
    viewResult: 'Ver mi resultado',
    playNow: 'Jugar ahora',
  },
  champion: {
    ...en.champion,
    badge: 'Mejor puntuación',
    allTimeTitle: 'Récord absoluto',
    dailyTitle: 'Líder de hoy (#1)',
    distanceLabel: 'Distancia',
    scoreLabel: 'Puntos',
    emptyTitle: 'Sin campeón aún',
    emptySubtitle: 'Juega el desafío diario para liderar.',
  },
  map: {
    osm: 'OpenStreetMap',
    atlas: 'Atlas',
    paper: 'Claro',
    night: 'Noche',
    styleAria: 'Estilo de mapa',
    distance: 'Distancia',
  },
  avatarModal: {
    ...en.avatarModal,
    title: 'Perfil de explorador',
    subtitle: 'Personaliza tu avatar, equipo e idioma del juego.',
    languageTitle: 'Idioma del juego',
    languageAutoNote: (resolved) => `Navegador: ${resolved}`,
    cancel: 'Cancelar',
    save: 'Guardar',
  },
};

const de: TranslationDict = {
  ...en,
  locale: 'de-DE',
  htmlTitle: 'PinIt Daily — Tägliches Geografie-Spiel',
  nav: {
    daily: 'Tages-Challenge',
    training: 'Training',
    leaderboard: 'Rangliste',
    submit: 'Ort vorschlagen',
  },
  hero: {
    ...en.hero,
    meta: (date, count) => `Challenge ${date} · ${count} Runden · je 60s`,
    title: 'Erkunde die Erde in 2 Runden',
    tapToStart: 'Tippen zum Starten',
    tapToReview: 'Ergebnisse ansehen',
    readyLine: (username) => `${username} startklar`,
    promptLine: 'Tippe auf den 3D-Globus',
    streakUnit: 'T Serie',
    placesUnit: 'Orte',
    trainingBtn: 'Training',
    loadingBtn: 'Lädt...',
    myPhotoBtn: (count) => `Senden (${count})`,
    playDailyBtn: 'Spielen',
    languageLabel: 'Sprache',
  },
  hud: {
    ...en.hud,
    roundLabel: (cur, tot) => `RUNDE ${cur}/${tot}`,
    dailyChallenge: (date) => `Täglich · ${date}`,
    trainingMode: 'Training',
    timerLabel: 'Zeit',
    pinLocked: 'Position gespeichert',
    backToGlobe: 'Globus-Menü',
  },
  play: {
    ...en.play,
    clueLabel: 'Hinweiswort',
    instructions: (username) => `Setze ${username} auf die Karte. Weniger Gesamtdistanz bringt mehr Karma.`,
    placedCoords: 'Gesetzter Pin',
    awaitingClick: 'Warte auf Klick',
    zoomBtn: 'Zoom',
    confirmPin: 'Position bestätigen',
    placeCharacterHint: 'Klicke auf die Karte',
  },
  reveal: {
    ...en.reveal,
    timeUp: 'Zeit abgelaufen',
    bullseye: 'Volltreffer!',
    greatAccuracy: 'Sehr präzise!',
    goodLead: 'Guter Tipp!',
    exploreCloser: 'Weiter erkunden',
    yourDistance: 'Deine Distanz',
    accuracy: 'Genauigkeit',
    nextRound: (next, total) => `Nächste Runde (${next}/${total})`,
    seeRankKarma: 'Rang & Karma ansehen',
  },
  gameOver: {
    ...en.gameOver,
    roundsCompleted: '2 Runden abgeschlossen',
    currentRank: (rank) => `Aktueller Rang: #${rank}`,
    totalDistance: 'Gesamtdistanz',
    karmaEarned: 'Karma erhalten',
    bestRound: 'Beste Runde',
    streak: 'Serie',
    copyResult: 'Ergebnis kopieren',
    copied: 'Kopiert',
    replayTraining: 'Training spielen',
    submitPhotoCta: 'Foto senden (+20 Karma)',
    dailyLeaderboardTitle: 'Tagesrangliste · Kürzeste Distanz gewinnt',
  },
  leaderboard: {
    ...en.leaderboard,
    title: 'Tages-Champions',
    viewResult: 'Mein Ergebnis',
    playNow: 'Jetzt spielen',
  },
  champion: {
    ...en.champion,
    badge: 'Bester Score',
    allTimeTitle: 'Allzeit-Rekord',
    dailyTitle: 'Heutiger #1-Champion',
    distanceLabel: 'Distanz',
    scoreLabel: 'Punkte',
    emptyTitle: 'Noch kein Champion',
    emptySubtitle: 'Spiele die Tages-Challenge für Platz 1.',
  },
  map: {
    osm: 'OpenStreetMap',
    atlas: 'Atlas',
    paper: 'Hell',
    night: 'Nacht',
    styleAria: 'Kartenstil',
    distance: 'Distanz',
  },
  avatarModal: {
    ...en.avatarModal,
    title: 'Entdecker-Profil',
    subtitle: 'Passe dein Profil, deine Ausrüstung und deine Sprache an.',
    languageTitle: 'Spielsprache',
    languageAutoNote: (resolved) => `Browser erkannt: ${resolved}`,
    cancel: 'Abbrechen',
    save: 'Speichern',
  },
};

export const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  en,
  fr,
  es,
  de,
};
