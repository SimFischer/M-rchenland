// Dornröschens Schloss: Türme mit geschwungenen Dächern, Spitzbogenfenster, Rosenfenster und Freitreppe. Die Vorderseite zeigt nach +z, die Tür liegt bei z = 0.
import { ROSENFARBEN, rosenTeile } from './rosen';
import * as THREE from 'three';
import { bauen, drehform, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
import { farbMat } from './material';

type P3 = [number, number, number]; const pi = Math.PI, STEIN = '#fbeedb', STEIN2 = '#d3b7a4', SIMS = '#fff8ea', SIMS2 = '#dcc4a8', GOLD = '#ffd45e', GOLD2 = '#b98526', DACH = ['#7f93d8', '#46548f'];
/** Punkt auf einem Kreis um (x, z), a = 0 zeigt nach vorn. */
const rund = (x: number, z: number, r: number, a: number, y: number): P3 => [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
/** Spitzbogenfenster: heller Rahmen, leuchtende Scheibe und ein Kreuz. */
export function fenster(l: Teil[], licht: Teil[], p: P3, a: number, s = 1) {
  const v = (dx: number, dy: number, dz: number): P3 => [p[0] + Math.cos(a) * dx * s + Math.sin(a) * dz * s, p[1] + dy * s, p[2] - Math.sin(a) * dx * s + Math.cos(a) * dz * s], r: P3 = [0, a, 0];
  l.push({ g: kasten(.86 * s, 1.3 * s, .16 * s), f: SIMS, f2: SIMS2, p: v(0, 0, 0), r }, { g: kegel(.61 * s, .78 * s, 4), f: SIMS, p: v(0, 1.03, 0), r: [0, a + pi / 4, 0], s: [1, 1, .19] }, { g: kasten(1.06 * s, .13 * s, .34 * s), f: SIMS, f2: SIMS2, p: v(0, -.68, .04), r }, { g: kasten(.05 * s, 1.5 * s, .05 * s), f: GOLD2, p: v(0, .16, .13), r }, { g: kasten(.6 * s, .05 * s, .05 * s), f: GOLD2, p: v(0, .3, .13), r });
  licht.push({ g: kasten(.6 * s, 1.2 * s, .06 * s), f: '#ffe9a8', f2: '#ffb84a', p: v(0, 0, .08), r }, { g: kegel(.43 * s, .56 * s, 4), f: '#fff3c4', p: v(0, .87, .08), r: [0, a + pi / 4, 0], s: [1, 1, .1] });
}
const spitze = (l: Teil[], x: number, y: number, z: number, g = 1, fahne = '') => { l.push({ g: kugel(.17 * g, 9, 7), f: GOLD, f2: GOLD2, p: [x, y + .1 * g, z] }, { g: walze(.025 * g, .05 * g, 1.3 * g, 6), f: GOLD, f2: GOLD2, p: [x, y + .8 * g, z] }, { g: kugel(.08 * g, 8, 6), f: GOLD, p: [x, y + 1.5 * g, z] }); if (fahne) l.push({ g: new THREE.ConeGeometry(.36 * g, 1.3 * g, 3).rotateZ(-pi / 2), f: fahne, f2: fahne, p: [x + .68 * g, y + 1.12 * g, z], s: [1, .8, .06] }); };
const reif = (r: number, d: number, n: number) => new THREE.TorusGeometry(r, d, 4, n);
/** Ein runder Turm. reihen = Höhen der Fensterreihen, winkel = Richtungen der Fenster. */
export function turm(l: Teil[], licht: Teil[], x: number, z: number, r: number, h: number, dach: number, reihen: number[], winkel = [0], fahne = '', y0 = 0) {
  const n = 20; l.push({ g: walze(r, r * 1.05, h, n), f: STEIN, f2: STEIN2, p: [x, y0 + h / 2, z] }); if (!y0) l.push({ g: drehform([[r * 1.32, -.6], [r * 1.3, .35], [r * 1.12, .7], [r, .8]], n), f: SIMS, f2: '#b9a08e', p: [x, 0, z] });
  for (const q of [h * .42, h * .74]) l.push({ g: reif(r * 1.02, .09, n), f: SIMS, p: [x, y0 + q, z], r: [pi / 2, 0, 0] });
  // Ausladender Kranz mit kleinen Stützen und Zinnen
  l.push({ g: drehform([[r, 0], [r * 1.16, .45], [r * 1.2, .6], [r * 1.2, 1.25], [r * 1.08, 1.25]], n), f: SIMS, f2: SIMS2, p: [x, y0 + h - .5, z] }); const m = Math.max(8, Math.round(r * 5)); for (let i = 0; i < m; i++) { const a = i / m * pi * 2; l.push({ g: kegel(.13, .5, 5), f: SIMS2, f2: '#b39a86', p: rund(x, z, r * 1.07, a, y0 + h - .55), r: [pi, 0, 0] }, { g: kasten(r * .3, .42, .2), f: SIMS, f2: SIMS2, p: rund(x, z, r * 1.13, a, y0 + h + .92), r: [0, a, 0] }); }
  const d = y0 + h + .7; l.push({ g: drehform([[r * 1.16, 0], [r * 1.04, .12], [r * .82, dach * .22], [r * .52, dach * .5], [r * .24, dach * .78], [.05, dach], [.001, dach]], n), f: DACH[0], f2: DACH[1], p: [x, d, z] }, { g: reif(r * 1.12, .07, n), f: GOLD, f2: GOLD2, p: [x, d + .06, z], r: [pi / 2, 0, 0] }, { g: reif(r * .54, .05, 12), f: GOLD, f2: GOLD2, p: [x, d + dach * .48, z], r: [pi / 2, 0, 0] });
  for (let i = 0; i < 12; i++) { const a = i / 12 * pi * 2; for (const [k, q] of [[.12, .95], [.32, .73]]) l.push({ g: new THREE.OctahedronGeometry(r * .18, 0), f: i % 2 ? '#98a9e4' : '#6a7cc0', p: rund(x, z, r * q, a + (k > .2 ? .26 : 0), d + dach * k), s: [1.1, .5, .5], r: [-.5, a, 0] }); }
  spitze(l, x, d + dach - .05, z, Math.max(.7, Math.min(1.3, r * .5)), fahne); for (const y of reihen) for (const a of winkel) fenster(l, licht, rund(x, z, r * 1.0, a, y0 + y), a, Math.min(1.15, .5 + r * .22));
}
const giebel = (l: Teil[], x: number, y: number, z: number, b: number, h: number, t: number) => { l.push({ g: new THREE.CylinderGeometry(1, 1, t, 3).rotateX(-pi / 2), f: STEIN, f2: '#e6cdb8', p: [x, y + h / 3, z], s: [b / 1.732, h / 1.5, 1] }); const w = Math.atan2(h, b / 2), L = Math.hypot(h, b / 2) + .5; for (const s of [-1, 1]) l.push({ g: kasten(L, .26, t + .7), f: DACH[0], f2: DACH[1], p: [x + s * (b / 4 + .05), y + h / 2 + .12, z], r: [0, 0, -s * w] }, { g: kasten(L, .16, .16), f: GOLD, f2: GOLD2, p: [x + s * (b / 4 + .05), y + h / 2 + .24, z + t / 2 + .36], r: [0, 0, -s * w] }); };
const rosenbusch = (l: Teil[], p: P3, i: number, g = 1) => { l.push({ g: new THREE.IcosahedronGeometry(.34 * g, 0), f: ['#6f9a4c', '#83ab58', '#5c8a45'][i % 3], f2: '#3d6a3a', p, r: [i, i * 1.7, 0] }); if (i % 2) l.push(...rosenTeile([p[0], p[1] + .06, p[2] + .3 * g], [Math.sin(i) * .3, .2, 1], .19 * g, ROSENFARBEN[i % 3], { fein: false, blatt: false })); };
/** Freitreppe: fünf Stufen, je .2 hoch. */
export const TREPPE = { stufen: 5, hoch: .2, tief: .42 };
/** Alle Bauteile: l = Mauern und Dächer, w = leuchtende Fenster, t = Tür. */
export function schlossTeile() {
  const l: Teil[] = [], w: Teil[] = [];
  // Flügel und Mittelbau
  l.push({ g: kasten(20, 9, 6), f: STEIN, f2: STEIN2, p: [0, 4.5, -3.6] }, { g: kasten(20.4, .36, 6.4), f: SIMS, f2: SIMS2, p: [0, 5, -3.6] }, { g: kasten(20.5, .45, 6.5), f: SIMS, f2: SIMS2, p: [0, 9.1, -3.6] }, { g: kasten(20.3, .8, 6.3), f: SIMS2, f2: '#b39a86', p: [0, .2, -3.6] });
  for (const s of [-1, 1]) l.push({ g: kasten(20.4, .3, 5), f: DACH[0], f2: DACH[1], p: [0, 11, -3.6 + s * 1.75], r: [s * .86, 0, 0] }); l.push({ g: kasten(20.4, .2, .2), f: GOLD, f2: GOLD2, p: [0, 12.85, -3.6] }); for (let i = 0; i < 21; i++) l.push({ g: kegel(.09, .5, 5), f: GOLD, f2: GOLD2, p: [-10 + i, 13.15, -3.6] });
  for (const x of [-7.9, -5.9, 5.9, 7.9]) { fenster(l, w, [x, 2.9, -.55], 0, 1.05); fenster(l, w, [x, 6.9, -.55], 0, 1.05); } for (const x of [-6.9, 6.9]) { l.push({ g: kasten(1.3, 1.1, 1), f: STEIN, f2: STEIN2, p: [x, 10.4, -.9] }, { g: kegel(1.05, 1.5, 4), f: DACH[0], f2: DACH[1], p: [x, 11.7, -.9], r: [0, pi / 4, 0], s: [1, 1, .8] }); fenster(l, w, [x, 10.3, -.38], 0, .55); spitze(l, x, 12.4, -.9, .5); }
  l.push({ g: kasten(6.6, 10.6, 3), f: STEIN, f2: STEIN2, p: [0, 5.3, -1.5] }, { g: kasten(6.9, .4, 3.3), f: SIMS, f2: SIMS2, p: [0, 10.5, -1.5] }, { g: kasten(6.8, .3, 3.2), f: SIMS, f2: SIMS2, p: [0, 5.1, -1.5] }); giebel(l, 0, 10.6, -1.5, 6.6, 4.4, 3); spitze(l, 0, 15.1, .1, .9);
  // Rosenfenster: zwölf Blätter wie die zwölf goldenen Teller
  for (let i = 0; i < 28; i++) { const a = i / 28 * pi * 2; l.push({ g: kugel(.13, 7, 5), f: i % 2 ? GOLD : SIMS, f2: GOLD2, p: [Math.sin(a) * 1.62, 7.75 + Math.cos(a) * 1.62, .06] }); } l.push({ g: ring(1.48, .1, pi * 2, 34), f: SIMS, p: [0, 7.75, .05] }, { g: ring(.42, .06, pi * 2, 18), f: GOLD, p: [0, 7.75, .1] }); for (let i = 0; i < 12; i++) { const a = i / 12 * pi * 2; l.push({ g: kasten(.06, 1.08, .06), f: GOLD, p: [Math.sin(a) * .94, 7.75 + Math.cos(a) * .94, .09], r: [0, 0, -a] }); w.push({ g: kugel(.3, 9, 6), f: ['#ff8aa0', '#ffd45e', '#8fd0ff'][i % 3], p: [Math.sin(a + .26) * .98, 7.75 + Math.cos(a + .26) * .98, .04], s: [.72, 1.45, .2], r: [0, 0, -a - .26] }); } w.push({ g: walze(.4, .4, .08, 18), f: '#fff3c4', p: [0, 7.75, .05], r: [pi / 2, 0, 0] }); fenster(l, w, [0, 11.6, .05], 0, .8);
  // Portal mit gestaffeltem Bogen und Flügeltür
  for (const [R, z, f] of [[1.72, .06, SIMS], [1.45, .02, SIMS2], [1.2, -.02, SIMS]] as [number, number, string][]) { l.push({ g: new THREE.TorusGeometry(R, .15, 7, 20, pi), f, f2: SIMS2, p: [0, 2.9, z] }, ...[-1, 1].map((s): Teil => ({ g: walze(.13, .15, 2.1, 10), f, f2: SIMS2, p: [s * R, 1.95, z] }))); } l.push({ g: kegel(2.3, 1.5, 3), f: SIMS, f2: SIMS2, p: [0, 5.0, .02], s: [1, 1, .08], r: [0, pi, 0] });
  const t: Teil[] = [...[-1, 1].flatMap((s): Teil[] => [...[0, 1, 2].map((i): Teil => ({ g: kasten(.34, 2 + Math.cos((i + .5) * .42) * 1.02, .12), f: i % 2 ? '#9a5f3c' : '#85502f', f2: '#5f3724', p: [s * (.19 + i * .35), .9 + (2 + Math.cos((i + .5) * .42) * 1.02) / 2, 0] })), ...[1.5, 2.5].map((y): Teil => ({ g: kasten(.85, .08, .05), f: GOLD, f2: GOLD2, p: [s * .55, y, .08] })), { g: ring(.13, .03, pi * 2, 14), f: GOLD, p: [s * .24, 2, .11] }, ...rosenTeile([s * .62, 2, .12], [0, 0, 1], .17, ROSENFARBEN[0])])];
  for (let i = 0; i < TREPPE.stufen; i++) { const n = TREPPE.stufen - i; l.push({ g: kasten(4.4 + i * .5, TREPPE.hoch, n ? 1.1 + i * TREPPE.tief : 1), f: SIMS, f2: '#c9b09a', p: [0, 1 - TREPPE.hoch * (i + .5), (1.1 + i * TREPPE.tief) / 2] }); } l.push({ g: kasten(3.2, 1, .6), f: SIMS2, p: [0, .5, -.1] });
  for (const s of [-1, 1]) { l.push({ g: kasten(.7, 1.5, 2.7), f: STEIN, f2: STEIN2, p: [s * 3.5, .75, 1.35] }, { g: kasten(.9, .16, 2.9), f: SIMS, p: [s * 3.5, 1.56, 1.35] }, { g: walze(.3, .18, .5, 12), f: SIMS, f2: SIMS2, p: [s * 3.5, 1.88, 2.3] }); for (let i = 0; i < 7; i++) rosenbusch(l, [s * 3.5 + Math.sin(i * 2.4) * .22, 2.2 + (i % 3) * .12, 2.3 + Math.cos(i * 2.4) * .22], i, .8); }
  // Schlanke Strebetürmchen neben dem Mittelbau, Ecktürme und dahinter der Bergfried
  for (const s of [-1, 1]) { turm(l, w, s * 3.75, -.5, .72, 11, 4.2, [3, 7.6], [0]); turm(l, w, s * 10.4, -2.4, 2.35, 14, 7.6, [3.4, 7.6, 11.6], [-.75 * s, .05 * s], s > 0 ? '#e2475f' : '#ffd45e'); turm(l, w, s * 14.6, -6.6, 1.55, 9.6, 5, [6], [0]); }
  turm(l, w, 0, -9.6, 3.3, 23, 10.5, [15.2, 19.8], [-.7, 0, .7], '#e2475f'); turm(l, w, -5.8, -8.4, 1.75, 18.6, 7.2, [14.6], [-.3, .4], '#ffd45e'); turm(l, w, 6.6, -10, 2.1, 27.5, 8.6, [17, 21, 25], [-.4, .3], '#8fd0ff'); turm(l, w, 3.1, -7.2, .95, 5.4, 3.6, [3], [.3], '', 16.2); l.push({ g: kegel(1, 2.2, 14), f: STEIN2, f2: '#b39a86', p: [3.1, 15.2, -7.2], r: [pi, 0, 0] });
  // Kletterrosen
  for (const s of [-1, 1]) for (let i = 0; i < 46; i++) { const t = i / 46; rosenbusch(l, [s * (4.75 + Math.sin(i * 1.9) * .35 + t * t * 4.2), .3 + t * 5.6 + Math.sin(i * .8) * .25, -.42], i, 1.05); }
  return { l, w, t };
}
export function schlossfassade() {
  const G = new THREE.Group(), { l, w, t } = schlossTeile(), tuer = new THREE.Mesh(bauen(t), farbMat()); tuer.position.z = -.05; G.add(tuer); const m = new THREE.Mesh(bauen(l), farbMat()); m.castShadow = m.receiveShadow = true; G.add(m); const licht = farbMat({}, { emissive: '#ffb648', emissiveIntensity: .25 }) as THREE.MeshLambertMaterial; G.add(new THREE.Mesh(bauen(w), licht)); return { gruppe: G, licht, tuer };
}
/** Dasselbe Schloss für den Horizont: ohne die kleinen Verzierungen, die man von weitem nicht sieht. */
export function schlossVonFern() { const { l, w, t } = schlossTeile(), grob = l.filter(q => { q.g.computeBoundingSphere(); const s = typeof q.s === 'number' ? q.s : Math.max(...(q.s ?? [1])); return q.g.boundingSphere!.radius * s > .62; }); return bauen([...grob, ...w, ...t]); }
/** Hofmauer mit Zinnen von a nach b. */
export function mauer(l: Teil[], ax: number, az: number, bx: number, bz: number, h: number) {
  const L = Math.hypot(bx - ax, bz - az), a = Math.atan2(-(bz - az), bx - ax), x = (ax + bx) / 2, z = (az + bz) / 2; l.push({ g: kasten(L, h, .9), f: '#f1dcc6', f2: '#b89f90', p: [x, h / 2, z], r: [0, a, 0] }, { g: kasten(L, .24, 1.25), f: SIMS, f2: SIMS2, p: [x, h, z], r: [0, a, 0] }); const n = Math.floor(L / 1.25);
  for (let i = 0; i < n; i++) { const t = (i + .5) / n; l.push({ g: kasten(.7, .62, .4), f: SIMS, f2: SIMS2, p: [ax + (bx - ax) * t, h + .42, az + (bz - az) * t], r: [0, a, 0] }); } for (let i = 0; i < L * 1.6; i++) { const t = (Math.sin(i * 12.9) * 43758.5 % 1 + 1) % 1, y = .4 + (Math.sin(i * 7.3) * 9182.3 % 1 + 1) % 1 * (h - .9); for (const s of [-1, 1]) l.push({ g: kasten(.6, .28, .06), f: ['#fbeedb', '#d9bfab', '#e8d0ba'][i % 3], f2: '#c4a998', p: [ax + (bx - ax) * t + Math.sin(a) * .46 * s, y, az + (bz - az) * t + Math.cos(a) * .46 * s], r: [0, a, 0] }); }
}
