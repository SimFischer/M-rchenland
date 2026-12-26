// Was die Wälder märchenhaft macht: alte Bäume mit Gesicht, Wurzelbögen, leuchtende Pilze, Pilzhäuser, der hohle Baum und die sieben Fundstücke.
import * as THREE from 'three';
import { bauen, drehform, kapsel, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
import { farbMat } from './material';
import { rundTextur } from './tal';

type P3 = [number, number, number]; const pi = Math.PI, R1 = '#7b5a43', R2 = '#4b372c', MOOS = '#8db257', MOOS2 = '#557f3c';
const rohr = (p: P3[], r: number, n = 22, k = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), n, r, k);
const wurzeln = (n: number, r: number, l: number, frei = -9, an = .7): Teil[] => Array.from({ length: n }, (_, i) => i / n * pi * 2 + .3).filter(a => Math.abs(Math.atan2(Math.sin(a - frei), Math.cos(a - frei))) > .75 || frei === -9).map((a, i): Teil => { const x = Math.sin(a), z = Math.cos(a), q = l * (.8 + (i % 3) * .2); return { g: rohr([[x * r * an, .9, z * r * an], [x * r * 1.15, .38, z * r * 1.15], [x * (r + q * .6), .16, z * (r + q * .6)], [x * (r + q) + z * .3, -.12, z * (r + q) - x * .3]], .2, 8, 6), f: R1, f2: R2 }; });
const krone = (y: number, g: number, bunt: string[], f2: string): Teil[] => ([[0, 1.7, 0, 1.9], [1.9, .7, .3, 1.45], [-1.9, .8, -.2, 1.5], [.4, .6, -1.8, 1.4], [-.5, 1, 1.5, 1.2], [1.1, 2.4, -.6, 1.3], [-1, 2.5, .3, 1.25]] as number[][]).map(([a, b, c, r], i): Teil => ({ g: new THREE.IcosahedronGeometry(r * g, 2), f: bunt[i % bunt.length], f2, p: [a * g, y + b * g, c * g], r: [i, i * 2, 0], s: [1, .82, 1] }));

/** Uralter Baum mit freundlichem, schläfrigem Gesicht. Es schaut nach +z. */
export function gesichtsbaum(abend = false) {
  const l: Teil[] = [{ g: drehform([[1.35, 0], [1.02, .45], [.86, 1.3], [.84, 2.3], [.95, 3.2], [.7, 4.2], [.4, 5]], 13), f: R1, f2: R2 }, ...wurzeln(8, 1.05, 1.3),
    ...([[1, .2, 1.9], [-1, .1, 2.1], [.2, -1, 1.6], [-.5, .5, 1.4]] as number[][]).map(([x, z, w]): Teil => ({ g: rohr([[x * .5, 3.1, z * .5], [x * w * .7, 4, z * w * .7], [x * w * 1.1, 5.1, z * w * 1.1]], .22, 8, 6), f: R1, f2: R2 })),
    ...krone(4.9, 1.12, abend ? ['#7fa85a', '#6d9a55'] : ['#a8cb5a', '#93bd4e', '#bcd566'], abend ? '#355f45' : '#4f8a3a')];
  // Gesicht: Brauen, Augen mit schweren Lidern, Knollennase, Mund und ein Bart aus Moos
  l.push({ g: kugel(.24, 12, 9), f: '#8e6b50', f2: R2, p: [0, 1.95, .98], s: [.85, 1.25, 1] }, { g: ring(.34, .05, pi, 14), f: '#2f211b', p: [0, 1.52, .87], r: [-.12, 0, pi], s: [1.1, .6, 1] });
  for (const s of [-1, 1]) l.push({ g: kugel(.2, 12, 9), f: '#33241d', p: [s * .37, 2.34, .73], s: [1.15, .85, .5], r: [0, s * .4, 0] }, { g: kugel(.13, 12, 9), f: '#ffd77a', p: [s * .37, 2.31, .8], s: [1, .8, .55], r: [0, s * .4, 0] }, { g: kugel(.06, 8, 6), f: '#2a1a12', p: [s * .355, 2.3, .87], s: [1, 1, .5] }, { g: kugel(.215, 12, 8), f: '#8e6b50', f2: '#6a4c3a', p: [s * .37, 2.44, .76], s: [1.1, .5, .6], r: [.2, s * .4, s * .12] }, { g: kapsel(.055, .34), f: R2, p: [s * .38, 2.66, .8], r: [0, s * .4, pi / 2 - s * .3] });
  for (let i = 0; i < 9; i++) { const x = (i - 4) * .1; l.push({ g: kegel(.085, .55 - Math.abs(x) * .6, 6), f: MOOS, f2: MOOS2, p: [x, 1.14 - Math.abs(i % 2) * .05, .95 - Math.abs(x) * .3], r: [pi - .1, 0, 0] }); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4 + 1.4, y = .5 + i * .38, r = y < .8 ? .95 : .82; if (Math.cos(a) > .5 && y > .9 && y < 3) continue; l.push({ g: kugel(.25, 8, 6), f: MOOS, f2: MOOS2, p: [Math.sin(a) * r, y, Math.cos(a) * r], s: [1.1, 1.35, .45], r: [0, a, 0] }); }
  return bauen(l);
}
/** Bogen aus zwei verschlungenen Wurzeln quer über einen Pfad (Spannweite entlang x). */
export function wurzelbogen() {
  const b = (o: number): P3[] => Array.from({ length: 11 }, (_, i) => { const a = i / 10 * pi, v = Math.sin(i * 1.5 + o) * .22; return [-Math.cos(a) * 2.35 + v * .5, Math.sin(a) * 3.75 - .3, v + (o ? .16 : -.12)]; });
  return bauen([{ g: rohr(b(0), .3, 34, 8), f: R1, f2: R2 }, { g: rohr(b(2.6), .2, 34, 7), f: '#87664c', f2: R2 }, ...[-1, 1].flatMap((s): Teil[] => [0, 1, 2].map(i => ({ g: rohr([[s * 2.3, .8, 0], [s * (2.6 + i * .15), .2, (i - 1) * .7], [s * (2.9 + i * .2), -.15, (i - 1) * 1.3]], .15, 7, 6), f: R1, f2: R2 }))),
    ...Array.from({ length: 13 }, (_, i): Teil => { const a = .5 + i / 12 * 2.14; return { g: kugel(.27, 8, 6), f: MOOS, f2: MOOS2, p: [-Math.cos(a) * 2.35, Math.sin(a) * 3.75 + .02, Math.sin(i * 2) * .14], s: [1.15, .5, 1.1], r: [0, 0, a - pi / 2] }; }),
    ...Array.from({ length: 9 }, (_, i): Teil => { const a = .85 + i / 8 * 1.44, h = .35 + (i * 7 % 4) * .14; return { g: walze(.012, .02, h, 4), f: '#7da34d', p: [-Math.cos(a) * 2.35, Math.sin(a) * 3.75 - .5 - h / 2, 0] }; })]);
}
/** Junge Tanne, deren Zweige bis zum Boden reichen. */
export const jungtanne = () => bauen([{ g: walze(.05, .09, .5, 6), f: R1, p: [0, .2, 0] }, ...[0, 1, 2, 3].map((i): Teil => ({ g: drehform([[.95 - i * .21, 0], [.8 - i * .19, .12], [.01, .95]], 9), f: ['#84b063', '#739f58'][i % 2], f2: '#335f42', p: [0, .28 + i * .5, 0], r: [0, i, 0] }))]);
/** Niedriger Strauch mit Heidelbeeren. */
export const beerenbusch = () => bauen([...([[0, .2, 0, .34], [.3, .16, .1, .25], [-.28, .17, .06, .26], [.03, .15, .3, .24]] as number[][]).map(([x, y, z, r], i): Teil => ({ g: new THREE.IcosahedronGeometry(r, 1), f: ['#6f9a4c', '#7fa956'][i % 2], f2: '#3d6a3a', p: [x, y, z], s: [1, .8, 1] })), ...Array.from({ length: 11 }, (_, i): Teil => { const a = i * 2.4, h = .2 + (i % 4) * .07; return { g: kugel(.036, 6, 5), f: ['#4a5fa8', '#6a7cc4'][i % 2], p: [Math.cos(a) * (.46 - h * .4), h, Math.sin(a) * (.44 - h * .4) + .05] }; })]);

const FARBEN = [['#8ff0e2', '#3fa7a8'], ['#c3a7ff', '#7458c0'], ['#a8f0a0', '#4aa06a']];
const leuchtpilz = (x: number, y: number, z: number, g: number, n: number): Teil[] => [{ g: walze(.05 * g, .075 * g, .36 * g, 7), f: '#f3f6ea', f2: '#b9d3cf', p: [x, y + .18 * g, z] }, { g: new THREE.SphereGeometry(.2 * g, 12, 7, 0, pi * 2, 0, pi / 2), f: FARBEN[n % 3][0], f2: FARBEN[n % 3][1], p: [x, y + .33 * g, z], s: [1, .85, 1] }, { g: walze(.19 * g, .05 * g, .05 * g, 10), f: '#eafff8', p: [x, y + .31 * g, z] }];
/** Alle Leuchtpilze einer Gegend in einem Stück, dazu ihr Schein. */
export function leuchtpilze(orte: [number, number, number][], h: (x: number, z: number) => number) {
  const G = new THREE.Group(), l: Teil[] = [], s: number[] = []; orte.forEach(([x, z, g], i) => { for (let k = 0; k < 3; k++) { const a = i * 1.7 + k * 2.1, r = k ? .24 * g : 0, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; l.push(...leuchtpilz(X, h(X, Z) - .03, Z, g * (k ? .55 : 1), i)); } s.push(x, h(x, z) + .3 * g, z); });
  G.add(new THREE.Mesh(bauen(l), farbMat({}, { emissive: '#4fd6c8', emissiveIntensity: .3 }))); const p = new THREE.BufferGeometry(); p.setAttribute('position', new THREE.Float32BufferAttribute(s, 3)); const m = new THREE.PointsMaterial({ size: 1.7, map: rundTextur(), color: '#7fe9dc', transparent: true, opacity: .3, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), schein = new THREE.Points(p, m); schein.visible = false; G.add(schein);
  return { gruppe: G, an(v: boolean) { schein.visible = v; }, puls(t: number) { m.opacity = .3 + Math.sin(t * 1.3) * .09; } };
}
/** Wohnhaus in einem Fliegenpilz, etwa zwei Meter hoch. Die Tür zeigt nach +z. */
export function pilzhaus(hut: string, hut2: string): { fest: THREE.BufferGeometry; licht: THREE.BufferGeometry } {
  const fenster = [-1, 1].map((s): Teil => ({ g: walze(.14, .14, .05, 14), f: '#ffe08a', p: [s * .42, .98, .42], r: [pi / 2, 0, -s * .78] }));
  return { licht: bauen(fenster), fest: bauen([{ g: drehform([[.78, 0], [.64, .2], [.55, .7], [.5, 1.2], [.6, 1.42]], 18), f: '#fbf1da', f2: '#d8c39c' }, { g: drehform([[.55, 1.3], [1.3, 1.22], [1.36, 1.32], [1.15, 1.72], [.7, 2.05], [.001, 2.18]], 24), f: hut, f2: hut2 }, { g: walze(1.28, .55, .06, 24), f: '#f2dfb8', p: [0, 1.27, 0] },
    ...Array.from({ length: 11 }, (_, i): Teil => { const a = i * 2.4, r = .35 + (i % 4) * .25, y = 2.15 - r * r * .47; return { g: kugel(.1 + (i % 3) * .03, 8, 6), f: '#fff7e6', p: [Math.sin(a) * r, y, Math.cos(a) * r], s: [1, .4, 1], r: [Math.cos(a) * r * .7, 0, -Math.sin(a) * r * .7] }; }),
    { g: kasten(.4, .62, .08), f: '#8a5a38', f2: '#6a4027', p: [0, .4, .6] }, { g: walze(.2, .2, .08, 16), f: '#8a5a38', p: [0, .71, .58], r: [pi / 2, 0, 0] }, { g: kugel(.03, 8, 6), f: '#e4b64c', p: [.12, .42, .66] }, { g: kasten(.6, .07, .3), f: '#a59a8b', p: [0, .03, .78] }, ...fenster.map((q): Teil => ({ g: ring(.15, .025, pi * 2, 16), f: '#8a5a38', p: [q.p![0] * 1.03, q.p![1], q.p![2] * 1.05], r: [0, Math.sign(q.p![0]) * .78, 0] })), { g: walze(.08, .1, .45, 8), f: '#a59a8b', p: [.55, 2, -.3] }]) };
}
/** Der hohle Baum. Der Eingang zeigt nach +z, innen ist Platz für ein Kind. */
export const HOHL = { r: 2.05, spalt: .5 };
export function hohlerBaum() {
  const a = HOHL.spalt, w = pi * 2 - a * 2, L = (p: P3[] | [number, number][], von = 0, bis = pi * 2, n = 22) => new THREE.LatheGeometry((p as [number, number][]).map(q => new THREE.Vector2(q[0], q[1])), n, von, bis);
  return bauen([{ g: L([[2.75, -.1], [2.35, .5], [2.15, 1.4], [2.1, 2.7]], a, w), f: R1, f2: R2 }, { g: L([[2.1, 2.7], [2.2, 3.6], [1.8, 4.7], [1.1, 5.6]]), f: '#83634a', f2: R1 }, { g: L([[1.8, 2.7], [1.82, 1.4], [1.85, -.1]], a, w), f: '#c39a6a', f2: '#8a6545' }, { g: L([[.001, 4.1], [1.1, 3.8], [1.8, 2.7]]), f: '#8a6545', f2: '#c39a6a' }, { g: L([[1.8, 2.7], [2.1, 2.7]], a - .4, w + .8), f: R2 },
    ...[-1, 1].map((s): Teil => ({ g: rohr([[s * 1.35, -.2, 2.1], [s * 1.02, .8, 1.78], [s * .98, 1.9, 1.74], [s * .55, 2.75, 1.98], [0, 2.95, 2.05]], .2, 16, 7), f: '#87664c', f2: R2 })), ...wurzeln(11, 2.2, 1.7, 0, .98),
    ...([[1, .3, 2.6], [-1, .1, 2.8], [.1, -1, 2.4]] as number[][]).map(([x, z, q]): Teil => ({ g: rohr([[x * 1.2, 4.2, z * 1.2], [x * q * .8, 5.3, z * q * .8], [x * q * 1.15, 6.6, z * q * 1.15]], .32, 8, 7), f: R1, f2: R2 })), ...krone(6.2, 1.45, ['#7fa85a', '#6d9a55', '#8fb463'], '#355f45'),
    ...Array.from({ length: 14 }, (_, i): Teil => { const b = .9 + i * .45, y = .5 + (i * 5 % 9) * .4; return { g: kugel(.34, 8, 6), f: MOOS, f2: MOOS2, p: [Math.sin(b) * 2.14, y, Math.cos(b) * 2.14], s: [1.1, 1.3, .35], r: [0, b, 0] }; }),
    // Innen: ein Lager aus Laub, ein Mantel aus vielerlei Fell am Haken, ein Hocker
    { g: kugel(.75, 14, 8), f: '#c98f4a', f2: '#8a5a30', p: [-.75, .02, -.75], s: [1.15, .3, .8], r: [0, .7, 0] }, ...Array.from({ length: 20 }, (_, i): Teil => ({ g: kugel(.13, 7, 5), f: ['#a8835c', '#e0d2ba', '#6f5442', '#c9a06c', '#8f8a86'][i % 5], p: [1.0 + (i % 4) * .13 - .1, 1.72 - Math.floor(i / 4) * .2, -1.32 + (i % 4) * .15], s: [1, 1.1, .5], r: [0, -.75, 0] })), { g: kugel(.05, 8, 6), f: '#e4b64c', p: [1.18, 1.9, -1.2] }, { g: walze(.3, .24, .42, 12), f: '#8a6545', f2: '#5f4430', p: [.55, .2, -.35] }, { g: walze(.31, .31, .05, 14), f: '#dcb988', p: [.55, .42, -.35] }]);
}

/** Flache Form aus Punkten, nach beiden Seiten leicht gerundet. */
const platte = (p: [number, number][], d: number, rund = .012) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(new THREE.SplineCurve(p.map(q => new THREE.Vector2(...q))).getPoints(p.length * 4)), { depth: d, bevelEnabled: true, bevelSize: rund, bevelThickness: rund, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -d / 2); return g; };
/** Die sieben verlorenen Dinge auf einem kleinen Moosstein. Mit einer unbekannten Kennung entsteht nur der Stein. */
export function fundstueck(id: string): THREE.Mesh {
  const G = '#ffcf4a', G2 = '#c98a1e', l: Record<string, () => Teil[]> = {
    spule: () => [{ g: walze(.13, .13, .04, 16), f: '#a5764a', p: [0, .06, 0] }, { g: walze(.13, .13, .04, 16), f: '#a5764a', p: [0, .4, 0] }, { g: walze(.035, .035, .5, 8), f: '#7a5233', p: [0, .24, 0] }, ...[0, 1, 2, 3, 4, 5].map((i): Teil => ({ g: ring(.075 + Math.sin(i / 5 * pi) * .03, .03, pi * 2, 16), f: i % 2 ? '#f4efe2' : '#dfe6ee', p: [0, .11 + i * .05, 0], r: [pi / 2, 0, 0] }))],
    apfel: () => [{ g: new THREE.SphereGeometry(.19, 18, 14, 0, pi), f: '#d42f35', f2: '#9a1c28', p: [0, .2, 0], s: [1.05, .92, 1.05] }, { g: new THREE.SphereGeometry(.19, 18, 14, pi, pi), f: '#fbf3e2', f2: '#e5d5b2', p: [0, .2, 0], s: [1.05, .92, 1.05] }, { g: walze(.012, .016, .13, 6), f: '#6a4427', p: [0, .42, 0], r: [0, 0, .2] }, { g: kugel(.06, 8, 6), f: '#6fa84a', p: [.07, .43, 0], s: [1.3, .25, .7], r: [0, 0, .4] }],
    feder: () => [{ g: platte([[0, .1], [-.1, .2], [-.15, .36], [-.12, .53], [.02, .7], [.09, .56], [.1, .38], [.07, .22], [0, .1]], .012), f: G, f2: '#e59a22', r: [0, 0, -.25] }, { g: walze(.008, .016, .72, 6), f: '#fff1b8', p: [.075, .33, 0], r: [0, 0, -.25] }, ...Array.from({ length: 10 }, (_, i): Teil => { const s = i % 2 ? 1 : -1, y = .22 + Math.floor(i / 2) * .085; return { g: walze(.005, .005, .11, 4), f: '#c98a1e', p: [s * .045 + y * .25, y + .03, .018], r: [0, 0, -.25 - s * .9] }; })],
    schuh: () => [{ g: platte([[-.2, .16], [-.215, .24], [-.17, .225], [-.08, .15], [.05, .1], [.14, .115], [.23, .075], [.245, .03], [.2, .012], [.08, .015], [-.03, .05], [-.13, .1], [-.2, .16]], .085, .022), f: G, f2: G2 }, { g: kegel(.032, .15, 8), f: G2, p: [-.185, .075, 0], r: [pi, 0, 0] }, { g: kugel(.075, 12, 8), f: '#7a4a1c', p: [-.09, .178, 0], s: [1.25, .3, .55], r: [0, 0, -.55] }, { g: kugel(.03, 10, 8), f: '#fff4c8', p: [.12, .145, 0] }, ...[0, 1, 2, 3, 4].map((i): Teil => ({ g: kugel(.014, 6, 5), f: '#fff4c8', p: [.12 + Math.cos(i * 1.257) * .036, .14, Math.sin(i * 1.257) * .036] }))],
    taler: () => [0, 1, 2, 3, 4].map((i): Teil => ({ g: walze(.12, .12, .03, 20), f: G, f2: G2, p: i < 3 ? [i * .02, .03 + i * .035, i * .015] : [i === 3 ? .2 : -.16, .06, .1], r: i < 3 ? [0, 0, 0] : [.9, i, 0] })),
    topf: () => [{ g: drehform([[.001, .06], [.15, .07], [.2, .18], [.17, .33], [.2, .37]], 18), f: '#a5563c', f2: '#6f3626' }, { g: walze(.165, .165, .02, 18), f: '#f4dc9a', p: [0, .32, 0] }, ...[-1, 1].map((s): Teil => ({ g: ring(.06, .02, pi * 2, 12), f: '#7f4230', p: [s * .21, .24, 0] })), ...[0, 1, 2].map((i): Teil => ({ g: walze(.02, .02, .09, 6), f: '#5a2c20', p: [Math.cos(i * 2.1) * .11, .04, Math.sin(i * 2.1) * .11] })), { g: kugel(.05, 8, 6), f: '#f4dc9a', p: [.17, .33, .09], s: [.8, 1.4, .8] }],
    nuss: () => [{ g: new THREE.SphereGeometry(.2, 16, 9, 0, pi * 2, pi / 2, pi / 2), f: '#a9794b', f2: '#6f4a2c', p: [0, .2, 0], s: [1, .85, 1.25] }, { g: ring(.2, .018, pi * 2, 20), f: '#d2a670', p: [0, .2, 0], r: [pi / 2, 0, 0], s: [1, 1.25, 1] }, ...([[G, -.08], ['#dfe7f2', 0], ['#5d6fc0', .08]] as [string, number][]).map(([f, z]): Teil => ({ g: kugel(.1, 10, 7), f, p: [0, .22, z], s: [1.25, .5, .5] })), ...[0, 1, 2, 3].map((i): Teil => ({ g: kugel(.014, 6, 5), f: '#fff7c8', p: [-.08 + i * .055, .275, .085 + (i % 2) * .02] }))],
  };
  return new THREE.Mesh(bauen([{ g: new THREE.IcosahedronGeometry(.3, 1), f: '#a59f8f', f2: '#7a746a', p: [0, -.02, 0], s: [1.15, .5, 1.1] }, { g: kugel(.24, 10, 7), f: MOOS, f2: MOOS2, p: [0, .06, 0], s: [1.1, .35, 1.05] }, ...(l[id]?.() ?? []).map((t): Teil => ({ ...t, p: [t.p?.[0] ?? 0, (t.p?.[1] ?? 0) + .1, t.p?.[2] ?? 0] }))]), farbMat({ immerBunt: true }));
}
/** Kleine Lichter, die über der Feenlichtung im Kreis tanzen. */
export function feenlichter(x: number, y: number, z: number, n = 26) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, i) => [[1, .85, .5], [.6, 1, .95], [.95, .7, 1]][i % 3]).flat(), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ size: .42, map: rundTextur(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); p.frustumCulled = false; p.visible = false;
  return { punkte: p, tanzen(t: number) { if (!p.visible) return; const a = g.attributes.position as THREE.BufferAttribute; for (let i = 0; i < n; i++) { const w = t * (.35 + (i % 3) * .12) * (i % 2 ? 1 : -1) + i * 2.4, r = 1.6 + (i % 5) * .75; a.setXYZ(i, x + Math.cos(w) * r, y + 1 + (i % 4) * .55 + Math.sin(t * 1.4 + i) * .4, z + Math.sin(w) * r); } a.needsUpdate = true; } };
}
