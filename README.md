# Premiers

Mini-jeu web mobile qui apprend la décomposition en facteurs premiers : tranche les nombres composés, laisse passer les premiers.

HTML, CSS et JavaScript vanilla, sans dépendance ni build.

## Jouer sur son téléphone (même réseau Wi-Fi)

    python3 -m http.server 8000 --bind 0.0.0.0

Puis ouvrir `http://ADRESSE-IP-DE-L-ORDINATEUR:8000` sur le téléphone.
Ajouter `?debug` à l'adresse pour afficher les images par seconde.

Le jeu utilise des modules JavaScript : il faut passer par un serveur, ouvrir `index.html` par double-clic ne marche pas.

## Tests

    npm test

## Fichiers

- `js/config.js` : tous les réglages (gravité, vitesses, tailles, délais, probabilités)
- `js/numbers.js` : primalité, choix des facteurs, décomposition
- `js/geometry.js` : formes, intersection geste/forme, découpe
- `js/game.js` : simulation, sans DOM
- `js/input.js`, `js/render.js`, `js/main.js` : gestes, dessin, boucle
