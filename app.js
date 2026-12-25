// Rive & Associés : panorama, recherche liée à la carte, fiches, tenue des charges, estimation.
import { Rendu, rive, portrait, cadrer, coteau, cadrerCoupe, QUAI, soleil, ensoleillement, SAISONS } from "./panorama.js";
import { plan, taches, dessinTaches } from "./plans.js";
import { BIENS } from "./biens.js";

const NB = "\u00a0", $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calme = matchMedia("(prefers-reduced-motion: reduce)");
const milliers = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, "’"), chf = (n) => `CHF${NB}${milliers(n)}.–`;
const virgule = (n, d) => (d === undefined ? String(n) : n.toFixed(d)).replace(".", ",");
const heureFr = (h, pas = 1) => { const m = Math.round(h * 60 / pas) * pas; return `${Math.floor(m / 60)}${NB}h${m % 60 ? NB + String(m % 60).padStart(2, "0") : ""}`; };
const prixDe = (b) => b.mode === "vente" ? chf(b.prix) : `${chf(b.prix)} par mois`;
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const POINTS = ["nord", "nord-est", "est", "sud-est", "sud", "sud-ouest", "ouest", "nord-ouest"], point = (a) => POINTS[Math.round(a / 45) % 8];
const doux = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

/* ---------- Panorama ---------- */
const toile = $("#panorama"), curseur = $("#heure"), racine = document.documentElement;
let vue = null, anime = !calme.matches, visible = true, temps = 0, dernier = 0, demande = 0;
function cadrerPanorama() {
  const r = toile.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(3.4e6 / (r.width * r.height)));
  toile.width = Math.round(r.width * d); toile.height = Math.round(r.height * d);
  const t = doux(.62, 1.35, r.width / r.height); // en portrait, le cadre se resserre sur l'hôtel et le vignoble
  vue.vue = { cam: [12 - 10 * t, 13, 132], angle: 33 - 7 * t, horizon: .35 + .04 * t };
}
function eclairer() {
  const h = +curseur.value, s = vue.peindre({ heure: h, ...vue.vue }); vue.composer(temps);
  racine.classList.toggle("nuit", s.hauteur < -1); $("#heure-lue").textContent = heureFr(h); curseur.setAttribute("aria-valuetext", heureFr(h) + (s.hauteur > 0 ? `, soleil à ${Math.round(s.hauteur)} degrés` : ", soleil couché"));
  $("#astre").setAttribute("transform", `translate(${(h - 8) / 12 * 320} ${70 - s.hauteur * 1.35})`);
}
function boucle(t) {
  demande = 0; if (!anime || !visible || document.hidden) return;
  if (t - dernier > 32) { temps += Math.min(.05, (t - dernier) / 1000); dernier = t; vue.composer(temps); } demande = requestAnimationFrame(boucle);
}
const relancer = () => { if (vue && !demande) demande = requestAnimationFrame(boucle); };
function panorama() {
  vue = new Rendu(toile); vue.charger(rive()); cadrerPanorama();
  let d = ""; for (let h = 8; h <= 20; h += .25) d += `${d ? "L" : "M"}${((h - 8) / 12 * 320).toFixed(1)} ${(70 - soleil(h).hauteur * 1.35).toFixed(1)}`;
  $("#lumiere").insertAdjacentHTML("afterbegin", `<svg viewBox="-12 -2 344 86" aria-hidden="true"><path d="${d}" class="course"/><path d="M-12 70H332" class="sol"/><g id="astre"><circle r="11"/></g></svg>`); $("#lumiere").hidden = false;
  eclairer(); toile.classList.add("pret");
  // Rendu perdu en cours de visite : l'image fixe, toujours dessous, reprend sa place
  toile.addEventListener("webglcontextlost", () => { anime = false; toile.classList.remove("pret"); racine.classList.add("sans-volume"); $("#lumiere").hidden = true; });
  let prevu = 0; const plusTard = (f) => { cancelAnimationFrame(prevu); prevu = requestAnimationFrame(f); };
  curseur.addEventListener("input", () => plusTard(eclairer));
  new ResizeObserver(() => plusTard(() => { cadrerPanorama(); eclairer(); })).observe(toile);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; relancer(); }).observe(toile); document.addEventListener("visibilitychange", relancer);
  const p = $("#pause"), dire = () => { p.textContent = anime ? "Arrêter l’eau" : "Animer l’eau"; p.setAttribute("aria-pressed", String(!anime)); }; dire();
  p.addEventListener("click", () => { anime = !anime; dire(); relancer(); }); relancer();
}

/* ---------- Portraits des biens : un seul atelier de rendu pour toutes les façades ---------- */
let studio = null;
function photographier(bien, cible, heure, saison) {
  if (!studio) return; const c = studio.canvas; if (c.width !== cible.width || c.height !== cible.height) { c.width = cible.width; c.height = cible.height; }
  if (studio.bien !== bien) { studio.charger(portrait(bien)); studio.bien = bien; }
  const k = cadrer(bien, cible.width / cible.height, heure, saison); studio.peindre({ heure: k.heure, ...k.vue }); studio.composer(0);
  cible.getContext("2d").drawImage(c, 0, 0); return k.heure;
}
try { panorama(); } catch (e) { racine.classList.add("sans-volume"); vue = null; }
if (vue) try { studio = new Rendu(document.createElement("canvas")); studio.canvas.addEventListener("webglcontextlost", () => { studio = null; }); } catch (e) { studio = null; }

/* ---------- Carte du Léman : contour relevé sur la forme réelle, longitude et latitude ---------- */
const RIVE = [[6.150, 46.205], [6.152, 46.219], [6.155, 46.257], [6.168, 46.283], [6.192, 46.315], [6.207, 46.347], [6.240, 46.382], [6.257, 46.396], [6.277, 46.404], [6.300, 46.428], [6.337, 46.457], [6.372, 46.464], [6.408, 46.461], [6.460, 46.479], [6.478, 46.496], [6.498, 46.508], [6.530, 46.512], [6.560, 46.510], [6.600, 46.515], [6.627, 46.505], [6.662, 46.505], [6.690, 46.501], [6.730, 46.486], [6.777, 46.475], [6.812, 46.469], [6.843, 46.459], [6.862, 46.448], [6.893, 46.439], [6.912, 46.429], [6.927, 46.413], [6.925, 46.399], [6.905, 46.394], [6.860, 46.397], [6.852, 46.387], [6.806, 46.394], [6.722, 46.407], [6.665, 46.406], [6.589, 46.402], [6.540, 46.398], [6.510, 46.405], [6.473, 46.394], [6.480, 46.376], [6.425, 46.362], [6.387, 46.345], [6.352, 46.352], [6.326, 46.371], [6.302, 46.366], [6.285, 46.348], [6.262, 46.325], [6.243, 46.303], [6.224, 46.278], [6.205, 46.253], [6.183, 46.224], [6.160, 46.205]];
const X = (lon) => (lon - 6.085) * 1105, Y = (lat) => (46.555 - lat) * 1602; // un degré de longitude vaut 0,69 degré de latitude ici
const chemin = (p) => { const n = p.length, q = (i) => p[(i + n) % n]; let d = `M${X(q(0)[0]).toFixed(1)} ${Y(q(0)[1]).toFixed(1)}`; for (let i = 0; i < n; i++) { const [a, b, c, e] = [q(i - 1), q(i), q(i + 1), q(i + 2)].map(([x, y]) => [X(x), Y(y)]); d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, ...c].map((v) => v.toFixed(1)).join(" ")}`; } return d + "Z"; };
const NOMS = { ouchy: [0, -30], "saint-sulpice": [26, -58], montreux: [2, -28], nyon: [-18, -14, "end"], morges: [-10, -28], vevey: [10, -28], lutry: [34, -28], rolle: [-6, -28], versoix: [-18, 4, "end"] };
function carte() {
  const d = chemin(RIVE), bande = [[92, "#2B4478"], [66, "#3A5690"], [42, "#5472AC"], [22, "#7C97C8"], [7, "#AFC3E4"]];
  $("#carte").innerHTML = `<svg viewBox="0 0 960 612" role="img" aria-label="Carte du Léman, de Genève à l’ouest à Montreux à l’est. Les biens trouvés y sont placés ; la liste donne les mêmes informations.">
    <defs><clipPath id="lac"><path d="${d}"/></clipPath></defs>
    <path d="${d}" class="ombre"/><g clip-path="url(#lac)"><path d="${d}" fill="#16233F"/>${bande.map(([l, c]) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${l}"/>`).join("")}<path d="${d}" class="relief"/></g>
    <path d="M${X(6.150)} ${Y(46.205)}C${X(6.14)} ${Y(46.203)} ${X(6.13)} ${Y(46.206)} ${X(6.1)} ${Y(46.198)}M${X(6.86)} ${Y(46.396)}C${X(6.868)} ${Y(46.37)} ${X(6.90)} ${Y(46.33)} ${X(6.915)} ${Y(46.2)}" class="rhone"/>
    <g class="reperes"><text x="${X(6.163)}" y="${Y(46.182)}">Genève</text><text x="${X(6.48)}" y="${Y(46.353)}">Thonon</text><text x="${X(6.589)}" y="${Y(46.382)}">Évian</text><text x="${X(6.62)}" y="${Y(46.452)}" class="eau">Léman</text><text x="${X(6.925)}" y="${Y(46.30)}">Rhône</text></g>
    <g class="nord" transform="translate(910 50)"><path d="M0-26l8 26H-8z"/><text y="22">N</text></g>
    ${BIENS.map((b) => { const [x, y, a] = NOMS[b.id]; return `<g class="repere${y < 0 ? " haut" : ""}" data-id="${b.id}" transform="translate(${X(b.pos[0]).toFixed(1)} ${Y(b.pos[1]).toFixed(1)})"><circle class="prise" r="34"/>${b.id === "saint-sulpice" ? '<path class="rappel" d="M5-20L16-51"/>' : ""}<path class="maison" d="M-9 0v-13l9-8 9 8V0z"/><path class="porte" d="M-3 0v-8h6v8z"/><text x="${x}" y="${y}" text-anchor="${a || "middle"}">${b.lieu}</text></g>`; }).join("")}</svg>`;
  const c = $("#carte"); c.addEventListener("pointerover", (e) => { const g = e.target.closest(".repere"); if (g && e.pointerType === "mouse") choisir(g.dataset.id); });
  c.addEventListener("click", (e) => { const g = e.target.closest(".repere"); if (g) { choisir(g.dataset.id); ouvrir(g.dataset.id); } });
}

/* ---------- Recherche ---------- */
const form = $("#recherche"), liste = $("#liste"), vignettes = new Map();
let choisi = null, trouves = [];
const BUDGETS = { vente: [1200000, 1500000, 2000000, 2500000], location: [2000, 3000, 4000] };
function budgets() { const m = form.elements.mode.value; $("#budget").innerHTML = '<option value="">Sans limite</option>' + BUDGETS[m].map((v) => `<option value="${v}">${milliers(v)}${m === "vente" ? "" : " par mois"}</option>`).join(""); }
$("#commune").insertAdjacentHTML("beforeend", BIENS.map((b) => b.lieu).sort((a, b) => a.localeCompare(b, "fr")).map((l) => `<option>${l}</option>`).join(""));
function vignette(b) { // peinte une seule fois, gardée ensuite
  if (!vignettes.has(b.id)) { const c = document.createElement("canvas"); c.width = 420; c.height = 300; c.setAttribute("aria-hidden", "true"); vignettes.set(b.id, c); photographier(b, c); } return vignettes.get(b.id);
}
function chercher() {
  const f = form.elements, max = +f.budget.value || Infinity, cle = f.tri.value.replace("-", ""), s = f.tri.value[0] === "-" ? -1 : 1;
  trouves = BIENS.filter((b) => b.mode === f.mode.value && b.prix <= max && b.pieces >= +f.pieces.value && (!f.commune.value || b.lieu === f.commune.value)).sort((a, b) => s * (a[cle] - b[cle]) || a.prix - b.prix);
  const n = trouves.length, ailleurs = f.commune.value && !n && BIENS.find((b) => b.lieu === f.commune.value && b.mode !== f.mode.value);
  $("#voir").textContent = n ? `Voir ${n > 1 ? `les ${n} biens` : "le bien"}` : "Aucun bien";
  $("#compte").textContent = n ? `${n} ${n > 1 ? "biens" : "bien"} à ${f.mode.value === "vente" ? "vendre" : "louer"} ${n > 1 ? "correspondent" : "correspond"} à la recherche.` : "";
  liste.replaceChildren(...trouves.map((b) => {
    const li = document.createElement("li"); li.className = "rangee"; li.innerHTML = `<button type="button" class="rang" data-id="${b.id}"><span class="mots"><b>${b.lieu}</b><span>${b.titre}</span><small>${virgule(b.pieces)}${NB}pièces, ${b.m2}${NB}m²</small></span><strong>${prixDe(b)}</strong></button><label class="cocher"><input type="checkbox" data-paire value="${b.id}"><span>Comparer<span class="sr"> ${b.lieu}</span></span></label>`; if (studio) $("button", li).prepend(vignette(b)); return li;
  }));
  if (!n) { const li = document.createElement("li"); li.className = "aucun"; li.innerHTML = `<p><b>Aucun bien ne correspond.</b> ${ailleurs ? `À ${ailleurs.lieu}, le seul bien disponible est à ${ailleurs.mode === "vente" ? "vendre" : "louer"}.` : "Un budget plus large ou moins de pièces donnera un résultat."}</p><button type="button" class="bouton" id="effacer">Effacer les critères</button>`; liste.append(li); }
  $$(".repere").forEach((g) => g.classList.toggle("absent", !trouves.some((b) => b.id === g.dataset.id)));
  choisir(trouves.some((b) => b.id === choisi) ? choisi : trouves[0]?.id); majPaire();
}
function choisir(id) {
  const b = BIENS.find((x) => x.id === id), g = $("#grand"), change = choisi !== id; choisi = id; $(".resultats").classList.toggle("vide", !b);
  $$(".rang").forEach((r) => r.classList.toggle("choisi", r.dataset.id === id)); $$(".repere").forEach((r) => r.classList.toggle("choisi", r.dataset.id === id)); $(".repere.choisi")?.parentNode.append($(".repere.choisi"));
  if (!b) return; if (change && g.offsetParent) photographier(b, g);
  g.setAttribute("aria-label", `Maquette : ${b.titre}, ${b.lieu}`); $("#grand-titre").textContent = `${b.lieu}, ${b.quartier}`; $("#grand-soleil").textContent = `Façade ${point(b.azimut)}, au soleil ${plage(b)} fin septembre`;
}
const plage = (b) => { const [[a, z]] = ensoleillement(b.azimut); return `de ${heureFr(a, 5)} à ${heureFr(z, 5)}`; };
form.addEventListener("change", (e) => { if (e.target.name === "mode") { budgets(); paire = []; } chercher(); });
form.addEventListener("submit", (e) => { e.preventDefault(); $("#biens-titre").scrollIntoView({ behavior: calme.matches ? "auto" : "smooth" }); liste.querySelector("button")?.focus({ preventScroll: true }); });
liste.addEventListener("pointerover", (e) => { const r = e.target.closest(".rang"); if (r && e.pointerType === "mouse") choisir(r.dataset.id); });
liste.addEventListener("focusin", (e) => { const r = e.target.closest(".rang"); if (r) choisir(r.dataset.id); });
liste.addEventListener("click", (e) => { const r = e.target.closest(".rang"); if (r) return ouvrir(r.dataset.id); if (e.target.id === "effacer") { const m = form.elements.mode.value; form.reset(); form.elements.mode.value = m; budgets(); chercher(); liste.querySelector("button").focus(); } });

/* ---------- Faits d'un bien, dits de la même façon à l'écran, dans la comparaison et sur papier ---------- */
const jourFr = (d, o = { weekday: "long", day: "numeric", month: "long" }) => d.toLocaleDateString("fr-CH", o).replace(/(^| )1 /, "$11er "), trouver = (id) => BIENS.find((b) => b.id === id);
const libre = (b) => { const d = new Date(); return jourFr(new Date(d.getFullYear(), d.getMonth() + b.libre, 1, 12), { day: "numeric", month: "long", year: "numeric" }); };
const faits = (b) => [["Type", b.type], ["Pièces", virgule(b.pieces)], ["Surface", `${b.m2}${NB}m²${b.mode === "vente" ? `, soit ${chf(b.prix / b.m2)} par m²` : ""}`],
  ["Charges", b.mode === "location" ? `Acompte de ${chf(b.charges)}, soit ${chf(b.prix + b.charges)} par mois avec le loyer` : b.charges ? `Copropriété : ${chf(b.charges)} par mois` : "Pas de copropriété"],
  ["Libre", `Dès le ${libre(b)}`], ["Bâtiment", `${b.annee}${NB}; chauffage ${b.chauffage.replace(/^(sondes|pompe)/, "par $1")}`], ["Énergie", `CECB : enveloppe ${b.cecb[0]}, efficacité globale ${b.cecb[1]}`], ["Avec", b.plus]];
const listeFaits = (l) => `<dl>${l.map(([t, d]) => `<dt>${t}</dt><dd>${d}</dd>`).join("")}</dl>`;
const heures = (az, s) => ensoleillement(az, s).map(([a, z]) => `${heureFr(a, 5)} à ${heureFr(z, 5)}`).join(", puis ") || "aucun";
const tableSoleil = (b) => `<table class="heures"><thead><tr><th scope="col">Soleil direct</th><th scope="col">Façade ${point(b.azimut)}</th><th scope="col">Arrière, ${point(b.azimut + 180)}</th></tr></thead><tbody>${Object.values(SAISONS).map((s) => `<tr><th scope="row">${s.nom}</th><td>${heures(b.azimut, s)}</td><td>${heures(b.azimut + 180, s)}</td></tr>`).join("")}</tbody></table>`;
const HORIZON = "Calcul pour un horizon dégagé : les montagnes et les immeubles voisins ne sont pas comptés.";
const plans = (b, ou) => b.niveaux.map((n, i) => ({ ...plan(b, i, ou, point(b.azimut)), no: i }));

/* ---------- Soleil dans les pièces ---------- */
const PIECES = { Séjour: "le séjour", Salon: "le salon", "Salle à manger": "la salle à manger", Cuisine: "la cuisine", "Cuisine et repas": "la cuisine", Suite: "la suite", Bureau: "le bureau", Bains: "la salle de bains", Douche: "la salle de douche", Buanderie: "la buanderie", Office: "l’office", Atelier: "l’atelier" };
const enumerer = (l) => l.length > 1 ? `${l.slice(0, -1).join(", ")} et ${l[l.length - 1]}` : l[0];
function eclairerPlans(b, dessins, racine, heure, saison) { // pose les taches de lumière sur les plans et les raconte
  const tout = dessins.flatMap(({ d, no }) => { const l = taches(d, b, heure, saison); $(`.taches[data-no="${no}"]`, racine).innerHTML = dessinTaches(l); return l; });
  const quand = `Le ${saison.nom} à ${heureFr(heure)}`, s = soleil(heure, b.azimut, saison); if (s.hauteur <= 0) return `${quand}, le soleil ${heure < 12 ? "n’est pas encore levé" : "est couché"}.`;
  if (!tout.length) return `${quand}, ${s.dir[2] > .02 ? "le soleil est trop haut ou trop de côté pour entrer par les fenêtres" : s.dir[2] < -.02 ? `le soleil éclaire l’arrière, côté ${point(b.azimut + 180)}, sans atteindre le sol des pièces` : "aucune fenêtre ne reçoit de soleil direct"}.`;
  const ch = tout.filter((t) => t.piece === "Chambre").length, noms = [...new Set(tout.map((t) => PIECES[t.piece]).filter(Boolean))]; if (ch) noms.push(ch > 1 ? `${["deux", "trois", "quatre", "cinq"][ch - 2]} chambres` : "une chambre");
  return `${quand}, le soleil entre dans ${enumerer(noms)}, jusqu’à ${virgule(Math.max(...tout.map((t) => t.loin)), 1)}${NB}m des fenêtres.`;
}

/* ---------- Fiche d'un bien ---------- */
const fiche = $("#fiche"), CRENEAUX = [9, 10.5, 14, 15.5, 17]; let retour = null;
const adresse = (ancre) => $("link[rel=canonical]").href + ancre, ancrer = (a) => location.hash !== a && history.pushState({ fiche: true }, "", a);
// Fenêtre refermée : l'adresse redevient celle de la page ; « Précédent » referme la fenêtre au lieu de quitter le site
function desancrer(sur) { if (fiche.open || duel.open || !/^#(bien|comparer)-/.test(location.hash)) return; history.state?.fiche && !sur ? history.back() : history.replaceState(null, "", location.pathname + location.search); }
function ouvrir(id) {
  const b = trouver(id), vente = b.mode === "vente", dessins = plans(b, "f"); let jours = prochains(8); retour = document.activeElement;
  fiche.innerHTML = `<div class="corps"><button type="button" class="fermer" data-fermer>Fermer</button>
    <div class="dessins"><figure class="facade"><canvas width="1240" height="840" role="img" aria-label="Maquette du bâtiment, façade ${point(b.azimut)}"></canvas></figure>
      <div class="plans">${dessins.map((p) => `<figure class="plan"><div class="glisse" tabindex="0" role="group" aria-label="Plan, ${p.legende}">${p.svg}</div><figcaption>${p.legende}</figcaption></figure>`).join("")}${dessins.length > 1 ? `<p class="somme">Ensemble des niveaux : <b>${b.m2}${NB}m²</b></p>` : ""}</div></div>
    <div class="dires"><div class="faits"><h2 id="fiche-titre">${b.titre}</h2><p class="ou">${b.lieu}, ${b.quartier}</p><p class="prix">${prixDe(b)}</p>${listeFaits(faits(b))}
        <div class="actions"><button type="button" class="bouton" data-visite>Choisir une visite</button><button type="button" class="lien" data-imprimer>Imprimer la fiche</button><button type="button" class="lien" data-lien>Copier le lien</button></div><p class="avis" role="status"></p></div>
      <div class="tenu"><section class="jour" aria-labelledby="jour-titre"><h3 id="jour-titre">Le soleil dans les pièces</h3>
        <fieldset class="types"><legend class="sr">Date</legend>${Object.entries(SAISONS).map(([k, s]) => `<label><input type="radio" name="saison" value="${k}"${k === "septembre" ? " checked" : ""}><span>${s.nom}</span></label>`).join("")}</fieldset>
        <div class="heure"><label for="f-heure">Heure</label><output id="f-lue" for="f-heure"></output><input id="f-heure" type="range" min="6" max="21.5" step="0.25"></div>
        <p class="entre" id="f-entre" role="status"></p></section>
        <div class="bilan">${tableSoleil(b)}<p class="note">${HORIZON}</p></div></div></div>
    <form class="visite" id="visite"><h3>Visiter ce bien</h3><p><label for="v-jour">Jour</label><select id="v-jour">${choixJours(jours)}</select></p><p><label for="v-heure">Heure</label><select id="v-heure">${CRENEAUX.map((h) => `<option value="${h}">${heureFr(h)}</option>`).join("")}</select></p><button class="bouton" type="submit">Demander la visite</button>${vente ? '<button class="second" type="button" data-charges>Calculer les charges de cet achat</button>' : ""}
      <p class="note" id="v-soleil"></p>${vente ? "" : '<p class="note">Dossier à préparer : pièce d’identité ou permis de séjour, trois dernières fiches de salaire, extrait récent du registre des poursuites.</p>'}<output class="recap" tabindex="-1"></output></form></div>`;
  const c = $("canvas", fiche), h = $("#f-heure", fiche); let image = 0; const dire = () => {
    const s = SAISONS[$("[name=saison]:checked", fiche).value], t = +h.value; $("#f-lue", fiche).textContent = heureFr(t); h.setAttribute("aria-valuetext", heureFr(t)); cancelAnimationFrame(image); image = requestAnimationFrame(() => fiche.open && photographier(b, c, t, s)); $("#f-entre", fiche).textContent = eclairerPlans(b, dessins, fiche, t, s);
  };
  h.value = studio ? photographier(b, c) : 13; dire();
  h.addEventListener("input", () => dire()); $(".jour .types", fiche).addEventListener("change", () => dire());
  const vj = $("#v-jour", fiche), vh = $("#v-heure", fiche), prevoir = () => {
    const j = jours[vj.value], t = +vh.value, s = soleil(t, b.azimut, celeste(j)); $("#v-soleil", fiche).textContent = `Ce jour-là à ${heureFr(t)}, par temps clair, la façade ${point(b.azimut)} est ${s.hauteur > 0 && s.dir[2] > .02 ? "au soleil" : "à l’ombre"}.`; $(".recap", fiche).textContent = "";
  }; vj.addEventListener("change", prevoir); vh.addEventListener("change", prevoir); prevoir(); nouveauJour = () => { jours = prochains(8); garder(vj, choixJours(jours)); prevoir(); };
  $("form", fiche).addEventListener("submit", (e) => {
    e.preventDefault(); const o = $(".recap", fiche), j = jours[vj.value], t = +vh.value;
    o.innerHTML = `<p>Visite : <b>${b.titre}</b>, ${b.lieu}, ${jourFr(j)} à ${heureFr(t)}, environ 45 minutes.</p><p><b>Démonstration : rien n’est envoyé.</b></p><p><button type="button" class="second" data-agenda>Ajouter à l’agenda</button></p>`; $("[data-agenda]", o).addEventListener("click", () => telecharger(`visite-${b.id}.ics`, agenda(b, j, t))); o.focus();
  });
  $("[data-charges]", fiche)?.addEventListener("click", () => { fiche.close(); desancrer(true); reprendre(b); });
  $("[data-visite]", fiche).addEventListener("click", () => { $("#visite", fiche).scrollIntoView({ behavior: calme.matches ? "auto" : "smooth", block: "center" }); vj.focus({ preventScroll: true }); });
  $("[data-imprimer]", fiche).addEventListener("click", () => print()); $("[data-lien]", fiche).addEventListener("click", () => copier(adresse(`#bien-${b.id}`), $(".avis", fiche)));
  fiche.dataset.id = id; ancrer(`#bien-${id}`); fiche.showModal(); fiche.scrollTop = 0;
}
fiche.addEventListener("click", (e) => { if (e.target === fiche || e.target.closest("[data-fermer]")) fiche.close(); });
fiche.addEventListener("close", () => { desancrer(); if (choisi) { const g = $("#grand"), b = trouver(choisi); if (g.offsetParent) photographier(b, g); } if (retour?.isConnected && document.activeElement === document.body) retour.focus({ preventScroll: true }); });
// Déclinaison et midi solaire d'un jour quelconque : équation du temps à une minute près, heure d'été suisse comprise
function celeste(d) {
  const n = Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 864e5), B = 2 * Math.PI * (n - 81) / 364, dimanche = (m) => 31 - new Date(d.getFullYear(), m, 31).getDay(), ete = d >= new Date(d.getFullYear(), 2, dimanche(2)) && d < new Date(d.getFullYear(), 9, dimanche(9));
  return { dec: 23.44 * Math.sin(2 * Math.PI * (284 + n) / 365), midi: 12.56 + ete - (9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B)) / 60 };
}

/* ---------- Ce que le visiteur emporte : lien, rendez-vous, feuille A4 ---------- */
async function copier(texte, avis) {
  try { await navigator.clipboard.writeText(texte); avis.textContent = "Lien copié. Il ouvre directement cette page du site."; }
  catch { avis.innerHTML = `<label>Lien à copier <input type="text" readonly value="${esc(texte)}"></label>`; $("input", avis).select(); }
}
function telecharger(nom, texte) { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([texte], { type: "text/calendar;charset=utf-8" })); a.href = u; a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
function agenda(b, jour, h) { // iCalendar : lignes de 75 octets au plus, heure suisse décrite dans le fichier
  const d2 = (n) => String(n).padStart(2, "0"), date = `${jour.getFullYear()}${d2(jour.getMonth() + 1)}${d2(jour.getDate())}`, quand = (t) => `${date}T${d2(Math.floor(t + 1e-6))}${d2(Math.round(t % 1 * 60))}00`, brut = (t) => t.replace(/\u00a0/g, " ").replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
  const plier = (l) => { const o = []; let s = "", n = 0; for (const c of l) { const k = new TextEncoder().encode(c).length; if (n + k > 74) { o.push(s); s = " "; n = 1; } s += c; n += k; } return [...o, s].join("\r\n"); }, zone = (nom, de, a, m, sigle) => [`BEGIN:${nom}`, `TZOFFSETFROM:${de}`, `TZOFFSETTO:${a}`, `TZNAME:${sigle}`, `DTSTART:1970${m === 3 ? "0329T02" : "1025T03"}0000`, `RRULE:FREQ=YEARLY;BYMONTH=${m};BYDAY=-1SU`, `END:${nom}`];
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Rive et Associes//Demonstration//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VTIMEZONE", "TZID:Europe/Zurich", ...zone("DAYLIGHT", "+0100", "+0200", 3, "CEST"), ...zone("STANDARD", "+0200", "+0100", 10, "CET"), "END:VTIMEZONE", "BEGIN:VEVENT", `UID:visite-${b.id}-${quand(h)}@rive-associes.example`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`, `DTSTART;TZID=Europe/Zurich:${quand(h)}`, `DTEND;TZID=Europe/Zurich:${quand(h + .75)}`, `SUMMARY:${brut(`Visite : ${b.titre}, ${b.lieu}`)}`, `LOCATION:${brut(`${b.lieu}, ${b.quartier}`)}`, `DESCRIPTION:${brut(`${prixDe(b)}, ${virgule(b.pieces)} pièces, ${b.m2} m².\nFiche et plan : ${adresse(`#bien-${b.id}`)}\nRive & Associés, +41 21 000 00 00.\nDémonstration : bien et agence fictifs, aucune visite n’est réservée.`)}`, "STATUS:TENTATIVE", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${brut(`Visite à ${b.lieu} demain`)}`, "TRIGGER:-P1D", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].map(plier).join("\r\n");
}
// Feuille A4 : même contenu que la fiche, plans à une échelle d'architecte. Préparée au moment d'imprimer, vidée ensuite.
const feuille = $("#feuille"), LARGE = 189, metre = (e) => 1000 / e; // un mètre, en millimètres sur le papier
function echelle(boites, haut, large = LARGE) { // la plus grande échelle usuelle où tous les plans tiennent, rangés de gauche à droite
  for (const e of [100, 125, 150, 200, 250, 300]) { let x = 0, y = 0, rang = 0; for (const [l, h] of boites) { const L = l / 40 * metre(e), H = h / 40 * metre(e) + 8; if (x && x + L > large) { y += rang; x = rang = 0; } x += L + 2; rang = Math.max(rang, H); if (L > large) y = 1e9; } if (y + rang <= haut) return e; } return 400;
}
const boite = (p) => p.svg.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/).slice(1).map(Number);
const surPapier = (p, e) => `<figure class="plan" style="width:${(boite(p)[0] / 40 * metre(e)).toFixed(1)}mm">${p.svg}<figcaption>${p.legende}</figcaption></figure>`;
const enTete = () => `<header><b>Rive &amp; Associés</b><span>Quai des Esquisses 12, 1006 Lausanne<br>+41 21 000 00 00, contact@rive-associes.example</span></header>`;
const piedFeuille = (ancre) => `<footer><span>${esc(adresse(ancre).replace("https://", ""))}</span><span>Imprimé le ${jourFr(new Date(), { day: "numeric", month: "long", year: "numeric" })}. Démonstration de Wahl BI Consulting : agence, biens et prix fictifs.</span></footer>`;
function maquette(b, l, h, heure) { if (!studio) return ""; const c = document.createElement("canvas"); c.width = l; c.height = h; photographier(b, c, heure); return c; }
function imprimer() {
  if (fiche.open) {
    const b = trouver(fiche.dataset.id), dessins = plans(b, "p"), e = echelle(dessins.map(boite), 150), s = SAISONS[$("[name=saison]:checked", fiche).value], h = +$("#f-heure", fiche).value, c = calcul && calcul.bien === b.id ? calcul : null;
    feuille.innerHTML = `${enTete()}<div class="titre"><h2>${b.titre}</h2><p class="prix">${prixDe(b)}</p><p class="ou">${b.lieu}, ${b.quartier}</p></div><div class="haut"><div class="image"></div>${listeFaits(faits(b))}</div>
      <div class="plans">${dessins.map((p) => surPapier(p, e)).join("")}</div><p class="echelle"><i style="width:${5 * metre(e)}mm"></i>5 m, échelle 1:${e} à l’impression en taille réelle. En jaune, le soleil au sol.</p>
      <div class="bas"><div>${tableSoleil(b)}<p>${HORIZON}</p></div><div><p class="entre"></p>${c ? `<p>Avec ${chf(c.fonds)} de fonds propres et ${chf(c.revenu)} de revenu, la charge théorique est de ${chf(c.total)} par an, soit ${c.taux} du revenu.</p>` : ""}</div></div>${piedFeuille(`#bien-${b.id}`)}`;
    const m = maquette(b, 1100, 700, h); if (m) $(".image", feuille).append(m); $(".entre", feuille).textContent = eclairerPlans(b, dessins, feuille, h, s);
  } else if (duel.open) { const [a, b] = duel.dataset.ids.split(" ").map(trouver); feuille.innerHTML = `${enTete()}${corpsDuel(a, b, "p")}${piedFeuille(`#comparer-${a.id}-et-${b.id}`)}`; peindreDuel(a, b, feuille); }
  racine.classList.toggle("en-feuille", feuille.childElementCount > 0);
}
addEventListener("beforeprint", imprimer); addEventListener("afterprint", () => { feuille.replaceChildren(); racine.classList.remove("en-feuille"); });

/* ---------- Deux biens côte à côte ---------- */
const duel = $("#duel"), barre = $("#barre"); let paire = [];
function ecart(a, b) { // ce qui change en passant du premier au second
  const l = [[b.prix - a.prix, (v) => chf(v) + (a.mode === "location" ? " par mois" : "")], [b.m2 - a.m2, (v) => `${v}${NB}m²`], [b.pieces - a.pieces, (v) => `${virgule(v)}${NB}pièce${v < 2 ? "" : "s"}`]].map(([v, f]) => v ? `${f(Math.abs(v))} de ${v < 0 ? "moins" : "plus"}` : "").filter(Boolean);
  return l.length ? `${b.lieu} plutôt que ${a.lieu} : ${enumerer(l)}.` : `${a.lieu} et ${b.lieu} ont le même prix et la même surface.`;
}
function corpsDuel(a, b, ou) {
  const A = faits(a), B = faits(b), P = [plans(a, ou + "a"), plans(b, ou + "b")], sej = (x) => { const p = x.flatMap((q) => q.d.pieces).filter((q) => /^(Séjour|Salon)/.test(q.n))[0]; return `${virgule(p.w * p.h, 1)}${NB}m²`; }, ligne = (t, x, y) => `<tr><th scope="row">${t}</th><td>${x}</td><td>${y}</td></tr>`;
  const e = ou === "p" ? Math.max(...P.map((q) => echelle(q.map(boite), 92, 92))) : 0, max = Math.max(...P.flat().map((p) => boite(p)[0]));
  return `<h2 id="duel-titre">${a.lieu} et ${b.lieu}, côte à côte</h2><p class="ecart">${ecart(a, b)}</p>
    <table class="face"><thead><tr><td></td>${[a, b].map((x) => `<th scope="col"><canvas width="760" height="${ou === "p" ? 330 : 500}" aria-hidden="true"></canvas><b>${x.lieu}</b><span>${x.titre}</span></th>`).join("")}</tr></thead>
    <tbody>${ligne("Prix", prixDe(a), prixDe(b))}${A.map(([t, d], i) => ligne(t, d, B[i][1])).join("")}${ligne("Séjour", sej(P[0]), sej(P[1]))}${Object.values(SAISONS).map((s) => ligne(`Soleil, ${s.nom}`, heures(a.azimut, s), heures(b.azimut, s))).join("")}</tbody></table>
    <h3>Les plans, à la même échelle</h3><div class="face-plans">${P.map((q, i) => `<div${ou === "p" ? "" : ` tabindex="0" role="group" aria-label="Plans, ${[a, b][i].lieu}"`}>${q.map((p) => ou === "p" ? surPapier(p, e) : `<figure class="plan" style="--p:${(boite(p)[0] / max * 100).toFixed(2)}">${p.svg}<figcaption>${[a, b][i].lieu}, ${p.legende}</figcaption></figure>`).join("")}</div>`).join("")}</div><p class="note">${HORIZON}</p>`;
}
const peindreDuel = (a, b, ou) => { const c = $$(".face canvas", ou); if (!studio) return c.forEach((x) => x.remove()); photographier(a, c[0]); photographier(b, c[1]); };
function comparer(a, b) {
  retour = document.activeElement; duel.innerHTML = `<button type="button" class="fermer" data-fermer>Fermer</button><div class="corps-duel">${corpsDuel(a, b, "d")}<div class="actions"><button type="button" class="bouton" data-imprimer>Imprimer la comparaison</button><button type="button" class="lien" data-lien>Copier le lien</button></div><p class="avis" role="status"></p></div>`;
  $("[data-imprimer]", duel).addEventListener("click", () => print()); $("[data-lien]", duel).addEventListener("click", () => copier(adresse(`#comparer-${a.id}-et-${b.id}`), $(".avis", duel)));
  duel.dataset.ids = `${a.id} ${b.id}`; ancrer(`#comparer-${a.id}-et-${b.id}`); duel.showModal(); duel.scrollTop = 0; peindreDuel(a, b, duel);
}
duel.addEventListener("click", (e) => { if (e.target === duel || e.target.closest("[data-fermer]")) duel.close(); });
duel.addEventListener("close", () => { desancrer(); if (retour?.isConnected && document.activeElement === document.body) retour.focus({ preventScroll: true }); });
function majPaire() {
  $$("[data-paire]", liste).forEach((c) => { c.checked = paire.includes(c.value); c.disabled = paire.length > 1 && !c.checked; }); barre.hidden = !paire.length;
  $("p", barre).textContent = paire.length > 1 ? `${trouver(paire[0]).lieu} et ${trouver(paire[1]).lieu}` : paire.length ? `${trouver(paire[0]).lieu} : cochez un second bien` : ""; $(".bouton", barre).disabled = paire.length < 2;
}
liste.addEventListener("change", (e) => { if (!e.target.matches("[data-paire]")) return; paire = e.target.checked ? [...paire, e.target.value] : paire.filter((i) => i !== e.target.value); majPaire(); });
$(".bouton", barre).addEventListener("click", () => comparer(...paire.map(trouver))); $(".lien", barre).addEventListener("click", () => { paire = []; majPaire(); $(".rang", liste)?.focus({ preventScroll: true }); });

// Lien direct : seuls les noms connus de biens.js sont acceptés, le reste est ignoré
function suivreLien() {
  const [, un, deux] = location.hash.match(/^#(?:bien|comparer)-([a-z-]+?)(?:-et-([a-z-]+))?$/) || [], a = trouver(un), b = trouver(deux); if (!/^#(bien|comparer)-/.test(location.hash)) { fiche.open && fiche.close(); duel.open && duel.close(); return; }
  if (!a || (deux && (!b || b === a || b.mode !== a.mode))) { fiche.open && fiche.close(); duel.open && duel.close(); history.replaceState(null, "", location.pathname + location.search); chercher(); $("#compte").prepend("Ce lien ne mène à aucune fiche. "); return $("#biens").scrollIntoView({ behavior: "instant" }); }
  if (form.elements.mode.value !== a.mode) { form.elements.mode.value = a.mode; budgets(); paire = []; } chercher(); choisir(a.id); fiche.open && fiche.close(); duel.open && duel.close();
  if (b) { paire = [a.id, b.id]; majPaire(); comparer(a, b); } else ouvrir(a.id);
}

/* ---------- Tenue des charges ---------- */
const champs = ["prix", "fonds", "lpp", "revenu"].map((i) => $("#" + i)), lire = (t) => { const s = t.replace(/[\s\u00a0\u202f'’]|chf|\.[-–—]$/gi, ""); return s === "" ? NaN : /^\d{1,9}([.,]\d{1,2})?$/.test(s) ? parseFloat(s.replace(",", ".")) : NaN; };
function erreur(c, m) { const p = $("#" + c.getAttribute("aria-describedby")); p.textContent = m || ""; p.hidden = !m; m ? c.setAttribute("aria-invalid", "true") : c.removeAttribute("aria-invalid"); return !m; }
function charges(prix, fonds, lpp, revenu) { // usage courant : intérêt théorique 5 %, entretien 1 %, dette ramenée aux deux tiers du prix en 15 ans
  const dette = prix - fonds, interets = dette * .05, entretien = prix * .01, second = Math.max(0, dette - prix * 2 / 3), amort = second / 15, total = interets + entretien + amort;
  return { dette, interets, entretien, second, amort, total, part: total / revenu, minimum: prix * .2, durs: fonds - lpp, dursMin: prix * .1, revenuMin: total * 3 };
}
let calcul = null, reprise = ""; // dernier calcul valable, et bien d'où vient le prix
function calculer() {
  calcul = null;
  const [p, f, l, r] = champs.map((c) => lire(c.value));
  const ok = [erreur(champs[0], p >= 100000 ? "" : "Indiquez un prix d’au moins 100’000 francs."), erreur(champs[1], !(f >= 0) ? "Indiquez un montant, 0 si rien n’est disponible." : p && f > p ? "Les fonds propres dépassent le prix du bien." : ""), erreur(champs[2], !(l >= 0) ? "Indiquez un montant, 0 si le 2e pilier n’est pas utilisé." : f >= 0 && l > f ? "Cette part dépasse le total des fonds propres." : ""), erreur(champs[3], r >= 1000 ? "" : "Indiquez le revenu brut de l’année.")].every(Boolean);
  $("#verdict").classList.toggle("attente", !ok); $("#coupe").classList.toggle("attente", !ok); if (!ok) { $("#verdict").innerHTML = "<p>En attente de montants valables.</p>"; return; }
  const c = charges(p, f, l, r), pc = (v, bon = true) => `${virgule((bon ? Math.round(v * 1000) : Math.floor(v * 1000 + 1e-6)) / 10, 1)}${NB}%`, taux = (v) => d ? pc(v) : `${virgule(Math.ceil(v * 1000 - 1e-6) / 10, 1)}${NB}%`; // au plus proche si le contrôle passe, du côté du refus sinon
  const a = f >= c.minimum, b = c.durs >= c.dursMin, d = c.part <= 1 / 3 + 1e-9, manque = Math.max(0, c.minimum - f), dur = Math.max(0, c.dursMin - c.durs);
  const phrase = a && b && d ? "Le financement passe les trois contrôles d’usage." : [!a && `Il manque ${chf(Math.ceil(manque))} de fonds propres.`, a && !b && `Il manque ${chf(Math.ceil(dur))} hors 2e pilier.`, !d && `Il faudrait un revenu de ${chf(Math.ceil(c.revenuMin))} par an, ou davantage de fonds propres.`].filter(Boolean).join(" ");
  $("#verdict").innerHTML = `<p class="part ${d ? "" : "trop"}"><b>${taux(c.part)}</b> du revenu</p><div class="jauge" aria-hidden="true"><i style="width:${Math.min(100, c.part * 150)}%"></i><span>un tiers</span></div><p class="phrase">${phrase}</p>
    <table><tbody><tr><th scope="row">Hypothèque</th><td>${chf(c.dette)}</td></tr><tr><th scope="row">Intérêt théorique, 5${NB}%</th><td>${chf(c.interets)}</td></tr><tr><th scope="row">Entretien, 1${NB}% du prix</th><td>${chf(c.entretien)}</td></tr><tr><th scope="row">Amortissement du 2e rang en 15 ans</th><td>${chf(c.amort)}</td></tr><tr class="total"><th scope="row">Charge théorique par an</th><td>${chf(Math.round(c.interets) + Math.round(c.entretien) + Math.round(c.amort))}</td></tr></tbody></table>
    <ul><li class="${a ? "oui" : "non"}">Fonds propres : ${pc(f / p, a)} du prix, minimum 20${NB}%</li><li class="${b ? "oui" : "non"}">Hors 2e pilier : ${pc(c.durs / p, b)}, minimum 10${NB}%</li><li class="${d ? "oui" : "non"}">Charge : ${taux(c.part)} du revenu, maximum un tiers</li></ul>`;
  coupe(f / p, Math.min(1 - f / p, c.second / p)); calcul = { bien: reprise, fonds: f, revenu: r, total: Math.round(c.interets) + Math.round(c.entretien) + Math.round(c.amort), taux: taux(c.part) };
}
// Une façade de vingt fenêtres : chacune vaut 5 % du prix, allumée quand elle est payée par l'acheteur
function coupe(fonds, second) {
  let s = ""; const L = 5, E = 4, w = 34, h = 46, px = 56, py = 74, part = (i, a, b) => Math.min(1, Math.max(0, (Math.min(b, (i + 1) * .05) - Math.max(a, i * .05)) / .05));
  for (let i = 0; i < L * E; i++) { const e = Math.floor(i / L), x = 34 + (i % L) * px, y = 96 + e * py, f = part(i, 0, fonds), d = part(i, fonds, fonds + second);
    s += `<g transform="translate(${x} ${y})"><rect class="banque" width="${w}" height="${h}"/><rect class="second" x="${w * f}" width="${w * d}" height="${h}"/><rect class="fonds" width="${w * f}" height="${h}"/><path class="croisee" d="M${w / 2} 0v${h}M0 16h${w}"/><path class="tablette" d="M-5 ${h}h${w + 10}v5h-${w + 10}z"/></g>`; }
  $("#coupe").innerHTML = `<svg viewBox="-6 0 392 428"><path class="portee" d="M322 412L386 412 386 300 322 236z"/><path class="cote" d="M314 82L352 60V396L314 412z"/><path class="mur" d="M12 82H314V412H12z"/><path class="toit" d="M2 82L46 30H284L326 82z"/><path class="toit cote2" d="M326 82L284 30 322 14 364 60z"/><path class="corniche" d="M2 78H326v9H2zM326 78L364 56v9L326 87z"/>${s}</svg><p class="legende"><span class="l-fonds">Fonds propres</span><span class="l-second">2e rang, à amortir</span><span class="l-banque">1er rang, deux tiers au plus</span></p><p>Une fenêtre vaut 5${NB}% du prix.</p>`;
}
champs.forEach((c) => { c.addEventListener("input", () => { if (c.id === "prix") { $("#origine").textContent = ""; reprise = ""; } calculer(); }); c.addEventListener("blur", () => { const v = lire(c.value); if (v >= 0) c.value = milliers(v); }); });
$("#form-charges").addEventListener("submit", (e) => e.preventDefault());
function reprendre(b) { reprise = b.id; champs[0].value = milliers(b.prix); champs[1].value = milliers(b.prix * .25); champs[2].value = "0"; calculer(); $("#origine").textContent = `Prix repris de la fiche : ${b.titre}, ${b.lieu}. Fonds propres proposés à 25${NB}%.`; $("#financer").scrollIntoView({ behavior: calme.matches ? "auto" : "smooth" }); champs[1].focus({ preventScroll: true }); }

/* ---------- Jours ouvrables (jours fériés vaudois exclus) et estimation ---------- */
function ferme(d) {
  const a = d.getFullYear(), g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30, i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11)), l = i - (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, m = 3 + Math.floor((l + 40) / 44);
  const paq = new Date(a, m - 1, l + 28 - 31 * Math.floor(m / 4), 12), j = Math.round((new Date(a, d.getMonth(), d.getDate(), 12) - paq) / 864e5), s = d.getDay(), M = d.getMonth(), D = d.getDate();
  return s === 0 || s === 6 || [-2, 1, 39, 50].includes(j) || (M === 0 && D < 3) || (M === 7 && D === 1) || (M === 11 && D === 25) || (M === 8 && s === 1 && D >= 16 && D <= 22);
}
function prochains(n) { const o = [], d = new Date(); d.setHours(12, 0, 0, 0); while (o.length < n) { d.setDate(d.getDate() + 1); if (!ferme(d)) o.push(new Date(d)); } return o; }
const choixJours = (l) => l.map((d, i) => `<option value="${i}">${jourFr(d)}</option>`).join(""), garder = (s, l) => { const t = s.selectedOptions[0]?.text; s.innerHTML = l; const o = [...s.options].find((x) => x.text === t); if (o) o.selected = true; };
$("#e-jour").innerHTML = choixJours(prochains(10));
// Page laissée ouverte : les jours proposés avancent avec le calendrier
let jourVu = new Date().toDateString(), nouveauJour = null;
function veiller() { const j = new Date().toDateString(); if (j === jourVu) return; jourVu = j; garder($("#e-jour"), choixJours(prochains(10))); $("#e-recap").textContent = ""; if (fiche.open) nouveauJour(); }
setInterval(veiller, 60000); document.addEventListener("visibilitychange", veiller);
$("#form-estimation").addEventListener("submit", (e) => {
  e.preventDefault(); const c = $("#e-commune"), s = $("#e-surface"), m = $("#e-courriel"), v = lire(s.value);
  const faux = [[c, c.value.trim().length > 1 ? "" : "Indiquez la commune du bien."], [s, v >= 10 && v <= 100000 ? "" : "Indiquez une surface en m², par exemple 110."], [m, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m.value.trim()) ? "" : "Indiquez une adresse complète, par exemple nom@domaine.ch."]].filter(([x, t]) => !erreur(x, t));
  const o = $("#e-recap"); if (faux.length) { o.textContent = ""; faux[0][0].focus(); return; }
  o.innerHTML = `<p><b>${$("[name=type]:checked").value}, ${esc(c.value.trim())}</b>, ${milliers(v)}${NB}m²</p><p>Visite souhaitée ${$("#e-jour").selectedOptions[0].text}, ${$("#e-moment").value}. Réponse à ${esc(m.value.trim())}.</p><p><b>Démonstration : rien n’est envoyé.</b></p>`; o.focus();
});
$$("#e-commune,#e-surface,#e-courriel").forEach((c) => c.addEventListener("input", () => c.hasAttribute("aria-invalid") && erreur(c, "")));

/* ---------- Immeuble en gérance, à la tombée du jour ---------- */
function immeuble() {
  const c = $("#immeuble"); if (!studio) return c.remove();
  photographier({ l: 21, haut: 25, azimut: 205, arbres: [[-14, 8, 6], [14, 9, 6.5]], batir: (m, C) => m.belleEpoque({ l: 21, etages: 4, n: 7, mur: C.sable, volets: C.brique }) }, c, 19.75);
}

/* ---------- Coteau de la section Vendre : chaque terrasse tombe exactement sous son étape ---------- */
function dessinerCoteau() {
  const c = $("#coteau"), s = $("#vendre"); if (!studio) return; const R = c.getBoundingClientRect(), S = $$(".terrasses b", s).map((b) => b.getBoundingClientRect()), d = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(3.4e6 / (R.width * R.height))), M = 14;
  let ech, x, y, pas; if (matchMedia("(min-width:921px)").matches) { const o = $(".terrasses", s).getBoundingClientRect(); ech = o.width / 6 / M; x = o.left - R.left; pas = S[1].top - S[0].top; y = S[5].top - R.top - 16; }
  else { ech = 10; pas = 30; x = R.width - 118 - QUAI * M * ech; y = R.height - 62; }
  c.width = Math.round(R.width * d); c.height = Math.round(R.height * d); const g = -x / ech, x0 = g + R.width / ech / 2, y0 = 1.4 + (y - R.height / 2) / ech, w = studio.canvas;
  w.width = c.width; w.height = c.height; studio.bien = null; studio.charger(coteau(M, pas / ech, g - 20, g + R.width / ech)); studio.peindre(cadrerCoupe(R.width, R.height, ech, x0, y0)); studio.composer(0);
  const g2 = c.getContext("2d"); g2.drawImage(w, 0, 0); s.style.backgroundColor = `rgb(${g2.getImageData(2, 2, 1, 1).data.slice(0, 3).join(",")})`; s.classList.add("trace"); // le ciel continue sous le texte
}
function coteauAuBesoin() { // peint à l'approche de la section, puis à chaque changement de largeur
  if (!studio) return; let vu = false, prevu = 0, large = 0; const s = $("#vendre");
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { vu = true; o.disconnect(); dessinerCoteau(); } }, { rootMargin: "900px" }).observe(s);
  new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width * 7 + e.contentRect.height); if (vu && w !== large) { clearTimeout(prevu); prevu = setTimeout(dessinerCoteau, 160); } large = w; }).observe(s);
}

/* ---------- Menu et mise en route ---------- */
const menu = $(".menu"), nav = $("#navigation"), deplier = (o) => { menu.setAttribute("aria-expanded", o); nav.classList.toggle("ouvert", o); };
menu.addEventListener("click", () => deplier(menu.getAttribute("aria-expanded") !== "true")); nav.addEventListener("click", (e) => e.target.closest("a") && deplier(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("ouvert")) { deplier(false); menu.focus(); } });
budgets(); carte(); immeuble(); coteauAuBesoin(); chercher(); calculer(); suivreLien(); addEventListener("hashchange", suivreLien);
