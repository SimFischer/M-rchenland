// Der Ziegenhof: Wiese in einem kleinen Kessel, Geißenhaus, Stall, neun Verstecke und die drei Tore des Märchens.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { bauen, drehform, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
import { farbMat, pinselTextur, u } from './material';
import { Moebel } from './moebel';
import { abstand, busch, einzelGeo, grasbueschel, himmelBauen, kurve, laubbaum, rausch, rundTextur, schlossBauen, stoff, stoffeLeeren, stufe, tanne, torBauen, wasserStoff, type Hindernis, type Quader } from './tal';

type P3 = [number, number, number]; const pi = Math.PI;
export const HOF = {
  tal: new THREE.Vector2(0, 30), wald: new THREE.Vector2(31, 2), haus: new THREE.Vector2(-8.5, -9.5), stall: new THREE.Vector2(9.5, -9.5), mutter: new THREE.Vector2(2.4, 7.4),
  /** Reihenfolge wie „suchen > orte“ in der Inhaltsdatei. */
  verstecke: [[-4.8, -4.4], [0, -4.6], [4.8, -4.4], [-4.9, 0], [0, 0], [4.8, .2], [-4.8, 4.6], [0, 4.6], [4.8, 4.6]] as [number, number][],
  tore: [-3, 0, 3], torZ: -17, mitte: new THREE.Vector2(0, -4), rand: 40,
};
export const HOFWEG = kurve([[0, 40], [0, 30], [1.2, 22], [-.8, 15], [.5, 9.5], [7, 8.2], [14, 6.6], [22, 3.4], [31, 2], [42, 1]], 90);
const PFADE = [kurve([[.5, 9.5], [-2.4, 6], [-2.4, -3], [-1.5, -10], [0, -17], [0, -22]], 40), kurve([[-2.4, -4], [-5.5, -6.2], [-8.5, -6.8]], 12), kurve([[2.4, 7], [2.5, -3], [5.6, -6.4], [9.5, -7]], 20)];
const N = 104, GR = 130, feld = new Float32Array((N + 1) * (N + 1)); let fertig = false;
function roh(x: number, z: number) {
  const r = Math.hypot(x, z - HOF.mitte.y), eben = Math.min(stufe(17, 26, Math.hypot(x, z)), .2 + .8 * stufe(1.5, 6, abstand(HOFWEG, x, z)));
  return ((rausch(x * .06 + 3, z * .06 + 8) - .5) * 2 + (rausch(x * .16, z * .16) - .5) * .5) * eben + stufe(33, 60, r) * (9 + rausch(x * .05 + 2, z * .05) * 12) * (.35 + .65 * stufe(2, 9, abstand(HOFWEG, x, z)));
}
const fuellen = () => { if (fertig) return; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) feld[j * (N + 1) + i] = roh(-GR / 2 + i * GR / N, -GR / 2 + j * GR / N); fertig = true; };
export function hofHoehe(x: number, z: number) {
  fuellen(); const a = THREE.MathUtils.clamp((x + GR / 2) / GR * N, 0, N - .001), b = THREE.MathUtils.clamp((z + GR / 2) / GR * N, 0, N - .001), i = a | 0, j = b | 0, p = a - i, q = b - j, n = N + 1, A = feld[j * n + i], B = feld[j * n + i + 1], C = feld[(j + 1) * n + i], D = feld[(j + 1) * n + i + 1];
  return p + q < 1 ? A + (B - A) * p + (C - A) * q : D + (C - D) * (1 - p) + (B - D) * (1 - q);
}
export function hofGelaende() { fuellen(); const n = N + 1, p = new Float32Array(n * n * 3), i: number[] = []; for (let b = 0; b <= N; b++) for (let a = 0; a <= N; a++) { const k = b * n + a; p.set([-GR / 2 + a * GR / N, feld[k], -GR / 2 + b * GR / N], k * 3); if (a < N && b < N) i.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); } return { p, i }; }

const heu = '#e6c566', heu2 = '#b98f38', holz = '#8c5f38', holz2 = '#6a4427', hell = '#b98852';
/** Verstreute Halme machen aus einer glatten Form einen Haufen Heu. */
const halme = (n: number, r: P3, m: P3): Teil[] => Array.from({ length: n }, (_, i) => { const a = i * 2.4, h = (i * 7 % n) / n, q = Math.sqrt(1 - h * h * .8); return { g: walze(.012, .012, .42, 3), f: i % 3 ? heu : '#f2dc92', p: [m[0] + Math.cos(a) * r[0] * q, m[1] + h * r[1], m[2] + Math.sin(a) * r[2] * q], r: [Math.sin(i * 3.1) * 1.3, a, Math.cos(i * 1.7) * 1.3] }; });
/** Ein liegender oder stehender Strohballen mit zwei Schnüren. */
const ballen = (x: number, y: number, z: number, d = 0): Teil[] => [{ g: kasten(1.3, .72, .8), f: heu, f2: heu2, p: [x, y + .36, z], r: [0, d, 0] }, ...[-.32, .32].map((s): Teil => ({ g: kasten(.05, .75, .83), f: '#8a5a32', p: [x + Math.cos(d) * s, y + .36, z - Math.sin(d) * s], r: [0, d, 0] }))];
const fass = (x: number, y: number, z: number): Teil[] => [{ g: drehform([[.001, 0], [.36, 0], [.46, .3], [.48, .5], [.46, .72], [.37, 1], [.33, 1], [.32, .93], [.001, .93]], 18), f: '#a9794a', f2: '#74502f', p: [x, y, z] }, ...[.2, .8].map((h): Teil => ({ g: ring(.445, .025, pi * 2, 20), f: '#6b7078', p: [x, y + h, z], r: [pi / 2, 0, 0] }))];
function verstecke(): Teil[][] {
  const brunnen: Teil[] = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++) { const a = (i + (r % 2) * .5) / 12 * pi * 2; brunnen.push({ g: new THREE.DodecahedronGeometry(.24, 0), f: ['#c4b69f', '#b0a28e', '#cfc2ab', '#a59a8b'][(i * 5 + r * 3) % 4], p: [Math.cos(a) * .84, .12 + r * .25, Math.sin(a) * .84], r: [0, -a, 0], s: [.8, .66, 1.05] }); }
  brunnen.push({ g: ring(.85, .11, pi * 2, 24), f: '#d8ccb4', p: [0, .84, 0], r: [pi / 2, 0, 0], s: [1, 1, .6] }, ...[-1, 1].map((s): Teil => ({ g: walze(.06, .07, 2, 8), f: holz2, p: [s * .92, 1.3, 0] })), { g: walze(.07, .07, 1.9, 8), f: holz, p: [0, 1.95, 0], r: [0, 0, pi / 2] }, ...[-1, 1].map((s): Teil => ({ g: kasten(2.4, .08, .95), f: '#b5553f', f2: '#8d3f30', p: [0, 2.42, s * .36], r: [s * .62, 0, 0] })), { g: walze(.014, .014, .85, 5), f: '#d9c08c', p: [0, 1.5, 0] }, { g: drehform([[.001, 0], [.13, 0], [.17, .26], [.15, .26], [.001, .05]], 14), f: '#b0793f', f2: '#7d5128', p: [0, .92, 0] });
  const scheite: Teil[] = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - (r > 2 ? 1 : 0); i++) scheite.push({ g: walze(.125, .125, .9, 8), f: ['#9a6b42', '#8a5d39', '#a9794a'][(i + r) % 3], p: [-.72 + i * .27 + (r % 2) * .12, .13 + r * .22, 0], r: [pi / 2, 0, 0] }, { g: walze(.1, .1, .93, 8), f: '#e6c594', p: [-.72 + i * .27 + (r % 2) * .12, .13 + r * .22, 0], r: [pi / 2, 0, 0] });
  const stall: Teil[] = [{ g: kasten(1.5, .85, 1), f: '#b86b4a', f2: '#8a4b35', p: [0, .85, 0] }, ...[-1, 1].flatMap((s): Teil[] => [-.38, .38].map((z): Teil => ({ g: walze(.05, .05, .5, 6), f: holz2, p: [s * .62, .22, z] }))), ...[-1, 1].map((s): Teil => ({ g: kasten(1.75, .07, .78), f: '#8c5f38', f2: '#6a4427', p: [0, 1.5, s * .3], r: [s * .6, 0, 0] })), { g: kugel(.24, 16, 10), f: '#2f211a', p: [-.3, .86, .47], s: [1, 1.1, .2] }, { g: ring(.25, .035), f: '#f0dfb8', p: [-.3, .86, .5], s: [1, 1.1, 1] }, { g: kasten(.34, .04, .95), f: hell, p: [-.3, .3, .88], r: [.52, 0, 0] }, ...[0, 1, 2].map((i): Teil => ({ g: kasten(.34, .03, .05), f: holz2, p: [-.3, .19 + i * .13, 1.1 - i * .22], r: [.52, 0, 0] })), { g: kasten(.4, .3, .04), f: '#f0dfb8', p: [.42, .9, .51] }, ...[-1, 0, 1].map((i): Teil => ({ g: kasten(.025, .3, .06), f: '#8a5a32', p: [.42 + i * .1, .9, .515] }))];
  const korb: Teil[] = [{ g: drehform([[.001, .02], [.42, .02], [.58, .5], [.6, .52], [.55, .5], [.42, .12], [.001, .1]], 20), f: '#d9b06a', f2: '#a87c3e' }, ...[.14, .28, .42].map((h): Teil => ({ g: ring(.44 + h * .3, .022, pi * 2, 22), f: '#8f6530', p: [0, h, 0], r: [pi / 2, 0, 0] })), ...[['#fff6e4', -.2, .1], ['#d8706a', .2, .05], ['#7fa6c9', 0, -.22], ['#fff6e4', .1, .25], ['#e4c25a', -.28, -.16]].map(([f, x, z], i): Teil => ({ g: kugel(.24, 12, 8), f: f as string, p: [x as number, .5 + (i % 2) * .06, z as number], s: [1, .55, .9], r: [0, i, .15] }))];
  return [
    [...fass(-.35, 0, 0), ...fass(.62, 0, .12)],
    [{ g: kugel(1, 20, 12), f: heu, f2: heu2, p: [0, .95, 0], s: [1.45, .8, .78] }, { g: kugel(1, 16, 10), f: '#f0d47e', f2: heu, p: [.35, 1.35, 0], s: [.8, .55, .6] }, ...halme(46, [1.42, .7, .76], [0, 1.02, 0])],
    [...scheite, ...[-1, 1].map((s): Teil => ({ g: walze(.05, .06, 1.15, 6), f: holz2, p: [s * .95, .55, .1] }))],
    [], brunnen,
    [{ g: kasten(1.9, .08, .5), f: hell, f2: '#96683c', p: [0, .5, 0] }, { g: kasten(1.9, .34, .07), f: hell, p: [0, .92, -.26], r: [-.14, 0, 0] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kasten(.09, .5, .42), f: holz2, p: [s * .78, .25, 0] }, { g: kasten(.07, .62, .07), f: holz2, p: [s * .78, .8, -.24], r: [-.14, 0, 0] }]), { g: drehform([[.001, 0], [.13, 0], [.16, .2], [.13, .2], [.001, .04]], 12), f: '#c9744a', p: [.6, .54, .02] }, ...[0, 1, 2, 3, 4].map((i): Teil => ({ g: kugel(.06, 8, 6), f: ['#e58aa5', '#ffd45e', '#c8443c'][i % 3], p: [.6 + Math.cos(i * 1.26) * .08, .82 + (i % 2) * .05, .02 + Math.sin(i * 1.26) * .08] }))],
    stall, korb, [...ballen(-.1, 0, 0, .1), ...ballen(.05, .72, .02, -.12), ...halme(16, [.9, .1, .6], [0, .02, .15])],
  ];
}
/** Die drei Tore. Jedes hat eigene Farbe und eigenes Zeichen: eins, zwei oder drei Kerben. */
function kleinesTor(i: number): Teil[] {
  const f = ['#7fae4f', '#e0a431', '#c0533f'][i], f2 = ['#587d34', '#aa7418', '#8a372a'][i];
  return [...[-1, 1].flatMap((s): Teil[] => [{ g: walze(.11, .14, 2.3, 9), f: hell, f2: holz2, p: [s * 1.02, 1.15, 0] }, { g: kugel(.16, 12, 8), f, f2, p: [s * 1.02, 2.38, 0] }]), { g: ring(1.02, .1, pi, 18), f: holz, p: [0, 1.95, 0], s: [1, .62, 1] }, { g: kasten(1.5, .44, .1), f, f2, p: [0, 2.08, .06] }, ...Array.from({ length: i + 1 }, (_, k): Teil => ({ g: kegel(.09, .2, 4), f: '#fff6df', p: [(k - i / 2) * .34, 2.08, .14] })), ...Array.from({ length: 6 }, (_, k): Teil => ({ g: kugel(.07, 8, 6), f: k % 2 ? '#fff0f0' : f, p: [Math.cos(k / 5 * pi) * 1.04, 1.98 + Math.sin(k / 5 * pi) * .66, .08] }))];
}
const stallTeile = (): Teil[] => {
  const l: Teil[] = [], B = 3, T = 2, H = 2.9; for (const x of [-B, B]) for (const z of [-T, T]) l.push({ g: kasten(.24, H, .24), f: holz2, p: [x, H / 2, z] });
  for (let i = 0; i < 15; i++) l.push({ g: kasten(.38, H - .1 - (i % 3) * .06, .07), f: ['#a87848', '#96683c', '#b08150'][i % 3], p: [-B + .2 + i * .4, (H - .1) / 2, -T] }); for (const s of [-1, 1]) for (let i = 0; i < 10; i++) l.push({ g: kasten(.07, H - .1 - (i % 2) * .08, .38), f: ['#a87848', '#96683c', '#b08150'][(i + 1) % 3], p: [s * B, (H - .1) / 2, -T + .2 + i * .4] });
  l.push({ g: kasten(B * 2 + .4, .22, .22), f: holz2, p: [0, H, T] }, { g: kasten(B * 2 + .4, .22, .22), f: holz2, p: [0, H, -T] }, ...[-1, 1].map((s): Teil => ({ g: kasten(.13, 1, .13), f: holz2, p: [s * (B - .4), H - .42, T], r: [0, 0, s * .8] })));
  for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const z = s * (2.45 - r * .66); l.push({ g: kasten(.84, .2, .95), f: ['#dcbb62', '#cfa94e', '#e6c971'][(i * 2 + r) % 3], f2: '#a07b34', p: [-3.35 + i * .84, H + .14 + r * .47, z], r: [s * .62, 0, 0] }); } l.push({ g: walze(.2, .2, 7.7, 8), f: '#b98f38', p: [0, H + 1.86, 0], r: [0, 0, pi / 2] });
  for (const s of [-1, 1]) l.push({ g: new THREE.ShapeGeometry(new THREE.Shape([[-2.2, 0], [2.2, 0], [0, 1.62]].map(q => new THREE.Vector2(q[0], q[1])))), f: '#a87848', f2: '#7d5531', p: [s * (B + .02), H + .1, 0], r: [0, s * pi / 2, 0] }, { g: new THREE.ShapeGeometry(new THREE.Shape([[-2.2, 0], [2.2, 0], [0, 1.62]].map(q => new THREE.Vector2(q[0], q[1])))), f: '#7d5531', p: [s * (B - .02), H + .1, 0], r: [0, -s * pi / 2, 0] });
  l.push({ g: kasten(5.9, .06, 3.9), f: '#d9b95f', f2: '#c9a54a', p: [0, .02, 0] }, ...halme(60, [2.7, .08, 1.7], [0, .06, 0]), ...ballen(-2.2, 0, -1.4), ...ballen(-2.1, .72, -1.4, .08), ...ballen(2.2, 0, -1.4, .05), { g: kasten(1.6, .4, .5), f: hell, f2: holz2, p: [.2, .45, -1.6] }, { g: kasten(1.5, .1, .4), f: heu, p: [.2, .66, -1.6] });
  l.push({ g: walze(.025, .025, 1.7, 6), f: hell, p: [-2.75, .85, 1.2], r: [.12, 0, .1] }, ...[-1, 0, 1].map((i): Teil => ({ g: walze(.014, .014, .4, 5), f: '#6b7078', p: [-2.83 + i * .07, 1.85, 1.3], r: [.12, 0, .1] }))); return l;
};

export interface Hof { gruppe: THREE.Group; hindernisse: Hindernis[]; quader: Quader[]; himmel: THREE.Mesh; leben: THREE.Group; verstecke: THREE.Object3D[]; tore: THREE.Object3D[]; tuer: THREE.Object3D; aktualisieren(k: THREE.Camera, dt: number): void; dichte(n: number): void }
export async function hofBauen(basis: string): Promise<Hof> {
  fuellen(); stoffeLeeren(); let saat = 77; const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647, h = hofHoehe;
  const [dorf, natur] = await Promise.all([Moebel.laden(basis, 'dorf'), new GLTFLoader().loadAsync(basis + 'modelle/natur.glb')]);
  const G = new THREE.Group(), hindernisse: Hindernis[] = [], quader: Quader[] = [], netz = (t: Teil[], x = 0, z = 0, d = 0, p: THREE.MeshLambertMaterialParameters = {}) => { const m = new THREE.Mesh(bauen(t), farbMat({}, p)); m.position.set(x, h(x, z), z); m.rotation.y = d; m.castShadow = m.receiveShadow = true; G.add(m); return m; };
  const himmel = himmelBauen(); G.add(himmel);
  // Boden mit Wegen und gestampftem Hof
  const n1 = N + 1, { p: pos, i: idx } = hofGelaende(), col = new Float32Array(n1 * n1 * 3), uv = new Float32Array(n1 * n1 * 2), geo = new THREE.BufferGeometry(), f1 = new THREE.Color('#8fbd4c'), f2 = new THREE.Color('#c3d468'), f3 = new THREE.Color('#6fa448'), weg = new THREE.Color('#ecca90'), c = new THREE.Color();
  for (let k = 0; k < n1 * n1; k++) { const x = pos[k * 3], z = pos[k * 3 + 2], r = (rausch(x * .5, z * .5) - .5) * 1.1; c.copy(f1).lerp(f2, rausch(x * .07 + 5, z * .07)).lerp(f3, rausch(x * .025 + 9, z * .025) * .7); c.lerp(weg, (1 - stufe(.9, 2.6, abstand(HOFWEG, x, z) + r)) * .95); for (const q of PFADE) c.lerp(weg, (1 - stufe(.5, 1.9, abstand(q, x, z) + r)) * .8); c.lerp(weg, (1 - stufe(5, 8.5, Math.hypot(x, z - 1) + r * 2)) * .62); col.set([c.r, c.g, c.b], k * 3); uv.set([x / 9, z / 9], k * 2); }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); const boden = new THREE.Mesh(geo, farbMat({}, { map: pinselTextur(512, 232, 26) })); boden.receiveShadow = true; G.add(boden);
  // Geißenhaus, 6 × 4 Meter, Tür zum Hof
  const { x: hx, y: hz } = HOF.haus, hy = h(hx, hz) - .04, st = (n: string, x: number, y: number, z: number, d = 0, s: number | P3 = 1) => dorf.stelle(n, hx + x, hy + y, hz + z, d, s);
  for (const x of [-2, 0, 2]) { st(x ? 'Wall_Plaster_Window_Wide_Round' : 'Wall_UnevenBrick_Door_Round', x, 0, 2); st('Wall_Plaster_WoodGrid', x, 0, -2, pi); if (x) st('Window_Wide_Round1', x, 0, 2); if (x) st('WindowShutters_Wide_Round_Open', x + .02, 0, 2, 0, [.8, 1, .8]); }
  for (const z of [-1, 1]) { st('Wall_Plaster_WoodGrid', 3, 0, z, pi / 2); st('Wall_Plaster_WoodGrid', -3, 0, z, -pi / 2); } for (const x of [-3, 3]) for (const z of [-2, 2]) st('Corner_Exterior_Wood', x, 0, z, 0, [1.8, 1, 1.8]);
  st('Roof_RoundTiles_4x6', 0, 3, 0, pi / 2); st('Roof_Front_Brick4', 3, 3, 0, pi / 2); st('Roof_Front_Brick4', -3, 3, 0, -pi / 2); st('Prop_Chimney', -1.7, 4, -.7, 0, .85); st('Prop_Vine4', 3.0, 2.5, 2.15); st('Prop_Vine1', -2.7, 2.6, 2.16, 0, .9);
  dorf.stelle('Prop_Wagon', -.95, h(0, -4.6), -4.6, -pi / 2, .82); dorf.stelle('Prop_Crate', hx + 3.7, hy, hz + 1.3, .3, .7);
  const zaun = (x: number, z: number, d: number, s = 1.5) => dorf.stelle('Prop_WoodenFence_Single', x, h(x, z) - .05, z, d, [s, 1.2, 1.2]);
  for (const s of [-1, 1]) { dorf.stelle('Prop_WoodenFence_Single', s * 1.5, h(s * 1.5, HOF.torZ) - .05, HOF.torZ, 0, [.36, 1.2, 1.2]); for (let i = 0; i < 4; i++) zaun(s * (5.65 + i * 3.05), HOF.torZ, 0); quader.push({ x: s * 1.5, z: HOF.torZ, hx: .36, hz: .15, h: 1.5 }, { x: s * 10.2, z: HOF.torZ, hx: 6.1, hz: .15, h: 1.5 }); for (let i = 0; i < 3; i++) zaun(s * (4.2 + i * 3.05), 30, 0); quader.push({ x: s * 7.3, z: 30, hx: 4.7, hz: .15, h: 1.5 }); for (let i = 0; i < 3; i++) zaun(31, 2 + s * (4.2 + i * 3.05), pi / 2); quader.push({ x: 31, z: 2 + s * 7.3, hx: .15, hz: 4.7, h: 1.5 }); }
  const gebaut = dorf.fertig(stoff); gebaut.traverse(o => { o.castShadow = o.receiveShadow = true; }); G.add(gebaut);
  dorf.stelle('Door_1_Round', 0, 0, 0); const tuer = new THREE.Group(); tuer.add(dorf.fertig(stoff)); tuer.position.set(hx - .55, hy, hz + 2); G.add(tuer);
  quader.push({ x: hx, z: hz, hx: 3.15, hz: 2.2, h: 6, haus: true });
  // Schwarzes Türloch, damit die offene Tür in einen Raum führt
  netz([{ g: kasten(1.3, 2.3, .06), f: '#3a2a22', p: [0, 1.15, 0] }], hx, hz + 1.7).castShadow = false;
  // Stall
  const { x: sx, y: sz } = HOF.stall; netz(stallTeile(), sx, sz, 0, { side: THREE.DoubleSide }); quader.push({ x: sx, z: sz - 2, hx: 3.1, hz: .15, h: 5, haus: true }, ...[-1, 1].map(s => ({ x: sx + s * 3, z: sz, hx: .15, hz: 2.1, h: 5, haus: true })), { x: sx, z: sz - 1.45, hx: 2.9, hz: .5, h: 1.4 });
  // Verstecke: einzeln, damit sie wackeln können
  const V = verstecke().map((t, i) => { const [x, z] = HOF.verstecke[i]; if (i === 3) { const m = new THREE.Mesh(busch(true), farbMat({ wind: .02 })); m.scale.setScalar(1.25); m.position.set(x, h(x, z) - .05, z); m.castShadow = true; G.add(m); return m; } return netz(t, x, z, [.2, 0, .12, 0, 0, -.12, .35, 0, .1][i]); });
  HOF.verstecke.forEach(([x, z], i) => { if (i === 1) quader.push({ x, z, hx: 1.75, hz: .85, h: 2 }); else if (i === 5) quader.push({ x, z, hx: .98, hz: .32, h: 1.3, d: -.12 }); else hindernisse.push({ x, z, r: [.95, 0, 1, 1.15, 1.2, 0, .95, .65, .85][i] }); });
  const wasser = new THREE.Mesh(new THREE.CircleGeometry(.72, 24).rotateX(-pi / 2), wasserStoff(true)); wasser.position.set(0, h(0, 0) + .5, 0); G.add(wasser);
  // Drei Tore zur Wiese, großes Tor zurück ins Tal, geschlossenes Tor zum Tiefen Wald
  const tore = HOF.tore.map((x, i) => { hindernisse.push({ x: x - 1.02, z: HOF.torZ, r: .16 }, { x: x + 1.02, z: HOF.torZ, r: .16 }); return netz(kleinesTor(i), x, HOF.torZ); });
  for (const [o, d] of [[HOF.tal, 0], [HOF.wald, pi / 2]] as const) { const t = torBauen(); t.position.set(o.x, h(o.x, o.y) - .1, o.y); t.rotation.y = d; t.castShadow = true; G.add(t); quader.push({ x: o.x, z: o.y, hx: 2.6, hz: .5, h: 5, d }); }
  // Kohlgarten und Sonnenblumen am Haus
  const beet: Teil[] = [{ g: kasten(3.4, .16, 2.6), f: '#7d5a3c', f2: '#5f432c', p: [0, .04, 0] }]; for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) beet.push(...[0, 1, 2, 3, 4].map((k): Teil => ({ g: kugel(.17, 8, 6), f: k % 2 ? '#a9cf6d' : '#86b655', f2: '#4f8242', p: [-1.3 + i * .65 + Math.cos(k * 1.26) * .1, .2, -.8 + r * .8 + Math.sin(k * 1.26) * .1], s: [1, .8, .5], r: [.5, -k * 1.26 + pi / 2, 0] })), { g: kugel(.13, 8, 6), f: '#cde59a', p: [-1.3 + i * .65, .24, -.8 + r * .8] }); netz(beet, hx - 5.4, hz + 2.5, .1); quader.push({ x: hx - 5.4, z: hz + 2.5, hx: 1.75, hz: 1.35, h: .8, d: .1 });
  const sonnen: Teil[] = []; for (let i = 0; i < 6; i++) { const x = i * .42 - 1.05, y = 1.5 + (i * 5 % 3) * .22; sonnen.push({ g: walze(.03, .04, y, 6), f: '#5f9640', p: [x, y / 2, 0] }, { g: kugel(.13, 10, 8), f: '#5d3a1f', p: [x, y, .06], s: [1, 1, .5] }, ...Array.from({ length: 10 }, (_, k): Teil => ({ g: kugel(.08, 6, 5), f: '#ffc83a', f2: '#e89a1e', p: [x + Math.cos(k * .628) * .2, y + Math.sin(k * .628) * .2, .04], s: [1.3, .55, .35], r: [0, 0, k * .628] })), ...[-1, 1].map((s): Teil => ({ g: kugel(.13, 6, 5), f: '#7fae4f', p: [x + s * .14, y * .5, 0], s: [1.2, .3, .6], r: [0, 0, s * .5] }))); } netz(sonnen, hx - 4.2, hz - .6, pi / 2 - .5);
  // Wäscheleine zwischen Haus und Baum
  const leine: Teil[] = [...[-1.9, 1.9].map((x): Teil => ({ g: walze(.05, .06, 2.1, 7), f: holz2, p: [x, 1.05, 0] })), { g: walze(.012, .012, 3.8, 4), f: '#e9dcc0', p: [0, 1.98, 0], r: [0, 0, pi / 2] }, ...['#fff6e4', '#7fa6c9', '#d8706a', '#fff6e4', '#e4c25a'].map((f, i): Teil => ({ g: kasten(.46, .6 - (i % 2) * .16, .03), f, p: [-1.35 + i * .66, 1.66 + (i % 2) * .08, 0], r: [.06 * (i - 2), 0, 0] }))]; netz(leine, -11.5, 1.6, .9); hindernisse.push({ x: -11.5 - 1.9 * Math.cos(.9), z: 1.6 + 1.9 * Math.sin(.9), r: .2 }, { x: -11.5 + 1.9 * Math.cos(.9), z: 1.6 - 1.9 * Math.sin(.9), r: .2 });
  // Bäume: vorn ganz, am Rand vereinfacht
  const O = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), matrix = (x: number, y: number, z: number, g: number, d: number) => M.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(O, d), new THREE.Vector3(g, g, g)).clone();
  const vier: THREE.Matrix4[][] = [[], [], [], []], fern: THREE.Matrix4[][] = [[], []], da: [number, number][] = [];
  const baum = (x: number, z: number, art: number, g: number) => { da.push([x, z]); vier[art].push(matrix(x, h(x, z) - .1, z, g, zufall() * 7)); hindernisse.push({ x, z, r: .5 * g }); };
  baum(-14.5, -4.5, 0, 1.25); baum(15.5, -3.5, 1, 1.2); baum(-13, 11, 1, 1.05); baum(13.5, 15.5, 0, 1.15); baum(-19, -15, 2, 1.1); baum(18.5, -14, 0, 1);
  for (let i = 0; i < 1500 && da.length < 150; i++) { const a = zufall() * 6.283, r = 25 + zufall() * 33, x = Math.cos(a) * r, z = Math.sin(a) * r - 4; if (abstand(HOFWEG, x, z) < 4.6 || (z < -17 && Math.abs(x) < 15 && r < 32) || da.some(([p, q]) => (p - x) ** 2 + (q - z) ** 2 < 9)) continue; if (r < 34) { baum(x, z, zufall() * 4 | 0, .85 + zufall() * .5); continue; } da.push([x, z]); fern[zufall() < .55 ? 1 : 0].push(matrix(x, h(x, z) - .15, z, .95 + zufall() * .6, zufall() * 7)); if (r < 42) hindernisse.push({ x, z, r: .55 }); }
  const instanzen = (g: THREE.BufferGeometry, m: THREE.Material, l: THREE.Matrix4[]) => { if (!l.length) return null; const i = new THREE.InstancedMesh(g, m, l.length); l.forEach((x, k) => i.setMatrixAt(k, x)); i.computeBoundingSphere(); G.add(i); return i; };
  [laubbaum(1), laubbaum(2), tanne(3), tanne(4)].forEach((g, i) => { const m = instanzen(g, farbMat({ wind: .008 }), vier[i]); if (m) m.castShadow = true; });
  const einfach = [bauen([{ g: walze(.16, .24, 2.4, 6), f: '#7a5a3c', p: [0, 1.2, 0] }, { g: new THREE.IcosahedronGeometry(1.4, 1), f: '#8fb84e', f2: '#4f7f37', p: [0, 3.6, 0] }, { g: new THREE.IcosahedronGeometry(1, 1), f: '#a3c65a', f2: '#639343', p: [.35, 5, .2] }]), bauen([{ g: walze(.15, .22, 1.6, 6), f: '#6b4d35', p: [0, .8, 0] }, ...[0, 1, 2].map((i): Teil => ({ g: kegel(1.45 - i * .35, 2.7, 8), f: '#5f8f56', f2: '#335f41', p: [0, 2.5 + i * 1.6, 0] }))])]; einfach.forEach((g, i) => instanzen(g, farbMat({ wind: .008 }), fern[i]));
  // Gras, Blumen, Büsche in Kacheln
  const kacheln: { m: THREE.InstancedMesh; voll: number; gras: boolean }[] = [], gras = farbMat({ wind: .16 }, { side: THREE.DoubleSide }), grasG = grasbueschel(), frei = (x: number, z: number) => abstand(HOFWEG, x, z) > 1.7 && PFADE.every(q => abstand(q, x, z) > 1.3) && Math.hypot(x, z - 1) > 6.8 && !(Math.abs(x - hx) < 3.4 && Math.abs(z - hz) < 2.5) && !(Math.abs(x - sx) < 3.3 && Math.abs(z - sz) < 2.6) && !(Math.abs(x - hx + 5.4) < 2 && Math.abs(z - hz - 2.5) < 1.6);
  const streuen = (teile: { geo: THREE.BufferGeometry; m: THREE.Material }[], zahl: number, g0: number, g1: number, wahl: (x: number, z: number) => boolean, duenn: 'gras' | 'klein' | null) => { const l = new Map<string, THREE.Matrix4[]>(); for (let i = 0, n = 0; i < zahl * 9 && n < zahl; i++) { const x = (zufall() - .5) * 74, z = (zufall() - .5) * 74 - 4; if (!frei(x, z) || Math.hypot(x, z + 4) > 39 || !wahl(x, z)) continue; n++; const k = `${Math.floor(x / 26)},${Math.floor(z / 26)}`; l.set(k, [...l.get(k) ?? [], matrix(x, h(x, z) - .03, z, g0 + zufall() * (g1 - g0), zufall() * 7)]); } for (const t of teile) for (const q of l.values()) { const m = instanzen(t.geo, t.m, q)!; if (duenn) kacheln.push({ m, voll: q.length, gras: duenn === 'gras' }); } };
  const nat = (n: string) => einzelGeo(natur.scene.getObjectByName(n)!).map(t => ({ geo: t.geo, m: stoff(t.mat) }));
  streuen([{ geo: grasG, m: gras }], 3000, .75, 1.35, () => true, 'gras'); streuen(nat('Flower_3_Group'), 60, .35, .55, (x, z) => rausch(x * .14 + 4, z * .14) > .5, 'klein'); streuen(nat('Flower_4_Single'), 70, .3, .5, (x, z) => rausch(x * .14 + 40, z * .14) > .5, 'klein'); streuen(nat('Mushroom_Common'), 14, .8, 1.4, (x, z) => Math.hypot(x, z) > 20, 'klein');
  const rand = (x: number, z: number) => Math.hypot(x, z + 4) > 24 && !(z < -17 && Math.abs(x) < 15) && abstand(HOFWEG, x, z) > 3.2; streuen([{ geo: busch(false), m: farbMat({ wind: .02 }) }], 26, .8, 1.4, rand, null); streuen([{ geo: busch(true), m: farbMat({ wind: .02 }) }], 14, .8, 1.2, rand, null);
  // Ferne: Schloss und Hügel
  const schloss = schlossBauen(); schloss.position.set(70, 34, -190); G.add(schloss);
  for (const [x, z, r, y] of [[-130, -150, 80, 58], [-20, -190, 90, 50], [150, -130, 85, 66], [170, 20, 80, 46], [-160, 20, 80, 46], [-110, 140, 80, 44], [120, 130, 80, 42], [0, 170, 90, 40]]) { const b = new THREE.Mesh(bauen([{ g: new THREE.IcosahedronGeometry(1, 3), f: '#93ad83', f2: '#7b9a6a', s: [r, y, r] }]), farbMat()); b.position.set(x, -12, z); G.add(b); }
  // Leben nach der Rettung: Schmetterlinge und Rauch
  const leben = new THREE.Group(); leben.visible = false; G.add(leben); const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.bezierCurveTo(.05, .13, .15, .14, .14, .05); fs.bezierCurveTo(.13, 0, .06, 0, .04, -.01); fs.bezierCurveTo(.11, -.02, .1, -.12, .04, -.1); fs.lineTo(0, -.03); const fl = new THREE.ShapeGeometry(fs, 4).rotateX(-pi / 2);
  const falter = ['#ffb347', '#ff7f6e', '#fff1a8', '#9ecbff', '#fff1a8'].map((f, i) => { const s = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: f, side: THREE.DoubleSide }), a = new THREE.Mesh(fl, m), b = new THREE.Mesh(fl, m); b.scale.x = -1; s.add(a, b); leben.add(s); return { s, a, b, i }; });
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(24 * 3), 3)); const rauch = new THREE.Points(rg, new THREE.PointsMaterial({ size: 1.2, map: rundTextur(), transparent: true, opacity: .3, depthWrite: false, color: '#f4eee4' })); rauch.frustumCulled = false; leben.add(rauch);
  let warte = 0;
  return {
    gruppe: G, hindernisse, quader, himmel, leben, verstecke: V, tore, tuer, dichte(n) { for (const k of kacheln) k.m.count = Math.ceil(k.voll * n); },
    aktualisieren(k, dt) {
      himmel.position.copy(k.position); if ((warte -= dt) < 0) { warte = .22; for (const q of kacheln) { const s = q.m.boundingSphere!; q.m.visible = s.center.distanceTo(k.position) - s.radius < (q.gras ? 24 : 48); } } if (!leben.visible) return;
      const t = u.uZeit.value, p = rg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 24; i++) { const a = (t * .1 + i / 24) % 1; p.setXYZ(i, hx - 1.7 + Math.sin(i * 5 + t * .4) * a + a * 2.4, hy + 6.6 + a * 5, hz - .7 + Math.cos(i * 3) * a * .7); } p.needsUpdate = true;
      for (const { s, a, b, i } of falter) { const w = t * .35 + i * 1.9, x = Math.sin(w) * (5 + i) + Math.sin(t * 1.7 + i) * .8, z = -8 + Math.cos(w * 1.2) * (9 + i); s.position.set(x, h(x, z) + 1.3 + Math.sin(t * 2.3 + i) * .45, z); s.rotation.y = w + 1.6; const f = Math.sin(t * 16 + i) * 1.1; a.rotation.z = f; b.rotation.z = -f; }
    },
  };
}
