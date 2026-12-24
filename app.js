// Rive & Associés : panorama, recherche liée à la carte, fiches, tenue des charges, estimation.
import { Rendu, rive, portrait, cadrer, soleil, ensoleillement } from "./panorama.js";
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
function photographier(bien, cible, heure) {
  if (!studio) return; const c = studio.canvas; if (c.width !== cible.width || c.height !== cible.height) { c.width = cible.width; c.height = cible.height; }
  if (studio.bien !== bien) { studio.charger(portrait(bien)); studio.bien = bien; }
  const k = cadrer(bien, cible.width / cible.height, heure); studio.peindre({ heure: k.heure, facade: bien.azimut, ...k.vue }); studio.composer(0);
  cible.getContext("2d").drawImage(c, 0, 0); return k.heure;
}
try { panorama(); } catch (e) { racine.classList.add("sans-volume"); vue = null; }
if (vue) try { studio = new Rendu(document.createElement("canvas")); studio.canvas.addEventListener("webglcontextlost", () => { studio = null; }); } catch (e) { studio = null; }

/* ---------- Carte du Léman : contour relevé sur la forme réelle, longitude et latitude ---------- */
const RIVE = [[6.150, 46.205], [6.152, 46.219], [6.155, 46.257], [6.168, 46.283], [6.192, 46.315], [6.207, 46.347], [6.240, 46.382], [6.257, 46.396], [6.277, 46.404], [6.300, 46.428], [6.337, 46.457], [6.372, 46.464], [6.408, 46.461], [6.460, 46.479], [6.478, 46.496], [6.498, 46.508], [6.530, 46.512], [6.560, 46.510], [6.600, 46.515], [6.627, 46.505], [6.662, 46.505], [6.690, 46.501], [6.730, 46.486], [6.777, 46.475], [6.812, 46.469], [6.843, 46.459], [6.862, 46.448], [6.893, 46.439], [6.912, 46.429], [6.927, 46.413], [6.925, 46.399], [6.905, 46.394], [6.860, 46.397], [6.852, 46.387], [6.806, 46.394], [6.722, 46.407], [6.665, 46.406], [6.589, 46.402], [6.540, 46.398], [6.510, 46.405], [6.473, 46.394], [6.480, 46.376], [6.425, 46.362], [6.387, 46.345], [6.352, 46.352], [6.326, 46.371], [6.302, 46.366], [6.285, 46.348], [6.262, 46.325], [6.243, 46.303], [6.224, 46.278], [6.205, 46.253], [6.183, 46.224], [6.160, 46.205]];
const X = (lon) => (lon - 6.085) * 1105, Y = (lat) => (46.555 - lat) * 1602; // un degré de longitude vaut 0,69 degré de latitude ici
const chemin = (p) => { const n = p.length, q = (i) => p[(i + n) % n]; let d = `M${X(q(0)[0]).toFixed(1)} ${Y(q(0)[1]).toFixed(1)}`; for (let i = 0; i < n; i++) { const [a, b, c, e] = [q(i - 1), q(i), q(i + 1), q(i + 2)].map(([x, y]) => [X(x), Y(y)]); d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, ...c].map((v) => v.toFixed(1)).join(" ")}`; } return d + "Z"; };
const NOMS = { ouchy: [0, -30], "saint-sulpice": [-8, 34], montreux: [-14, 36, "end"], nyon: [-18, -14, "end"], morges: [-10, -28], vevey: [10, -28], lutry: [34, -28], rolle: [-6, -28], versoix: [-18, 4, "end"] };
function carte() {
  const d = chemin(RIVE), bande = [[92, "#2B4478"], [66, "#3A5690"], [42, "#5472AC"], [22, "#7C97C8"], [7, "#AFC3E4"]];
  $("#carte").innerHTML = `<svg viewBox="0 0 960 612" role="img" aria-label="Carte du Léman, de Genève à l’ouest à Montreux à l’est. Les biens trouvés y sont placés ; la liste donne les mêmes informations.">
    <defs><clipPath id="lac"><path d="${d}"/></clipPath></defs>
    <path d="${d}" class="ombre"/><g clip-path="url(#lac)"><path d="${d}" fill="#16233F"/>${bande.map(([l, c]) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${l}"/>`).join("")}<path d="${d}" class="relief"/></g>
    <path d="M${X(6.150)} ${Y(46.205)}C${X(6.14)} ${Y(46.203)} ${X(6.13)} ${Y(46.206)} ${X(6.1)} ${Y(46.198)}M${X(6.86)} ${Y(46.396)}C${X(6.868)} ${Y(46.37)} ${X(6.90)} ${Y(46.33)} ${X(6.915)} ${Y(46.2)}" class="rhone"/>
    <g class="reperes"><text x="${X(6.163)}" y="${Y(46.182)}">Genève</text><text x="${X(6.48)}" y="${Y(46.353)}">Thonon</text><text x="${X(6.589)}" y="${Y(46.382)}">Évian</text><text x="${X(6.62)}" y="${Y(46.452)}" class="eau">Léman</text><text x="${X(6.925)}" y="${Y(46.30)}">Rhône</text></g>
    <g class="nord" transform="translate(910 50)"><path d="M0-26l8 26H-8z"/><text y="22">N</text></g>
    ${BIENS.map((b) => { const [x, y, a] = NOMS[b.id]; return `<g class="repere${y < 0 ? " haut" : ""}" data-id="${b.id}" transform="translate(${X(b.pos[0]).toFixed(1)} ${Y(b.pos[1]).toFixed(1)})"><circle class="prise" r="34"/><path class="maison" d="M-9 0v-13l9-8 9 8V0z"/><path class="porte" d="M-3 0v-8h6v8z"/><text x="${x}" y="${y}" text-anchor="${a || "middle"}">${b.lieu}</text></g>`; }).join("")}</svg>`;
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
    const li = document.createElement("li"); li.innerHTML = `<button type="button" class="rang" data-id="${b.id}"><span class="mots"><b>${b.lieu}</b><span>${b.titre}</span><small>${virgule(b.pieces)}${NB}pièces, ${b.m2}${NB}m²</small></span><strong>${prixDe(b)}</strong></button>`; if (studio) $("button", li).prepend(vignette(b)); return li;
  }));
  if (!n) { const li = document.createElement("li"); li.className = "aucun"; li.innerHTML = `<p><b>Aucun bien ne correspond.</b> ${ailleurs ? `À ${ailleurs.lieu}, le seul bien disponible est à ${ailleurs.mode === "vente" ? "vendre" : "louer"}.` : "Un budget plus large ou moins de pièces donnera un résultat."}</p><button type="button" class="bouton" id="effacer">Effacer les critères</button>`; liste.append(li); }
  $$(".repere").forEach((g) => g.classList.toggle("absent", !trouves.some((b) => b.id === g.dataset.id)));
  choisir(trouves.some((b) => b.id === choisi) ? choisi : trouves[0]?.id);
}
function choisir(id) {
  const b = BIENS.find((x) => x.id === id), g = $("#grand"), change = choisi !== id; choisi = id; $(".resultats").classList.toggle("vide", !b);
  $$(".rang").forEach((r) => r.classList.toggle("choisi", r.dataset.id === id)); $$(".repere").forEach((r) => r.classList.toggle("choisi", r.dataset.id === id)); $(".repere.choisi")?.parentNode.append($(".repere.choisi"));
  if (!b) return; if (change && g.offsetParent) photographier(b, g);
  g.setAttribute("aria-label", `Maquette : ${b.titre}, ${b.lieu}`); $("#grand-titre").textContent = `${b.lieu}, ${b.quartier}`; $("#grand-soleil").textContent = `Façade ${point(b.azimut)}, au soleil ${plage(b)} fin septembre`;
}
const plage = (b) => { const [a, z] = ensoleillement(b.azimut); return `de ${heureFr(a, 5)} à ${heureFr(z, 5)}`; };
form.addEventListener("change", (e) => { if (e.target.name === "mode") budgets(); chercher(); });
form.addEventListener("submit", (e) => { e.preventDefault(); $("#biens-titre").scrollIntoView({ behavior: calme.matches ? "auto" : "smooth" }); liste.querySelector("button")?.focus({ preventScroll: true }); });
liste.addEventListener("pointerover", (e) => { const r = e.target.closest(".rang"); if (r && e.pointerType === "mouse") choisir(r.dataset.id); });
liste.addEventListener("focusin", (e) => { const r = e.target.closest(".rang"); if (r) choisir(r.dataset.id); });
liste.addEventListener("click", (e) => { const r = e.target.closest(".rang"); if (r) return ouvrir(r.dataset.id); if (e.target.id === "effacer") { const m = form.elements.mode.value; form.reset(); form.elements.mode.value = m; budgets(); chercher(); liste.querySelector("button").focus(); } });

/* ---------- Plan coté ---------- */
function plan([nom, ...rangs], bien, dernier) {
  const lire = ([h, ...q]) => ({ h, p: q.flatMap((v, i) => i % 2 ? [] : [{ n: v, l: q[i + 1] }]) }), R = rangs.map(lire), L = R[0].p.reduce((s, p) => s + p.l, 0), H = R.reduce((s, r) => s + r.h, 0), E = 40, T = [];
  const passage = R.reduce((m, r, i) => r.h < R[m].h ? i : m, 0); let y = 0;
  let sols = "", murs = "", ouv = "", textes = "";
  R.forEach((r, i) => {
    let x = 0; r.p.forEach((p, k) => {
      const X = x * E, Y0 = y * E, W = p.l * E, Z = r.h * E, eau = /Bains|Douche|WC|Buanderie|Cuisine|Office/.test(p.n); sols += `<rect x="${X}" y="${Y0}" width="${W}" height="${Z}" class="${eau ? "carrele" : i === passage ? "circule" : "sol"}"/>`;
      murs += `<rect x="${X}" y="${Y0}" width="${W}" height="${Z}"/>`; T.push(p.l * r.h);
      // Porte vers la rangée de passage, fenêtre sur la façade
      if (i !== passage) { const haut = i > passage, py = haut ? Y0 : Y0 + Z, px = X + Math.min(W * .5 - 16, 18) + (k ? 0 : W * .12), s = haut ? 1 : -1; ouv += `<path class="vide" d="M${px} ${py}h32"/><path class="porte" d="M${px} ${py}v${32 * s}A32 32 0 0 ${haut ? 0 : 1} ${px + 32} ${py}"/>`; }
      else if (k) ouv += `<path class="vide" d="M${X} ${Y0 + Z / 2 - 14}v28"/>`;
      if ((i === 0 || i === R.length - 1) && !/Entrée|Réduit|Dressing|WC|Vestiaire|Cave/.test(p.n)) { const f = Math.min(W - 26, i ? W * .7 : W * .5), fy = i ? Y0 + Z : Y0; if (f > 20) ouv += `<path class="fenetre" d="M${X + (W - f) / 2} ${fy}h${f}"/><path class="verre" d="M${X + (W - f) / 2} ${fy}h${f}"/>`; }
      const mots = W < p.n.length * 9.6 && p.n.includes(" ") ? p.n.split(/ (?=\S+$)/) : [p.n], petit = W < 92, debout = W < Math.max(...mots.map((m) => m.length)) * (petit ? 7.6 : 9) + 6 && Z > W, cx = X + W / 2, cy = Y0 + Z / 2, une = Z < 56;
      const s = `${virgule(p.l * r.h, 1)}${NB}m²`; textes += `<text class="${petit || une ? "petit" : ""}" ${debout ? `transform="rotate(-90 ${cx} ${cy})"` : ""} x="${cx}" y="${cy - (une ? -5 : (mots.length - 1) * 9 + 3)}">${une ? `${p.n}, ${s}` : mots.map((m, j) => `<tspan x="${cx}" ${j ? 'dy="18"' : ""}>${m}</tspan>`).join("") + `<tspan class="aire" x="${cx}" dy="19">${s}</tspan>`}</text>`;
      x += p.l;
    }); y += r.h;
  });
  const total = T.reduce((s, v) => s + Math.round(v * 100), 0) / 100, W = L * E, Z = H * E, dehors = dernier ? bien.dehors : "";
  return `<figure class="plan"><svg viewBox="-54 -46 ${W + 74} ${Z + (dehors ? 116 : 62)}" role="img" aria-label="Plan : ${nom}, ${virgule(L, 2)} m sur ${virgule(H, 2)} m, ${virgule(total)} m²"><g class="cotes"><path d="M0-22H${W}M0-29v14M${W}-29v14M-26 0V${Z}M-33 0h14M-33 ${Z}h14"/><text x="${W / 2}" y="-28">${virgule(L, 2)}${NB}m</text><text transform="rotate(-90 -32 ${Z / 2})" x="-32" y="${Z / 2}">${virgule(H, 2)}${NB}m</text></g>
    ${dehors ? `<rect class="dehors" x="0" y="${Z}" width="${W}" height="56"/><text class="petit" x="${W / 2}" y="${Z + 34}">${dehors}, façade ${point(bien.azimut)}</text>` : ""}<g class="sols">${sols}</g><g class="murs">${murs}<rect class="gros" x="0" y="0" width="${W}" height="${Z}"/></g>${ouv}${textes}</svg><figcaption>${nom} : ${virgule(total)}${NB}m²</figcaption></figure>`;
}

/* ---------- Fiche d'un bien ---------- */
const fiche = $("#fiche"); let retour = null;
function ouvrir(id) {
  const b = BIENS.find((x) => x.id === id), vente = b.mode === "vente"; retour = document.activeElement;
  const jours = prochains(6).map((d) => `<option>${d}</option>`).join("");
  fiche.innerHTML = `<div class="corps"><button type="button" class="fermer" data-fermer>Fermer</button>
    <figure class="facade"><canvas width="1240" height="880" role="img" aria-label="Maquette du bâtiment, façade ${point(b.azimut)}"></canvas>
      ${studio ? `<figcaption><label for="f-heure">Lumière du 21 septembre : <output id="f-lue" for="f-heure"></output></label><input id="f-heure" type="range" min="8" max="20" step="0.25"></figcaption>` : ""}</figure>
    <div class="faits"><h2 id="fiche-titre">${b.titre}</h2><p class="ou">${b.lieu}, ${b.quartier}</p><p class="prix">${prixDe(b)}</p>
      <dl><dt>Type</dt><dd>${b.type}</dd><dt>Pièces</dt><dd>${virgule(b.pieces)}</dd><dt>Surface</dt><dd>${b.m2}${NB}m²${vente ? `, soit ${chf(b.prix / b.m2)} par m²` : ""}</dd><dt>Soleil</dt><dd>Façade ${point(b.azimut)}, éclairée ${plage(b)} fin septembre</dd><dt>Avec</dt><dd>${b.plus}</dd></dl></div>
    <div class="plans">${b.niveaux.map((n, i) => plan(n, b, b.niveaux.length === 1 || i === 0)).join("")}<p class="somme">${b.niveaux.length > 1 ? "Ensemble des niveaux" : "Total des pièces"} : <b>${b.m2}${NB}m²</b></p></div>
    <form class="visite"><p><label for="v-jour">Visiter ce bien</label><select id="v-jour">${jours}</select></p><button class="bouton" type="submit">Demander la visite</button>${vente ? '<button class="second" type="button" data-charges>Calculer les charges de cet achat</button>' : ""}<output class="recap" tabindex="-1"></output></form></div>`;
  const c = $("canvas", fiche), h = $("#f-heure", fiche);
  if (studio) { const dire = () => { $("#f-lue", fiche).textContent = heureFr(+h.value); h.setAttribute("aria-valuetext", heureFr(+h.value)); }; h.value = photographier(b, c); dire(); h.addEventListener("input", () => { photographier(b, c, +h.value); dire(); }); }
  $("form", fiche).addEventListener("submit", (e) => { e.preventDefault(); const o = $(".recap", fiche); o.innerHTML = `<p>Visite : <b>${b.titre}</b>, ${b.lieu}, ${$("#v-jour").value}.</p><p><b>Démonstration : rien n’est envoyé.</b></p>`; o.focus(); });
  $("[data-charges]", fiche)?.addEventListener("click", () => { fiche.close(); reprendre(b); }); fiche.showModal(); fiche.scrollTop = 0;
}
fiche.addEventListener("click", (e) => { if (e.target === fiche || e.target.closest("[data-fermer]")) fiche.close(); });
fiche.addEventListener("close", () => { if (choisi) { const g = $("#grand"), b = BIENS.find((x) => x.id === choisi); if (g.offsetParent) photographier(b, g); } if (retour?.isConnected && document.activeElement === document.body) retour.focus({ preventScroll: true }); });

/* ---------- Tenue des charges ---------- */
const champs = ["prix", "fonds", "lpp", "revenu"].map((i) => $("#" + i)), lire = (t) => { const s = t.replace(/[\s\u00a0\u202f'’]|chf|\.[-–—]$/gi, ""); return s === "" ? NaN : /^\d{1,9}([.,]\d{1,2})?$/.test(s) ? parseFloat(s.replace(",", ".")) : NaN; };
function erreur(c, m) { const p = $("#" + c.getAttribute("aria-describedby")); p.textContent = m || ""; p.hidden = !m; m ? c.setAttribute("aria-invalid", "true") : c.removeAttribute("aria-invalid"); return !m; }
function charges(prix, fonds, lpp, revenu) { // usage courant : intérêt théorique 5 %, entretien 1 %, dette ramenée aux deux tiers du prix en 15 ans
  const dette = prix - fonds, interets = dette * .05, entretien = prix * .01, second = Math.max(0, dette - prix * 2 / 3), amort = second / 15, total = interets + entretien + amort;
  return { dette, interets, entretien, second, amort, total, part: total / revenu, minimum: prix * .2, durs: fonds - lpp, dursMin: prix * .1, revenuMin: total * 3 };
}
function calculer() {
  const [p, f, l, r] = champs.map((c) => lire(c.value));
  const ok = [erreur(champs[0], p >= 100000 ? "" : "Indiquez un prix d’au moins 100’000 francs."), erreur(champs[1], !(f >= 0) ? "Indiquez un montant, 0 si rien n’est disponible." : p && f > p ? "Les fonds propres dépassent le prix du bien." : ""), erreur(champs[2], !(l >= 0) ? "Indiquez un montant, 0 si le 2e pilier n’est pas utilisé." : f >= 0 && l > f ? "Cette part dépasse le total des fonds propres." : ""), erreur(champs[3], r >= 1000 ? "" : "Indiquez le revenu brut de l’année.")].every(Boolean);
  $("#verdict").classList.toggle("attente", !ok); $("#coupe").classList.toggle("attente", !ok); if (!ok) { $("#verdict").innerHTML = "<p>En attente de montants valables.</p>"; return; }
  const c = charges(p, f, l, r), pc = (v, bon = true) => `${virgule((bon ? Math.round(v * 1000) : Math.floor(v * 1000 + 1e-6)) / 10, 1)}${NB}%`, taux = (v) => d ? pc(v) : `${virgule(Math.ceil(v * 1000 - 1e-6) / 10, 1)}${NB}%`; // au plus proche si le contrôle passe, du côté du refus sinon
  const a = f >= c.minimum, b = c.durs >= c.dursMin, d = c.part <= 1 / 3 + 1e-9, manque = Math.max(0, c.minimum - f), dur = Math.max(0, c.dursMin - c.durs);
  const phrase = a && b && d ? "Le financement passe les trois contrôles d’usage." : [!a && `Il manque ${chf(Math.ceil(manque))} de fonds propres.`, a && !b && `Il manque ${chf(Math.ceil(dur))} hors 2e pilier.`, !d && `Il faudrait un revenu de ${chf(Math.ceil(c.revenuMin))} par an, ou davantage de fonds propres.`].filter(Boolean).join(" ");
  $("#verdict").innerHTML = `<p class="part ${d ? "" : "trop"}"><b>${taux(c.part)}</b> du revenu</p><div class="jauge" aria-hidden="true"><i style="width:${Math.min(100, c.part * 150)}%"></i><span>un tiers</span></div><p class="phrase">${phrase}</p>
    <table><tbody><tr><th scope="row">Hypothèque</th><td>${chf(c.dette)}</td></tr><tr><th scope="row">Intérêt théorique, 5${NB}%</th><td>${chf(c.interets)}</td></tr><tr><th scope="row">Entretien, 1${NB}% du prix</th><td>${chf(c.entretien)}</td></tr><tr><th scope="row">Amortissement du 2e rang en 15 ans</th><td>${chf(c.amort)}</td></tr><tr class="total"><th scope="row">Charge théorique par an</th><td>${chf(Math.round(c.interets) + Math.round(c.entretien) + Math.round(c.amort))}</td></tr></tbody></table>
    <ul><li class="${a ? "oui" : "non"}">Fonds propres : ${pc(f / p, a)} du prix, minimum 20${NB}%</li><li class="${b ? "oui" : "non"}">Hors 2e pilier : ${pc(c.durs / p, b)}, minimum 10${NB}%</li><li class="${d ? "oui" : "non"}">Charge : ${taux(c.part)} du revenu, maximum un tiers</li></ul>`;
  coupe(f / p, Math.min(1 - f / p, c.second / p));
}
// Une façade de vingt fenêtres : chacune vaut 5 % du prix, allumée quand elle est payée par l'acheteur
function coupe(fonds, second) {
  let s = ""; const L = 5, E = 4, w = 34, h = 46, px = 56, py = 74, part = (i, a, b) => Math.min(1, Math.max(0, (Math.min(b, (i + 1) * .05) - Math.max(a, i * .05)) / .05));
  for (let i = 0; i < L * E; i++) { const e = Math.floor(i / L), x = 34 + (i % L) * px, y = 96 + e * py, f = part(i, 0, fonds), d = part(i, fonds, fonds + second);
    s += `<g transform="translate(${x} ${y})"><rect class="banque" width="${w}" height="${h}"/><rect class="second" x="${w * f}" width="${w * d}" height="${h}"/><rect class="fonds" width="${w * f}" height="${h}"/><path class="croisee" d="M${w / 2} 0v${h}M0 16h${w}"/><path class="tablette" d="M-5 ${h}h${w + 10}v5h-${w + 10}z"/></g>`; }
  $("#coupe").innerHTML = `<svg viewBox="-6 0 392 428"><path class="portee" d="M322 412L386 412 386 300 322 236z"/><path class="cote" d="M314 82L352 60V396L314 412z"/><path class="mur" d="M12 82H314V412H12z"/><path class="toit" d="M2 82L46 30H284L326 82z"/><path class="toit cote2" d="M326 82L284 30 322 14 364 60z"/><path class="corniche" d="M2 78H326v9H2zM326 78L364 56v9L326 87z"/>${s}</svg><p class="legende"><span class="l-fonds">Fonds propres</span><span class="l-second">2e rang, à amortir</span><span class="l-banque">1er rang, deux tiers au plus</span></p><p>Une fenêtre vaut 5${NB}% du prix.</p>`;
}
champs.forEach((c) => { c.addEventListener("input", () => { if (c.id === "prix") $("#origine").textContent = ""; calculer(); }); c.addEventListener("blur", () => { const v = lire(c.value); if (v >= 0) c.value = milliers(v); }); });
$("#form-charges").addEventListener("submit", (e) => e.preventDefault());
function reprendre(b) { champs[0].value = milliers(b.prix); champs[1].value = milliers(b.prix * .25); champs[2].value = "0"; calculer(); $("#origine").textContent = `Prix repris de la fiche : ${b.titre}, ${b.lieu}. Fonds propres proposés à 25${NB}%.`; $("#financer").scrollIntoView({ behavior: calme.matches ? "auto" : "smooth" }); champs[1].focus({ preventScroll: true }); }

/* ---------- Jours ouvrables (jours fériés vaudois exclus) et estimation ---------- */
function ferme(d) {
  const a = d.getFullYear(), g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30, i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11)), l = i - (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, m = 3 + Math.floor((l + 40) / 44);
  const paq = new Date(a, m - 1, l + 28 - 31 * Math.floor(m / 4), 12), j = Math.round((new Date(a, d.getMonth(), d.getDate(), 12) - paq) / 864e5), s = d.getDay(), M = d.getMonth(), D = d.getDate();
  return s === 0 || s === 6 || [-2, 1, 39, 50].includes(j) || (M === 0 && D < 3) || (M === 7 && D === 1) || (M === 11 && D === 25) || (M === 8 && s === 1 && D >= 16 && D <= 22);
}
function prochains(n) { const o = [], d = new Date(); while (o.length < n) { d.setDate(d.getDate() + 1); if (!ferme(d)) o.push(d.toLocaleDateString("fr-CH", { weekday: "long", day: "numeric", month: "long" }).replace(/ 1 /, " 1er ")); } return o; }
$("#e-jour").innerHTML = prochains(10).map((d) => `<option>${d}</option>`).join("");
$("#form-estimation").addEventListener("submit", (e) => {
  e.preventDefault(); const c = $("#e-commune"), s = $("#e-surface"), m = $("#e-courriel"), v = lire(s.value);
  const faux = [[c, c.value.trim().length > 1 ? "" : "Indiquez la commune du bien."], [s, v >= 10 && v <= 100000 ? "" : "Indiquez une surface en m², par exemple 110."], [m, /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m.value.trim()) ? "" : "Indiquez une adresse complète, par exemple nom@domaine.ch."]].filter(([x, t]) => !erreur(x, t));
  const o = $("#e-recap"); if (faux.length) { o.textContent = ""; faux[0][0].focus(); return; }
  o.innerHTML = `<p><b>${$("[name=type]:checked").value}, ${esc(c.value.trim())}</b>, ${milliers(v)}${NB}m²</p><p>Visite souhaitée ${$("#e-jour").value}, ${$("#e-moment").value}. Réponse à ${esc(m.value.trim())}.</p><p><b>Démonstration : rien n’est envoyé.</b></p>`; o.focus();
});
$$("#e-commune,#e-surface,#e-courriel").forEach((c) => c.addEventListener("input", () => c.hasAttribute("aria-invalid") && erreur(c, "")));

/* ---------- Immeuble en gérance, à la tombée du jour ---------- */
function immeuble() {
  const c = $("#immeuble"); if (!studio) return c.remove();
  photographier({ l: 21, haut: 25, azimut: 205, arbres: [[-14, 8, 6], [14, 9, 6.5]], batir: (m, C) => m.belleEpoque({ l: 21, etages: 4, n: 7, mur: C.sable, volets: C.brique }) }, c, 19.75);
}

/* ---------- Menu et mise en route ---------- */
const menu = $(".menu"), nav = $("#navigation"), deplier = (o) => { menu.setAttribute("aria-expanded", o); nav.classList.toggle("ouvert", o); };
menu.addEventListener("click", () => deplier(menu.getAttribute("aria-expanded") !== "true")); nav.addEventListener("click", (e) => e.target.closest("a") && deplier(false));
addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("ouvert")) { deplier(false); menu.focus(); } });
budgets(); carte(); immeuble(); chercher(); calculer();
