// Tiere mit Skelett aus „Ultimate Animated Animals“ von Quaternius (CC0). Mähne, Schweif, Sattel und Horn sind dazugebaut.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Figur, stoff } from './figuren';
import { bauen, gleicheEcken, kegel, kugel, ring, walze, type Teil } from './formen';
import { Fluegel as Schwingen } from './fluegel';
import { malen } from './material';

type P3 = [number, number, number];
/** Ein angebautes Teil folgt der Stelle des Körpers, die „an“ am nächsten liegt. null = jeder Punkt folgt seiner nächsten Stelle, das ist weich für Haare. */
interface Anbau { an: P3 | null; teile: Teil[]; ohneKontur?: boolean }
let geladen: GLTF | null = null, laedt: Promise<void> | null = null;
export const tiereLaden = (basis: string) => (laedt ??= new GLTFLoader().loadAsync(basis + 'modelle/tiere.glb').then(g => { geladen = g; }, e => { laedt = null; throw e; }));

/** Haarsträhne: weicher Schlauch durch die Punkte, vierte Zahl = Dicke. platt = Breite quer zur Blickrichtung. */
function straehne(roh: [number, number, number, number][], platt = 1, n = 9): THREE.BufferGeometry {
  const kurve = new THREE.CatmullRomCurve3(roh.map(q => new THREE.Vector3(q[0], q[1], q[2]))), stufen = roh.length * 3, p: number[] = [], ix: number[] = [], t = new THREE.Vector3(), o = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i <= stufen; i++) { const f = i / stufen, k = f * (roh.length - 1), g = Math.min(roh.length - 2, Math.floor(k)), r = roh[g][3] + (roh[g + 1][3] - roh[g][3]) * (k - g); kurve.getPoint(f, o); kurve.getTangent(f, t); a.set(1, 0, 0).addScaledVector(t, -t.x).normalize(); b.crossVectors(t, a); for (let s = 0; s < n; s++) { const w = s / n * Math.PI * 2, c = Math.cos(w) * r * platt, d = Math.sin(w) * r; p.push(o.x + a.x * c + b.x * d, o.y + a.y * c + b.y * d, o.z + a.z * c + b.z * d); if (i < stufen) { const e = i * n + s, h = i * n + (s + 1) % n; ix.push(e, h, e + n, h, h + n, e + n); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const LOCKEN = (haar: string, haar2: string): Anbau[] => {
  const l: Anbau[] = [], kamm: P3[] = [[0, 4.5, 2.62], [0, 4.5, 2.42], [0, 4.4, 2.2], [0, 4.24, 1.98], [0, 4.06, 1.76], [0, 3.9, 1.54], [0, 3.76, 1.32], [0, 3.64, 1.12]];
  l.push({ an: null, teile: [{ g: straehne(kamm.map(([x, y, z], i) => [x, y + .03, z, i === 0 || i === kamm.length - 1 ? .07 : .15]), .8), f: haar }] });
  kamm.slice(1).forEach(([, y, z], i) => { for (const s of [1, -1]) { const g = (s > 0 ? .95 : .6) * (.72 + Math.min(i, 3) * .1 - (i > 5 ? .25 : 0)); l.push({ an: null, teile: [{ g: straehne([[0, y + .1, z, .1], [s * .2, y - .02, z - .02, .17], [s * .29, y - g * .45, z - .07, .16], [s * .33, y - g * .8, z - .16, .1], [s * .31, y - g, z - .27, .012]], .55), f: haar, f2: haar2 }] }); } });
  l.push({ an: [0, 4.5, 2.7], teile: [{ g: straehne([[0, 4.56, 2.6, .08], [.03, 4.52, 2.84, .12], [.06, 4.3, 2.98, .1], [.04, 4.08, 3.02, .012]], .9), f: haar, f2: haar2 }] });
  l.push({ an: null, teile: [{ g: straehne([[0, 3.3, -1.66, .07], [0, 3.22, -1.86, .13], [0, 2.95, -2.03, .2], [0, 2.5, -2.09, .25], [0, 2.05, -2.09, .25], [0, 1.6, -2.12, .2], [0, 1.2, -2.2, .1], [0, .98, -2.27, .012]], .85, 10), f: haar, f2: haar2 }] }); return l;
};
const SATTEL = (decke: string, saum: string): Anbau[] => {
  const halb = (r: number, l: number) => new THREE.CylinderGeometry(r, r, l, 14, 1, true, Math.PI * .5, Math.PI).rotateX(-Math.PI / 2), leder = '#7a4524', dunkel = '#57301a';
  return [{ an: [0, 3.42, .1], teile: [
    { g: halb(1, 1.3), f: decke, p: [0, 2.72, .05], s: [.66, .78, 1] }, ...[-.62, .72].map((z): Teil => ({ g: halb(1, .1), f: saum, p: [0, 2.72, z], s: [.675, .795, 1] })), ...[-1, 1].map((s): Teil => ({ g: walze(.035, .035, 1.34, 6), f: saum, p: [s * .665, 2.72, .05], r: [Math.PI / 2, 0, 0] })),
    { g: kugel(1, 16, 10), f: leder, f2: dunkel, p: [0, 3.5, .06], s: [.36, .13, .56] }, { g: kugel(1, 12, 8), f: leder, p: [0, 3.66, -.42], s: [.3, .16, .1], r: [-.3, 0, 0] }, { g: kugel(1, 10, 8), f: leder, p: [0, 3.66, .55], s: [.13, .15, .1] },
    ...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(1, 10, 8), f: leder, f2: dunkel, p: [s * .62, 3.05, .1], s: [.06, .42, .3] }, { g: walze(.02, .02, .5, 5), f: dunkel, p: [s * .74, 2.98, .36], r: [-.25, 0, 0] }, { g: ring(.12, .03, Math.PI * 2, 14), f: '#c9a24a', p: [s * .74, 2.66, .45], r: [0, Math.PI / 2, 0] }])] }];
};
/** Zaumzeug: Nasenriemen, Stirnriemen, Backenriemen und Zügel bis zum Sattel. */
const ZAUM = (riemen: string, schmuck: string, glocken = false): Anbau[] => {
  const kopf: P3 = [0, 4.3, 2.7], q = .74; return [
    { an: kopf, teile: [{ g: ring(1, .075, Math.PI * 2, 22), f: riemen, p: [0, 4.02, 3.02], r: [q, 0, 0], s: [.31, .45, .7] }, { g: ring(1, .065, Math.PI * 2, 22), f: riemen, p: [0, 4.36, 2.6], r: [q, 0, 0], s: [.4, .56, .7] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: straehne([[s * .39, 4.42, 2.6, .032], [s * .37, 4.2, 2.82, .032], [s * .32, 4.0, 3.02, .032]]), f: riemen }, { g: kugel(.065, 10, 8), f: schmuck, p: [s * .4, 4.42, 2.6] }, { g: ring(.075, .022, Math.PI * 2, 14), f: schmuck, p: [s * .335, 3.94, 3.0], r: [0, Math.PI / 2, 0] }]), { g: kugel(.07, 10, 8), f: schmuck, p: [0, 4.79, 2.99] }] },
    ...[-1, 1].map((s): Anbau => ({ an: null, teile: [{ g: straehne([[s * .34, 3.92, 2.98, .026], [s * .46, 3.72, 2.4, .026], [s * .5, 3.66, 1.8, .026], [s * .42, 3.72, 1.15, .026], [s * .14, 3.86, .6, .026]]), f: riemen }] })),
    ...(glocken ? [{ an: [0, 3.0, 1.75] as P3, teile: [{ g: ring(1, .075, Math.PI * 2, 24), f: riemen, p: [0, 3.35, 1.5] as P3, r: [.75, 0, 0] as P3, s: [.52, .86, .8] as P3 }, ...[-2, -1, 0, 1, 2].map((i): Teil => ({ g: kugel(.1, 10, 8), f: schmuck, f2: '#a8762a', p: [Math.sin(i * .42) * .5, 3.35 - Math.cos(i * .42) * .66, 1.5 + Math.cos(i * .42) * .66] }))] }] : [])];
};
/** Decke und Kissen für Reittiere ohne Sattel. y = Höhe des Rückens. */
const POLSTER = (y: number, breit: number, decke: string, saum: string, z0 = 0): Anbau => ({ an: [0, y, .1 + z0], teile: [{ g: new THREE.CylinderGeometry(1, 1, 1.05, 14, 1, true, Math.PI * .5, Math.PI).rotateX(-Math.PI / 2), f: decke, p: [0, y - .56, .08 + z0], s: [breit, .64, 1] }, ...[-.46, .62].map((z): Teil => ({ g: new THREE.CylinderGeometry(1, 1, .09, 14, 1, true, Math.PI * .5, Math.PI).rotateX(-Math.PI / 2), f: saum, p: [0, y - .56, z + z0], s: [breit * 1.03, .66, 1] })), { g: kugel(1, 16, 10), f: decke, f2: saum, p: [0, y + .07, .08 + z0], s: [breit * .62, .11, .46] }, ...[-1, 1].map((s): Teil => ({ g: kugel(.07, 8, 6), f: saum, p: [s * breit * .62, y + .08, .08 + z0] }))] });
const HORN: Anbau[] = [{ an: [0, 4.45, 2.75], teile: [{ g: kegel(.125, 1.2, 12), f: '#fffaf0', f2: '#f3d98c', p: [0, 4.98, 3.13], r: [.62, 0, 0] }] },
  { an: [0, 4.45, 2.75], ohneKontur: true, teile: Array.from({ length: 7 }, (_, i): Teil => { const h = .1 + i * .145; return { g: ring(.125 * (1 - h / 1.2) + .004, .013, Math.PI * 2, 14), f: '#cf952f', p: [0, 4.98 + (h - .6) * .814, 3.13 + (h - .6) * .581], r: [Math.PI / 2 + .62, .2, 0] }; }) }];

/** Hörner, Bart, Halsband und Glocke machen aus dem Rehmodell eine Ziege. */
const ZIEGE = (band: string, alt: boolean, bart: string): Anbau[] => {
  const h = alt ? 1 : .42, stirn: P3 = [0, 4.1, 2], hals: P3 = [0, 3.25, 1.6];
  return [...[-1, 1].map((s): Anbau => ({ an: stirn, teile: [{ g: straehne([[s * .12, 4.08, 2.06, .1], [s * (.12 + .08 * h), 4.08 + .5 * h, 2.0, .085], [s * (.12 + .15 * h), 4.08 + .85 * h, 2.06 - .42 * h, .055], [s * (.12 + .2 * h), 4.08 + .8 * h, 2.06 - .85 * h, .012]]), f: '#8f7c66', f2: '#c9b797' }] })),
    ...(alt ? [{ an: [0, 3.75, 2.5] as P3, teile: [{ g: straehne([[0, 3.76, 2.44, .1], [0, 3.55, 2.47, .1], [0, 3.3, 2.44, .07], [0, 3.05, 2.36, .012]]), f: bart }] }] : []),
    { an: hals, teile: [{ g: ring(.36, .075, Math.PI * 2, 20), f: band, p: [0, 3.28, 1.62], r: [Math.PI / 2 + .75, 0, 0], s: [.95, 1.1, 1] }, { g: kugel(.13, 12, 10), f: '#e4b64c', f2: '#a8762a', p: [0, 2.94, 1.98] }] }];
};
const ziegenFell = (haupt: string, dunkel: string, hell: string, band: string, alt = false) => ({ farben: { Main: haupt, Main_Dark: dunkel, Main_Light: hell, Hooves: '#5b4a3c', Eye_Lighter: '#c98f2c' }, anbau: ZIEGE(band, alt, hell) });
/** Halsbänder der sieben Geißlein, damit man sie unterscheiden kann. */
export const BAENDER = ['#c8443c', '#e08a2e', '#e4c23c', '#5f9a48', '#3f7fb0', '#7d5a9c', '#e58aa5'];

/** Felle des Reitpferds. Reihenfolge der Farben: siehe Namen der Farbflächen im Modell. */
export const FELLE: Record<string, { farben: Record<string, string>; anbau: Anbau[] }> = {
  braun: { farben: { Main: '#9a5a2e', Main_Dark: '#6f3f22', Main_Light: '#c08450', Hair: '#2c211d', Muzzle: '#3c2820', Hooves: '#5b4a3c' }, anbau: [...LOCKEN('#3a2a23', '#241a17')] },
  schwarz: { farben: { Main: '#34323c', Main_Dark: '#24232b', Main_Light: '#46434f', Hair: '#16151b', Muzzle: '#201e25', Hooves: '#5a5560' }, anbau: [...LOCKEN('#211f29', '#121117')] },
  schimmel: { farben: { Main: '#efeae0', Main_Dark: '#cfc7bd', Main_Light: '#fbf8f2', Hair: '#c9bfae', Muzzle: '#b59d90', Hooves: '#7d6f60' }, anbau: [...LOCKEN('#ddd3c2', '#bfb3a0')] },
  einhorn: { farben: { Main: '#fbf9ff', Main_Dark: '#dcd6ea', Main_Light: '#ffffff', Hair: '#e2bd6a', Muzzle: '#dcb9bd', Hooves: '#d9ab45' }, anbau: [...LOCKEN('#f0d288', '#d6a94e'), ...HORN] },
  fluegel: { farben: { Main: '#fffafc', Main_Dark: '#eed9e4', Main_Light: '#ffffff', Hair: '#f0a9c4', Muzzle: '#e6b9c4', Hooves: '#e4b64c' }, anbau: [...LOCKEN('#f7b9d0', '#dc86ab')] },
  fuchs: { farben: {}, anbau: [POLSTER(2.36, .5, '#355c7d', '#e4b64c')] },
  wolf: { farben: { Main: '#5b585d', Main_Light: '#98928a', Nose: '#1d1a1c', Eyes_Black: '#d8a62c' }, anbau: [POLSTER(2.36, .5, '#a8332f', '#f4f1e6')] },
  esel: { farben: {}, anbau: [POLSTER(2.88, .65, '#5f7d4a', '#e4b64c')] },
  hirsch: { farben: {}, anbau: [POLSTER(3.2, .7, '#7a2f38', '#e4b64c', -.35), { an: [0, 3.1, 1.7], teile: [{ g: ring(1, .11, Math.PI * 2, 22), f: '#f0c65a', f2: '#b98526', p: [0, 3.2, 1.72], r: [.75, 0, 0], s: [.5, .62, .6] }] }] },
  geissenmutter: ziegenFell('#b9ada0', '#6d5f55', '#ddd3c6', '#a83f38', true),
  ...Object.fromEntries(BAENDER.map((b, i) => ['geisslein' + i, ziegenFell(['#b9b2a8', '#a08062', '#bdb5aa', '#8d735c', '#b8a990', '#948c86', '#c0bab2'][i], '#77685c', '#dbd4ca', b)])),
  hund: { farben: { Main: '#6f4a30', Main_Light: '#d9b27a', Nose: '#1d1a1c', Eyes_Black: '#2c1c12' }, anbau: [...[-1, 1].map((s): Anbau => ({ an: [0, 2.35, 1.85], teile: [{ g: kugel(1, 12, 9), f: '#5a3a26', f2: '#3f281a', p: [s * .37, 2.08, 1.8], s: [.09, .38, .2], r: [.1, 0, s * .22] }] })), { an: [0, 1.75, 1.35], teile: [{ g: ring(.37, .07, Math.PI * 2, 20), f: '#a8332f', p: [0, 1.9, 1.32], r: [1.05, 0, 0], s: [1, 1.15, 1] }, { g: kugel(.1, 10, 8), f: '#e4b64c', p: [0, 1.6, 1.62] }] }] },
  grau: { farben: { Main: '#4c4a4e', Main_Light: '#8d877f', Nose: '#1d1a1c', Eyes_Black: '#d8a62c' }, anbau: [] },
};
/** Ausrüstung für Pferde. Kennungen wie in inhalte/geschenke.yaml. */
const SAETTEL: Record<string, Anbau[]> = { rot: SATTEL('#b5473c', '#e4b64c'), blau: SATTEL('#3b5fa3', '#dfe3ea'), gold: SATTEL('#e4b64c', '#fff3c4'), lebkuchen: SATTEL('#b8733f', '#fffaf2'), rosen: SATTEL('#c8506e', '#ffd9e0') };
const ZAEUME: Record<string, Anbau[]> = { leder: ZAUM('#6a3d20', '#c9a24a'), gloecke: ZAUM('#a8332f', '#f0c65a', true), goldzaum: ZAUM('#e0b040', '#c8443c') };
/** Fell mit Ausrüstung, zum Beispiel „braun+rot+leder“. */
const fellDaten = (k: string) => { const [f, s, z] = k.split('+'), e = FELLE[f]; return e && { farben: e.farben, anbau: [...e.anbau, ...(SAETTEL[s] ?? []), ...(ZAEUME[z] ?? [])] }; };
/** Tiere, die einen tragen. sitz = Höhe der Sitzfläche und knochen = Höhe des Rückenknochens im Modell, vorn und hint = Stellung der Beine. */
export const REITTIER: Record<string, { art: string; mass: number; sitz: number; knochen: number; vorn: number; hint: number; rueck: number; zurueck?: number }> = {
  pferd: { art: 'pferd', mass: .47, sitz: 3.56, knochen: 2.75, vorn: 1.4, hint: -1.8, rueck: -.46 }, hirsch: { art: 'hirsch', mass: .52, sitz: 3.18, knochen: 2.38, vorn: 1.19, hint: -1.51, rueck: -.42, zurueck: .35 }, esel: { art: 'esel', mass: .55, sitz: 2.84, knochen: 2.2, vorn: 1.1, hint: -1.47, rueck: -.42 }, fuchs: { art: 'fuchs', mass: .68, sitz: 2.36, knochen: 1.86, vorn: 1.19, hint: -.89, rueck: -.5 }, wolf: { art: 'wolf', mass: .72, sitz: 2.36, knochen: 1.86, vorn: 1.19, hint: -.89, rueck: -.5 },
};
export const reittier = (fell: string) => REITTIER[fell] ?? REITTIER.pferd;
const TIERART: Record<string, { mass: number; schatten: number; hoehe: number; modell?: string; kopf?: number }> = {
  pferd: { mass: .47, schatten: .82, hoehe: 2.3 }, esel: { mass: .37, schatten: .55, hoehe: 1.5 }, kuh: { mass: .36, schatten: .8, hoehe: 1.7 }, reh: { mass: .3, schatten: .45, hoehe: 1.4 }, hirsch: { mass: .38, schatten: .6, hoehe: 2.2 }, fuchs: { mass: .28, schatten: .36, hoehe: .9 }, wolf: { mass: .5, schatten: .62, hoehe: 1.4 },
  geiss: { mass: .33, schatten: .5, hoehe: 1.5, modell: 'reh' }, geisslein: { mass: .19, schatten: .3, hoehe: .8, modell: 'reh', kopf: 1.35 },
};
const SCHRITT = 2.45, GALOPP = 11.4; // Laufgeschwindigkeit der Animationen, am Huf gemessen (Modellmaß pro Sekunde)

let kontur: Record<string, THREE.Material> = {};
export const konturStoff = (bunt: boolean, dick = .03) => (kontur[bunt + '|' + dick] ??= (() => { const m = malen(new THREE.MeshBasicMaterial({ color: '#33211a', side: THREE.BackSide }), { immerBunt: bunt }), alt = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { alt.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normal * ${dick.toFixed(4)};`); }; m.customProgramCacheKey = () => 'tierlinie' + bunt + dick; return m; })());

const netze = new Map<string, [THREE.BufferGeometry, THREE.BufferGeometry]>();
/** Färbt das Modell ein, baut Mähne, Sattel und Horn an und legt eine zweite, glatt gerundete Fassung für die Kontur an. */
function netz(art: string, fell: string, m: THREE.SkinnedMesh) {
  const k = art + '|' + fell; let e = netze.get(k); if (e) return e; const a = m.geometry.attributes, n = a.position.count, { teile, farben } = m.userData as { teile: string[]; farben: number[][] }, daten = fellDaten(fell), eigen: Record<string, string> = daten?.farben ?? {}, ton = teile.map((t, i) => eigen[t] ? new THREE.Color(eigen[t]).toArray() : farben[i]);
  const p: number[] = [], nor: number[] = [], c: number[] = [], si: number[] = [], sw: number[] = [], ix = [...m.geometry.index!.array], ixK = [...ix], hell = art === 'pferd' ? 1 : 1.55;
  for (let i = 0; i < n; i++) { p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); nor.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); c.push(...ton[a._teil.getX(i)].map(v => Math.min(1, v * hell))); for (let j = 0; j < 4; j++) { si.push(a.skinIndex.getComponent(i, j)); sw.push(a.skinWeight.getComponent(i, j)); } }
  for (const b of daten?.anbau ?? []) {
    const naechster = (x: number, y: number, z: number) => { let nah = 0, d = 1e9; for (let i = 0; i < n; i++) { const q = (p[i * 3] - x) ** 2 + (p[i * 3 + 1] - y) ** 2 + (p[i * 3 + 2] - z) ** 2; if (q < d) { d = q; nah = i; } } return nah; }, einer = b.an ? naechster(...b.an) : -1;
    const g = bauen(b.teile), v = g.attributes, s = p.length / 3; for (let i = 0; i < v.position.count; i++) { p.push(v.position.getX(i), v.position.getY(i), v.position.getZ(i)); nor.push(v.normal.getX(i), v.normal.getY(i), v.normal.getZ(i)); c.push(v.color.getX(i), v.color.getY(i), v.color.getZ(i)); const nah = einer < 0 ? naechster(0, v.position.getY(i) + (v.position.getZ(i) > 0 ? .12 : 0), v.position.getZ(i)) : einer; for (let j = 0; j < 4; j++) { si.push(si[nah * 4 + j]); sw.push(sw[nah * 4 + j]); } } for (const i of g.index!.array) { ix.push(s + i); if (!b.ohneKontur) ixK.push(s + i); } g.dispose();
  }
  const g = new THREE.BufferGeometry(), f = (l: number[], z: number) => new THREE.Float32BufferAttribute(l, z); g.setIndex(ix); g.setAttribute('position', f(p, 3)); g.setAttribute('normal', f(nor, 3)); g.setAttribute('color', f(c, 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', f(sw, 4));
  // Gleiche Orte teilen sich eine gemittelte Normale, dann reißt die Kontur nicht auf.
  const { nummer } = gleicheEcken(Int32Array.from(p, v => Math.round(v * 1000)), 3), rund = new Float64Array(p.length), gl = new Float32Array(p.length); for (let i = 0; i < nor.length; i++) rund[nummer[i / 3 | 0] * 3 + i % 3] += nor[i];
  for (let i = 0; i < p.length; i += 3) { const s = nummer[i / 3] * 3, l = Math.hypot(rund[s], rund[s + 1], rund[s + 2]) || 1; gl[i] = rund[s] / l; gl[i + 1] = rund[s + 1] / l; gl[i + 2] = rund[s + 2] / l; } const o = new THREE.BufferGeometry(); o.setIndex(ixK); for (const q of ['position', 'skinIndex', 'skinWeight']) o.setAttribute(q, g.attributes[q]); o.setAttribute('normal', new THREE.BufferAttribute(gl, 3)); e = [g, o]; netze.set(k, e); return e;
}

export class Tier extends Figur {
  private mix: THREE.AnimationMixer; private spiele: Record<string, THREE.AnimationAction> = {}; private gewicht: Record<string, number> = {}; private stehtNoch = 3 + Math.random() * 6; private ruhig = 'Idle'; private modell: string; /** Feste Haltung statt Stehen und Grasen, zum Beispiel „Death“ = liegt und schläft. */ haltung = '';
  /** Kippt mit dem Hang, die Figur selbst bleibt aufrecht. */
  leib = new THREE.Group(); knochen: Record<string, THREE.Object3D> = {}; grast = true; readonly mass: number;
  constructor(public art: string, bunt = false, private fell = '', mass?: number) {
    super(bunt, TIERART[art].schatten * (mass ?? TIERART[art].mass) / TIERART[art].mass); const d = TIERART[art], modell = this.modell = d.modell ?? art; this.mass = mass ?? d.mass; this.hoehe = d.hoehe * this.mass / d.mass; (this.children[0] as THREE.Mesh).scale.z = 1.9;
    const vorlage = geladen!.scene.getObjectByName(modell)!, k = clone(vorlage); k.traverse(o => { if ((o as THREE.Bone).isBone) this.knochen[o.name.replace(/_\d+$/, '')] = o; }); let m!: THREE.SkinnedMesh; k.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) m = o as THREE.SkinnedMesh; });
    const [g, o] = netz(modell, fell, m); if (d.kopf) this.knochen.Head?.scale.setScalar(d.kopf); m.geometry = g; m.material = stoff(bunt); m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2.4, .5), 4.2); const l = new THREE.SkinnedMesh(o, konturStoff(bunt)); l.bind(m.skeleton, m.bindMatrix); l.boundingSphere = m.boundingSphere; l.userData.kontur = true; l.position.copy(m.position); l.quaternion.copy(m.quaternion); l.scale.copy(m.scale); m.parent!.add(l);
    this.leib.scale.setScalar(this.mass); this.leib.add(k); this.add(this.leib); this.mix = new THREE.AnimationMixer(k);
    for (const c of geladen!.animations) if (c.name.startsWith(modell + ':')) { const n = c.name.slice(modell.length + 1), a = this.mix.clipAction(c); a.play(); a.weight = n === 'Idle' ? 1 : 0; a.time = Math.random() * c.duration; if (n === 'Death') { a.time = c.duration - .01; a.timeScale = 0; } this.spiele[n] = a; this.gewicht[n] = a.weight; } this.schwingen();
  }
  /** Nur das Flügelpferd hat Flügel. flug: 0 = am Boden, 1 = in der Luft. */ fluegel: (Schwingen & { flug: number }) | null = null;
  private schwingen() { const soll = this.fell.startsWith('fluegel'); if (soll === !!this.fluegel) return; this.fluegel?.removeFromParent(); this.fluegel = soll ? Object.assign(new Schwingen(this.bunt, this.knochen.Torso2), { flug: 0 }) : null; if (this.fluegel) { this.leib.add(this.fluegel); this.fluegel.aktualisieren(1, 0, 0); } }
  /** Anderes Fell, gleiche Haltung. */
  umfaerben(fell: string) { if (fell === this.fell) return; this.fell = fell; this.schwingen(); const vorlage = geladen!.scene.getObjectByName(this.modell)!; let v!: THREE.SkinnedMesh; vorlage.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) v = o as THREE.SkinnedMesh; }); const [g, k] = netz(this.modell, fell, v); this.leib.traverse(o => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) m.geometry = m.userData.kontur ? k : g; }); }
  aktualisieren(dt: number) {
    this.zeit += dt; const t = this.tempo, S = this.spiele, geht = t > .25, gal = S.Gallop ? THREE.MathUtils.smoothstep(t, SCHRITT * this.mass * 2, SCHRITT * this.mass * 3.4) : 0;
    if (geht) { this.ruhig = 'Idle'; this.stehtNoch = 4; } else if ((this.stehtNoch -= dt) < 0) { const l = ['Idle', S.Idle_2 && 'Idle_2', this.grast && S.Eating && 'Eating'].filter((x): x is string => !!x); this.ruhig = this.ruhig === 'Idle' ? l[1 + Math.floor(Math.random() * (l.length - 1))] ?? 'Idle' : 'Idle'; this.stehtNoch = S[this.ruhig].getClip().duration * (this.ruhig === 'Eating' ? 2 : 1.5); }
    for (const n in S) { const z = this.haltung ? (n === this.haltung ? 1 : 0) : n === 'Walk' ? (geht ? 1 - gal : 0) : n === 'Gallop' ? (geht ? gal : 0) : !geht && n === this.ruhig ? 1 : 0, w = this.gewicht[n] += (z - this.gewicht[n]) * Math.min(1, dt * (geht || this.gewicht.Gallop > .05 ? 9 : 3.5)); S[n].enabled = w > .004; S[n].weight = w; }
    if (S.Walk) S.Walk.timeScale = THREE.MathUtils.clamp(t / (SCHRITT * this.mass), .5, 2.3); if (S.Gallop) S.Gallop.timeScale = THREE.MathUtils.clamp(t / (GALOPP * this.mass), .75, 1.6);
    // Der Mixer schreibt nur, was sich ändert. Darum zuerst die eigene Drehung vom letzten Bild zurücknehmen, sonst dreht sich der Kopf immer weiter.
    for (const [b, q] of this.rein) b.quaternion.copy(q);
    this.mix.update(dt);
    for (const n of ['Neck1', 'Neck2', 'Neck3', 'Head']) { const b = this.knochen[n]; if (b) { const q = this.rein.get(b); if (q) q.copy(b.quaternion); else this.rein.set(b, b.quaternion.clone()); } }
    if (this.blickZiel && !geht && this.ruhig === 'Idle' && !this.haltung && this.knochen.Head) { const l = this.worldToLocal(this.blickZiel.clone()), w = Math.atan2(l.x, l.z); this.wendung += (THREE.MathUtils.clamp(Math.abs(w) < 2.2 ? w : 0, -.9, .9) - this.wendung) * Math.min(1, dt * 3); } else this.wendung *= 1 - Math.min(1, dt * 4);
    if (Math.abs(this.wendung) > .01) for (const n of ['Neck1', 'Neck2', 'Neck3']) { const b = this.knochen[n]; if (b) { b.parent!.getWorldQuaternion(q1).invert(); q2.setFromAxisAngle(achse.set(0, 1, 0).applyQuaternion(q1), this.wendung / 3); b.quaternion.premultiply(q2); } }
    // Sprechen: der Kopf nickt. Jubeln: Bocksprünge.
    if (this.redet > 0) { this.redet -= dt; const k = this.knochen.Head; if (k) k.rotateX(Math.sin(this.zeit * 9) * .13); }
    if (this.jubel > 0) { this.jubel -= dt; this.leib.position.y = this.jubel > 0 ? Math.abs(Math.sin(this.zeit * 7)) * .32 : 0; }
    if (this.fluegel) { const f = this.fluegel, froh = this.jubel > 0; f.aktualisieren(dt, froh || f.flug > .08 ? 1 : geht ? .3 + .3 * gal : .16, froh ? 1.7 : f.flug > .08 ? 1.25 : .8); }
    this.bewegung?.(this, dt);
  }
  private wendung = 0; private rein = new Map<THREE.Object3D, THREE.Quaternion>();
  aufraeumen() { this.mix.stopAllAction(); this.leib.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).skeleton.dispose(); }); const s = this.children[0] as THREE.Mesh; s.geometry.dispose(); (s.material as THREE.Material).dispose(); this.removeFromParent(); }
}
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), achse = new THREE.Vector3();
