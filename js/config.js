// Tous les réglages du jeu.
//
// Unités : le monde fait toujours 1000 unités de haut, quelle que soit la
// taille de l'écran. Une vitesse de 1000 traverse donc l'écran en 1 seconde.
// Les durées sont en secondes, les angles en radians.

export const CONFIG = {
  world: {
    height: 1000,
    // Largeur maximale de la zone de lancer (utile sur ordinateur ou en paysage).
    maxFieldWidth: 640,
    // Pesanteur. Plus petit = nombres plus flottants, plus de temps pour réfléchir.
    gravity: 700,
    // Rebond sur les bords gauche et droit (0 = mou, 1 = élastique).
    wallBounce: 0.6,
  },

  launch: {
    // Hauteur du sommet de la cloche, en fraction de l'écran depuis le haut.
    apexMin: 0.2,
    apexMax: 0.4,
    // Dérive horizontale maximale pendant tout le vol, en fraction de la zone.
    drift: 0.3,
    // Balancement du nombre. Faible, pour ne jamais confondre 6 et 9.
    maxTilt: 0.16,
    tiltSpeed: 1.8,
    // Écart entre deux lancers d'une même vague.
    stagger: 0.3,
    // Respiration quand l'écran est vide, avant la vague suivante.
    gap: 0.45,
    firstDelay: 0.6,
  },

  // Vagues du prototype. Sera remplacé par la vraie progression à l'étape 2.
  waves: {
    // Premiers lancers imposés, un tableau par vague.
    intro: [[4], [5], [6], [12], [7], [9, 8]],
    // Ensuite : tirage au hasard.
    min: 4,
    max: 50,
    sizeMin: 1,
    sizeMax: 3,
    // Probabilité qu'un nombre lancé soit premier.
    primeChance: 0.35,
  },

  size: {
    // Rayon des nombres, en fraction de la largeur de la zone de jeu.
    radius: 0.135,
    // Taille des morceaux par rapport au nombre d'origine.
    pieceScale: 0.88,
    // Zone sensible par rapport à la forme dessinée. Identique pour tous les
    // nombres : elle ne doit pas trahir les premiers.
    hitScale: 1.06,
  },

  blade: {
    // Vitesse minimale du doigt pour trancher (évite les coupes par simple appui).
    minSpeed: 130,
    // Fenêtre de mesure de la vitesse et de l'angle du geste.
    directionWindow: 0.045,
    // Délai avant qu'un même geste puisse trancher un morceau qu'il a créé.
    sameStrokeDelay: 0.15,
    // Durée de vie de la traînée.
    trailLife: 0.16,
    // Épaisseur au niveau du doigt : trait blanc, puis halo.
    coreWidth: 11,
    glowWidth: 26,
    // Finesse du lissage de la traînée (points ajoutés entre deux mesures).
    smoothing: 5,
    coreColor: '#ffffff',
    glowColor: 'rgba(120, 200, 255, 0.32)',
  },

  cut: {
    // Micro-arrêt au moment de la coupe.
    hitStop: 0.05,
    // La ligne de coupe suit le geste, mais reste assez près du centre pour
    // donner deux vraies moitiés. 0 = toujours au centre, 1 = coupe exacte.
    maxOffset: 0.4,
    // Moitiés qui s'écartent.
    halfSpeed: 250,
    halfSpin: 2.2,
    halfLife: 0.5,
    // Part de la vitesse du nombre conservée par les moitiés.
    halfInherit: 0.35,
    // Morceaux : écartement horizontal et hauteur du rebond.
    pieceSpread: 170,
    pieceRise: 190,
    // Rebond minimal quand la coupe a lieu tout en haut.
    pieceMinRise: 30,
    // Durée d'apparition des morceaux.
    popTime: 0.16,
    // Éclair le long de la coupe.
    slashLife: 0.16,
  },

  prime: {
    // Contact avec un premier : arrêt un peu plus sec que pour une coupe.
    hitStop: 0.08,
    // Poussée dans le sens du geste, et petit rebond vers le haut.
    knock: 160,
    knockUp: 170,
    // Pendant ce délai, le même premier ne peut pas être touché de nouveau.
    immunity: 0.5,
    flashLife: 0.3,
  },

  gold: {
    // Temps où le morceau premier doré reste lisible avant de s'envoler.
    hold: 0.4,
    flight: 0.45,
    fill: '#ffd24a',
    edge: '#fff0b8',
  },

  look: {
    background: '#0e1120',
    ink: '#10142a',
    // Couleurs tirées au hasard, sans lien avec le nombre. Pas de jaune :
    // il est réservé aux morceaux premiers dorés.
    colors: ['#62c4ff', '#ff8a94', '#7fe3a3', '#c7a2ff', '#ff9fdc', '#69e2d9'],
    font: 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  },

  perf: {
    // Densité de pixels maximale du canvas. Au-delà de 2, le gain est
    // invisible en mouvement et le coût est élevé.
    maxPixelRatio: 2,
    // Pas de temps maximal, pour éviter les sauts après un ralentissement.
    maxStep: 0.05,
  },
};
