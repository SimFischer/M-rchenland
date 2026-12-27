// Stroh zu Gold: Garben aus Stroh, die sich eine nach der anderen in Spulen voll Goldfaden verwandeln.
// „… und so ging’s fort bis zum Morgen, da war alles Stroh versponnen, und alle Spulen waren voll Gold.“ (Brüder Grimm)
import * as THREE from 'three';
import { bauen, drehform, kugel, ring, walze, type Teil } from './formen';
import { farbMat } from './material';

const pi = Math.PI;
const zufall = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** Ein Halm vom Band bis zur Spitze, leicht gebogen. */
function halm(w: number, r0: number, r1: number, y0: number, y1: number, d: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(d * .8, d, 1, 3, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) + .5, r = r0 + (r1 - r0) * t * t; p.setXYZ(i, p.getX(i) + Math.sin(w) * r, y0 + (y1 - y0) * t, p.getZ(i) + Math.cos(w) * r); } g.computeVertexNormals(); return g;
}
/** Eine gebundene Garbe, 1 hoch, in der Mitte geschnürt. */
function garbe(): THREE.BufferGeometry {
  const r = zufall(11), F = ['#ecd07c', '#dcb95c', '#f7e3a0', '#cfa648'], l: Teil[] = [{ g: drehform([[.001, 0], [.21, .0], [.17, .25], [.125, .45], [.17, .68], [.24, .88], [.001, .9]], 9), f: '#d9b75c', f2: '#a67c30' }];
  for (let i = 0; i < 46; i++) { const w = i * 2.39996, q = .55 + r() * .45; l.push({ g: halm(w, .13 * q, .30 * q + r() * .05, .44, .9 + r() * .17, .019), f: F[i % 4], f2: '#c0923c' }); if (i % 2) l.push({ g: halm(w, .125, .2 + r() * .06, .44, r() * .03, .02), f: F[(i >> 1) % 4], f2: '#a67c30' }); }
  for (let i = 0; i < 14; i++) { const w = i * .449 + r() * .3, q = .27 + r() * .07; l.push({ g: kugel(.028, 4, 4), f: '#f3d88a', f2: '#c79a44', p: [Math.sin(w) * q, 1 + r() * .05, Math.cos(w) * q], s: [.7, 2.6, .7], r: [Math.cos(w) * .4, 0, -Math.sin(w) * .4] }); }
  l.push({ g: new THREE.TorusGeometry(.135, .03, 5, 12), f: '#a8663a', f2: '#7a4526', p: [0, .45, 0], r: [pi / 2, 0, 0] }, { g: kugel(.045, 8, 6), f: '#a8663a', p: [0, .45, .155] }); return bauen(l);
}
/** Eine Spule voll Goldfaden, 0,5 hoch. Holz und Faden getrennt, damit nur das Gold leuchtet. */
const spuleHolz = () => bauen([0, .45].flatMap((y): Teil[] => [{ g: drehform([[.001, 0], [.215, 0], [.235, .02], [.215, .05], [.001, .05]], 11), f: '#b06a3c', f2: '#7a4526', p: [0, y, 0] }, { g: walze(.065, .065, .012, 8), f: '#e8b84a', p: [0, y + .055, 0] }]));
function spuleGold(): THREE.BufferGeometry {
  const n = 6, p: [number, number][] = []; for (let i = 0; i < n; i++) { const y = .05 + i * .4 / n, b = .175 + Math.sin((i + .5) / n * pi) * .035; p.push([b - .018, y], [b + .006, y + .2 / n]); } p.push([.157, .45]);
  return bauen([{ g: drehform(p, 12), f: '#ffdc4e', f2: '#e08a10' }, { g: new THREE.TorusGeometry(.2, .011, 4, 8, pi * .8), f: '#fff3b0', p: [0, .27, 0], r: [pi / 2 + .35, 0, .6] }]);
}
interface Platz { o: THREE.Vector3; r: THREE.Quaternion; g: number; s: number }
export interface Strohgold { gruppe: THREE.Group; /** 0 = alles Stroh, 1 = alles Gold */ setzen(v: number): void }
let formen: { garbe: THREE.BufferGeometry; holz: THREE.BufferGeometry; gold: THREE.BufferGeometry; halm: THREE.BufferGeometry; stoffe: THREE.Material[] } | null = null;

/** Füllt eine Kammer. b/h/t = Breite, Höhe, Tiefe des Haufens; vorne ist +z. */
export function strohgold(b: number, h: number, t: number, saat: number): Strohgold {
  const F = formen ??= { garbe: garbe(), holz: spuleHolz(), gold: spuleGold(), halm: bauen([{ g: walze(.011, .015, .5, 3), f: '#fff0c0', f2: '#d8b45c' }]), stoffe: [farbMat({}, { side: THREE.DoubleSide, emissive: '#8a6a20', emissiveIntensity: .18 }), farbMat(), farbMat({}, { emissive: '#ff9c00', emissiveIntensity: .3 })] };
  const r = zufall(saat), G = new THREE.Group(), stroh: Platz[] = [], spulen: Platz[] = [], q = (x: number, y: number, z: number) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), unten = -t / 2;
  // Hinten ein Stapel liegender Garben, die Schnittflächen und Ähren zeigen nach vorn. Davor stehen Garben, je zur Mitte hin angelehnt.
  const br = .5, lagen = Math.max(2, Math.floor((h - .3) / .44)); for (let y = 0; y < lagen; y++) { const n = Math.floor((b - .25) / br) - (y >> 1) - (y % 2); for (let i = 0; i < n; i++) stroh.push({ o: new THREE.Vector3((i - (n - 1) / 2) * br + (r() - .5) * .06, .27 + y * .43, unten + .25 + (r() * .12)), r: q(pi / 2 + (r() - .5) * .12, (r() - .5) * .16, (r() - .5) * .16), g: 1.12 + r() * .12, s: r() }); }
  const vorn = Math.max(3, Math.round(b / .62)); for (let i = 0; i < vorn; i++) { const x = (i - (vorn - 1) / 2) * (b - .55) / (vorn - 1), tief = Math.abs(x) / b; stroh.push({ o: new THREE.Vector3(x, 0, unten + 1.55 + tief * .9 + (r() - .5) * .14), r: q(-.1 - r() * .08, r() * 6, x * .07 + (r() - .5) * .1), g: 1.0 + r() * .22, s: r() }); }
  { const x = b * .16; stroh.push({ o: new THREE.Vector3(x, .23, unten + 2.25), r: q(pi / 2, 0, 1.15), g: .92, s: r() }); }
  // Das Gold: ordentlich gestapelte Spulen
  const w = .5, zeilen = Math.max(3, Math.floor((h - .1) / .53)); for (let z = 0; z < 2; z++) for (let y = 0; y < zeilen - z * Math.ceil(zeilen * .45); y++) { const n = Math.floor((b - .2) / w) - y + (z ? 0 : Math.min(y, 1)); for (let i = 0; i < n; i++) spulen.push({ o: new THREE.Vector3((i - (n - 1) / 2) * w, y * .505, unten + .5 + z * .62), r: q(0, r() * 6, 0), g: 1, s: r() }); }
  const davor = Math.max(3, Math.round(b * 1.1)); for (let i = 0; i < davor; i++) { const x = (i - (davor - 1) / 2) * (b - .9) / (davor - 1) + (r() - .5) * .12; spulen.push({ o: new THREE.Vector3(x, i % 2 ? .235 : 0, unten + 1.85 + r() * .6), r: i % 2 ? q(pi / 2, 0, r() * 6) : q(0, r() * 6, 0), g: 1, s: r() }); }
  const lose = Math.round(b * 48), halme = Array.from({ length: lose }, () => { const x = (r() - .5) * (b - .15), z = unten + .9 + Math.pow(r(), .7) * (t - .75); return { o: new THREE.Vector3(x, .02 + r() * .05, z), r: q(pi / 2 + (r() - .5) * .25, 0, r() * 6), s: r(), g: .7 + r() * .7 }; });
  const netz = (g: THREE.BufferGeometry, m: THREE.Material, n: number) => { const i = new THREE.InstancedMesh(g, m, n); i.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, h / 2, 0), Math.hypot(b, h, t) / 2 + .6); G.add(i); return i; };
  const A = netz(F.garbe, F.stoffe[0], stroh.length), B = netz(F.holz, F.stoffe[1], spulen.length), C = netz(F.gold, F.stoffe[2], spulen.length), D = netz(F.halm, F.stoffe[0], lose);
  const m = new THREE.Matrix4(), o = new THREE.Vector3(), g = new THREE.Vector3(), d = new THREE.Quaternion(), hoch = new THREE.Vector3(0, 1, 0), farbe = new THREE.Color(), weiss = new THREE.Color('#ffffff'), goldig = new THREE.Color('#ffc21a').multiplyScalar(1.5), sm = THREE.MathUtils.smoothstep; let zuletzt = -1;
  /** Von unten vorn nach oben hinten: Wann ist dieses Stück an der Reihe? */
  const start = (p: Platz) => .52 * THREE.MathUtils.clamp(p.o.y / h * .75 + (t / 2 - p.o.z) / t * .2 + p.s * .12, 0, 1);
  return { gruppe: G, setzen(v) {
    if (v === zuletzt) return; zuletzt = v; A.visible = v < 1; B.visible = C.visible = v > 0;
    stroh.forEach((p, i) => { const x = THREE.MathUtils.clamp((v - start(p)) / .3, 0, 1), dreh = x * x * 16; o.copy(p.o); o.y += Math.sin(x * pi * .5) * .5; o.z += Math.sin(x * pi) * .35; d.setFromAxisAngle(hoch, dreh).multiply(p.r); const e = 1 - sm(x, .45, 1); g.set(p.g * e * (1 - x * .3), p.g * (e > 0 ? 1 + x * .25 : 0), p.g * e * (1 - x * .3)); A.setMatrixAt(i, m.compose(o, d, g)); A.setColorAt(i, farbe.copy(weiss).lerp(goldig, sm(x, .05, .5)).multiplyScalar(.9 + p.s * .18 * (1 - x))); });
    spulen.forEach((p, i) => { const x = THREE.MathUtils.clamp((v - start(p) - .14) / .3, 0, 1), e = x <= 0 ? 0 : 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2; o.copy(p.o); o.y += (1 - sm(x, 0, .85)) * .55; d.setFromAxisAngle(hoch, (1 - x) * -9).multiply(p.r); g.setScalar(Math.max(0, e) * p.g); m.compose(o, d, g); B.setMatrixAt(i, m); C.setMatrixAt(i, m); });
    halme.forEach((p, i) => { const x = THREE.MathUtils.clamp((v - p.s * .55) / .4, 0, 1), w = p.s * 40 + x * 5; o.copy(p.o); o.y += Math.sin(x * pi) * (h * .35 + p.s * .7); o.x += Math.sin(w) * Math.sin(x * pi) * .3; o.z += Math.cos(w) * Math.sin(x * pi) * .25; d.setFromAxisAngle(hoch, x * 7).multiply(p.r); g.setScalar(p.g * (i % 3 ? 1 - sm(x, .6, 1) : 1)); D.setMatrixAt(i, m.compose(o, d, g)); D.setColorAt(i, farbe.copy(weiss).lerp(goldig, sm(x, .1, .5))); });
    for (const n of [A, B, C, D]) { n.instanceMatrix.needsUpdate = true; if (n.instanceColor) n.instanceColor.needsUpdate = true; }
  } };
}
