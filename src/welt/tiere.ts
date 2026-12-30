// Tiere mit Skelett aus „Ultimate Animated Animals“ von Quaternius (CC0). Mähne, Schweif, Sattel und Horn sind dazugebaut.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { Figur, stoff } from './figuren';
import { bauen, gleicheEcken, kapsel, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
import { Fluegel as Schwingen } from './fluegel';
import { malen } from './material';

type P3 = [number, number, number];
/** Ein angebautes Teil folgt der Stelle des Körpers, die „an“ am nächsten liegt. null = jeder Punkt folgt seiner nächsten Stelle, das ist weich für Haare. „haut“ = wie null, aber auch seitlich genau, für Stoff und Riemen. */
interface Anbau { /** Woran das Teil hängt: ein Punkt im Modell, die Haut darunter oder der Rücken unter dem Sattel. */ an: P3 | null | 'haut' | 'ruecken'; teile: Teil[] | ((k: Koerperform) => Teil[]); ohneKontur?: boolean }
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
/** Tastet den Körper eines Tiers von außen ab. So schmiegen sich Decken und Riemen an Pferd, Fuchs und Bär gleich gut an. */
class Koerperform {
  private decke: ((z: number, a: number) => number) | null = null;
  constructor(private p: number[], private ix: number[], readonly m: Sattelmass) {}
  /** Abstand der äußersten Stelle von c in Richtung d, höchstens max. */
  strahl(c: P3, d: P3, max = 2): number {
    const p = this.p, ix = this.ix; let weit = 0; for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, e = ix[i + 2] * 3, ax = p[b] - p[a], ay = p[b + 1] - p[a + 1], az = p[b + 2] - p[a + 2], bx = p[e] - p[a], by = p[e + 1] - p[a + 1], bz = p[e + 2] - p[a + 2], hx = d[1] * bz - d[2] * by, hy = d[2] * bx - d[0] * bz, hz = d[0] * by - d[1] * bx, q = ax * hx + ay * hy + az * hz; if (Math.abs(q) < 1e-9) continue;
      const sx = c[0] - p[a], sy = c[1] - p[a + 1], sz = c[2] - p[a + 2], u = (sx * hx + sy * hy + sz * hz) / q; if (u < 0 || u > 1) continue; const qx = sy * az - sz * ay, qy = sz * ax - sx * az, qz = sx * ay - sy * ax, v = (d[0] * qx + d[1] * qy + d[2] * qz) / q; if (v < 0 || u + v > 1) continue; const t = (bx * qx + by * qy + bz * qz) / q; if (t > weit && t < max) weit = t;
    } return weit;
  }
  /** Punkt auf dem Rumpf. a = Winkel von der Mitte des Rückens zur Seite, dick = Abstand von der Haut. */
  punkt(a: number, z: number, dick = 0): P3 { const y = this.m.y, r = Math.max(this.strahl([0, y, z], [Math.sin(a), Math.cos(a), 0]), this.decke?.(z, a) ?? 0) + dick; return [Math.sin(a) * r, y + Math.cos(a) * r, z]; }
  /** Stoff auf dem Rumpf. Der Rand ist umgeschlagen, damit keine Lücke bleibt. */
  stoff(z0: number, z1: number, a0: number, a1: number, dick: number, nz = 8, na = 18, decke = false): THREE.BufferGeometry {
    const R: number[][] = Array.from({ length: nz + 1 }, (_, i) => Array.from({ length: na + 1 }, (_, j) => this.strahl([0, this.m.y, z0 + (z1 - z0) * i / nz], [Math.sin(a0 + (a1 - a0) * j / na), Math.cos(a0 + (a1 - a0) * j / na), 0])));
    // Stoff fällt nicht in jede Kuhle: Vertiefungen werden überspannt.
    for (let w = 0; w < 5; w++) for (let i = 0; i <= nz; i++) for (let j = 0; j <= na; j++) { const l = R[i][Math.max(0, j - 1)], r = R[i][Math.min(na, j + 1)], o = R[Math.max(0, i - 1)][j], u = R[Math.min(nz, i + 1)][j]; R[i][j] = Math.max(R[i][j], (l + r) / 2 * .995, (o + u) / 2); }
    // Alles, was auf der Decke liegt, folgt ihr und versinkt nicht darin.
    if (decke) this.decke = (z, a) => { const i = (z - z0) / (z1 - z0) * nz, j = (a - a0) / (a1 - a0) * na; if (i < -.01 || j < -.01 || i > nz + .01 || j > na + .01) return 0; const I = Math.min(nz - 1, Math.max(0, Math.floor(i))), J = Math.min(na - 1, Math.max(0, Math.floor(j))); return Math.max(R[I][J], R[I + 1][J], R[I][J + 1], R[I + 1][J + 1]); };
    else if (this.decke) for (let i = 0; i <= nz; i++) for (let j = 0; j <= na; j++) R[i][j] = Math.max(R[i][j], this.decke(z0 + (z1 - z0) * i / nz, a0 + (a1 - a0) * j / na));
    const p: number[] = [], ix: number[] = [], n = na + 3; for (let i = -1; i <= nz + 1; i++) for (let j = -1; j <= na + 1; j++) { const I = Math.min(nz, Math.max(0, i)), J = Math.min(na, Math.max(0, j)), a = a0 + (a1 - a0) * J / na, r = R[I][J] + (i !== I || j !== J ? -.03 : dick); p.push(Math.sin(a) * r, this.m.y + Math.cos(a) * r, z0 + (z1 - z0) * I / nz); }
    for (let i = 0; i < nz + 2; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j; ix.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  /** Riemen rund um Hals oder Kopf. c = Mitte, vorn = Neigung der Achse nach unten, max = weiter außen liegen Ohren und Geweih. */
  riemen(c: P3, vorn: number, dick: number, max: number): THREE.BufferGeometry { return schlauch(this.ringPunkte(c, vorn, dick * .6, max), dick); }
  ringPunkte(c: P3, vorn: number, ab: number, max: number, n = 26): P3[] { const y = Math.cos(vorn), z = Math.sin(vorn); let r = Array.from({ length: n }, (_, i) => { const w = i / n * Math.PI * 2; return this.strahl(c, [Math.sin(w), Math.cos(w) * y, Math.cos(w) * z], max); }); for (let k = 0; k < 4; k++) r = r.map((v, i) => Math.max(v, (r[(i + 1) % n] + r[(i + n - 1) % n]) / 2)); return r.map((v, i) => { const w = i / n * Math.PI * 2, q = v + ab; return [c[0] + Math.sin(w) * q, c[1] + Math.cos(w) * y * q, c[2] + Math.cos(w) * z * q]; }); }
}
/** Geschlossener Schlauch durch Punkte. */
const schlauch = (l: P3[], dick: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map(q => new THREE.Vector3(...q)), true), l.length * 2, dick, 7, true);
/** Maße für Sattel und Geschirr. y = Mitte des Rumpfs, z = Mitte des Sattels. s = Größe, damit Sättel auf jedem Tier gleich groß sind. */
export interface Sattelmass { y: number; z: number; s: number }
const SATTEL = (decke: string, saum: string, schmuck?: (k: Koerperform, z0: number, z1: number, a: number) => Teil[]) => (m: Sattelmass): Anbau[] => {
  const leder = '#7a4524', dunkel = '#57301a', { z, s } = m, z0 = z - .66 * s, z1 = z + .66 * s, A = 1.62;
  return [{ an: 'haut', teile: k => [{ g: k.stoff(z0, z1, -A, A, .035, 8, 18, true), f: decke }, ...[z0, z1 - .1 * s].map((q): Teil => ({ g: k.stoff(q, q + .1 * s, -A - .02, A + .02, .06, 1), f: saum })), ...[-1, 1].map((x): Teil => ({ g: k.stoff(z0, z1, x < 0 ? -A - .02 : A - .1, x < 0 ? -A + .1 : A + .02, .062, 8, 1), f: saum })), ...[-1, 1].map((x): Teil => ({ g: k.stoff(z - .24 * s, z + .34 * s, x < 0 ? -1.3 : .3, x < 0 ? -.3 : 1.3, .1 + .1 * Math.max(0, .62 - s), 8, 14), f: leder, f2: dunkel })), ...(schmuck?.(k, z0, z1, A) ?? [])] },
    { an: 'haut', teile: k => [-1, 1].flatMap((x): Teil[] => { const [px, py, pz] = k.punkt(x * 1.28, z + .16 * s, .13); return [{ g: walze(.022 * s, .022 * s, .34 * s, 5), f: dunkel, p: [px, py - .1 * s, pz] }, { g: ring(.12 * s, .03 * s, Math.PI * 2, 14), f: '#c9a24a', p: [px, py - .37 * s, pz], r: [0, Math.PI / 2, 0] }]; }) },
    { an: 'ruecken', teile: k => { const y = Math.max(k.punkt(0, z)[1], k.punkt(0, z - .3 * s)[1], k.punkt(0, z + .3 * s)[1]) + .07 * s; return [{ g: kugel(1, 16, 10), f: leder, f2: dunkel, p: [0, y, z], s: [.36 * s, .13 * s, .56 * s] }, { g: kugel(1, 12, 8), f: leder, p: [0, y + .16 * s, z - .48 * s], s: [.3 * s, .16 * s, .1 * s], r: [-.3, 0, 0] }, { g: kugel(1, 10, 8), f: leder, p: [0, y + .16 * s, z + .49 * s], s: [.13 * s, .15 * s, .1 * s] }]; } }];
};
/** Kopf eines Huftiers: stirn und nase = Mitte der Riemen, vorn = Neigung des Kopfes, max = weiter außen liegen Ohren und Geweih, hals = seitlicher Punkt für die Zügel. */
interface Kopfmass { /** Neigung des Riemens hinter den Augen, falls anders als vorn. */ oben?: number; stirn: P3; nase: P3; vorn: number; max: number; hals: P3 }
/** Zaumzeug für Pferd, Esel und Hirsch: Es liegt eng am Kopf und lässt die Augen frei. */
const HALFTER = (riemen: string, schmuck: string, glocken: boolean, q: Kopfmass, m: Sattelmass): Anbau[] => {
  const mitte: P3 = [0, (q.stirn[1] + q.nase[1]) / 2, (q.stirn[2] + q.nase[2]) / 2], oben = q.oben ?? q.vorn;
  /** Seitlicher Punkt am Kopf. t = 0: Riemen hinter den Augen, 1: Nasenriemen. */
  const seite = (k: Koerperform, t: number, x: number): P3 => { const l = k.ringPunkte([0, q.stirn[1] + (q.nase[1] - q.stirn[1]) * t, q.stirn[2] + (q.nase[2] - q.stirn[2]) * t], oben + (q.vorn - oben) * t, .03, q.max); return l[Math.round(l.length * (x > 0 ? .25 : .75)) % l.length]; };
  return [{ an: mitte, teile: k => [{ g: k.riemen(q.nase, q.vorn, .036, q.max), f: riemen }, { g: k.riemen(q.stirn, oben, .036, q.max), f: riemen }, ...[-1, 1].flatMap((x): Teil[] => { const a = seite(k, 0, x), b = seite(k, 1, x); return [{ g: straehne([0, .25, .5, .75, 1].map(t => [...seite(k, t, x), .034] as [number, number, number, number])), f: riemen }, { g: kugel(.06, 10, 8), f: schmuck, p: a }, { g: ring(.065, .02, Math.PI * 2, 14), f: schmuck, p: b, r: [0, Math.PI / 2, 0] }]; })] },
    { an: null, teile: k => [-1, 1].map((x): Teil => { const b = seite(k, 1, x), y = k.punkt(0, m.z + .5 * m.s)[1]; return { g: straehne([[...b, .026], [x * q.hals[0], q.hals[1], q.hals[2], .026], [x * .34, y + .1, m.z + .95 * m.s, .026], [x * .1, y + .22 * m.s, m.z + .52 * m.s, .026]]), f: riemen }; }) },
    ...(glocken ? [glockenband({ hals: [0, q.hals[1] - .42, q.hals[2] - .1], vorn: -.75, max: .95 }, riemen, schmuck)] : [])];
};
/** Halsgeschirr für Tiere mit Pfoten: Halsband, Bauchriemen und Griff bis zum Sattel. */
interface Halsmass { hals: P3; vorn: number; max: number }
const glockenband = (q: Halsmass, riemen: string, schmuck: string): Anbau => ({ an: 'haut', teile: k => { const l = k.ringPunkte(q.hals, q.vorn, .04, q.max, 30); return [{ g: schlauch(l, .055), f: riemen }, ...[-3, -2, -1, 0, 1, 2, 3].map((i): Teil => { const p = l[(15 + i * 2 + 30) % 30]; return { g: kugel(.085, 10, 8), f: schmuck, f2: '#a8762a', p: [p[0], p[1] - .06, p[2] + .06] }; })]; } });
const GESCHIRR = (riemen: string, schmuck: string, glocken: boolean, q: Halsmass, m: Sattelmass): Anbau[] => [
  glocken ? glockenband(q, riemen, schmuck) : { an: 'haut', teile: k => { const l = k.ringPunkte(q.hals, q.vorn, .04, q.max, 30), u = l[15]; return [{ g: schlauch(l, .06), f: riemen }, { g: kugel(.12, 12, 9), f: schmuck, p: [u[0], u[1], u[2] + .04], s: [1, 1, .6] }, ...[3, 27].map((i): Teil => ({ g: kugel(.07, 10, 8), f: schmuck, p: l[i] }))]; } },
  { an: 'haut', teile: k => [-1, 1].flatMap((x): Teil[] => { const l = k.ringPunkte(q.hals, q.vorn, .03, q.max, 30), a = l[x > 0 ? 8 : 22], b = k.punkt(x * 1.25, m.z + .95 * m.s, .05), c = k.punkt(x * 1.2, m.z + .62 * m.s, .07), o = l[x > 0 ? 3 : 27], y = k.punkt(0, m.z + .5 * m.s)[1]; return [{ g: straehne([[...a, .045], [...b, .045], [...c, .045]]), f: riemen }, { g: straehne([[...o, .03], [x * .2, Math.max(o[1], y) + .1, (o[2] + m.z + .5 * m.s) / 2, .03], [x * .08, y + .22 * m.s, m.z + .5 * m.s, .03]]), f: riemen }]; }) }];
/** Decke und Kissen für Reittiere, solange es noch keinen Sattel gibt. */
const POLSTER = (decke: string, saum: string) => (m: Sattelmass): Anbau[] => { const { z, s } = m, A = 1.5; return [{ an: 'haut', teile: k => [{ g: k.stoff(z - .55 * s, z + .55 * s, -A, A, .035), f: decke }, ...[z - .55 * s, z + .46 * s].map((q): Teil => ({ g: k.stoff(q, q + .09 * s, -A - .02, A + .02, .06, 1), f: saum }))] }, { an: 'ruecken', teile: k => { const y = k.punkt(0, z)[1] + .07 * s; return [{ g: kugel(1, 16, 10), f: decke, f2: saum, p: [0, y, z], s: [.42 * s, .13 * s, .5 * s] }, ...[-1, 1].map((x): Teil => ({ g: kugel(.07 * s, 8, 6), f: saum, p: [x * .42 * s, y, z] }))]; } }]; };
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

/** Der Bär entsteht aus dem Wolf: dicker Rumpf, Buckel, kräftige Beine, eigener runder Kopf und Stummelschwanz. */
const baerenform = (b: string, x: number, y: number, z: number): P3 | null => {
  if (b === 'Head' || /^(Ear|Tail[2-8])/.test(b)) return null; const st = THREE.MathUtils.smoothstep, links = Math.sign(x) || 1;
  if (/LowerLeg|^IK|^FF/.test(b)) { const v = z > 0, mx = .34 * links, mz = v ? (y < .25 ? 1.12 : .9) : y < .25 ? -.9 : -1.0, d = 1.55 + .15 * (1 - st(y, 0, .3)); return [mx * 1.35 + (x - mx) * d, y * (y < .25 ? 1.25 : 1), Math.max(-1.24, mz + (z - mz) * 1.4)]; }
  const k = st(y, .75, 1.5), beinX = .34 * links, breit = 1.5 + .14 * st(1.2 - Math.abs(z), 0, 1); if (/UpperLeg|^BackLeg|^FrontShoulder/.test(b)) { const q = beinX * 1.35 + (x - beinX) * 1.55; return [q + (x * breit - q) * k, y, z + (z - (z > 0 ? .98 : -.8)) * .35 * (1 - k)]; }
  const buckel = .3 * Math.exp(-(((z - .95) / .5) ** 2)), oben = st(y, 1.6, 2.2); return [x * breit, y + oben * (.26 + buckel) - (1 - st(y, 1.2, 1.75)) * .3, z];
};
/** Der Hase entsteht aus dem Fuchs: runder Rücken, kräftige Hinterläufe, eigener Kopf mit langen Ohren und Blume. So hängen die Beine wirklich am Körper. */
/** Das Geweih steht aufrecht, damit es beim Reiten nicht ins Gesicht ragt. */
const hirschform = (_b: string, x: number, y: number, z: number): P3 | null => {
  if (y < 4.02 || z < 0) return [x, y, z]; const w = .5 * THREE.MathUtils.smoothstep(y, 4.02, 4.45), dy = y - 4.1, dz = z - 2.2;
  return [x, 4.1 + dy * Math.cos(w) - dz * Math.sin(w), 2.2 + dz * Math.cos(w) + dy * Math.sin(w)];
};
const hasenform = (b: string, x: number, y: number, z: number): P3 | null => {
  if (/^(Head|Ear|Tail[2-8])/.test(b)) return null; const st = THREE.MathUtils.smoothstep, links = Math.sign(x) || 1;
  if (/LowerLeg|^IK|^FF/.test(b)) { const v = z > 0, mx = .33 * links, mz = v ? (y < .25 ? 1.15 : .93) : y < .25 ? -.85 : -1.1, d = v ? 1.2 : 1.45; return [mx * (v ? .95 : 1.25) + (x - mx) * d, y, mz + (z - mz) * (v ? 1.15 : y < .25 ? 1.7 : 1.35)]; }
  if (/^Back(UpperLeg|Leg|Shoulder)/.test(b)) { const q = .33 * links * 1.25 + (x - .33 * links) * 1.75, k = st(y, 1.3, 2); return [q + (x * 1.4 - q) * k, y + st(y, 1.7, 2.2) * .22, z + (z + .8) * .4 * (1 - k)]; }
  const bogen = .34 * Math.exp(-(((z + .45) / .6) ** 2)), oben = st(y, 1.6, 2.2); return [x * (1.25 + .15 * st(-z, -.4, .6)), y + oben * bogen - (1 - st(y, 1.35, 1.8)) * .16, z];
};
const HASENKOPF: Anbau[] = (() => { const f = '#c39a6d', f2 = '#a67d53', h = '#f7e8cd', K: P3 = [0, 2, 1.5]; return [
  { an: K, teile: [{ g: kugel(1, 18, 13), f, f2, p: [0, 2.42, 1.75], s: [.47, .47, .52] }, { g: kugel(1, 14, 10), f, f2, p: [0, 2.05, 1.38], s: [.4, .5, .42] }, { g: kugel(1, 14, 10), f: h, f2: '#e4cda6', p: [0, 2.24, 2.12], s: [.27, .2, .22] }, ...[-1, 1].flatMap((x): Teil[] => [{ g: kugel(1, 12, 9), f, f2, p: [x * .24, 2.3, 1.93], s: [.26, .25, .3] }, { g: kugel(1, 14, 12), f, f2, p: [x * .26, 3.32, 1.42], s: [.155, .66, .09], r: [-.3, 0, -x * .17] }, { g: kugel(1, 12, 10), f: '#eab8a0', p: [x * .265, 3.32, 1.49], s: [.09, .52, .05], r: [-.3, 0, -x * .17] }]), { g: kugel(1, 10, 8), f: '#c8606a', p: [0, 2.34, 2.33], s: [.07, .05, .05] }] },
  { an: K, ohneKontur: true, teile: [...[-1, 1].flatMap((x): Teil[] => [{ g: kugel(1, 12, 9), f: '#2a1712', p: [x * .34, 2.56, 2.03], s: [.075, .11, .075], r: [0, x * .7, 0] }, { g: kugel(.03, 7, 5), f: '#ffffff', p: [x * .37 + .01, 2.61, 2.1] }, ...[-.05, .05].map((y): Teil => ({ g: straehne([[x * .16, 2.26 + y * .4, 2.28, .009], [x * .5, 2.27 + y * 2, 2.2, .004]]), f: '#6b4a32' })), { g: straehne([[0, 2.2, 2.34, .011], [x * .08, 2.16, 2.32, .011], [x * .15, 2.19, 2.27, .006]]), f: '#6b4a32' }]), { g: kasten(.1, .1, .03), f: '#fffdf6', p: [0, 2.13, 2.3] }] },
  { an: [0, 1.95, -1.0], teile: [{ g: kugel(.26, 14, 10), f: '#fffaf0', f2: '#e4d6bf', p: [0, 2.06, -1.18] }] }, { an: [0, 1.4, .3], teile: [{ g: kugel(1, 14, 10), f: h, f2: '#e4cda6', p: [0, 1.5, .5], s: [.33, .24, .6] }] }]; })();
const BAERENKOPF: Anbau[] = (() => { const f = '#8a5a36', f2 = '#6b4226', h = '#c79a68', K: P3 = [0, 2.1, 1.5]; return [
  { an: K, teile: [{ g: kugel(1, 18, 13), f: '#8f5e39', f2, p: [0, 2.32, 1.9], s: [.6, .55, .58] }, { g: kugel(1, 16, 11), f, f2, p: [0, 2.12, 1.45], s: [.64, .62, .5] }, ...[-1, 1].flatMap((x): Teil[] => [{ g: kugel(1, 12, 9), f: '#8f5e39', f2, p: [x * .3, 2.14, 2.04], s: [.3, .28, .34] }, { g: kugel(1, 14, 10), f, f2, p: [x * .42, 2.8, 1.74], s: [.2, .21, .11], r: [0, x * .25, -x * .3] }, { g: kugel(1, 12, 8), f: h, p: [x * .425, 2.79, 1.82], s: [.12, .13, .06], r: [0, x * .25, -x * .3] }]), { g: kugel(1, 16, 11), f: h, f2: '#a87c50', p: [0, 2.13, 2.42], s: [.29, .23, .34] }, { g: kugel(1, 12, 9), f: '#2a1c17', p: [0, 2.26, 2.7], s: [.125, .09, .09] }] },
  { an: K, ohneKontur: true, teile: [...[-1, 1].flatMap((x): Teil[] => [{ g: kugel(1, 12, 9), f: '#fff6e6', p: [x * .245, 2.48, 2.36], s: [.09, .1, .06], r: [0, x * .4, 0] }, { g: kugel(1, 12, 9), f: '#2a1712', p: [x * .24, 2.475, 2.395], s: [.066, .08, .05], r: [0, x * .4, 0] }, { g: kugel(.022, 6, 5), f: '#ffffff', p: [x * .24 + .025, 2.51, 2.44] }, { g: kapsel(.022, .12), f: f2, p: [x * .25, 2.62, 2.33], r: [0, 0, Math.PI / 2 - x * .14] }, { g: straehne([[0, 2.07, 2.745, .014], [x * .07, 2.02, 2.72, .014], [x * .15, 2.05, 2.64, .008]]), f: '#4a2c20' }]), { g: straehne([[0, 2.18, 2.765, .014], [0, 2.07, 2.745, .014]]), f: '#4a2c20' }] },
  { an: [0, 1.95, -1.0], teile: [{ g: kugel(.21, 12, 9), f, f2, p: [0, 2.12, -1.14], s: [1, .95, .9] }] }]; })();

/** Felle des Reitpferds. Reihenfolge der Farben: siehe Namen der Farbflächen im Modell. */
export const FELLE: Record<string, { farben: Record<string, string>; anbau: Anbau[]; /** Farben der Decke ohne Sattel. */ polster?: [string, string]; /** Verformt das Modell. null = dieser Teil fällt weg. */ form?: (knochen: string, x: number, y: number, z: number) => P3 | null }> = {
  braun: { farben: { Main: '#9a5a2e', Main_Dark: '#6f3f22', Main_Light: '#c08450', Hair: '#2c211d', Muzzle: '#3c2820', Hooves: '#5b4a3c' }, anbau: [...LOCKEN('#3a2a23', '#241a17')] },
  schwarz: { farben: { Main: '#34323c', Main_Dark: '#24232b', Main_Light: '#46434f', Hair: '#16151b', Muzzle: '#201e25', Hooves: '#5a5560' }, anbau: [...LOCKEN('#211f29', '#121117')] },
  schimmel: { farben: { Main: '#efeae0', Main_Dark: '#cfc7bd', Main_Light: '#fbf8f2', Hair: '#c9bfae', Muzzle: '#b59d90', Hooves: '#7d6f60' }, anbau: [...LOCKEN('#ddd3c2', '#bfb3a0')] },
  einhorn: { farben: { Main: '#fbf9ff', Main_Dark: '#dcd6ea', Main_Light: '#ffffff', Hair: '#e2bd6a', Muzzle: '#dcb9bd', Hooves: '#d9ab45' }, anbau: [...LOCKEN('#f0d288', '#d6a94e'), ...HORN] },
  fluegel: { farben: { Main: '#fffafc', Main_Dark: '#eed9e4', Main_Light: '#ffffff', Hair: '#f0a9c4', Muzzle: '#e6b9c4', Hooves: '#e4b64c' }, anbau: [...LOCKEN('#f7b9d0', '#dc86ab')] },
  fuchs: { farben: {}, anbau: [], polster: ['#355c7d', '#e4b64c'] },
  wolf: { farben: { Main: '#5b585d', Main_Light: '#98928a', Nose: '#1d1a1c', Eyes_Black: '#d8a62c' }, anbau: [], polster: ['#a8332f', '#f4f1e6'] },
  esel: { farben: {}, anbau: [], polster: ['#5f7d4a', '#e4b64c'] },
  hase: { farben: { Main: '#8f6a45', Main_Light: '#b39670', Black: '#8f6a45', Grey: '#8f6a45' }, anbau: HASENKOPF, form: hasenform },
  baer: { farben: { Main: '#6e4628', Main_Light: '#875a36', Nose: '#2a1c17', Eyes_Black: '#2a1c17' }, anbau: BAERENKOPF, polster: ['#c8506e', '#fff0ea'], form: baerenform },
  hirsch: { farben: {}, form: hirschform, polster: ['#7a2f38', '#e4b64c'], anbau: [{ an: [0, 3.1, 1.7], teile: [{ g: ring(1, .11, Math.PI * 2, 22), f: '#f0c65a', f2: '#b98526', p: [0, 3.2, 1.72], r: [.75, 0, 0], s: [.5, .62, .6] }] }] },
  geissenmutter: ziegenFell('#b9ada0', '#6d5f55', '#ddd3c6', '#a83f38', true),
  ...Object.fromEntries(BAENDER.map((b, i) => ['geisslein' + i, ziegenFell(['#b9b2a8', '#a08062', '#bdb5aa', '#8d735c', '#b8a990', '#948c86', '#c0bab2'][i], '#77685c', '#dbd4ca', b)])),
  hund: { farben: { Main: '#6f4a30', Main_Light: '#d9b27a', Nose: '#1d1a1c', Eyes_Black: '#2c1c12' }, anbau: [...[-1, 1].map((s): Anbau => ({ an: [0, 2.35, 1.85], teile: [{ g: kugel(1, 12, 9), f: '#5a3a26', f2: '#3f281a', p: [s * .37, 2.08, 1.8], s: [.09, .38, .2], r: [.1, 0, s * .22] }] })), { an: [0, 1.75, 1.35], teile: [{ g: ring(.37, .07, Math.PI * 2, 20), f: '#a8332f', p: [0, 1.9, 1.32], r: [1.05, 0, 0], s: [1, 1.15, 1] }, { g: kugel(.1, 10, 8), f: '#e4b64c', p: [0, 1.6, 1.62] }] }] },
  grau: { farben: { Main: '#4c4a4e', Main_Light: '#8d877f', Nose: '#1d1a1c', Eyes_Black: '#d8a62c' }, anbau: [] },
};
/** Ausrüstung für Pferde. Kennungen wie in inhalte/geschenke.yaml. */
const reihe = (k: Koerperform, z: number[], a: number[], f: string[], r: number, dick = .07): Teil[] => z.flatMap((q, i) => a.flatMap((w, j) => [-1, 1].map((x): Teil => ({ g: kugel(r, 9, 7), f: f[(i + j) % f.length], p: k.punkt(x * w, q, dick), s: [.8, .8, .8] })))), drei = (a: number, b: number, n = 4) => Array.from({ length: n }, (_, i) => a + (b - a) * (i + .5) / n);
const SAETTEL: Record<string, (m: Sattelmass) => Anbau[]> = {
  rot: SATTEL('#b5473c', '#e4b64c'), blau: SATTEL('#3b5fa3', '#dfe3ea', (k, a, b) => reihe(k, drei(a, b), [1.42], ['#dfe3ea'], .05 * k.m.s)), gold: SATTEL('#e4b64c', '#fff3c4', (k, a, b) => reihe(k, drei(a, b), [1.42], ['#c8443c', '#3f7fb0'], .065 * k.m.s)),
  lebkuchen: SATTEL('#b8733f', '#fffaf2', (k, a, b) => reihe(k, drei(a, b), [1.42], ['#e2574a', '#fffaf2', '#f0c65a', '#7fb356'], .075 * k.m.s)), rosen: SATTEL('#c8506e', '#ffd9e0', (k, a, b) => [...reihe(k, drei(a, b), [1.4], ['#ffb3c4', '#fff0ea'], .085 * k.m.s), ...reihe(k, drei(a, b, 5), [1.52], ['#6fa04a'], .05 * k.m.s)]),
};
const ZAEUME: Record<string, [string, string, boolean]> = { leder: ['#6a3d20', '#c9a24a', false], gloecke: ['#a8332f', '#f0c65a', true], goldzaum: ['#e0b040', '#c8443c', false] };
/** Tiere, die einen tragen. sitz = Höhe der Sitzfläche und knochen = Höhe des Rückenknochens im Modell, vorn und hint = Stellung der Beine. y und z = Mitte des Rumpfs und des Sattels. kopf (Hufe) oder hals (Pfoten) = Lage des Zaumzeugs. */
export const REITTIER: Record<string, { art: string; mass: number; sitz: number; knochen: number; vorn: number; hint: number; rueck: number; zurueck?: number; y: number; z: number; kopf?: Kopfmass; hals?: Halsmass }> = {
  pferd: { art: 'pferd', mass: .47, sitz: 3.56, knochen: 2.75, vorn: 1.4, hint: -1.8, rueck: -.46, y: 2.72, z: .06, kopf: { stirn: [0, 4.0, 2.7], nase: [0, 3.73, 3.14], vorn: .95, oben: .3, max: .55, hals: [.5, 3.75, 1.75] } },
  hirsch: { art: 'hirsch', mass: .52, sitz: 3.18, knochen: 2.38, vorn: 1.19, hint: -1.51, rueck: -.42, zurueck: .35, y: 2.45, z: -.27, kopf: { oben: .15, stirn: [0, 3.72, 2.2], nase: [0, 3.55, 2.74], vorn: .55, max: .5, hals: [.52, 3.45, 1.75] } },
  esel: { art: 'esel', mass: .55, sitz: 2.98, knochen: 2.2, vorn: 1.1, hint: -1.47, rueck: -.42, y: 2.2, z: .02, kopf: { oben: .15, stirn: [0, 2.98, 2.2], nase: [0, 2.8, 2.7], vorn: .72, max: .5, hals: [.48, 2.95, 1.75] } },
  fuchs: { art: 'fuchs', mass: .68, sitz: 2.42, knochen: 1.86, vorn: 1.19, hint: -.89, rueck: -.5, y: 1.8, z: .1, hals: { hals: [0, 1.95, 1.42], vorn: -.35, max: .75 } },
  wolf: { art: 'wolf', mass: .72, sitz: 2.36, knochen: 1.86, vorn: 1.19, hint: -.89, rueck: -.5, y: 1.75, z: .1, hals: { hals: [0, 1.85, 1.3], vorn: -.35, max: .75 } },
  baer: { art: 'baer', mass: .8, sitz: 2.62, knochen: 1.86, vorn: 1.19, hint: -.89, rueck: -.5, y: 1.75, z: .1, hals: { hals: [0, 1.95, 1.36], vorn: -.35, max: 1.1 } },
};
/** Fell mit Ausrüstung, zum Beispiel „braun+rot+leder“ oder „fuchs+blau+gloecke“. */
const fellDaten = (k: string) => { const [f, s, z] = k.split('+'), e = FELLE[f]; if (!e) return undefined; const q = reittier(f), m: Sattelmass = { y: q.y, z: q.z, s: .47 / q.mass }, Z = ZAEUME[z]; return { farben: e.farben, form: e.form, mass: m, anbau: [...e.anbau, ...(SAETTEL[s]?.(m) ?? (e.polster ? POLSTER(...e.polster)(m) : [])), ...(!Z ? [] : q.kopf ? HALFTER(...Z, q.kopf, m) : GESCHIRR(...Z, q.hals!, m))] }; };
export const reittier = (fell: string) => REITTIER[fell.split('+')[0]] ?? REITTIER.pferd;
const TIERART: Record<string, { mass: number; schatten: number; hoehe: number; modell?: string; kopf?: number; fell?: string }> = {
  pferd: { mass: .47, schatten: .82, hoehe: 2.3 }, esel: { mass: .37, schatten: .55, hoehe: 1.5 }, kuh: { mass: .36, schatten: .8, hoehe: 1.7 }, reh: { mass: .3, schatten: .45, hoehe: 1.4 }, hirsch: { mass: .38, schatten: .6, hoehe: 2.2 }, fuchs: { mass: .28, schatten: .36, hoehe: .9 }, wolf: { mass: .5, schatten: .62, hoehe: 1.4 }, baer: { mass: .8, schatten: 1, hoehe: 2.3, modell: 'wolf', fell: 'baer' }, hase: { mass: .27, schatten: .42, hoehe: 1, modell: 'fuchs', fell: 'hase' },
  geiss: { mass: .33, schatten: .5, hoehe: 1.5, modell: 'reh' }, geisslein: { mass: .19, schatten: .3, hoehe: .8, modell: 'reh', kopf: 1.35 },
};
const SCHRITT = 2.45, GALOPP = 11.4; // Laufgeschwindigkeit der Animationen, am Huf gemessen (Modellmaß pro Sekunde)

let kontur: Record<string, THREE.Material> = {};
export const konturStoff = (bunt: boolean, dick = .03) => (kontur[bunt + '|' + dick] ??= (() => { const m = malen(new THREE.MeshBasicMaterial({ color: '#33211a', side: THREE.BackSide }), { immerBunt: bunt }), alt = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { alt.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += normal * ${dick.toFixed(4)};`); }; m.customProgramCacheKey = () => 'tierlinie' + bunt + dick; return m; })());

const netze = new Map<string, [THREE.BufferGeometry, THREE.BufferGeometry]>();
/** Färbt das Modell ein, baut Mähne, Sattel und Horn an und legt eine zweite, glatt gerundete Fassung für die Kontur an. */
function netz(art: string, fell: string, m: THREE.SkinnedMesh) {
  const k = art + '|' + fell; let e = netze.get(k); if (e) return e; const a = m.geometry.attributes, n = a.position.count, { teile, farben } = m.userData as { teile: string[]; farben: number[][] }, daten = fellDaten(fell), eigen: Record<string, string> = daten?.farben ?? {}, ton = teile.map((t, i) => eigen[t] ? new THREE.Color(eigen[t]).toArray() : farben[i]);
  const p: number[] = [], c: number[] = [], si: number[] = [], sw: number[] = []; let nor: number[] = [], ix = [...m.geometry.index!.array], ixK = [...ix]; const hell = art === 'pferd' ? 1 : 1.55;
  for (let i = 0; i < n; i++) { p.push(a.position.getX(i), a.position.getY(i), a.position.getZ(i)); nor.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); c.push(...ton[a._teil.getX(i)].map(v => Math.min(1, v * hell))); for (let j = 0; j < 4; j++) { si.push(a.skinIndex.getComponent(i, j)); sw.push(a.skinWeight.getComponent(i, j)); } }
  if (daten?.form) {
    const weg = new Set<number>(), alt = [...p]; for (let i = 0; i < n; i++) { let j = 0; for (let q = 1; q < 4; q++) if (sw[i * 4 + q] > sw[i * 4 + j]) j = q; const r = daten.form(m.skeleton.bones[si[i * 4 + j]].name.replace(/_\d+$/, ''), alt[i * 3], alt[i * 3 + 1], alt[i * 3 + 2]); if (r) for (let q = 0; q < 3; q++) p[i * 3 + q] = r[q]; else weg.add(i); }
    const rest: number[] = []; for (let i = 0; i < ix.length; i += 3) if (!(weg.has(ix[i]) && weg.has(ix[i + 1]) && weg.has(ix[i + 2]))) rest.push(ix[i], ix[i + 1], ix[i + 2]); ix = rest; ixK = [...rest];
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setIndex(ix); h.computeVertexNormals(); nor = [...h.attributes.normal.array]; h.dispose();
  }
  const leib = daten && new Koerperform(p.slice(), ix, daten.mass);
  for (const b of daten?.anbau ?? []) {
    const naechster = (x: number, y: number, z: number) => { let nah = 0, d = 1e9; for (let i = 0; i < n; i++) { const q = (p[i * 3] - x) ** 2 + (p[i * 3 + 1] - y) ** 2 + (p[i * 3 + 2] - z) ** 2; if (q < d) { d = q; nah = i; } } return nah; }, einer = b.an === 'ruecken' ? naechster(...leib!.punkt(0, leib!.m.z)) : b.an && b.an !== 'haut' ? naechster(...b.an) : -1;
    const g = bauen(typeof b.teile === 'function' ? b.teile(leib!) : b.teile), v = g.attributes, s = p.length / 3; for (let i = 0; i < v.position.count; i++) { p.push(v.position.getX(i), v.position.getY(i), v.position.getZ(i)); nor.push(v.normal.getX(i), v.normal.getY(i), v.normal.getZ(i)); c.push(v.color.getX(i), v.color.getY(i), v.color.getZ(i)); const nah = b.an === 'haut' ? naechster(v.position.getX(i), v.position.getY(i), v.position.getZ(i)) : einer < 0 ? naechster(0, v.position.getY(i) + (v.position.getZ(i) > 0 ? .12 : 0), v.position.getZ(i)) : einer; for (let j = 0; j < 4; j++) { si.push(si[nah * 4 + j]); sw.push(sw[nah * 4 + j]); } } for (const i of g.index!.array) { ix.push(s + i); if (!b.ohneKontur) ixK.push(s + i); } g.dispose();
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
    super(bunt, TIERART[art].schatten * (mass ?? TIERART[art].mass) / TIERART[art].mass); const d = TIERART[art], modell = this.modell = d.modell ?? art; fell = this.fell ||= d.fell ?? ''; this.mass = mass ?? d.mass; this.hoehe = d.hoehe * this.mass / d.mass; (this.children[0] as THREE.Mesh).scale.z = 1.9;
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
/** Der Hase aus dem Wettlauf, im Tal, im Labyrinth und auf der Karte. */
export const hase = () => { const h = new Tier('hase'); h.grast = false; return h; };
