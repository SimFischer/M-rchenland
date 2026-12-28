// Die Spielfigur: Mädchen oder Junge, Kleider und Hüte aus der Truhe, dazu Laterne, Zauberstab oder ein Schwert an der Seite.
// Schwert und Holzschwert sind nur Schmuck. Sie werden getragen, niemals gezogen.
import * as THREE from 'three';
import { einstellungen } from '../kern/spielstand';
import { feder, HUETE, rose } from './figuren';
import { geflochten } from './flechte';
import { bauen, kapsel, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
import { ANDERSEITE, INDERHAND } from './gepaeck';
import { brauen, gesicht, rockForm } from './maerchenfiguren';
import { ding, ModellFigur, type Anbau, type Wahl } from './modellfigur';
import { rosenTeile, ROT } from './rosen';
import { rundTextur } from './tal';

type P2 = [number, number]; type P3 = [number, number, number];
const pi = Math.PI, GOLD = '#ffcf4a', GOLD2 = '#c98a1e', LEDER = '#4a2f1e', TIEF = .88;
export interface Kleidung { wer: string; hut: string; kleid: string; licht?: string; seite?: string }

/** Farben je Kleid: oben, oben unten, Rock, Rock unten, Ärmel, Saum, Gürtel. */
interface Schnitt { o: string; o2: string; r: string; r2: string; a: string; s: string; g: string }
const SCHNITT: Record<string, [Schnitt, Schnitt]> = {
  bauer: [{ o: '#a35a3a', o2: '#7c4029', r: '#2f8f96', r2: '#1e5f6b', a: '#f6ead0', s: '#e4b64c', g: '#e4b64c' }, { o: '#a5744a', o2: '#7c5233', r: '#a5744a', r2: '#7c5233', a: '#f6ead0', s: '#7c5233', g: LEDER }],
  wolle: [{ o: '#fbf6ea', o2: '#ddd2c0', r: '#6f8fb0', r2: '#4a6686', a: '#fbf6ea', s: '#f6ead0', g: '#a86b3c' }, { o: '#fbf6ea', o2: '#ddd2c0', r: '#ece2d0', r2: '#cfc3ad', a: '#fbf6ea', s: '#ddd2c0', g: '#a86b3c' }],
  kater: [{ o: '#c23f38', o2: '#8a2829', r: '#c23f38', r2: '#7d2326', a: '#c23f38', s: GOLD, g: LEDER }, { o: '#c23f38', o2: '#8a2829', r: '#c23f38', r2: '#7d2326', a: '#c23f38', s: GOLD, g: LEDER }],
  wald: [{ o: '#6cab76', o2: '#467a54', r: '#5f9a6a', r2: '#3a6847', a: '#f0e4c4', s: '#d9b95f', g: '#d9b95f' }, { o: '#6cab76', o2: '#467a54', r: '#5f9a6a', r2: '#3a6847', a: '#f0e4c4', s: '#d9b95f', g: '#8a5a34' }],
  musikant: [{ o: '#3f6fa8', o2: '#2a4d7c', r: '#3f6fa8', r2: '#2a4d7c', a: '#f0c65a', s: '#7d2a48', g: '#7d2a48' }, { o: '#3f6fa8', o2: '#2a4d7c', r: '#3f6fa8', r2: '#2a4d7c', a: '#f0c65a', s: '#7d2a48', g: '#7d2a48' }],
  schneider: [{ o: '#48a09b', o2: '#2a6a68', r: '#8c6a9c', r2: '#5f4470', a: '#fffaf0', s: '#f2c84a', g: '#f0d58a' }, { o: '#48a09b', o2: '#2a6a68', r: '#48a09b', r2: '#2a6a68', a: '#fffaf0', s: '#f2c84a', g: '#f0d58a' }],
  rosen: [{ o: '#f593ab', o2: '#d05a7c', r: '#f593ab', r2: '#c4486c', a: '#fff0ea', s: '#6fa04a', g: '#6fa04a' }, { o: '#f593ab', o2: '#d05a7c', r: '#e27a95', r2: '#b54464', a: '#fff0ea', s: '#6fa04a', g: '#6fa04a' }],
  koenig: [{ o: '#d0608a', o2: '#93365a', r: '#c4567a', r2: '#7f2b4c', a: '#d0608a', s: GOLD, g: GOLD }, { o: '#4468b4', o2: '#2b4584', r: '#3b5fa3', r2: '#22376a', a: '#4468b4', s: GOLD, g: GOLD }],
};
const UMHANG: Record<string, [string, string, string, string]> = { umhang: ['#fbfcff', '#b9c7da', '#dfe8f2', '#dfe8f2'], rot: ['#dc3a38', '#94202a', '#ee6a5c', '#b52a30'], sohn: ['#547cb8', '#2c4678', GOLD, GOLD], koenig: ['#b8403a', '#7d2326', '#fbf6ea', GOLD] };

/** Umriss des Oberkörpers, daraus auch die Lage von Knöpfen und Gürteln. */
export const PROFIL: [P2[], P2[]] = [[[.27, .62], [.255, .7], [.29, .86], [.335, 1.0], [.32, 1.12], [.22, 1.22], [.001, 1.25]], [[.375, .5], [.37, .6], [.365, .8], [.36, .98], [.325, 1.12], [.22, 1.22], [.001, 1.25]]];
export const radius = (j: number, y: number) => { const p = PROFIL[j]; for (let i = 1; i < p.length; i++) if (y <= p[i][1]) { const a = p[i - 1], b = p[i]; return a[0] + (b[0] - a[0]) * Math.max(0, y - a[1]) / (b[1] - a[1]); } return 0; };
/** Offenes Tuch über dem Rücken, unten weiter, mit Falten. Innen und außen sichtbar. */
export function tuch(oben: number, unten: number, eng: number, weit: number, falten = 7): THREE.BufferGeometry[] {
  const g = new THREE.CylinderGeometry(1, 1, 1, 40, 8, true, pi * .5, pi), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = .5 - p.getY(i), w = Math.atan2(p.getX(i), p.getZ(i)) , v = w < 0 ? w + pi * 2 : w, r = (eng + (weit - eng) * Math.pow(t, .8)) * (1 + Math.cos((v - pi) * falten * 2) * .05 * t); p.setXYZ(i, Math.sin(v) * r * (1 + .08 * (1 - t)), oben + (unten - oben) * t, Math.cos(v) * r * .82 - .06); }
  g.computeVertexNormals(); const innen = g.clone(); innen.scale(.975, 1, .975); const x = innen.index!; for (let i = 0; i < x.count; i += 3) { const a = x.getX(i); x.setX(i, x.getX(i + 1)); x.setX(i + 1, a); } innen.computeVertexNormals(); return [g, innen];
}
const umhangBauen = (art: string, weit: number): Anbau[] => {
  const [f, f2, kragen, saum] = UMHANG[art], [aussen, innen] = tuch(1.2, .2, .3, weit), [s] = tuch(.27, .19, weit - .005, weit + .01), breite = weit - .3, schmuck: Teil[] = [];
  if (art === 'umhang') for (let z = 0; z < 5; z++) for (let i = 0; i < 8; i++) { const w = pi * (.6 + (i + (z % 2) * .5) / 8 * .86), y = .98 - z * .165, t = (1.2 - y), r = .3 + breite * Math.pow(t, .8) + .012; schmuck.push({ g: kugel(.085, 7, 5), f: z % 2 ? '#ffffff' : '#dbe5f0', f2: '#c3d0e0', p: [Math.sin(w) * r, y, Math.cos(w) * r * .82 - .06], s: [1, 1.35, .3], r: [0, w, 0] }); }
  if (art === 'sohn') for (let i = 0; i < 15; i++) { const w = pi * (.62 + (i % 5) / 4 * .76), y = .95 - Math.floor(i / 5) * .24, r = .3 + breite * Math.pow(1.2 - y, .8) + .02; schmuck.push({ g: new THREE.OctahedronGeometry(.055, 0), f: '#ffe07a', p: [Math.sin(w) * r, y, Math.cos(w) * r * .82 - .06], s: [1, 1.3, .4], r: [0, w, 0] }); }
  if (art === 'koenig') for (let i = 0; i < 9; i++) { const w = i * .698; schmuck.push({ g: kugel(.02, 6, 4), f: '#2a2028', p: [Math.sin(w) * .27, 1.27, Math.cos(w) * .25], s: [1, 1.4, 1] }); }
  return [{ an: 'chest', rock: true, teile: [{ g: aussen, f, f2 }, { g: innen, f: f2, f2 }] }, { an: 'chest', rock: true, ohneKontur: true, teile: [...(art === 'sohn' || art === 'koenig' ? [{ g: s, f: saum }] : []), ...schmuck] }, { an: 'chest', teile: [{ g: ring(.23, art === 'koenig' ? .085 : .055, pi * 2, 24), f: kragen, p: [0, 1.22, 0], r: [pi / 2 - .1, 0, 0] }, { g: kugel(.055, 12, 9), f: GOLD, f2: GOLD2, p: [0, 1.17, .27] }] }];
};

/** Ritterrüstungen: Metall, Leder und Farbe der Schleife am Kragen. */ const RUESTUNG: Record<string, [string, string, string]> = { ritter: ['#b9c3d0', '#7a4a2c', '#c8443c'], goldritter: ['#f2bd45', '#8c2f34', '#3b5fa3'] };
const HAARE = [['#8f4c28', '#6b3719'], ['#7d4a2b', '#5d3820']];
/** Zwei echte geflochtene Zöpfe. */
export function zopfPaar(h: string, h2: string, band: string, lang = 1): Teil[] { return [-1, 1].flatMap((x): Teil[] => { const y = 1.36 - .72 * lang; return [{ g: geflochten([[.44, 1.5, .02], [.52, 1.32, .08], [.545, 1.36 - .36 * lang, .14], [.56, y, .19]].map(([a, b, c]) => new THREE.Vector3(x * a, b, c)), { windungen: 3.2 * lang, dick: .125, oben: [x, 0, .3] }), f: h, f2: h2 }, { g: ring(.06, .028, pi * 2, 14), f: band, p: [x * .56, y - .01, .19], r: [pi / 2, 0, 0] }, { g: kegel(.075, .19, 10), f: h, f2: h2, p: [x * .562, y - .1, .195], r: [pi, 0, 0] }]; }); }
/** Diese Hüte sitzen anders als die übrigen: Größe, höher, weiter nach vorn. */
const HUTLAGE: Record<string, [number, number, number]> = { krone: [1.72, -.2, 0], perlenkrone: [1.72, -.07, 0], federkrone: [1.7, -.09, 0], strohhut: [1.72, -.1, 0] };
/** Reifen und Kränze liegen auf dem Haar auf: r = Radius am Kopf, n = Neigung nach hinten; danach Radius, Höhe, Tiefe und Neigung des Reifens selbst. */
const REIFEN: Record<string, [number, number, number, number, number, number]> = { diadem: [.475, .5, .325, .2, -.02, .3], rosenkranz: [.5, .42, .32, .19, -.03, .2], bluetenzopf: [.51, .42, .325, .19, -.03, .2] };
function reifLage([r, n, r0, y0, z0, n0]: number[]) { const s = r / r0, w = n - n0, d = Math.sqrt(.53 * .53 - r * r), y = y0 * s, z = z0 * s; return { s, r: [-w, 0, 0] as P3, p: [0, 1.7 + d * Math.cos(n) - (y * Math.cos(w) + z * Math.sin(w)), -.05 - d * Math.sin(n) - (z * Math.cos(w) - y * Math.sin(w))] as P3 }; }
/** Kleidung zusammensetzen. */
function anbauten(a: Kleidung, j: number): Anbau[] {
  if (RUESTUNG[a.kleid]) return kopfteile(a, j); const art = SCHNITT[a.kleid] ? a.kleid : 'bauer', c = SCHNITT[art][j], M = !j, taille = j ? .58 : .69, rT = radius(j, taille), vorn = (y: number) => radius(j, y) * TIEF, l: Anbau[] = [], oben: Teil[] = [], fein: Teil[] = [], mitte: Teil[] = [];
  const profil = PROFIL[j].map(p => new THREE.Vector2(...p));
  if (art === 'musikant') for (let i = 0; i < 12; i++) { const f = i % 2 ? ['#4a80bf', '#2a4d7c'] : ['#f7d06a', '#cf9a35']; oben.push({ g: new THREE.LatheGeometry(profil, 3, i * pi / 6, pi / 6), f: f[0], f2: f[1], s: [1, 1, TIEF] }); } else oben.push({ g: new THREE.LatheGeometry(profil, 24), f: c.o, f2: c.o2, s: [1, 1, TIEF] });
  oben.push(...[-1, 1].map((s): Teil => ({ g: kugel(j ? .135 : .15, 14, 10), f: c.a, p: [s * .32, 1.12, 0], s: [1.05, .95, 1] })));
  // Rock oder Kittel
  const saumY = M ? .17 : .33, weit = M ? .62 : .46; l.push({ an: 'hips', rock: true, teile: [{ g: rockForm(taille + .02, saumY, rT - .02, weit, M ? 11 : 9, M ? .07 : .045), f: c.r, f2: c.r2 }, { g: rockForm(saumY + .07, saumY + .005, weit - (M ? .012 : .01), weit + .014, M ? 11 : 9, M ? .07 : .045), f: c.s }] });
  if (M && (art === 'bauer' || art === 'wolle' || art === 'schneider')) l.push({ an: 'hips', rock: true, teile: [{ g: new THREE.CylinderGeometry(.29, .575, .42, 14, 5, true, -.62, 1.24), f: '#fffdf6', f2: '#e9dfcb', p: [0, .47, .03], s: [1, 1, .97] }] });
  if (art !== 'schneider') mitte.push({ g: ring(rT + .012, .036, pi * 2, 26), f: c.g, p: [0, taille, 0], r: [pi / 2, 0, 0], s: [1, TIEF, 1] }); if (j && art !== 'rosen' && art !== 'schneider' || art === 'kater') mitte.push({ g: kasten(.12, .11, .04), f: GOLD, f2: GOLD2, p: [0, taille, rT * TIEF + .045] });
  const kragen = (f: string, d = .05): Teil => ({ g: ring(.215, d, pi * 2, 22), f, p: [0, 1.21, .015], r: [pi / 2 - .12, 0, 0] }), knoepfe = (f: string, ab = 1.03, n = 3) => { for (let i = 0; i < n; i++) { const y = ab - i * .115; fein.push({ g: kugel(.028, 9, 7), f, p: [0, y, vorn(y) + .008] }); } };
  if (art === 'bauer') { if (j) { fein.push(kragen('#c8503f', .065), { g: kegel(.09, .2, 4), f: '#c8503f', f2: '#94302c', p: [0, 1.08, .285], r: [pi - .25, 0, 0], s: [1.2, 1, .4] }); knoepfe('#e4b64c', .9, 2); } else { fein.push(kragen('#fffaf0')); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) fein.push({ g: kapsel(.012, .13), f: '#f6ead0', p: [0, .84 + i * .08, vorn(.84 + i * .08) + .012], r: [-.25, 0, s * 1.05] }); } }
  else if (art === 'wolle') { oben.push(kragen('#ffffff', .085)); for (let z = 0; z < 4; z++) for (let i = 0; i < 16; i++) { const w = (i + (z % 2) * .5) * pi / 8, y = taille + .07 + z * .105, r = radius(j, y); fein.push({ g: kugel(.05, 6, 5), f: '#ffffff', f2: '#e6dccb', p: [Math.sin(w) * r, y, Math.cos(w) * r * TIEF], s: [1.1, .8, .55], r: [0, w, 0] }); } knoepfe('#a86b3c'); }
  else if (art === 'kater') { oben.push(kragen('#fffaf0', .07)); fein.push({ g: kegel(.12, .28, 12), f: '#ffffff', f2: '#e6dcc8', p: [0, 1.04, vorn(1.04) + .02], r: [-.05, 0, 0], s: [1, 1, .4] }); knoepfe(GOLD, .86, 2); }
  else if (art === 'wald') { oben.push(kragen('#b8643f', .06)); knoepfe('#b8643f'); fein.push({ g: kasten(.17, .17, .02), f: '#e8ca72', f2: '#cfa94a', p: [.15, j ? .72 : .84, vorn(j ? .72 : .84) - .012], r: [-.1, .42, .12] }); }
  else if (art === 'musikant') { oben.push(...Array.from({ length: 14 }, (_, i): Teil => ({ g: kugel(.078, 9, 7), f: '#fffaf0', f2: '#e6dcc8', p: [Math.sin(i * .449) * .235, 1.21, Math.cos(i * .449) * .215] }))); l.push({ an: 'chest', teile: [{ g: kugel(.27, 18, 13), f: '#d8924a', f2: '#8f5528', p: [.12, .8, -.43], s: [.95, 1.25, .45], r: [0, 0, -.5] }, { g: walze(.07, .07, .016, 16), f: '#3a2417', p: [.11, .85, -.555], r: [pi / 2, 0, 0] }, { g: kasten(.07, .62, .05), f: '#5f3a20', p: [-.16, 1.24, -.44], r: [0, 0, .5] }, { g: kasten(.13, .17, .06), f: '#7a4a2a', p: [-.34, 1.55, -.45], r: [0, 0, .5] }] }); }
  else if (art === 'schneider') { mitte.push({ g: walze(rT + .035, rT + .045, .17, 26), f: '#f7dfa0', f2: '#d8b45a', p: [0, taille + .01, 0], s: [1, 1, TIEF] }); for (let i = 0; i < 7; i++) { const w = (i - 3) * .27, R = rT + .05; fein.push({ g: kugel(.03, 8, 6), f: '#2a2028', p: [Math.sin(w) * R, taille + .01, Math.cos(w) * R * TIEF] }, ...[-1, 1].map((s): Teil => ({ g: kugel(.024, 6, 4), f: '#ffffff', p: [Math.sin(w + s * .07) * (R + .008), taille + .042, Math.cos(w + s * .07) * (R + .008) * TIEF], s: [1, .8, .5] }))); } fein.push(kragen('#f2c84a', .035), ...[-1, 1].map((s): Teil => ({ g: kasten(.07, .3, .018), f: '#f2c84a', p: [s * .14, 1.02, vorn(1.02) - .008], r: [-.1, s * .3, s * .05] }))); knoepfe('#f2c84a', 1.0, 2); mitte.push({ g: walze(.02, .005, .85, 8), f: '#eef1f6', f2: '#9aa2ae', p: [-rT - .09, .56, 0], r: [.45, 0, .2] }, { g: ring(.035, .011, pi * 2, 12), f: '#eef1f6', p: [-rT - .175, .934, .18], r: [.45, 0, .2] }); }
  else if (art === 'rosen') { oben.push(kragen('#fff6ee', .06)); const n = M ? 12 : 9, R = M ? .62 : rT + .05, y = M ? .22 : taille; l.push({ an: 'hips', rock: M, ohneKontur: true, teile: Array.from({ length: n }, (_, i): Teil[] => { const w = i / n * pi * 2, q = R * (M ? 1 + Math.cos(w * 11) * .05 : 1); return rose(Math.sin(w) * q, y, Math.cos(w) * q * (M ? .95 : TIEF), i % 2 ? '#fff0ea' : '#e2475f', 1.25); }).flat() }); fein.push(...rosenTeile([0, 1.02, vorn(1.02) + .01], [0, .15, 1], .09, ROT)); }
  else if (art === 'koenig') { knoepfe(GOLD, 1.0, 3); for (const s of [-1, 1]) fein.push({ g: kapsel(.014, .3), f: GOLD, p: [s * .13, .94, vorn(.94) - .005], r: [.02, 0, s * .16] }); }
  l.push({ an: 'chest', teile: oben }, { an: 'spine', teile: mitte }, { an: 'chest', ohneKontur: true, teile: fein }); if (UMHANG[a.kleid]) l.push(...umhangBauen(a.kleid, j ? .62 : .8)); l.push(...kopfteile(a, j)); return l;
}
const HELMFEDER: P3[] = [[0, 2.31, -.24], [0, 2.47, -.34], [0, 2.51, -.58], [0, 2.38, -.83], [0, 2.12, -.97], [0, 1.84, -.96]];
/** Ritterhelm: Haube mit Nackenschutz und hochgeklapptem Visier. Das Gesicht bleibt frei. */
function ritterhelm(gold: boolean): Teil[] {
  const f = gold ? '#f7c650' : '#cdd5e0', f2 = gold ? '#c98a26' : '#8d98a8', rand = gold ? '#b8343a' : GOLD, rand2 = gold ? '#7f2230' : GOLD2;
  /** Stück einer Kugelschale rund um den Kopf. a = halbe Breite in Bogenmaß, o und u = Abstand vom Scheitel. */
  const schale = (r: number, mitte: number, a: number, o: number, u: number) => new THREE.SphereGeometry(r, 26, 10, pi / 2 + mitte - a, a * 2, o, u - o), K: P3 = [0, 1.7, -.05], schraeg: P3 = [-.4, 0, 0];
  return [{ g: new THREE.SphereGeometry(.605, 30, 18, 0, pi * 2, 0, pi * .5), f, f2, p: K, r: schraeg }, { g: ring(.605, .032, pi * 2, 34), f: rand, f2: rand2, p: K, r: [pi / 2 - .4, 0, 0] },
    { g: schale(.6, pi, 1.15, pi * .42, pi * .66), f, f2, p: K, r: schraeg, s: [1.02, 1, 1.02] },
    { g: schale(.65, 0, 1.02, pi * .25, pi * .42), f, f2, p: K, r: schraeg }, ...[.25, .42].map((t): Teil => ({ g: ring(.65 * Math.sin(pi * t), .02, 2.04, 20), f: rand, f2: rand2, p: [0, 1.7 + Math.cos(.4) * .65 * Math.cos(pi * t), -.05 - Math.sin(.4) * .65 * Math.cos(pi * t)], r: [pi / 2 - .4, 0, pi / 2 - 1.02] })),
    ...[-1, 1].map((x): Teil => ({ g: walze(.085, .085, .07, 16), f: rand, f2: rand2, p: [x * .6, 1.74, .02], r: [0, 0, pi / 2] })),
    { g: walze(.045, .07, .16, 12), f: rand, f2: rand2, p: [0, 2.31, -.24], r: [-.35, 0, 0] }, { g: feder(HELMFEDER, .16), f: gold ? '#fffaf0' : '#5f8fd0', f2: gold ? '#d8c8ac' : '#2c4a86' }, { g: feder(HELMFEDER, .16, true), f: gold ? '#e8d9bd' : '#cfe0f6', p: [0, 0, 0] }];
}
/** Kopf: Brauen, Wangen, Zöpfe und Hut. */
function kopfteile(a: Kleidung, j: number): Anbau[] {
  const M = !j, l: Anbau[] = []; l.push({ an: 'head', ohneKontur: true, teile: [...brauen(HAARE[j][1]), ...gesicht()] }); if (M) l.push({ an: 'head', teile: zopfPaar('#a35c34', HAARE[0][1], a.kleid === 'koenig' || a.kleid === 'goldritter' ? GOLD : '#e2584c') });
  if (a.hut === 'helm') l.push({ an: 'head', teile: ritterhelm(a.kleid === 'goldritter') });
  const hut = HUETE[a.hut] ?? []; if (hut.length) { const [s, y, z] = HUTLAGE[a.hut] ?? [1.78, -.06, 0]; l.push({ an: 'head', ohneKontur: a.hut === 'rosenkranz', teile: hut, lage: REIFEN[a.hut] ? reifLage(REIFEN[a.hut]) : { p: [0, 1.66 + y, -.02 + z] as P3, s } }); }
  return l;
}
/** Die Figur bleibt immer farbig. */
export function spielfigur(a: Kleidung = { wer: 'maedchen', hut: 'ohne', kleid: 'bauer' }): ModellFigur {
  const j = a.wer === 'junge' ? 1 : 0, c = (SCHNITT[a.kleid] ?? SCHNITT.bauer)[j], [h] = HAARE[j], stiefel = a.kleid === 'kater' ? '#8e3a22' : a.kleid === 'koenig' ? '#6a4030' : '#7a4a2c';
  const helm = a.hut === 'helm', metall = RUESTUNG[a.kleid], hut = !helm && !HUETE[a.hut]?.length ? undefined : .5, kopf: Wahl = j ? { nimm: 'mann', kappe: hut, ohne: [2, 3, 4, 7, 8], glatt: [9, 10, 11], farben: { braun: h, '#1': h } } : { nimm: 'frauZopf', kappe: hut, ohne: [3, 4], glatt: [7, 8, 9], farben: { '#0': h, '#1': h, schwarz: '#231815' } };
  const f = new ModellFigur({ name: '', mass: .72, teile: [kopf, ...(metall ? ['ruestung', 'ruestungL', 'ruestungR', 'ruestungBeinL', 'ruestungBeinR'].map((nimm): Wahl => ({ nimm, farben: { grau: metall[0], schwarz: metall[0], braun: metall[1], rot: metall[2] } })) : [...['L', 'R'].map((s): Wahl => ({ nimm: 'robe' + s, farben: { lila: c.a, grau: a.kleid === 'koenig' || a.kleid === 'kater' ? GOLD : '#fffaf0' } })), ...['L', 'R'].map((s): Wahl => ({ nimm: 'stiefel' + s, farben: { braun: stiefel } }))])], anbau: anbauten(a, j) }, true);
  if (a.licht === 'laterne') laterne(f); else if (a.licht === 'zauberstab') zauberstab(f); else INDERHAND[a.licht ?? '']?.(f); if (a.seite === 'schwert') schwert(f, j); else if (a.seite === 'holzschwert') holzschwert(f, a.kleid, j); else ANDERSEITE[a.seite ?? '']?.(f, metall ? 1 : j, !!UMHANG[a.kleid], a.kleid === 'musikant'); return f;
}

// ---- Was die Figur bei sich trägt ----
const leucht = (color: string, opacity = 1) => new THREE.SpriteMaterial({ color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), wurm = leucht('#ffe88a'), schein = leucht('#ffd46a', .5), funke = leucht('#a8dcff'), stern = leucht('#8accff', .55);
const punkte = (f: ModellFigur, m: THREE.SpriteMaterial, n: number, g: number) => { m.map ??= rundTextur(); return Array.from({ length: n }, () => { const q = new THREE.Sprite(m); q.scale.setScalar(g); f.add(q); return q; }); };
const v = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
/** Laterne in der Hand, um die Glühwürmchen kreisen. */
function laterne(f: ModellFigur) {
  const l = f.tragen('handslot.r', bauen([{ g: ring(.08, .018, pi * 2, 14), f: '#8a6a3a' }, { g: kegel(.17, .12, 8), f: '#8a6a3a', f2: '#5f4626', p: [0, -.14, 0] }, { g: walze(.115, .14, .26, 10), f: '#fff0b0', f2: '#ffd45e', p: [0, -.32, 0] }, { g: walze(.155, .155, .045, 10), f: '#5f4626', p: [0, -.47, 0] }, ...[0, 1, 2, 3].map((i): Teil => ({ g: walze(.012, .012, .27, 4), f: '#5f4626', p: [Math.cos(i * 1.571) * .136, -.32, Math.sin(i * 1.571) * .136] }))])), s = new THREE.Sprite(schein); schein.map ??= rundTextur(); s.position.y = -.32; s.scale.setScalar(1.2); l.add(s); const w = punkte(f, wurm, 6, .13); f.haelt = true; f.hand = l;
  f.bewegung = p => { l.parent!.getWorldQuaternion(q1).invert(); l.quaternion.copy(q1.multiply(p.getWorldQuaternion(q2))); w.forEach((x, i) => { const t = p.zeit * (.7 + i * .09) + i * 1.05; x.position.set(Math.cos(t) * (.62 + (i % 3) * .16), .75 + (i % 4) * .28 + Math.sin(p.zeit * 1.6 + i * 2) * .14, Math.sin(t) * (.62 + (i % 3) * .16)); }); };
}
/** Zauberstab: An der Spitze glimmt ein Licht, beim Gehen bleiben Funken zurück. */
function zauberstab(f: ModellFigur) {
  const l = f.tragen('handslot.r', ding('stab', { grau: GOLD, braun: '#9a6a48' })); l.scale.setScalar(.8); const s = new THREE.Sprite(stern); stern.map ??= rundTextur(); s.position.y = .72; s.scale.setScalar(.75); l.add(s); f.haelt = true; f.hand = l; const w = punkte(f, funke, 8, .1), alter = w.map((_, i) => i / 8), ort = w.map(() => new THREE.Vector3(0, -9, 0));
  f.bewegung = (p, dt) => { const laeuft = p.tempo > .3 && !einstellungen.ruhig; s.scale.setScalar(.7 + Math.sin(p.zeit * 3) * .1); p.updateWorldMatrix(true, false); w.forEach((x, i) => { alter[i] += dt * .9; if (alter[i] > 1) { alter[i] %= 1; if (laeuft) { l.updateWorldMatrix(true, false); ort[i].set((Math.random() - .5) * .3, .72 + (Math.random() - .5) * .3, (Math.random() - .5) * .3).applyMatrix4(l.matrixWorld); } else ort[i].y = -99; } x.visible = ort[i].y > -9; if (!x.visible) return; ort[i].y -= dt * .35; x.position.copy(p.worldToLocal(v.copy(ort[i]))); x.scale.setScalar(.13 * (1 - alter[i])); }); };
}
/** Das Schwert steckt fest in einer Lederscheide am Gürtel. */
export function schwert(f: ModellFigur, j: number) {
  const g = f.tragen('hips', ding('schwert', {})), h = f.tragen('hips', bauen([{ g: kasten(.15, 1.16, .1), f: '#7a3f28', f2: '#5a2c1c', p: [0, .87, 0] }, { g: kasten(.175, .11, .125), f: GOLD, f2: GOLD2, p: [0, .36, 0] }, { g: kasten(.165, .16, .115), f: GOLD, f2: GOLD2, p: [0, 1.42, 0] }, { g: kugel(.05, 10, 8), f: '#58b0e0', p: [0, .36, .06] }, { g: kasten(.17, .05, .12), f: GOLD2, p: [0, .85, 0] }]));
  for (const x of [g, h]) { x.position.set(j ? .5 : .56, .2, .16); x.rotation.set(pi + 1.02, 0, -.12); x.scale.setScalar(.6); }
}
/** Das Holzschwert des Küchenjungen steckt im Gürtel, der Holzschild hängt auf dem Rücken. */
function holzschwert(f: ModellFigur, kleid: string, j: number) {
  const g = f.tragen('hips', ding('holzschwert', {})); g.position.set(j ? .49 : .55, .2, .14); g.rotation.set(pi + 1.02, 0, -.12); g.scale.setScalar(.55); if (kleid === 'musikant') return; // Dort hängt schon die Laute.
  const s = f.tragen('chest', ding('schild', {})); s.position.set(0, -.12, UMHANG[kleid] ? -.52 : -.42); s.rotation.set(.12, pi, 0); s.scale.setScalar(.85);
}
