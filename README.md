# template-immobilier

Site de démonstration : Rive & Associés, agence immobilière fictive de Lausanne. Réalisé par [Wahl BI Consulting](https://wahl-bi-consulting.ch).

- Site statique sans construction ni dépendance, publié par GitHub Pages sur `immobilier.wahl-bi-consulting.ch`.
- Aucune photo, aucune requête externe, aucun cookie, rien n'est envoyé.

## Fichiers

- `panorama.js` : maquette de la rive en WebGL 2 (géométrie, ombres portées, occlusion, reflets, course du soleil du 21 septembre à Lausanne). Le même code dessine la façade de chaque bien.
- `biens.js` : les neuf biens. Chaque étage est une suite de rangées `[profondeur, pièce, largeur, …]` ; la somme des pièces doit donner la surface annoncée.
- `app.js` : panorama, recherche liée à la carte, fiche avec plan coté, tenue des charges, estimation.
- `panorama.webp` : image de secours calculée par `panorama.js`, affichée avant le rendu, sans JavaScript ou sans WebGL 2. À refaire si la scène change.
- `mentions-legales.html`, `404.html`, `style.css`, `polices/` (Manrope, licence SIL OFL).

## Règle de calcul des charges

Intérêt théorique 5 % de l'hypothèque, entretien 1 % du prix, amortissement du 2e rang jusqu'à 65 % du prix en 15 ans, limite d'un tiers du revenu brut, 20 % de fonds propres dont la moitié hors 2e pilier.

Essai local : servir le dossier avec n'importe quel serveur statique (`npx serve .`).
