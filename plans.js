// Plans cotés et meublés, dessinés à l'échelle depuis biens.js, et taches de soleil au sol calculées pour une date et une heure.
// Unité : le mètre. La façade principale est toujours en bas ; x va de gauche à droite, y de l'arrière vers la façade.
import { soleil } from "./panorama.js";

const NB = "\u00a0", E = 40, RAD = Math.PI / 180, virgule = (n, d) => n.toFixed(d).replace(".", ",");
const CIRC = /^(Entrée|Hall|Dégagement|Palier)/, EAU = /Bains|Douche|WC|Buanderie|Cuisine|Office/, SEJOUR = /^(Séjour|Salon)/, AVEUGLE = /Entrée|Réduit|Dressing|WC|Vestiaire|Cave/;
const PORTE = .8, BORD = .12;

/* ---------- Pièces, portes et fenêtres ---------- */
export function disposer(bien, no) {
  const [nom, ...rangs] = bien.niveaux[no], pieces = [], portes = [], L = rangs[0].reduce((s, v, i) => s + (i && !(i % 2) ? v : 0), 0), H = rangs.reduce((s, r) => s + r[0], 0);
  // Le passage est la rangée où la circulation tient le plus de place
  const libre = (r) => r.reduce((s, v, i) => s + (CIRC.test(v) ? r[i + 1] : 0), 0), passage = rangs.reduce((m, r, i) => libre(r) > libre(rangs[m]) ? i : m, 0), cage = bien.niveaux.length > 1 ? bien.escalier : 0; let y = 0;
  rangs.forEach(([h, ...q], rang) => { let x = 0; for (let k = 0; k < q.length; k += 2) { pieces.push({ n: q[k], x, y, w: q[k + 1], h, rang, avant: rang > passage, dehors: rang === 0 ? "arriere" : rang === rangs.length - 1 ? "facade" : "" }); x += q[k + 1]; } y += h; });
  // Mur commun à deux pièces, sans la longueur prise par l'escalier
  const mur = (a, b) => {
    if (Math.abs(a.y + a.h - b.y) < .01 || Math.abs(b.y + b.h - a.y) < .01) { const c = CIRC.test(a.n) || CIRC.test(b.n) ? cage : 0, d = Math.max(a.x, b.x, c), f = Math.min(a.x + a.w, b.x + b.w); return { sens: "h", d, f, y: a.y < b.y ? b.y : a.y, l: f - d }; }
    if (a.rang === b.rang && (Math.abs(a.x + a.w - b.x) < .01 || Math.abs(b.x + b.w - a.x) < .01)) return { sens: "v", d: a.y, f: a.y + a.h, x: Math.max(a.x, b.x), l: a.h };
    return { l: 0 };
  };
  const gout = (a, b) => CIRC.test(b.n) ? 5 : /Bains|Douche/.test(a.n) && b.n === "Suite" ? 9 : /^Cuisine/.test(a.n) && SEJOUR.test(b.n) ? 9 : a.n === "Office" && b.n === "Cuisine" ? 8 : 0;
  for (const a of pieces) {
    const suite = CIRC.test(a.n) ? null : pieces.map((b) => ({ b, m: mur(a, b), g: b === a ? 0 : gout(a, b) })).filter((c) => c.g && c.m.l > .85).sort((c, d) => d.g - c.g || (c.m.sens > d.m.sens) - (d.m.sens > c.m.sens) || d.m.l - c.m.l)[0];
    if (!suite) { if (!CIRC.test(a.n)) a.isolee = true; continue; }
    const { b, m } = suite, ouverte = /^Cuisine/.test(a.n) && SEJOUR.test(b.n), c = a.x + a.w / 2; let p;
    if (ouverte) { const l = Math.min(m.l - .7, 2.6), d = m.d + (m.l - l) / 2; p = { ...m, d, f: d + l, ouverte }; a.miroir = m.sens === "v" && m.x < c; }
    else if (m.sens === "h") { const gauche = m.d < a.x + .2 && (c > L / 2 || m.f < a.x + a.w - .2), d = gauche ? m.d + .2 : m.f - .2 - PORTE; p = { ...m, d, f: d + PORTE }; a.miroir = gauche; }
    else { const recul = a.h > 2.5 ? 1.15 : .2, bas = a.avant ? m.d + recul : m.f - recul - PORTE; p = { ...m, d: bas, f: bas + PORTE }; a.miroir = m.x < c; }
    portes.push({ ...p, a, b });
  }
  // Circulations entre elles, double porte entre salon et salle à manger, porte d'entrée au bout de la dernière circulation
  pieces.forEach((a, i) => pieces.slice(i + 1).forEach((b) => { const m = mur(a, b); if (CIRC.test(a.n) && CIRC.test(b.n) && m.l > .85) portes.push({ ...m, d: m.d + .15, f: m.f - .15, ouverte: true, a, b }); if (a.n === "Salon" && b.n === "Salle à manger") portes.push({ ...m, d: m.d + m.l / 2 - .8, f: m.d + m.l / 2 + .8, ouverte: true, a, b }); }));
  if (!no) { const e = pieces.filter((p) => CIRC.test(p.n) && Math.abs(p.x + p.w - L) < .01)[0]; if (e) { const d = e.h > 1.6 ? e.y + .35 : e.y + e.h / 2 - .45; portes.push({ sens: "v", x: L, d, f: d + .9, entree: true, a: e }); } }
  const vitres = pieces.filter((p) => p.dehors && !AVEUGLE.test(p.n)).map((p) => { const f = p.dehors === "facade", l = Math.max(.6, Math.min(p.w - .7, p.w * (f ? .7 : .48))), baie = f && /Séjour|Salon|Salle|repas|Suite|Atelier/.test(p.n); return { p, d: p.x + (p.w - l) / 2, f: p.x + (p.w + l) / 2, y: f ? H : 0, bas: baie ? .05 : .9, haut: 2.25, abri: !f || p.x >= (bien.dehors?.l ?? 99) ? .3 : bien.avance }; });
  return { nom, no, L, H, pieces, portes, vitres, cage, passage: pieces.find((p) => CIRC.test(p.n) && p.rang === passage) };
}

/* ---------- Soleil au sol ---------- */
// Un point de la vitre à la hauteur z éclaire le sol en (x + z·dx, y + z·dy). Le débord au-dessus de la fenêtre coupe le haut du rayon.
export function taches(d, bien, heure, saison) {
  const s = soleil(heure, bien.azimut, saison); if (s.hauteur < .8) return [];
  const e = (s.azimut - bien.azimut) * RAD, t = Math.tan(s.hauteur * RAD), dx = Math.sin(e) / t, dy = -Math.cos(e) / t;
  return d.vitres.flatMap((v) => {
    const facade = v.y > 0; if (facade ? dy > -.02 : dy < .02) return [];
    const haut = Math.min(v.haut - .25 / Math.abs(dy), 2.6 - v.abri / Math.abs(dy)); if (haut <= v.bas + .05) return [];
    const p = v.p, coin = [[v.d, v.bas], [v.f, v.bas], [v.f, haut], [v.d, haut]].map(([x, z]) => [x + z * dx, v.y + z * dy]), poly = couper(coin, p.x + BORD, p.y + BORD, p.x + p.w - BORD, p.y + p.h - BORD);
    return aire(poly) > .04 ? [{ piece: p.n, facade, poly, loin: Math.max(...poly.map((q) => Math.abs(q[1] - v.y))) }] : [];
  });
}
const aire = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
function couper(poly, x0, y0, x1, y1) { // découpe d'un polygone convexe par la pièce, un mur après l'autre
  for (const [axe, borne, signe] of [[0, x0, 1], [0, x1, -1], [1, y0, 1], [1, y1, -1]]) {
    const dedans = (q) => (q[axe] - borne) * signe >= 0, o = [];
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (dedans(a)) o.push(a); if (dedans(a) !== dedans(b)) { const t = (borne - a[axe]) / (b[axe] - a[axe]); o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } });
    poly = o; if (!poly.length) break;
  } return poly;
}
export const dessinTaches = (l) => l.map((t) => `<path d="M${t.poly.map(([x, y]) => `${(x * E).toFixed(1)} ${(y * E).toFixed(1)}`).join("L")}Z"/>`).join("");

/* ---------- Mobilier : u part du mur opposé à la porte, v du mur extérieur ---------- */
const R = (u, v, a, b, r = .04, c = "") => `<rect x="${u.toFixed(2)}" y="${v.toFixed(2)}" width="${a.toFixed(2)}" height="${b.toFixed(2)}" rx="${r}"${c && ` class="${c}"`}/>`;
const K = (u, v, r) => `<circle cx="${u.toFixed(2)}" cy="${v.toFixed(2)}" r="${r}"/>`, P = (d) => `<path d="${d}"/>`;
const lit = (v, l) => R(0, v, 2.05, l, .06) + (l > 1.2 ? R(.08, v + .1, .42, l / 2 - .15, .1) + R(.08, v + l / 2 + .05, .42, l / 2 - .15, .1) : R(.08, v + .1, .42, l - .2, .1)) + P(`M.72 ${v}v${l}M.72 ${v}L1.05 ${v + l * .5}L.72 ${v + l}`);
const armoire = (u, v, a, b) => { const long = a > b, n = Math.floor((long ? a : b) / .16); let d = long ? `M${u} ${v + b / 2}h${a}` : `M${u + a / 2} ${v}v${b}`; for (let i = 1; i < n; i++) d += long ? `M${(u + i * .16).toFixed(2)} ${v + .1}v${b - .2}` : `M${u + .1} ${(v + i * .16).toFixed(2)}h${a - .2}`; return R(u, v, a, b, 0) + `<path class="fin" d="${d}"/>`; };
const chaise = (u, v) => R(u - .21, v - .21, .42, .42, .1);
const table = (u, v, a, b, n) => { let s = ""; for (let i = 0; i < n; i++) for (const k of [-.12, b + .12]) s += chaise(u + a * (i + .5) / n, v + k); return s + (n > 1 && a > 1.9 ? chaise(u - .12, v + b / 2) + chaise(u + a + .12, v + b / 2) : "") + R(u, v, a, b, .05); };
const wc = (u, v, deg = 0) => `<g transform="translate(${u.toFixed(2)} ${v.toFixed(2)}) rotate(${deg})">${R(-.2, 0, .4, .18, .03)}<ellipse cx="0" cy=".4" rx=".18" ry=".25"/></g>`;
const lavabo = (u, v, a, b) => R(u, v, a, b, .04) + `<ellipse cx="${(u + a / 2).toFixed(2)}" cy="${(v + b / 2).toFixed(2)}" rx="${(a * .32).toFixed(2)}" ry="${(b * .32).toFixed(2)}"/>`;
const douche = (a, b) => R(0, 0, a, b, .03) + P(`M0 0L${a} ${b}M${a} 0L0 ${b}`) + K(a / 2, b / 2, .07);
const canape = (u, v, a) => R(u, v, a, .95, .12) + R(u, v + .72, a, .23, .1) + P(`M${u + a / 3} ${v}v.72M${u + 2 * a / 3} ${v}v.72`);
const fauteuil = (u, v) => R(u, v, .8, .8, .14) + R(u, v, .22, .8, .1);
const bureau = (u, v) => R(u, v, 1.5, .7) + chaise(u + .75, v + .95) + R(u + .5, v + .12, .5, .3, .02);
// Plan de travail : évier, plaque à quatre feux, réfrigérateur
const cuisine = (long, coude) => R(0, 0, .6, long, 0) + (coude ? R(.6, 0, coude, .6, 0) + R(.85, .1, .5, .4, .05) : R(.1, .35, .4, .55, .05)) + R(.05, long * .5, .5, .56, .02) + [0, 1, 2, 3].map((i) => K(.18 + (i % 2) * .24, long * .5 + .15 + (i >> 1) * .26, .08)).join("") + R(0, long - .6, .6, .6, 0) + P(`M0 ${long - .6}L.6 ${long}`);

function meubler(p, W, H, mur) { // rend le dessin et le point où poser le nom de la pièce ; mur : longueur libre d'armoire côté passage
  const n = p.n, large = W > 3.4, bas = H - .5;
  if (/^(Chambre|Suite)/.test(n)) {
    if (W * H < 9.5 || W < 2.6) return [`${R(0, .05, .9, 2, .06)}${R(.1, .12, .7, .42, .1)}${P("M0 .75h.9")}${W > 2.5 ? R(W - 1.25, .05, 1.2, .55) + chaise(W - .65, .8) : ""}${H > 3.2 ? armoire(0, H - .58, W - 1.15, .58) : ""}`, [W / 2, H > 3.2 ? 2.6 : 2.2]];
    const l = n === "Suite" ? 1.8 : H > 2.9 || W > 3.6 ? 1.6 : 1.4, h = H > 3.2, v = h ? .55 : .1, u = Math.max(1, (W - .9) / 2);
    return [lit(v, l) + (h ? R(0, v - .48, .42, .42) + (H > 4.2 ? R(0, v + l + .06, .42, .42) : "") + armoire(0, H - .58, Math.min(W - 1.15, 3.2, mur), .58) : W > 3.6 ? armoire(W - .58, 0, .58, 1.7) : "") + (n === "Suite" && W > 5 ? fauteuil(W - 1.3, .5) + K(W - 1.75, 1.6, .25) : ""), [u, h ? v + l + (H - .58 - v - l) / 2 : (v + l + H) / 2]];
  }
  if (n === "Bains") return H < 2 ? [douche(.9, .9) + wc(1.4, 0) + lavabo(0, 1.05, .42, .6), [1.2, 1.25]] : [R(0, 0, Math.min(1.75, W), .78, .04) + R(.08, .09, Math.min(1.59, W - .16), .6, .28) + K(.3, .39, .04) + lavabo(0, 1, .5, H > 3 ? 1.1 : .7) + (W > 2.6 ? wc(W - .45, 0) : wc(0, H > 3 ? 2.5 : 2.1, -90)), [(W + .6) / 2, H > 3 ? 1.75 : 1.4]];
  if (n === "Douche") return H < 3 ? [douche(Math.min(.8, W - .5), .9) + wc(W - .25, 0) + lavabo(0, 1.05, .34, .5), [(W + .34) / 2, H < 2 ? 1.25 : 1.55]] : [douche(Math.min(W, 1.3), .9) + (W > 1.8 ? wc(W - .3, 0) : wc(0, 1.35, -90)) + lavabo(0, 1.75, .42, .55), [W / 2 + (W > 1.8 ? .2 : 0), W > 1.8 ? 1.7 : 2.62]];
  if (n === "WC") return [wc(W / 2, 0) + lavabo(0, 1, .32, .45), [W / 2 + .1, 1.6]];
  if (/^Cuisine/.test(n)) {
    if (H < 2.2) return [`<g transform="matrix(0 1 1 0 0 0)">${cuisine(W)}</g>`, [W / 2, 1.12]];
    if (/repas/.test(n)) return W > 5 ? [cuisine(H) + table(2.1, 1, 2, .95, 3), [W / 2, bas - .15]] : [cuisine(H) + `<g transform="matrix(0 1 1 0 1.75 .8)">${table(0, 0, 1.9, .95, 2)}</g>`, [(W + .4) / 2, bas - .4]];
    if (H < 3) return [cuisine(H, 2) + table(W - 2.2, .55, 1.4, .8, 2), [W / 2 - .6, 1.75]];
    if (!p.avant) return [cuisine(H, W - .6), [(W + .6) / 2, 1.7]];
    return W > 3.9 ? [cuisine(H) + R(1.65, .9, .85, 2.2) + [1.3, 2, 2.7].map((v) => K(2.75, v, .17)).join(""), [(W + 2.75) / 2 - .35, bas - .5]] : [cuisine(H) + (large ? K(2.4, .95, .45) + chaise(2.4, .35) + chaise(2.4, 1.55) : ""), [(W + .6) / 2, H * .62]];
  }
  if (SEJOUR.test(n)) {
    const grand = W > 6, salon = n === "Salon", v = H - 1, t = W - (grand ? 3.1 : 1.35);
    return [`${R(.65, v - 1.75, 2.7, 2.1, .04, "tapis")}${canape(.85, v, 2.3)}${R(1.4, v - 1.05, 1.2, .55, .06)}${fauteuil(.02, v - 1.35)}${salon ? P(`M${W - 1.9} .25h1.5v.5c0 .5-.45.4-.6.85s-.9.4-.9-.1z`) + chaise(W - 1.15, 1.9) + armoire(W * .5 + .4, H - .4, 1.4, .4) : grand ? table(t, .75, 2.1, .95, 3) : [0, 1, 2, 3].map((i) => chaise(t + [.55, -.55, 0, 0][i], .95 + [0, 0, .55, -.55][i])).join("") + K(t, .95, .48)}`, [Math.min(W * .3, 2) + (W > 6 ? 0 : -.1), H > 4 ? 1.1 : .72]];
  }
  if (/^Salle/.test(n)) return [table((W - 2.4) / 2, 1.1, 2.4, 1, 4) + armoire(0, H - .45, 1.9, .45), [(W - .4) / 2, 3.05]];
  if (n === "Bureau") return [bureau(Math.max(.1, W / 2 - 1.1), .15) + armoire(0, H - .35, W - 1.1, .35), [(W - .9) / 2, H < 3 ? 1.9 : 2.2]];
  if (n === "Atelier") return [R(.8, 1, 2.6, 1.1) + chaise(1.5, 2.35) + chaise(2.7, .75) + R(5.2, 1, 2.6, 1.1) + chaise(6.5, 2.35) + armoire(0, H - .42, 3.6, .42), [W / 2, 3.1]];
  if (n === "Buanderie") return [[0, .62].map((u) => R(u, 0, .6, .6) + K(u + .3, .3, .2)).join("") + (W > 2 ? lavabo(1.3, 0, .6, .55) : lavabo(0, .85, .5, .6)), [W / 2, H * .55]];
  if (n === "Office") return [R(0, 0, .6, H, 0) + lavabo(.08, .5, .42, .6), [(W + .5) / 2, 1.3]];
  if (n === "Cave") return [[0, 1, 2, 3].map((i) => K(.45 + i * .82, .5, .36) + P(`M${.15 + i * .82} .5h.6`)).join("") + armoire(0, 1.1, .4, H - 1.3), [W / 2 + .15, 2]];
  if (/Vestiaire|Réduit|Dressing/.test(n)) return [armoire(0, 0, .58, H), [(W + .5) / 2, 1.25]];
  return ["", [W / 2, H / 2]];
}
// Cage à gauche du passage : vis carrée si elle est courte, deux volées et un palier sinon
function escalier(l, h) {
  const a = .1, B = h - .2, L = l - .2; let d = "";
  if (l < 2.3) { for (let i = 0; i < 16; i++) { const t = i / 16 * 2 * Math.PI, k = 1 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))); d += `M${(a + L / 2 + Math.cos(t) * .12).toFixed(2)} ${(a + B / 2 + Math.sin(t) * .12).toFixed(2)}L${(a + L / 2 + Math.cos(t) * k * L / 2).toFixed(2)} ${(a + B / 2 + Math.sin(t) * k * B / 2).toFixed(2)}`; } return R(a, a, L, B, 0) + P(d) + K(a + L / 2, a + B / 2, .12); }
  const g = .26, x0 = a + B / 2, n = Math.floor((L - B / 2) / g); for (let i = 0; i <= n; i++) d += `M${(x0 + i * g).toFixed(2)} ${a}v${B}`;
  return R(a, a, L, B, 0) + P(d) + `<path class="axe" d="M${a + L} ${a + B / 2}H${x0 - .05}"/><path class="fleche" d="M${a + L - .1} ${a + B * .75}H${a + B / 4}V${a + B * .25}H${a + L - .25}m-.18-.13l.2.13l-.2.13"/>`;
}

/* ---------- Dessin ---------- */
export function plan(bien, no, prefixe, point) {
  const d = disposer(bien, no), { L, H, pieces, portes, vitres } = d, W = L * E, Z = H * E, ext = !no && bien.dehors, prof = ext ? ext.p || 1.7 : 0, bas = Z + prof * E, id = `${prefixe}-${bien.id}-${no}`;
  let sols = "", meubles = "", textes = "", ouv = "", cotes = "";
  for (const p of pieces) {
    const w = p.w - 2 * BORD, h = p.h - 2 * BORD, circ = CIRC.test(p.n), autres = portes.filter((q) => (q.a === p || q.b === p) && q.sens === "h").map((q) => p.miroir ? p.x + p.w - q.f : q.d - p.x), [m, [u, v]] = circ ? ["", [w / 2, h / 2]] : meubler(p, w, h, Math.min(99, ...autres) - .25), X = p.miroir ? p.x + p.w - BORD : p.x + BORD, Y = p.avant ? p.y + p.h - BORD : p.y + BORD, sx = p.miroir ? -1 : 1, sy = p.avant ? -1 : 1;
    sols += `<rect x="${p.x * E}" y="${p.y * E}" width="${p.w * E}" height="${p.h * E}" fill="${circ ? "#fff" : `url(#${id}-${EAU.test(p.n) ? "c" : "b"})`}"/>`;
    if (m) meubles += `<g transform="matrix(${sx * E} 0 0 ${sy * E} ${(X * E).toFixed(1)} ${(Y * E).toFixed(1)})">${m}</g>`;
    let cx = (X + sx * u) * E, cy = (Y + sy * v) * E; if (circ && d.cage && p === d.passage) cx = (p.x + d.cage + (p.w - d.cage) / 2) * E;
    const s = `${virgule(p.w * p.h, 1)}${NB}m²`, une = p.h < 1.4, petit = p.w < 2.7 || une, mots = p.w < p.n.length * .24 && p.n.includes(" ") ? p.n.split(/ (?=\S+$)/) : [p.n];
    textes += `<text class="${petit ? "petit" : ""}" x="${cx.toFixed(1)}" y="${(cy + (une ? 4.5 : 5 - mots.length * 8)).toFixed(1)}">${une ? `${p.n} <tspan class="aire">${s}</tspan>` : mots.map((t, i) => `<tspan x="${cx.toFixed(1)}" ${i ? 'dy="16"' : ""}>${t}</tspan>`).join("") + `<tspan class="aire" x="${cx.toFixed(1)}" dy="${petit ? 14 : 17}">${s}</tspan>`}</text>`;
  }
  for (const p of portes) {
    const v = p.sens === "v", a = p.d * E, b = p.f * E, k = (v ? p.x : p.y) * E, ligne = (x, y, l) => v ? `M${y} ${x}v${l}` : `M${x} ${y}h${l}`; ouv += `<path class="vide${p.entree ? " large" : ""}" d="${ligne(a, k, b - a)}"/>`; if (p.ouverte) continue;
    // Le vantail ouvre dans la pièce, sauf si elle est trop petite ; il se range contre le mur le plus proche
    const dans = p.entree ? -1 : (v ? p.a.x + p.a.w / 2 > p.x : p.a.y + p.a.h / 2 > p.y) ? 1 : -1, s = !p.entree && Math.min(p.a.h, p.a.w) <= 2 && v ? -dans : dans, l = b - a, g = p.entree ? true : v ? !p.a.avant ? false : true : p.a.miroir, o = g ? a : b, q = g ? b : a;
    ouv += v ? `<path class="porte" d="M${k} ${o}h${s * l}A${l} ${l} 0 0 ${(s > 0) === g ? 1 : 0} ${k} ${q}"/>` : `<path class="porte" d="M${o} ${k}v${s * l}A${l} ${l} 0 0 ${(s > 0) === g ? 0 : 1} ${q} ${k}"/>`;
    if (p.entree) ouv += `<path class="seuil" d="M${k + 24} ${(a + b) / 2}h-13m5-5l-5 5l5 5"/>`;
  }
  for (const v of vitres) { const a = v.d * E, l = (v.f - v.d) * E, y = v.y * E; ouv += `<path class="vide large" d="M${a} ${y}h${l}"/><path class="verre" d="M${a} ${y - 3}h${l}M${a} ${y + 3}h${l}M${a} ${y - 5}v10M${a + l} ${y - 5}v10${v.bas < .5 ? `M${a + l / 2} ${y - 5}v10` : ""}"/>`; }
  // Cotes : chaque pièce de l'arrière, chaque rangée, puis le tout
  const file = (l, pos, bascule) => { let x = 0, t = ""; const c = (x, y) => bascule ? `${y} ${x}` : `${x} ${y}`; for (const v of l) { const a = x * E, b = (x += v) * E, m = (a + b) / 2; t += `<path d="M${c(a, pos)}L${c(b, pos)}M${c(a, pos - 5)}L${c(a, pos + 5)}M${c(b, pos - 5)}L${c(b, pos + 5)}"/><text ${bascule ? `transform="rotate(-90 ${pos - 6} ${m})" x="${pos - 6}" y="${m}"` : `x="${m}" y="${pos - 6}"`}>${virgule(v, 2)}</text>`; } return t; };
  const rangee = (r) => pieces.filter((p) => p.rang === r).map((p) => p.w), hauteurs = [...new Set(pieces.map((p) => p.rang))].map((r) => pieces.find((p) => p.rang === r).h), der = hauteurs.length - 1;
  cotes = file(rangee(0), -18) + file([L], -40) + file(hauteurs, -18, true) + file([H], -40, true) + (rangee(der).length > 1 ? `<g transform="translate(0 ${bas + 36})">${file(rangee(der), 0)}</g>` : "");
  const total = pieces.reduce((s, p) => s + Math.round(p.w * p.h * 100), 0) / 100, nord = 180 - bien.azimut, dl = ext ? (ext.l || L) * E : 0;
  const dehors = ext ? `<g class="dehors${ext.jardin ? " jardin" : ""}"><rect x="0" y="${Z}" width="${dl}" height="${prof * E}" fill="url(#${id}-${ext.jardin ? "j" : "t"})"/>${ext.jardin ? "" : `<g transform="translate(${dl - 62} ${Z + prof * E / 2})">${prof > 1 ? '<circle r="13"/><rect x="-32" y="-8" width="16" height="16" rx="4"/><rect x="16" y="-8" width="16" height="16" rx="4"/>' : ""}</g>`}</g><g class="noms"><text class="petit" x="${ext.jardin ? dl / 2 : Math.min(dl / 2, dl - 150)}" y="${Z + prof * E / 2 + 5}">${ext.nom}</text></g>` : "";
  const largeur = W + 118, hauteur = bas + 62 + (rangee(der).length > 1 ? 44 : 8);
  return { d, svg: `<svg viewBox="-60 -62 ${largeur} ${hauteur}" style="--l:${Math.round(largeur * .86)}px" role="img" aria-label="Plan : ${d.nom}, ${virgule(L, 2)} m sur ${virgule(H, 2)} m, ${virgule(total, total % 1 ? 1 : 0)} m², façade ${point} en bas"><defs><pattern id="${id}-b" width="96" height="16" patternUnits="userSpaceOnUse"><path class="lame" d="M0 .5H96M0 8.5H96M20 0v8M68 8v8"/></pattern><pattern id="${id}-c" width="16" height="16" patternUnits="userSpaceOnUse"><rect class="fond" width="16" height="16"/><path class="carreau" d="M0 0H16V16"/></pattern><pattern id="${id}-t" width="8" height="8" patternUnits="userSpaceOnUse"><path class="lame" d="M.5 0V8"/></pattern><pattern id="${id}-j" width="18" height="14" patternUnits="userSpaceOnUse"><path class="herbe" d="M3 6l1.5-4l1.5 4M12 13l1.5-4l1.5 4"/></pattern></defs>
    <g class="sols">${sols}</g><g class="taches" data-no="${no}"></g>${dehors}<g class="meubles">${meubles}${d.cage ? `<g transform="translate(0 ${d.passage.y * E}) scale(${E})">${escalier(d.cage, d.passage.h)}</g>` : ""}</g>
    <g class="murs">${pieces.map((p) => `<rect x="${p.x * E}" y="${p.y * E}" width="${p.w * E}" height="${p.h * E}"/>`).join("")}<rect class="gros" x="0" y="0" width="${W}" height="${Z}"/></g>${ouv}<g class="noms">${textes}</g><g class="cotes">${cotes}</g>
    <g class="boussole" transform="translate(${W + 24} -28) rotate(${nord})"><circle r="15"/><path d="M0-13l5 13h-10z"/><path class="creux" d="M0 13l5-13h-10z"/></g><text class="petit" x="${W + 24 + Math.sin(nord * RAD) * 24}" y="${-24 - Math.cos(nord * RAD) * 24}">N</text></svg>`, legende: `${d.nom} : ${virgule(total, total % 1 ? 1 : 0)}${NB}m²` };
}
