# template-immobilier

Site de démonstration : Rive & Associés, agence immobilière fictive de Lausanne. Réalisé par [Wahl BI Consulting](https://wahl-bi-consulting.ch).

- Site statique sans construction ni dépendance, publié par GitHub Pages sur `immobilier.wahl-bi-consulting.ch`.
- Aucune photo, aucune requête externe, aucun cookie, rien n'est envoyé.

## Fichiers

- `panorama.js` : maquette de la rive en WebGL 2 (géométrie, ombres portées, occlusion, reflets, course du soleil à Lausanne aux 21 juin, 21 septembre et 21 décembre). Le même code dessine la façade de chaque bien et la coupe du coteau de la section Vendre, calée sur la largeur des colonnes.
- `biens.js` : les neuf biens. Chaque étage est une suite de rangées `[profondeur, pièce, largeur, …]` ; la somme des pièces doit donner la surface annoncée.
- `plans.js` : portes, fenêtres, escaliers et mobilier déduits de `biens.js`, dessinés à l'échelle, et taches de soleil au sol selon la date, l'heure et le débord au-dessus des fenêtres.
- `app.js` : panorama, recherche liée à la carte, fiche d'un bien, comparaison de deux biens, feuille A4, rendez-vous `.ics`, tenue des charges, estimation.
- `panorama.webp` : image de secours calculée par `panorama.js`, affichée avant le rendu, sans JavaScript ou sans WebGL 2. À refaire si la scène change.
- `mentions-legales.html`, `404.html`, `style.css`, `polices/` (Manrope, licence SIL OFL).

## Liens directs

`#bien-<id>` ouvre une fiche, `#comparer-<id>-et-<id>` une comparaison (deux ventes ou deux locations). Les identifiants sont ceux de `biens.js` ; tout autre texte est ignoré.

## Règle de calcul des charges

Intérêt théorique 5 % de l'hypothèque, entretien 1 % du prix, dette ramenée aux deux tiers du prix en 15 ans, limite d'un tiers du revenu brut, 20 % de fonds propres dont la moitié hors 2e pilier.

Essai local : servir le dossier avec n'importe quel serveur statique (`npx serve .`).
