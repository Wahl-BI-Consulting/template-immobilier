// Maquette en volume de la rive du Léman : géométrie, lumière et reflets écrits à la main (WebGL 2).
// Unité : le mètre. Les façades regardent le lac, plein sud-sud-ouest (205°), comme entre Lausanne et Vevey.

const RAD = Math.PI / 180;
const teinte = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
const hasard = (g) => () => { g = (g + 0x6D2B79F5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const C = Object.fromEntries(Object.entries({ blanc: "#F7F5F1", perle: "#E3E6EC", sable: "#EFE0C8", rose: "#EBC9B6", brique: "#B4492F", tuile: "#A2452E", ardoise: "#38486E", encre: "#1E2C4E", pierre: "#CBC8C4", quai: "#D8D9DE", vigne: "#B9A44C", vigne2: "#8F9148", terre: "#D9C89F", pre: "#C6C48E", arbre: "#54678F", arbre2: "#7488AE", or: "#D59A3C", verre: "#26375E", bois: "#A9713F", jaune: "#F2C24B", lac: "#2C4C8E", lac2: "#4069AC", roche: "#33466F", roche2: "#26375E" }).map(([k, v]) => [k, teinte(v)]));

/* ---------- Géométrie ---------- */
export class Maquette {
  constructor(graine = 7) { this.v = []; this.t = { x: 0, y: 0, z: 0, a: 0 }; this.r = hasard(graine); }
  pt([x, y, z]) { const t = this.t, c = Math.cos(t.a), s = Math.sin(t.a); return [t.x + x * c + z * s, t.y + y, t.z - x * s + z * c]; }
  dans(x, y, z, a, f) { const g = this.t, [X, Y, Z] = this.pt([x, y, z]); this.t = { x: X, y: Y, z: Z, a: g.a + a }; f(); this.t = g; return this; }
  // Quadrilatère a b c d, sens direct vu de l'extérieur ; m : 0 mat, 1 à 2 vitre (la partie décimale décide de l'heure d'allumage)
  quad(a, b, c, d, col, m = 0) {
    [a, b, c, d] = [a, b, c, d].map((p) => this.pt(p));
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1;
    for (const p of [a, b, c, a, c, d]) this.v.push(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, col[0], col[1], col[2], m);
  }
  // Tronc : base l1 × p1, sommet l2 × p2. Donne le parallélépipède, le toit à deux ou quatre pans et la flèche.
  tronc(x, y, z, l1, p1, l2, p2, h, col) {
    const a = l1 / 2, b = p1 / 2, c = l2 / 2, d = p2 / 2, Y = y + h;
    const B = [[x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b]], H = [[x - c, Y, z + d], [x + c, Y, z + d], [x + c, Y, z - d], [x - c, Y, z - d]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; Math.hypot(B[j][0] - B[i][0], B[j][2] - B[i][2]) > .001 && this.quad(B[i], B[j], H[j], H[i], col); }
    if (c * d > 0) this.quad(H[0], H[1], H[2], H[3], col);
    this.quad(B[3], B[2], B[1], B[0], col);
  }
  boite(x, y, z, l, h, p, col) { this.tronc(x, y, z, l, p, l, p, h, col); }
  vitre(x, y, z, l, h, eteinte) { const r = this.r() * .98; this.quad([x - l / 2, y, z], [x + l / 2, y, z], [x + l / 2, y + h, z], [x - l / 2, y + h, z], C.verre, eteinte ? 1.99 : 1 + r); }
  boule(x, y, z, r, h, col) {
    const n = 8, e = 5, d = Array.from({ length: n * (e + 1) }, () => .86 + this.r() * .28);
    const p = (i, j) => { const f = j / e * Math.PI, g = (i % n + (j % 2) * .5) / n * 2 * Math.PI, k = j === 0 || j === e ? 1 : d[j * n + i % n]; return [x + Math.sin(f) * Math.cos(g) * r * k, y + h / 2 - Math.cos(f) * h / 2 * (j === 0 || j === e ? 1 : .5 + k / 2), z - Math.sin(f) * Math.sin(g) * r * k]; };
    for (let j = 0; j < e; j++) for (let i = 0; i < n; i++) this.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), col);
  }
  arbre(x, y, z, h = 7, col = C.arbre) { this.boite(x, y, z, .35, h * .45, .35, C.encre); this.boule(x, y + h * .28, z, h * .3, h * .74, col); }
  peuplier(x, y, z, h = 14, col = C.arbre) { this.boule(x, y - h * .07, z, h * .12, h, col); }

  /* Façade : plan z = 0 tourné vers +z, centrée en x */
  facade({ l, n, etages, h = 3.2, y = 0, lf = 1.15, hf = 1.9, appui = .75, volets, balcons, cadre = C.blanc }) {
    const pas = l / n;
    for (let e = 0; e < etages; e++) for (let i = 0; i < n; i++) {
      const x = (i + .5) * pas - l / 2, b = y + e * h, porte = balcons && balcons(i, e), y0 = b + (porte ? .12 : appui), H = porte ? hf + appui - .12 : hf;
      this.boite(x, y0 - .16, .06, lf + .36, .16, .3, cadre); this.boite(x, y0 + H, .05, lf + .3, .16, .18, cadre);
      this.vitre(x, y0, .035, lf, H); this.boite(x, y0, .045, .08, H, .06, cadre); this.boite(x, y0 + H * .62, .045, lf, .07, .06, cadre);
      if (volets) for (const s of [-1, 1]) this.boite(x + s * (lf * .76 + .04), y0, .05, lf * .48, H, .09, volets);
      if (porte) this.balcon(x, b, lf + 1.1, 1.05);
    }
  }
  balcon(x, y, l, p, plein) {
    this.boite(x, y - .1, p / 2, l, .18, p, C.blanc);
    if (plein) { this.boite(x, y + .08, p - .05, l, .95, .06, C.perle); return; }
    this.boite(x, y + .95, p - .05, l, .07, .07, C.encre); for (const s of [-1, 1]) this.boite(x + s * (l / 2 - .04), y + .95, p / 2, .07, .07, p, C.encre);
    for (let k = 0; k <= l / .22; k++) this.boite(x - l / 2 + .04 + k * .22, y + .08, p - .05, .035, .88, .035, C.encre);
  }

  /* Immeuble de bord de lac, vers 1900 : bandeaux, corniche, comble d'ardoise et lucarnes */
  belleEpoque({ l = 20, p = 13, etages = 4, mur = C.blanc, volets, n = 7, dome, couv = C.ardoise }) {
    const h = 3.3, y = 4.1, H = y + etages * h;
    this.boite(0, 0, 0, l, H, p, mur); this.boite(0, 0, 0, l + .3, .9, p + .3, C.pierre);
    this.boite(0, y - .3, 0, l + .4, .3, p + .4, C.blanc); this.boite(0, H - h - .15, 0, l + .3, .2, p + .3, C.blanc); this.boite(0, H - .1, 0, l + 1.1, .45, p + 1.1, C.blanc);
    this.tronc(0, H + .35, 0, l + .5, p + .5, l - 2.4, p - 2.4, 3.5, couv); this.tronc(0, H + 3.85, 0, l - 2.2, p - 2.2, l - 7, 0, 1.3, couv);
    const mil = (i) => i > 1 && i < n - 2;
    const cote = (L, N, bal) => { this.facade({ l: L, n: N, etages, h, y, volets, balcons: bal });
      for (let i = 0; i < N; i++) { const x = (i + .5) * L / N - L / 2; this.boite(x, .1, .02, L / N * .68, 3.3, .1, C.blanc); this.vitre(x, .2, .09, L / N * .54, 2.95); this.boite(x, 2.35, .12, L / N * .54, .08, .08, C.encre); }
      for (let i = 0; i < N; i += 1) { const x = (i + .5) * L / N - L / 2; this.boite(x, H + .55, -.85, 1.5, 2.1, 1.7, C.blanc); this.vitre(x, H + .8, .02, .95, 1.45); this.tronc(x, H + 2.65, -.75, 1.9, 2, 1.9, 0, .7, couv); } };
    this.dans(0, 0, p / 2, 0, () => cote(l, n, (i, e) => e < etages - 1 && (mil(i) || e === 0)));
    for (const s of [-1, 1]) this.dans(s * l / 2, 0, 0, s * Math.PI / 2, () => cote(p, 4, null));
    for (const s of [-.32, .1, .36]) this.boite(s * l, H + 3.2, -1.5, 1.1, 3.2, .8, C.rose);
    if (dome) this.dans(l / 2 - 2.2, 0, p / 2 - 2.2, 0, () => { this.boite(0, 0, 0, 5.4, H + 2.6, 5.4, mur); this.boite(0, H + 2.4, 0, 6.2, .4, 6.2, C.blanc); this.tronc(0, H + 2.8, 0, 5.6, 5.6, 3.2, 3.2, 2.6, C.ardoise); this.tronc(0, H + 5.4, 0, 3.2, 3.2, 0, 0, 4.4, C.ardoise);
      for (const a of [0, Math.PI / 2]) this.dans(0, 0, 0, a, () => this.dans(0, 0, 2.7, 0, () => this.facade({ l: 5.4, n: 2, etages: etages + 1, h, y, lf: 1 }))); });
  }
  /* Immeuble contemporain : dalles filantes, baies vitrées, attique en retrait */
  moderne({ l = 18, p = 13, etages = 5, attique = true, mur = C.blanc, accent = C.bois, travees = 4 }) {
    const h = 3;
    for (let e = 0; e < etages; e++) {
      const y = e * h + .4; this.boite(0, y, -.9, l - .6, h, p - 1.8, mur);
      this.boite(0, y - .25, .35, l + .5, .3, p + 1.1, C.blanc);
      for (let i = 0; i < travees; i++) { const L = l / travees, x = (i + .5) * L - l / 2, z = p / 2 - 1.76, plein = (i + e) % 3 === 0;
        for (const s of [-1, 1]) this.vitre(x + s * L * .2, y + .1, z, L * .38, 2.5); this.boite(x, y + .1, z + .03, .09, 2.5, .08, C.encre);
        if (plein) this.boite(x + L * .3, y + .05, z + .1, L * .3, 2.6, .12, accent);
        this.boite(x + L / 2 - (i === travees - 1 ? .3 : 0), y, p / 2 - .75, .22, h - .2, 2.1, C.blanc); }
      this.boite(-l / 2 + .1, y, p / 2 - .75, .22, h - .2, 2.1, C.blanc);
      if (e) { this.boite(0, y + 1, p / 2 + .8, l + .3, .07, .07, C.encre); this.quad([-l / 2 - .1, y + .08, p / 2 + .8], [l / 2 + .1, y + .08, p / 2 + .8], [l / 2 + .1, y + 1, p / 2 + .8], [-l / 2 - .1, y + 1, p / 2 + .8], C.perle); }
      for (const s of [-1, 1]) this.dans(s * (l / 2 - .3), y, -1.2, s * Math.PI / 2, () => { for (const x of [-3, 0, 3]) this.vitre(x, .6, .04, 1.3, 1.7); });
    }
    const Y = etages * h + .4; this.boite(0, Y - .25, .35, l + .5, .35, p + 1.1, C.blanc);
    if (attique) { this.boite(-1, Y, -1.6, l - 5, 2.9, p - 5, mur); this.boite(-1, Y + 2.9, -1.1, l - 3.6, .3, p - 3, C.blanc); for (let i = 0; i < 4; i++) this.vitre(-1 + (i - 1.5) * (l - 5) / 4, Y + .15, p / 2 - 4.06, (l - 5) / 4 - .35, 2.5);
      this.boite(0, Y + 1, p / 2 + .8, l + .3, .07, .07, C.encre); this.quad([-l / 2, Y + .1, p / 2 + .8], [l / 2, Y + .1, p / 2 + .8], [l / 2, Y + 1, p / 2 + .8], [-l / 2, Y + 1, p / 2 + .8], C.perle); for (const s of [-.42, .4]) this.boule(s * l, Y + .1, p / 2 - .6, .8, 1.7, C.arbre2); }
  }
  /* Maison à toit de tuiles ; pignon : faîte perpendiculaire à la façade */
  maison({ l = 10, p = 9, etages = 2, mur = C.sable, volets = C.brique, n = 3, toit = C.tuile, pignon, pente = .5, h = 3 }) {
    const H = etages * h + .5; this.boite(0, 0, 0, l, H, p, mur); this.boite(0, 0, 0, l + .2, .5, p + .2, C.pierre);
    const [L, P] = pignon ? [p, l] : [l, p], a = pignon ? Math.PI / 2 : 0, f = P * pente;
    this.dans(0, 0, 0, a, () => { this.tronc(0, H, 0, L, P, L, 0, f, mur);
      for (const s of [-1, 1]) { const z = P / 2 + .7, y0 = H - .7 * f / (P / 2), t = .22; const A = [-L / 2 - .6, y0, s * z], B = [L / 2 + .6, y0, s * z], D = [L / 2 + .6, H + f, 0], E = [-L / 2 - .6, H + f, 0], u = (q) => [q[0], q[1] + t, q[2]];
        const o = s > 0 ? [A, B, D, E] : [B, A, E, D]; this.quad(...o.map(u), toit); this.quad(o[3], o[2], o[1], o[0], C.bois); this.quad(o[0], o[1], u(o[1]), u(o[0]), C.blanc); this.quad(o[1], o[2], u(o[2]), u(o[1]), C.blanc); this.quad(o[3], o[0], u(o[0]), u(o[3]), C.blanc); }
      this.boite(L * .28, H + f * .35, -P * .16, .9, f * .65 + 1.1, .7, C.rose); });
    const murs = [[0, p / 2, 0, l, n], [l / 2, 0, Math.PI / 2, p, 3], [-l / 2, 0, -Math.PI / 2, p, 3]];
    murs.forEach(([x, z, r, L, N], k) => this.dans(x, .4, z, r, () => { this.facade({ l: L, n: N, etages, h, volets, balcons: k ? null : (i, e) => e === 1 && i === (N >> 1) });
      if (pignon ? !k : k) this.facade({ l: 1.8, n: 1, etages: 1, y: etages * h + .1, lf: .9, hf: 1.2 });
      if (!k) { this.boite(0, -.3, .06, 1.5, 2.6, .14, C.pierre); this.boite(0, -.3, .1, 1.1, 2.4, .14, volets); } }));
  }
  /* Villa contemporaine : deux volumes décalés, grandes baies, porte-à-faux */
  villa({ mur = C.blanc, accent = C.bois, long = 17 }) {
    const l = long; this.boite(1, 0, -1, l, .35, 13, C.pierre); this.boite(1.5, .35, -2, l - 3, 3, 8, mur); this.boite(1.5, 3.35, -1.2, l - 2, .4, 10.4, C.blanc);
    for (let i = 0; i < 4; i++) this.vitre(1.5 + (i - 1.5) * (l - 4) / 4, .5, 2.04, (l - 4) / 4 - .25, 2.6); this.boite(-l / 2 + 3.6, .35, 2.06, .5, 3, .5, accent);
    this.boite(-1.5, 3.75, -1, l * .62, 3, 8.6, mur); this.boite(-1.5, 6.75, -.8, l * .62 + 1, .35, 9.8, C.blanc);
    for (let i = 0; i < 3; i++) { const x = -1.5 + (i - 1) * l * .2; this.vitre(x, 4, 3.34, l * .15, 2.3); } this.boite(-1.5 + l * .31 - .5, 3.75, 3.36, 1, 3, .2, accent);
    this.dans(-1.5 - l * .31, 3.75, -1, -Math.PI / 2, () => { for (const x of [-2.4, 1]) this.vitre(x, .5, .04, 1.6, 2); }); this.dans(1.5 + (l - 3) / 2, .35, -2, Math.PI / 2, () => { for (const x of [-2, 1.6]) this.vitre(x, .4, .04, 1.8, 2.1); });
    for (const x of [-l * .33, l * .42]) this.boite(x, .35, 3.6, .2, 3, .2, C.encre);
    this.quad([-l * .3, .37, 5], [l * .4, .37, 5], [l * .4, .37, 4.1], [-l * .3, .37, 4.1], C.bois);
  }
  eglise() {
    this.boite(0, 0, -7, 9, 8, 15, C.sable); this.tronc(0, 8, -7, 10.4, 16, 0, 16, 5.4, C.tuile); this.boite(0, 0, 3, 5.6, 16, 5.6, C.sable); this.boite(0, 15.6, 3, 6.4, .5, 6.4, C.blanc); this.tronc(0, 16.1, 3, 6, 6, 0, 0, 9.5, C.ardoise);
    for (const a of [0, Math.PI / 2, -Math.PI / 2]) this.dans(0, 0, 3, a, () => { for (const x of [-.95, .95]) this.vitre(x, 11.6, 2.83, 1, 2.8, true); this.boite(0, 8, 2.85, 1.9, 1.9, .14, C.encre); }); this.boite(0, 0, 5.85, 1.9, 3.4, .1, C.bois);
  }
  voilier(x, z, a, voile) { this.dans(x, 0, z, a, () => { this.tronc(0, .1, 0, 5.4, 1.1, 7, 2.1, .85, C.blanc); this.boite(-.3, .95, 0, 2.6, .5, 1.2, C.bois); this.boite(.5, .9, 0, .1, 8.4, .1, C.perle); if (voile) for (const e of [.04, -.04]) for (const [a, b, h] of [[.42, -3, 9], [.6, 3.3, 8]]) { const A = [a, 1.6, e], B = [b, 1.7, e + .2], D = [a, h, e]; (b < a) === (e < 0) ? this.quad(A, B, D, D, C.blanc) : this.quad(B, A, D, D, C.blanc); } else this.boite(-1.3, 1.9, 0, 3.2, .26, .26, voile === 0 ? C.brique : C.ardoise); }); }
  // Bateau à vapeur : coque blanche, roue à aubes, cheminée claire
  vapeur(x, z, a) {
    this.dans(x, 0, z, a, () => {
      this.tronc(0, 0, 0, 34, 4.6, 40, 6, 2.2, C.blanc); this.boite(0, 1.75, 0, 39, .22, 6.12, C.encre); this.boite(0, 2.2, 0, 27, 2.3, 4.6, C.blanc); this.boite(0, 4.5, 0, 33, .2, 6.2, C.blanc); this.boite(-1, 4.7, 0, 13, 2.2, 3.6, C.blanc); this.boite(-1, 6.9, 0, 16, .18, 5, C.blanc);
      for (const s of [1, -1]) this.dans(0, 0, s * 2.31, s > 0 ? 0 : Math.PI, () => { for (let i = -7; i <= 7; i++) this.vitre(i * 1.75, 2.75, .02, 1.1, 1.2); });
      this.dans(-1, 4.7, 1.81, 0, () => { for (let i = -3; i <= 3; i++) this.vitre(i * 1.75, .6, .02, 1.2, 1.1); });
      this.boite(1, .2, 3.1, 7.4, 4, .8, C.blanc); this.boite(1, 1, 3.52, 5, 2.4, .06, C.encre); for (let i = -14; i <= 14; i++) this.boite(i * 1.15, 4.7, 3, .06, .9, .06, C.perle); this.boite(0, 5.6, 3, 32.4, .07, .07, C.bois);
      this.tronc(2.5, 6.9, 0, 1.7, 1.7, 1.5, 1.5, 4.6, C.jaune); this.boite(2.5, 11.3, 0, 1.8, .8, 1.8, C.encre); for (const m of [-12, 13]) this.boite(m, 4.7, 0, .16, 9, .16, C.bois);
    });
  }
}

/* ---------- La rive : terrasses, vignes, ville ---------- */
const doux = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const bord = (k, x) => k < 1 ? -9 : -(33 + k * 7.4) + 3.2 * Math.sin(x * .045 + k * .5) + 1.6 * Math.sin(x * .11 + k) - 10 * doux(30, 95, x) * (k < 3 ? 1 : .4);
const palier = (k, x) => 1.8 + k * (.75 + 2.35 * doux(-22, 46, x) + .5 * doux(50, 120, x));
export function rive() {
  const m = new Maquette(11), r = m.r, N = 11, X = 150, pas = 3;
  // Quai et mur de rive
  m.boite(0, -1, -6, 2 * X, 2.6, 12, C.pierre); m.boite(0, 1.6, -5.6, 2 * X, .2, 11, C.quai); m.boite(0, 1.8, -.4, 2 * X, .5, .6, C.pierre);
  for (let k = 1; k <= N; k++) for (let x = -X; x < X; x += pas) {
    const a = x, b = x + pas, z = (q, K) => K > N ? bord(N, q) - 60 : K < 1 ? -11 : bord(K, q), v = doux(6, 26, x), sol = v > .5 ? C.terre : C.pre;
    m.quad([a, palier(k - 1, a), bord(k, a)], [b, palier(k - 1, b), bord(k, b)], [b, palier(k, b), bord(k, b)], [a, palier(k, a), bord(k, a)], C.pierre);
    m.quad([a, palier(k, a), z(a, k)], [b, palier(k, b), z(b, k)], [b, palier(k, b), z(b, k + 1)], [a, palier(k, a), z(a, k + 1)], sol);
    if (k === 1) m.quad([a, 1.8, -11], [b, 1.8, -11], [b, 1.8, bord(1, b)], [a, 1.8, bord(1, a)], C.quai);
  }
  // Rangs de vigne sur les terrasses de droite
  for (let k = 2; k <= N; k++) for (let x = 14 + 5 * Math.sin(k * 1.7); x < 140; x += 2.7) for (let q = 0; q < 4; q++) {
    if (Math.abs(x - 62 - 4 * Math.sin(k)) < 2.4 || r() < .03) continue;
    const z0 = bord(k, x) - 1.1 - q * 1.55, a = Math.atan2(bord(k, x + 1) - bord(k, x - 1), 2);
    m.dans(x, palier(k, x), z0, -a, () => m.tronc(0, .25, 0, 2.5, .62, 2.35, .4, 1.05 + r() * .22, (k + q) % 3 ? C.vigne : C.vigne2));
  }
  const pose = (x, k, dz, a, f) => m.dans(x, k ? palier(k, x) : 1.8, (k ? bord(k, x) : -11) - dz, a, f);
  // Premier rang, face au lac
  pose(-84, 0, 9, .06, () => m.moderne({ l: 20, etages: 3, travees: 4 }));
  pose(-59, 0, 9, 0, () => m.belleEpoque({ l: 21, etages: 3, mur: C.sable, volets: C.ardoise }));
  pose(-41, 0, 8, 0, () => m.maison({ l: 10, etages: 3, mur: C.blanc, volets: C.brique, pignon: true }));
  pose(-25.5, 0, 9, 0, () => m.moderne({ l: 15, etages: 3, travees: 3, accent: C.brique }));
  pose(-10.5, 0, 7, 0, () => m.maison({ l: 9, etages: 3, mur: C.rose, volets: C.ardoise }));
  pose(9.5, 0, 10, 0, () => m.belleEpoque({ l: 25, etages: 4, n: 8, dome: true, volets: C.arbre2 }));
  pose(34.5, 0, 11, 0, () => m.moderne({ l: 18, etages: 5 }));
  pose(52, 0, 9, 0, () => m.maison({ l: 11, etages: 2, mur: C.sable, volets: C.brique, n: 4 }));
  pose(73, 0, 10, -.05, () => m.villa({}));
  pose(97, 0, 9, 0, () => m.maison({ l: 12, etages: 2, mur: C.blanc, volets: C.ardoise, n: 4 }));
  // Second rang et coteau
  for (const [x, k, a, o] of [[-92, 2, .2, { etages: 2 }], [-72, 2, -.1, { etages: 2, mur: C.rose, volets: C.ardoise }], [-50, 2, .1, { etages: 3, mur: C.blanc }], [-31, 1, 0, { etages: 3, mur: C.sable, pignon: true }], [-9, 1, .05, { etages: 3, mur: C.blanc, volets: C.ardoise, l: 12, n: 4 }], [-62, 4, .25, { mur: C.blanc }], [-83, 4, -.15, { mur: C.sable, pignon: true }], [-38, 4, .05, { mur: C.blanc, volets: C.ardoise }], [-16, 4, -.1, { mur: C.sable }], [3, 3, .1, { mur: C.rose, volets: C.ardoise, l: 9 }], [-50, 6, 0, { mur: C.rose }], [-72, 7, .2, { mur: C.blanc }], [-28, 7, .1, { mur: C.sable, pignon: true }], [-5, 6, -.1, { mur: C.blanc }], [-98, 6, .1, {}], [-42, 9, 0, { mur: C.blanc }], [-14, 9, .2, { mur: C.sable }], [-62, 10, .1, { mur: C.rose }], [78, 2, 0, { mur: C.sable, n: 4, l: 12 }]]) pose(x, k, 5.2, a, () => m.maison({ l: 10, p: 7.6, ...o }));
  pose(57, 2, 7.5, 0, () => m.eglise());
  pose(28, 8, 6.4, .08, () => m.maison({ l: 13, p: 9, n: 4, mur: C.blanc, volets: C.brique })); pose(50, 9, 6.4, -.1, () => m.villa({ long: 15 })); pose(88, 8, 6.4, 0, () => m.maison({ l: 12, p: 8, n: 4, mur: C.sable, volets: C.ardoise }));
  pose(5, 10, 6.4, .1, () => m.villa({ long: 14, accent: C.brique }));
  // Arbres du quai, jardins et peupliers
  for (let x = -100; x < 104; x += 6.6) if (Math.abs(x - 2) > 5) m.arbre(x + r(), 1.8, -7.4, 5.4 + r() * 1.6, r() < .16 ? C.or : r() < .5 ? C.arbre : C.arbre2);
  for (let i = 0; i < 95; i++) { const x = -112 + r() * 128, k = 2 + Math.floor(r() * 9); pose(x, k, 1.6 + r() * 4, 0, () => r() < .2 ? m.peuplier(0, 0, 0, 9 + r() * 5) : m.arbre(0, 0, 0, 4 + r() * 4, r() < .14 ? C.or : r() < .5 ? C.arbre : C.arbre2)); }
  for (const x of [21.5, 45.5, 60, 85, 88]) { m.peuplier(x, 1.8, -25, 12 + r() * 4); }
  // Bancs, réverbères, débarcadère, bateaux
  for (let x = -90; x < 95; x += 13.2) { m.boite(x + 3, 1.8, -2.6, .1, 4.2, .1, C.encre); m.boite(x + 3, 6, -2.6, .45, .5, .45, C.jaune); m.boite(x, 2.2, -3, 2, .12, .6, C.bois); }
  m.boite(-19, .9, 6, 3, .35, 13, C.bois); for (const z of [2, 7, 12]) for (const s of [-1.3, 1.3]) m.boite(-19 + s, -1, z, .3, 2.4, .3, C.encre); m.boite(-19, 1.25, 1.6, 6, .3, 3, C.bois); m.boite(-19, 1.5, 1.4, 4.6, 2.8, 2.6, C.blanc); m.tronc(-19, 4.3, 1.4, 6, 4, 3, 0, 1.3, C.tuile);
  m.vapeur(-43, 11, .03); m.voilier(4, 9, .25); m.voilier(13, 6, -.2, 0); m.voilier(20, 11, .1); m.voilier(39, 15, .35, 1); m.voilier(-2, 30, -.5, 1); m.voilier(66, 8, .1, 0); m.voilier(74, 20, -.3, 1);
  // Collines et montagnes : facettes, de plus en plus voilées par la distance
  for (const [z, amp, base, g, c] of [[-215, 26, 12, 3, C.arbre2], [-520, 95, 30, 5, C.arbre], [-1050, 165, 55, 9, C.arbre]]) {
    const n = 46, W = -z * 1.15 + 160, q = hasard(g), H = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return base + amp * (.25 + .75 * doux(.3, .92, u)) * (.35 + .3 * Math.sin(u * 9 + g) + .16 * Math.sin(u * 23 + g * 2) + q() * .32); });
    const p = (i, j) => [-W + 2 * W * i / n + (j % 2 ? W / n : 0), j === 0 ? -5 : j === 3 ? H[i] : H[i] * (j === 1 ? .34 : .7) * (.85 + .3 * ((i * 7 + j * 3) % 5) / 5), z + (3 - j) * amp * .5 + ((i * 5 + j) % 3) * amp * .12];
    for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) { m.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i + 1, j + 1), c); m.quad(p(i, j), p(i + 1, j + 1), p(i, j + 1), p(i, j + 1), c); }
  }
  return m;
}

/* Portrait d'un seul bâtiment, posé sur un sol clair */
export function portrait(plan) {
  const m = new Maquette(plan.graine || 3); m.quad([-900, 0, 300], [900, 0, 300], [900, 0, -1500], [-900, 0, -1500], C.perle);
  m.dans(0, 0, 0, TOUR, () => { m.boite(0, 0, 1, plan.l + 9, .25, 22, C.quai); m.dans(0, .25, 0, 0, () => plan.batir(m, C)); for (const [x, z, h] of plan.arbres) h > 9 ? m.peuplier(x, .25, z, h) : m.arbre(x, .25, z, h, h < 5 ? C.or : C.arbre2); });
  return m;
}

/* Coteau en coupe, de la vigne au lac : six terrasses de l mètres, chacune plus basse de `pas`. Le plan z = 0 est la tranche.
   Tout est posé FOND mètres au-dessus de zéro pour que l'ombre ambiante couvre aussi la roche. */
export const QUAI = 5.8, FOND = 20; // le quai s'arrête dans la sixième terrasse, le lac commence là
export function coteau(l, pas, gauche, droite) {
  const m = new Maquette(5), r = m.r, P = 12, rive = QUAI * l, fin = droite + 30, sol = (i) => (5 - i) * pas + 1.4, pose = (x, i, z, f) => m.dans(x, sol(i), z, 0, f);
  m.dans(0, FOND, 0, 0, () => {
    for (let i = 0; i < 6; i++) {
      const a = i ? i * l : gauche, b = i < 5 ? (i + 1) * l : rive, y = sol(i), x = (a + b) / 2;
      m.boite(x, -FOND, -P / 2, b - a, y + FOND - .5, P, C.encre); m.boite(x, y - .5, -P / 2, b - a, .5, P, i < 5 ? C.terre : C.quai);
      // Mur de pierre sèche par assises, chaperon, puis escalier vers la terrasse du dessous
      for (let k = 0, n = 6; k < n; k++) m.boite(b - .28 + r() * .09, y - pas - .1 + k * (pas + .3) / n, -P / 2, .62, (pas + .3) / n - .04, P + .04, [C.pierre, C.quai, C.sable][Math.floor(r() * 3)]); m.boite(b - .26, y + .2, -P / 2, .84, .16, P + .1, C.quai);
      if (i < 5) for (let k = 0, n = 7; k < n; k++) m.boite(b + .3 + k * .42, y - pas, -1.7, .42, pas * (1 - (k + 1) / (n + 1)), 1.5, C.quai);
      if (i < 5) for (let q = 0; q < 5; q++) for (let v = a + 1.6 + (i ? 2 : 0); v < b - 1.6; v += 2.7) if (!(i === 2 && v > b - 6 && q > 1) && !(i === 4 && q) && !(v > -35 && v < -17 && q) && r() > .03) m.tronc(v + (q % 2) * .5, y, -3.6 - q * 1.7, 2.5, .62, 2.3, .4, 1.05 + r() * .25, (i + q) % 3 ? C.vigne : C.vigne2);
    }
    // Bancs de roche dans la tranche, parallèles à la pente
    const pente = (x) => sol(0) - Math.max(0, x / l) * pas; for (const [h, e, c] of [[7.2, .9, C.roche], [10, 2.1, C.roche2], [13.6, .5, C.roche], [15.4, 1.5, C.roche2]]) for (let x = gauche; x < rive; x += l) { const b = Math.min(x + l, rive), o = (u) => pente(u) - h + .5 * Math.sin(u * .13 + h); m.quad([x, o(x) - e, .03], [b, o(b) - e, .03], [b, o(b), .03], [x, o(x), .03], c); }
    // Un cabanon de vigne, des cyprès, la maison à vendre au-dessus du quai
    pose(3 * l - 3.4, 2, -8.6, () => m.maison({ l: 3.6, p: 3.2, etages: 1, n: 1, h: 2.4, volets: C.ardoise, mur: C.blanc }));
    pose(4.5 * l + .6, 4, -7.6, () => m.maison({ l: 9.4, p: 7, etages: 2, n: 3, mur: C.sable, volets: C.brique })); pose(-26, 0, -7, () => m.maison({ l: 11, p: 7, n: 4, mur: C.blanc, volets: C.ardoise }));
    for (const [x, i, z, h] of [[-10, 0, -9.5, 9], [3.35 * l, 3, -10.4, 10], [3.52 * l, 3, -10.8, 8]]) m.peuplier(x, sol(i), z, h);
    for (const [x, i, z, h, c] of [[-15, 0, -8, 6.5, C.or], [-39, 0, -7, 7.5, C.arbre2], [4.93 * l, 4, -4.4, 4.6, C.or], [5.3 * l, 5, -8.6, 6.2, C.arbre2], [5.18 * l, 5, -4.6, 4.8, C.or]]) m.arbre(x, sol(i), z, h, c);
    // Le lac et sa tranche, un ponton, un voilier, le vapeur quand la page est assez large
    m.boite((rive + fin) / 2, -FOND, -15, fin - rive, FOND, 30, C.lac); m.quad([rive, .03, 0], [fin, .03, 0], [fin, .03, -30], [rive, .03, -30], C.lac2); m.quad([rive, -.35, .03], [fin, -.35, .03], [fin, .03, .03], [rive, .03, .03], C.lac2);
    m.boite(rive + 2.6, .35, -3.4, 5, .22, 1.7, C.bois); for (const u of [1, 4.4]) m.boite(rive + u, -.4, -2.7, .22, 1.3, .22, C.encre);
    m.voilier(rive + 7.6, -10, .3, 1); if (droite > rive + 30) { m.vapeur(rive + 37, -17, .06); m.voilier(rive + 14, -24, -.4, 1); }
  }); return m;
}

/* ---------- Soleil à Lausanne (46,5° N, 6,6° E) : déclinaison et heure légale du midi solaire ---------- */
export const SAISONS = { juin: { nom: "21 juin", dec: 23.44, midi: 13.59 }, septembre: { nom: "21 septembre", dec: .6, midi: 13.43 }, decembre: { nom: "21 décembre", dec: -23.44, midi: 12.53 } };
export function soleil(heure, facade = 205, saison = SAISONS.septembre) {
  const lat = 46.5 * RAD, dec = saison.dec * RAD, H = (heure - saison.midi) * 15 * RAD;
  const el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H));
  const est = -Math.cos(dec) * Math.sin(H), nord = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(H);
  const azimut = (Math.atan2(est, nord) / RAD + 360) % 360, ecart = (azimut - facade) * RAD;
  return { dir: [-Math.sin(ecart) * Math.cos(el), Math.sin(el), Math.cos(ecart) * Math.cos(el)], hauteur: el / RAD, azimut };
}
// Lumière selon la hauteur du soleil : zénith, horizon, soleil direct, clarté du ciel
const LUMIERE = [[-9, "#142450", "#4A66A6", "#000000", .85], [-3, "#25427F", "#D79A98", "#000000", 1], [-.6, "#8FA6CF", "#F2B896", "#7A2E12", .8], [4, "#9DB8E4", "#FFCFA6", "#FF9350", .84], [12, "#A6C3EE", "#FFE6CD", "#FFBE7C", .9], [24, "#AECBF1", "#F1F5FA", "#FFE2BC", .95], [50, "#A9C7EE", "#EAF0F7", "#FFF1DC", 1]];
function lumiere(h) {
  let i = 0; while (i < LUMIERE.length - 2 && h > LUMIERE[i + 1][0]) i++;
  const a = LUMIERE[i], b = LUMIERE[i + 1], t = Math.min(1, Math.max(0, (h - a[0]) / (b[0] - a[0]))), mix = (u, v) => teinte(u).map((x, k) => x + (teinte(v)[k] - x) * t);
  return { zenith: mix(a[1], b[1]), horizon: mix(a[2], b[2]), direct: mix(a[3], b[3]), clarte: a[4] + (b[4] - a[4]) * t };
}

/* ---------- Rendu ---------- */
const CIEL = `
uniform vec3 uZenith,uHorizon,uS;uniform float uClarte;
vec3 ciel(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHorizon,uZenith,1.-exp(-h*9.));float s=max(dot(d,uS),0.);return c+uHorizon*pow(s,24.)*.25*step(-.05,uS.y);}
vec3 encode(vec3 c){c=c*1.04;c=c/(1.+c*.14);return pow(c,vec3(1./2.2));}`;
const VS = `#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 c;uniform mat4 uVP,uO;uniform float uMiroir;out vec3 P,N;out vec4 K;out vec4 O;
void main(){P=p;N=n;K=c;O=uO*vec4(p+n*.09,1.);gl_Position=uVP*vec4(p.x,p.y*uMiroir,p.z,1.);}`;
const FS = `#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 P,N;in vec4 K;in vec4 O;out vec4 F;
uniform vec3 uCam,uSoleil;uniform sampler2DShadow uOmbre;uniform sampler2D uHaut;uniform vec4 uZone;uniform vec2 uH;uniform float uAllume,uBrume,uVoile,uPas,uMiroir;${CIEL}
float bruit(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float ombre(){vec3 q=O.xyz*.5+.5;if(any(greaterThan(abs(O.xyz),vec3(.998))))return 1.;float a=bruit(gl_FragCoord.xy)*6.283,s=0.;for(int i=0;i<12;i++){float r=sqrt((float(i)+.5)/12.)*uPas*2.4,t=a+float(i)*2.4;s+=texture(uOmbre,vec3(q.xy+vec2(cos(t),sin(t))*r,q.z-.00045));}return s/12.;}
float haut(vec2 p){vec2 u=(p-uZone.xy)/uZone.zw*.5+.5;if(any(greaterThan(abs(u-.5),vec2(.499))))return -99.;return mix(uH.y,uH.x,texture(uHaut,u).r);}
float voute(vec3 n){vec3 p=P+n*.35;float a=bruit(gl_FragCoord.yx)*1.047,s=0.;for(int j=0;j<3;j++){float r=j==0?.7:j==1?2.2:6.;for(int i=0;i<6;i++){float t=a+float(i)*1.0472+float(j)*.5;float h=haut(p.xz+vec2(cos(t),sin(t))*r)-p.y-.05;s+=h>0.?h/sqrt(h*h+r*r):0.;}}return clamp(1.-s/18.*1.35,0.,1.);}
void main(){if(uMiroir<0.&&P.y<0.)discard;vec3 n=normalize(N),v=normalize(P-uCam);if(dot(n,v)>0.&&K.a<.5&&uMiroir>0.)n=-n;
float d=distance(P,uCam),nl=max(dot(n,uS),0.),o=nl>0.?ombre():0.,a=voute(n);
vec3 amb=mix(uHorizon*.62,uZenith*1.12,n.y*.5+.5)*uClarte;vec3 rebond=uSoleil*max(uS.y,0.)*.16*(1.-abs(n.y))*vec3(1.,.95,.86);
vec3 c=K.rgb*(uSoleil*nl*o*1.72+(amb+rebond)*mix(.3,1.,a));
if(K.a>.5){vec3 R=reflect(v,n);float f=.1+.75*pow(1.-max(dot(-v,n),0.),4.);c=K.rgb*.5*uClarte+ciel(vec3(R.x,abs(R.y),R.z))*f+uSoleil*pow(max(dot(R,uS),0.),60.)*2.*o;float l=smoothstep(fract(K.a),fract(K.a)+.04,uAllume);c=mix(c,vec3(1.,.62,.2)*(1.05+.4*fract(K.a*7.)),l);}
c=mix(c,mix(uHorizon,uZenith,.35),1.-exp(-max(d-uBrume,0.)*uVoile));F=vec4(encode(c),1.);}`;
const VQ = `#version 300 es
out vec2 q;void main(){q=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(q*2.-1.,0.,1.);}`;
// Composition : image fixe de la rive, ciel et eau animée
const FQ = `#version 300 es
precision highp float;in vec2 q;out vec4 F;uniform sampler2D uImage,uReflet;uniform vec3 uCam,uSoleil;uniform vec4 uObj;uniform vec2 uCap;uniform float uT,uEau;${CIEL}
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453);}
float b(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float onde(vec2 p){float t=uT;return b(p*vec2(.16,.42)+vec2(t*.11,t*.05))*1.3+b(p*vec2(.5,1.25)-vec2(t*.16,t*.12))*.5+b(p*vec2(1.5,3.2)+vec2(t*.3,-t*.2))*.12;}
void main(){vec4 s=texture(uImage,q);if(s.a>.995){F=vec4(s.rgb,1.);return;}
vec2 n=q*2.-1.;vec3 r=vec3((n.x+uObj.x)*uObj.z,(n.y+uObj.y)*uObj.w,-1.);r=normalize(vec3(r.x*uCap.x+r.z*uCap.y,r.y,-r.x*uCap.y+r.z*uCap.x));vec3 c;
if(r.y>=0.||uEau<.5)c=ciel(vec3(r.x,abs(r.y),r.z));else{float t=-uCam.y/r.y;vec2 p=(uCam+r*t).xz;float e=.12,k=1./(1.+t*.006);vec2 g=vec2(onde(p+vec2(e,0.))-onde(p),onde(p+vec2(0.,e))-onde(p))/e*k;
vec3 N=normalize(vec3(-g.x*.1,1.,-g.y*.12));vec3 R=reflect(r,N);R.y=abs(R.y);float f=.05+.95*pow(1.-max(dot(-r,N),0.),4.2);
vec4 m=texture(uReflet,q+vec2(g.x*.012,-abs(g.y)*.05-.002));vec3 rf=mix(ciel(R),pow(m.rgb,vec3(2.2)),m.a);vec3 fond=mix(vec3(.012,.035,.115),vec3(.03,.085,.2),clamp(uClarte*1.1-.3,0.,1.))*(.35+uClarte)+uZenith*.05;
c=mix(fond,rf,clamp(f*1.02,0.,.9));c+=uSoleil*pow(max(dot(R,uS),0.),90.)*1.6;}
c=encode(c);F=vec4(c*(1.-s.a)+s.rgb,1.);}`;

export class Rendu {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true }); if (!gl) throw new Error("WebGL 2 indisponible");
    this.canvas = canvas; this.scene = this.programme(VS, FS); this.fond = this.programme(VQ, FQ); this.nu = this.programme(VS, "#version 300 es\nprecision mediump float;in vec3 P,N;in vec4 K,O;void main(){}");
    this.vide = gl.createVertexArray(); const max = gl.getParameter(gl.MAX_TEXTURE_SIZE); this.tailleOmbre = Math.min(max, innerWidth > 900 ? 4096 : 2048);
    this.ombre = this.carte(this.tailleOmbre, true); this.haut = this.carte(1024, false); gl.enable(gl.DEPTH_TEST);
  }
  programme(v, f) {
    const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("Programme graphique refusé : " + gl.getAttachedShaders(p).map((s) => gl.getShaderInfoLog(s)).join(" "));
    const u = {}; for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u };
  }
  carte(t, compare) {
    const gl = this.gl, x = gl.createTexture(), f = gl.createFramebuffer(), F = compare ? gl.LINEAR : gl.NEAREST; gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, t, t);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, F], [gl.TEXTURE_MAG_FILTER, F], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    if (compare) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, x, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return { x, f, t };
  }
  image(l, h, lisse) {
    const gl = this.gl, x = gl.createTexture(), f = gl.createFramebuffer(), r = [], pose = (a, fmt, n) => { const b = gl.createRenderbuffer(); r.push(b); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, l, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, a, gl.RENDERBUFFER, b); };
    gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, l, h); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); let ms = null;
    if (lisse) { ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); pose(gl.COLOR_ATTACHMENT0, gl.RGBA8, 4); }
    pose(gl.DEPTH_ATTACHMENT, gl.DEPTH_COMPONENT24, lisse ? 4 : 0);
    return { x, f, ms, l, h, jeter() { gl.deleteTexture(x); gl.deleteFramebuffer(f); if (ms) gl.deleteFramebuffer(ms); r.forEach((b) => gl.deleteRenderbuffer(b)); } };
  }
  charger(m) { // envoie la maquette au processeur graphique
    const gl = this.gl; if (this.objet) { gl.deleteVertexArray(this.objet.a); gl.deleteBuffer(this.objet.b); }
    const a = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.v), gl.STATIC_DRAW);
    [[3, 0], [3, 12], [4, 24]].forEach(([n, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, o); }); this.objet = { a, b, n: m.v.length / 10 };
  }
  // Fixe la lumière et le cadrage, puis peint tout ce qui ne bouge pas
  peindre({ heure, facade, cam, cap = 0, angle, horizon, centre = 0, eau = true, zone = [0, -70, 125, 95], sommet = 75, brume = 150, voile = .00135, allume, saison }) {
    const gl = this.gl, L = this.canvas.width, H = this.canvas.height; if (!this.im || this.im.l !== L || this.im.h !== H) { this.im?.jeter(); this.rf?.jeter(); this.im = this.image(L, H, true); this.rf = this.image(Math.max(1, L >> 1), Math.max(1, H >> 1)); }
    const s = soleil(heure, facade, saison), lu = lumiere(s.hauteur), f = 1 / Math.tan(angle * RAD / 2), a = L / H, mx = centre, my = 1 - 2 * horizon, pr = 1, lo = 3000, c = Math.cos(cap), n = Math.sin(cap);
    const direct = lu.direct, P = [f / a, 0, 0, 0, 0, f, 0, 0, mx, my, -(lo + pr) / (lo - pr), -1, 0, 0, -2 * lo * pr / (lo - pr), 0];
    const V = [c, 0, n, 0, 0, 1, 0, 0, -n, 0, c, 0, -(c * cam[0] - n * cam[2]), -cam[1], -(n * cam[0] + c * cam[2]), 1], VP = produit(P, V);
    // Repère du soleil, ajusté à la zone construite
    const w = s.dir, k = Math.hypot(w[0], w[2]) || 1, u = [w[2] / k, 0, -w[0] / k], v = [w[1] * u[2], w[2] * u[0] - w[0] * u[2], -w[1] * u[0]], R = Math.hypot(zone[2], zone[3]) * .92, D = R * 2.2, o = [zone[0], sommet * .2, zone[1]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const O = [u[0] / R, v[0] / R, -w[0] / D, 0, u[1] / R, v[1] / R, -w[1] / D, 0, u[2] / R, v[2] / R, -w[2] / D, 0, -dot(o, u) / R, -dot(o, v) / R, dot(o, w) / D, 1];
    const T = [1 / zone[2], 0, 0, 0, 0, 0, -2 / (sommet + 2), 0, 0, 1 / zone[3], 0, 0, -zone[0] / zone[2], -zone[1] / zone[3], 1 - 4 / (sommet + 2), 1];
    const carte = (k, M) => { gl.bindFramebuffer(gl.FRAMEBUFFER, k.f); gl.viewport(0, 0, k.t, k.t); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(this.nu.u.uVP, false, M); gl.drawArrays(gl.TRIANGLES, 0, this.objet.n); };
    gl.bindVertexArray(this.objet.a); gl.useProgram(this.nu.p); gl.uniform1f(this.nu.u.uMiroir, 1); if (s.hauteur > -.5) carte(this.ombre, O); carte(this.haut, T);
    const commun = (g) => { gl.useProgram(g.p); const q = g.u; gl.uniform3fv(q.uZenith, lu.zenith); gl.uniform3fv(q.uHorizon, lu.horizon); gl.uniform3fv(q.uS, w); gl.uniform1f(q.uClarte, lu.clarte); gl.uniform3fv(q.uCam, cam); gl.uniform3fv(q.uSoleil, s.hauteur > -.5 ? direct : [0, 0, 0]); return q; };
    const q = commun(this.scene); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.ombre.x); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.haut.x); gl.uniform1i(q.uOmbre, 0); gl.uniform1i(q.uHaut, 1);
    gl.uniform4fv(q.uZone, zone); gl.uniform2f(q.uH, -2, sommet); gl.uniform1f(q.uAllume, allume ?? doux(17.4, 20.1, heure) * .74); gl.uniform1f(q.uBrume, brume); gl.uniform1f(q.uVoile, voile); gl.uniform1f(q.uPas, 1 / this.tailleOmbre); gl.uniformMatrix4fv(q.uVP, false, VP); gl.uniformMatrix4fv(q.uO, false, O);
    const passe = (fb, l, h, miroir) => { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, l, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniform1f(q.uMiroir, miroir); gl.drawArrays(gl.TRIANGLES, 0, this.objet.n); };
    if (eau) passe(this.rf.f, this.rf.l, this.rf.h, -1); passe(this.im.ms, L, H, 1);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.im.ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.im.f); gl.blitFramebuffer(0, 0, L, H, 0, 0, L, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const z = commun(this.fond); gl.uniform4f(z.uObj, mx, my, a / f, 1 / f); gl.uniform2f(z.uCap, c, n); gl.uniform1i(z.uImage, 0); gl.uniform1i(z.uReflet, 1); gl.uniform1f(z.uEau, +eau);
    return s;
  }
  composer(t) { // ciel, eau et rive : une seule surface, peu coûteuse
    const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.disable(gl.DEPTH_TEST); gl.useProgram(this.fond.p); gl.bindVertexArray(this.vide);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.im.x); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.rf.x); gl.uniform1f(this.fond.u.uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST);
  }
}
const produit = (a, b) => { const o = []; for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) o.push(a[l] * b[c * 4] + a[l + 4] * b[c * 4 + 1] + a[l + 8] * b[c * 4 + 2] + a[l + 12] * b[c * 4 + 3]); return o; };

/* ---------- Heures de soleil sur une façade et cadrage d'un portrait ---------- */
export function ensoleillement(facade, saison) { // intervalles où le soleil éclaire la façade, horizon dégagé
  const o = []; let a = 0; for (let t = 4; t <= 23; t += 1 / 60) { const s = soleil(t, facade, saison), oui = s.hauteur > 0 && s.dir[2] > .02; if (oui && !a) a = t; if (!oui && a) { if (t - a > .2) o.push([a, t]); a = 0; } } return o;
}
const TOUR = .42; // la maquette tourne de 24° pour montrer un angle : la lumière tourne avec elle
export function cadrer(bien, forme, heure, saison) {
  const nord = bien.azimut + TOUR / RAD;
  if (heure === undefined) { let mieux = -1e9; for (let t = 9; t <= 18; t += .25) { const s = soleil(t, nord, saison), n = -Math.abs(Math.abs(s.azimut - bien.azimut + 8) - 40) - Math.max(0, 24 - s.hauteur) * 1.5 - (s.azimut > bien.azimut ? 9 : 0); if (n > mieux) { mieux = n; heure = t; } } }
  const h = Math.max(bien.haut * 1.12, (bien.l + 9) / forme * .98), d = 62, s = soleil(heure, nord, saison); // hauteur visible au droit du bâtiment
  return { heure, vue: { facade: nord, saison, allume: s.azimut > 180 ? .74 * (1 - doux(-6, 20, s.hauteur)) : 0, cam: [0, 6.5, d], angle: 2 * Math.atan(h * 1.12 / 2 / d) / RAD, horizon: Math.min(.5, .1 + 7.4 / (h * 1.12)), eau: false, zone: [0, 0, 46, 46], sommet: 40, brume: 70, voile: .014 } };
}
// Projection oblique : à z = 0, un mètre vaut `ech` pixels et (x0, y0) tombe au centre ; la profondeur monte vers la droite
export function cadrerCoupe(large, haut, ech, x0, y0) {
  const d = 420, cam = [x0 + d * .34, y0 + FOND + d * .4, d], h = haut / ech / 2 / d, l = large / ech / 2 / d;
  return { heure: 15.25, facade: 270, cam, angle: 2 * Math.atan(h) / RAD, horizon: (1 + .4 / h) / 2, centre: -.34 / l, eau: false, zone: [x0, -14, large / ech / 2 + 14, 30], sommet: 62, brume: 1e4, allume: 0 };
}
