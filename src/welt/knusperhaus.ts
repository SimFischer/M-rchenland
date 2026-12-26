// Das Knusperhaus von außen: Brot und Lebkuchen, ein Dach aus Keksen, Fenster aus Zucker. Türe und Lichter sind eigene Teile.
import * as THREE from 'three';
import { bauen, drehform, kapsel, kasten, kugel, ring, walze, type Teil } from './formen';
import { farbMat } from './material';

type P3 = [number, number, number]; const pi = Math.PI;
export const BONBON = ['#e2475a', '#f2b632', '#5fae5a', '#4a9fc4', '#b26ac0', '#f08a3c'], ZUCKER = '#fffaf2', TEIG = '#b8733f', TEIG2 = '#8d5229', SCHOKO = '#5f3520', SCHOKO2 = '#432416';
/** Zuckerstange: rot-weiß geringelt, oben gebogen. */
export function zuckerstange(x: number, z: number, h: number, r = .1, s = 1): Teil[] {
  const l: Teil[] = [], n = Math.round(h / .16); for (let i = 0; i < n; i++) l.push({ g: walze(r, r, h / n * 1.02, 10), f: i % 2 ? '#fff4ec' : '#d8323f', p: [x, (i + .5) * h / n, z] });
  for (let i = 0; i < 7; i++) { const a = (i + .5) / 7 * pi, R = r * 2.4; l.push({ g: walze(r, r, R * pi / 7 * 1.15, 10), f: i % 2 ? '#d8323f' : '#fff4ec', p: [x + s * (R - Math.cos(a) * R), h + Math.sin(a) * R, z], r: [0, 0, s * -a] }); } return l;
}
export function lutscher(x: number, z: number, h: number, r: number, f: string, d = 0): Teil[] {
  const c = Math.cos(d), s = Math.sin(d); return [{ g: walze(.035, .04, h, 7), f: '#fffaf0', p: [x, h / 2, z] }, { g: walze(r, r, .1, 24), f, p: [x, h + r * .8, z], r: [pi / 2, 0, d] }, ...[.78, .5, .22].flatMap((q): Teil[] => [-1, 1].map(v => ({ g: ring(r * q, r * .07, pi * 1.7, 22), f: '#fffaf0', p: [x + s * v * .055, h + r * .8, z + c * v * .055] as P3, r: [0, d, q * 7] as P3 }))), { g: kugel(.07, 8, 6), f: '#fffaf0', p: [x, h + .04, z] }];
}
/** Lebkuchenmännchen, auch als Zaunlatte. */
export function lebkuchenmann(x: number, z: number, g = 1, d = 0, y = 0): Teil[] {
  const c = Math.cos(d), s = Math.sin(d), q = (a: number, b: number, v = 0): P3 => [x + (a * c + v * s) * g, y + b * g, z + (-a * s + v * c) * g];
  return [{ g: kugel(.2 * g, 14, 10), f: TEIG, f2: TEIG2, p: q(0, .86), s: [1, 1, .4], r: [0, d, 0] }, { g: kapsel(.16 * g, .26 * g), f: TEIG, f2: TEIG2, p: q(0, .48), r: [0, d, 0], s: [1, 1, .5] }, ...[-1, 1].flatMap((v): Teil[] => [{ g: kapsel(.08 * g, .24 * g), f: TEIG, p: q(v * .25, .58), r: [0, d, v * 1.15], s: [1, 1, .75] }, { g: kapsel(.09 * g, .24 * g), f: TEIG2, p: q(v * .12, .17), r: [0, d, v * .2], s: [1, 1, .75] }, { g: kugel(.024 * g, 6, 5), f: SCHOKO2, p: q(v * .07, .9, .085) }, { g: kugel(.03 * g, 6, 5), f: ZUCKER, p: q(v * .37, .67, .05) }, { g: kugel(.03 * g, 6, 5), f: ZUCKER, p: q(v * .15, .05, .06) }]), ...[0, 1, 2].map((i): Teil => ({ g: kugel(.032 * g, 7, 5), f: BONBON[i], p: q(0, .6 - i * .12, .09) })), ...[-1, 0, 1].map((i): Teil => ({ g: kugel(.018 * g, 5, 4), f: ZUCKER, p: q(i * .05, .79 - (1 - Math.abs(i)) * .018, .085) }))];
}
/** Halbe Breite, halbe Tiefe, Wandhöhe, Dachhöhe */
export const HAUS = { a: 2.6, t: 2.1, h: 2.35, d: 3.3 };
export interface Knusperhaus { gruppe: THREE.Group; tuer: THREE.Object3D; licht: THREE.MeshLambertMaterial; schornstein: THREE.Vector3 }
export function knusperhausBauen(): Knusperhaus {
  const { a, t, h, d } = HAUS, l: Teil[] = [], licht: Teil[] = [], G = new THREE.Group(), us = a + .55, lang = Math.hypot(us, d), wi = Math.atan2(d, us), hy = h - .1;
  // Wände aus Lebkuchen, unten ein Sockel aus Brot
  const form = new THREE.Shape([[-a, 0], [a, 0], [a, h], [0, h + d * a / us], [-a, h]].map(([x, y]) => new THREE.Vector2(x, y))), k = new THREE.ExtrudeGeometry(form, { depth: t * 2, bevelEnabled: false }); k.translate(0, 0, -t); l.push({ g: k, f: TEIG, f2: TEIG2 });
  for (let i = 0; i < 9; i++) { const x = -a + .3 + i * .58; for (const s of [-1, 1]) if (s < 0 || Math.abs(x) > .9) l.push({ g: kugel(.33, 12, 8), f: '#d99a55', f2: '#a8683a', p: [x, .14, s * t], s: [1, .75, .5] }); } for (let i = 0; i < 7; i++) for (const s of [-1, 1]) l.push({ g: kugel(.34, 12, 8), f: '#d99a55', f2: '#a8683a', p: [s * a, .14, -t + .3 + i * .6], s: [.5, .75, 1] });
  // Dach aus runden Keksen mit Zuckerguss
  for (const s of [-1, 1]) {
    l.push({ g: kasten(lang, .16, t * 2 + .9), f: SCHOKO, f2: SCHOKO2, p: [s * us / 2, hy + d / 2, 0], r: [0, 0, -s * wi] });
    for (let r = 0; r < 8; r++) for (let i = 0; i < 7; i++) { const q = (r + .55) / 8, x = s * us * q, y = hy + d * (1 - q), n = .15 + (r % 2) * .02, z = -t - .2 + (i + (r % 2) * .5) * .71; if (z > t + .42) continue; const f = ['#e0a35a', '#d18f48', '#f0b8c4', '#e0a35a', '#7a4527'][(r * 3 + i * 2) % 5]; l.push({ g: walze(.36, .38, .1, 14), f, p: [x + s * Math.sin(wi) * n, y + Math.cos(wi) * n, z], r: [0, 0, -s * (wi - .1)] }, ...((r + i) % 2 ? [0, 1, 2].map((m): Teil => ({ g: kugel(.05, 6, 5), f: f === '#7a4527' ? ZUCKER : BONBON[(r + i + m) % 6], p: [x + s * Math.sin(wi) * (n + .06) + s * Math.cos(wi) * Math.cos(m * 2.1) * .15, y + Math.cos(wi) * (n + .06) - Math.sin(wi) * Math.cos(m * 2.1) * .15, z + Math.sin(m * 2.1) * .15] })) : [])); }
    // Zuckerguss tropft von der Traufe
    for (let i = 0; i < 17; i++) { const z = -t - .4 + i * (t * 2 + .8) / 16, L = .1 + (i * 7 % 5) * .06; l.push({ g: kugel(.13, 9, 7), f: ZUCKER, f2: '#e3e4ee', p: [s * (us + .04), hy + .04, z], s: [1, .8, 1.1] }, { g: kapsel(.055, L), f: ZUCKER, f2: '#e3e4ee', p: [s * (us + .06), hy - .08 - L / 2, z] }); }
    // Guss und Bonbons am Giebel, vorn und hinten
    for (const v of [-1, 1]) for (let i = 0; i < 15; i++) { const q = (i + .4) / 15, x = s * us * q, y = hy + d * (1 - q), z = v * (t + .46); l.push({ g: kugel(.15, 9, 7), f: ZUCKER, f2: '#e3e4ee', p: [x, y + .02, z], s: [1.15, 1, .8] }); if (v > 0 && i % 2) l.push({ g: kugel(.11, 10, 7), f: BONBON[(i >> 1) % 6], p: [x, y + .06, z + .12] }); }
    // Ecken aus Zuckerstangen
    l.push(...zuckerstange(s * (a + .02), t + .06, h - .25, .12, -s).slice(0, Math.round((h - .25) / .16)));
  }
  for (let i = 0; i < 12; i++) l.push({ g: kugel(.19, 10, 8), f: ZUCKER, f2: '#e3e4ee', p: [0, hy + d + .14, -t - .4 + i * (t * 2 + .8) / 11], s: [1.3, .8, 1.1] }); for (let i = 0; i < 6; i++) l.push({ g: drehform([[.17, 0], [.15, .16], [.06, .25], [.001, .26]], 12), f: BONBON[i], p: [0, hy + d + .22, -t - .1 + i * .86] });
  // Schornstein aus Waffeln
  const sx = 1.55, sz = -.8, sy = hy + d * (1 - sx / us); l.push({ g: kasten(.62, 1.7, .62), f: '#e6b469', f2: '#c48a42', p: [sx, sy + .55, sz] }, ...[0, 1, 2, 3].flatMap((i): Teil[] => [{ g: kasten(.66, .05, .66), f: '#b97a36', p: [sx, sy + .1 + i * .36, sz] }]), { g: kasten(.8, .16, .8), f: ZUCKER, p: [sx, sy + 1.42, sz] }, ...[-.25, 0, .25].map((x, i): Teil => ({ g: kapsel(.06, .14 + i * .05), f: ZUCKER, p: [sx + x, sy + 1.28, sz + .38] })));
  // Fenster aus Zucker
  const fenster = (x: number, y: number, z: number, r: number, dreh: number) => { const e = new THREE.Euler(0, dreh, 0), p = (u: number, v: number, w: number): P3 => { const q = new THREE.Vector3(u, v, w).applyEuler(e); return [x + q.x, y + q.y, z + q.z]; }; licht.push({ g: walze(r, r, .05, 24), f: '#ffe9a0', f2: '#ffc65a', p: p(0, 0, .02), r: [pi / 2, 0, dreh] }); l.push({ g: kasten(r * 2, .06, .08), f: ZUCKER, p: p(0, 0, .05), r: [0, dreh, 0] }, { g: kasten(.06, r * 2, .08), f: ZUCKER, p: p(0, 0, .05), r: [0, dreh, 0] }, ...Array.from({ length: 14 }, (_, i): Teil => ({ g: kugel(.085, 8, 6), f: i % 2 ? ZUCKER : BONBON[(i >> 1) % 6], p: p(Math.cos(i * .449) * (r + .05), Math.sin(i * .449) * (r + .05), .06) }))); };
  fenster(-1.72, 1.4, t, .42, 0); fenster(1.72, 1.4, t, .42, 0); fenster(0, h + 1.25, t, .46, 0); for (const z of [-.9, .9]) { fenster(a, 1.45, z, .4, pi / 2); fenster(-a, 1.45, z, .4, -pi / 2); }
  for (const x of [-1.72, 1.72]) l.push({ g: kasten(1.05, .22, .3), f: '#e6b469', f2: '#b97a36', p: [x, .82, t + .16] }, ...[0, 1, 2, 3].map((i): Teil => ({ g: drehform([[.11, 0], [.1, .1], [.04, .17], [.001, .18]], 10), f: BONBON[(i + (x > 0 ? 2 : 0)) % 6], p: [x - .36 + i * .24, .92, t + .18] })));
  // Eingang: Schokoladentür zwischen Zuckerstangen, darüber eine Brezel
  l.push({ g: kasten(1.24, 2.02, .1), f: '#2a1810', p: [0, 1.0, t + .005] }, ...zuckerstange(-.82, t + .34, 1.95, .1, 1), ...zuckerstange(.82, t + .34, 1.95, .1, -1), { g: kasten(1.9, .14, .7), f: '#e6b469', f2: '#b97a36', p: [0, .02, t + .42] }, { g: walze(.86, .9, .16, 24), f: '#d18f48', f2: '#a8683a', p: [0, -.02, t + 1.0] });
  l.push({ g: ring(.16, .05, pi * 2, 18), f: '#a05a28', p: [-.15, 2.62, t + .1] }, { g: ring(.16, .05, pi * 2, 18), f: '#a05a28', p: [.15, 2.62, t + .1] }, { g: ring(.27, .05, pi, 18), f: '#a05a28', p: [0, 2.6, t + .1], r: [0, 0, pi] }, ...[0, 1, 2, 3, 4, 5, 6].map((i): Teil => ({ g: kugel(.022, 5, 4), f: ZUCKER, p: [-.27 + i * .09, 2.6 + Math.sin(i * 2.3) * .14, t + .16] })));
  for (let i = 0; i < 9; i++) l.push({ g: kugel(.09, 8, 6), f: ZUCKER, p: [Math.cos(i / 8 * pi) * .72, 2.02 + Math.sin(i / 8 * pi) * .2, t + .08] });
  const m = new THREE.Mesh(bauen(l), farbMat()); m.castShadow = m.receiveShadow = true; G.add(m); const lm = farbMat({}, { emissive: '#ffcf6a', emissiveIntensity: .25 }) as THREE.MeshLambertMaterial; G.add(new THREE.Mesh(bauen(licht), lm));
  // Türblatt mit Angel links
  const tuer = new THREE.Group(), tb: Teil[] = [{ g: kasten(1.16, 1.96, .1), f: SCHOKO, f2: SCHOKO2, p: [.58, .98, 0] }]; for (let r = 0; r < 4; r++) for (let i = 0; i < 2; i++) tb.push({ g: kasten(.46, .38, .06), f: '#7a4527', f2: '#5f3520', p: [.32 + i * .52, .28 + r * .46, .06] }); tb.push({ g: kugel(.07, 10, 8), f: BONBON[1], p: [1.04, 1, .12] }); const tm = new THREE.Mesh(bauen(tb), farbMat()); tm.castShadow = true; tuer.add(tm); tuer.position.set(-.58, 0, t + .1); G.add(tuer);
  return { gruppe: G, tuer, licht: lm, schornstein: new THREE.Vector3(sx, sy + 1.6, sz) };
}
/** Garten: Lutscher, Bonbonbüsche, Lebkuchenzaun und ein Weg aus Keksen. Koordinaten vom Haus aus. */
export function knuspergarten(h: (x: number, z: number) => number): Teil[] {
  const l: Teil[] = [], setze = (t: Teil[], x: number, z: number) => { const y = h(x, z); for (const q of t) l.push({ ...q, p: [q.p![0], q.p![1] + y, q.p![2]] }); };
  [[3.6, 3.3, 1.3, .42], [4.4, 2.4, 1.75, .5], [5.0, 3.7, 1.1, .36], [5.4, 1.6, 1.4, .42], [-3.7, 2.7, 1.5, .44], [-4.4, 1.5, 1.15, .36]].forEach(([x, z, H, r], i) => setze(lutscher(x, z, H, r, BONBON[i % 6], .2 * (i % 3 - 1)), x, z));
  for (let i = 0; i < 13; i++) { const s = i % 2 ? 1 : -1, x = s * (1.3 + (i >> 1) * .42), z = 3.0 + Math.sin(i * 2.2) * .22, y = h(x, z); if (i > 9) continue; l.push({ g: drehform([[.24, 0], [.23, .18], [.12, .34], [.001, .37]], 12), f: BONBON[i % 6], p: [x, y, z] }, ...[0, 1, 2, 3, 4].map((k): Teil => ({ g: kugel(.022, 5, 4), f: ZUCKER, p: [x + Math.cos(k * 1.3) * .17, y + .24, z + Math.sin(k * 1.3) * .17] }))); }
  for (let i = 0; i < 6; i++) { setze(lebkuchenmann(-2.1 - i * .78, 4.9 - i * .12, .95, .06), -2.1 - i * .78, 4.9); if (i < 5) setze(lebkuchenmann(2.4 + i * .78, 5.1 - i * .12, .95, -.06), 2.4 + i * .78, 5.1); }
  for (let i = 0; i < 6; i++) { const x = Math.sin(i * 1.9) * .28 - i * .16, z = 4.2 + i * .82, y = h(x, z); l.push({ g: walze(.36, .38, .08, 14), f: i % 2 ? '#e0a35a' : '#d18f48', f2: '#a8683a', p: [x, y + .02, z] }, ...[0, 1, 2, 3].map((k): Teil => ({ g: kugel(.04, 6, 4), f: SCHOKO, p: [x + Math.cos(k * 1.6 + i) * .19, y + .065, z + Math.sin(k * 1.6 + i) * .19] }))); }
  return l;
}
