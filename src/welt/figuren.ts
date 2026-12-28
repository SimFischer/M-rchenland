// Alle Figuren sind selbst gebaut, nach den Beschreibungen bei Grimm.
import * as THREE from 'three';
import { bauen, drehform, kapsel, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
import { HELL, ROSA, ROT, rosenTeile, WEISS } from './rosen';
import { farbMat, malen } from './material';

const matten = new Map<string, THREE.Material>();
const mat = (bunt: boolean) => { const k = 'm' + bunt; if (!matten.has(k)) matten.set(k, farbMat({ immerBunt: bunt })); return matten.get(k)!; };
export const stoff = (bunt: boolean) => mat(bunt);
const linie = (bunt: boolean) => {
  const k = 'l' + bunt;
  if (!matten.has(k)) {
    const m = malen(new THREE.MeshBasicMaterial({ color: '#33211a', side: THREE.BackSide }), { immerBunt: bunt });
    const alt = m.onBeforeCompile;
    m.onBeforeCompile = (s, r) => { alt.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * .013;'); };
    m.customProgramCacheKey = () => 'linie' + bunt; matten.set(k, m);
  }
  return matten.get(k)!;
};
let schattenTex: THREE.Texture | null = null;
function schattenfleck(r: number) {
  if (!schattenTex) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, v = g.createRadialGradient(32, 32, 4, 32, 32, 31);
    v.addColorStop(0, 'rgba(30,20,30,.55)'); v.addColorStop(1, 'rgba(30,20,30,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); schattenTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: schattenTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  m.position.y = .04; m.renderOrder = 1; return m;
}

export class Figur extends THREE.Group {
  teile: Record<string, THREE.Object3D> = {};
  zeit = Math.random() * 10; blinzel = 2 + Math.random() * 3; tempo = 0; jubel = 0; redet = 0;
  blickZiel: THREE.Vector3 | null = null; hoehe = 1.6; ruhe = 0;
  bewegung?: (f: Figur, dt: number) => void;
  constructor(public bunt = false, r = .5) { super(); this.add(schattenfleck(r)); }
  private sicht = -1;
  /** Ferne Figuren zeichnet die Kamera nicht, Konturen nur in der Nähe (Ebene 1 sieht keine Kamera). */
  ferne(d: number) { const n = d > 42 ? 2 : d > 15 ? 1 : 0; if (n === this.sicht) return; this.sicht = n; this.traverse(o => { if ((o as THREE.Mesh).isMesh) o.layers.set(n === 2 || (n === 1 && o.userData.kontur) ? 1 : 0); }); }
  teil(name: string, geo: THREE.BufferGeometry, p: [number, number, number] = [0, 0, 0], eltern?: string, kontur = true) {
    const g = new THREE.Group(); g.position.set(...p); g.add(new THREE.Mesh(geo, mat(this.bunt)));
    if (kontur) { const k = new THREE.Mesh(geo, linie(this.bunt)); k.userData.kontur = true; g.add(k); }
    (eltern ? this.teile[eltern] : this).add(g); this.teile[name] = g; return g;
  }
  aktualisieren(dt: number) {
    this.zeit += dt; const t = this.zeit, p = this.teile, geh = this.tempo;
    this.ruhe += ((geh > .1 ? 1 : 0) - this.ruhe) * Math.min(1, dt * 8);
    const s = Math.sin(t * 9) * this.ruhe;
    if (p.beinL) { p.beinL.rotation.x = s * .75; p.beinR.rotation.x = -s * .75; }
    if (p.armL) {
      const j = this.jubel > 0 ? 1 : 0;
      p.armL.rotation.x += ((-s * .6 - j * 2.7) - p.armL.rotation.x) * Math.min(1, dt * 9);
      p.armR.rotation.x += ((s * .6 - j * 2.7 - (this.redet > 0 ? .7 + Math.sin(t * 5) * .25 : 0)) - p.armR.rotation.x) * Math.min(1, dt * 9);
    }
    if (p.koerper) { p.koerper.scale.y = 1 + Math.sin(t * 1.9) * .012; p.koerper.position.y = (p.koerper.userData.y ??= p.koerper.position.y) + Math.abs(Math.sin(t * 9)) * .05 * this.ruhe + (this.jubel > 0 ? Math.abs(Math.sin(t * 8)) * .12 : 0); }
    if (p.augen) { this.blinzel -= dt; p.augen.scale.y = this.blinzel < .12 && this.blinzel > 0 ? .12 : 1; if (this.blinzel < 0) this.blinzel = 2 + Math.random() * 4; }
    if (p.kopf) {
      let zy = Math.sin(t * .6) * .1, zx = Math.sin(t * .9) * .03 + (this.redet > 0 ? Math.sin(t * 7) * .04 : 0);
      if (this.blickZiel) {
        const l = this.worldToLocal(this.blickZiel.clone()), kopfY = p.kopf.getWorldPosition(new THREE.Vector3()).y;
        zy = THREE.MathUtils.clamp(Math.atan2(l.x, l.z), -1.1, 1.1); zx += THREE.MathUtils.clamp(-Math.atan2(this.blickZiel.y - kopfY, Math.hypot(l.x, l.z)), -.4, .4);
      }
      p.kopf.rotation.y += (zy - p.kopf.rotation.y) * Math.min(1, dt * 4); p.kopf.rotation.x += (zx - p.kopf.rotation.x) * Math.min(1, dt * 4);
    }
    this.jubel = Math.max(0, this.jubel - dt); this.redet = Math.max(0, this.redet - dt);
    this.bewegung?.(this, dt);
  }
}

export const auge = (x: number, y: number, z: number, r: number, iris: string): Teil[] => [
  { g: kugel(r, 14, 10), f: '#fffaf0', p: [x, y, z], s: [.82, 1.12, .55] },
  { g: kugel(r * .62, 12, 8), f: iris, p: [x * .97, y - r * .05, z + r * .36], s: [.9, 1.1, .5] },
  { g: kugel(r * .34, 10, 8), f: '#1d1310', p: [x * .97, y - r * .05, z + r * .58], s: [1, 1.1, .5] },
  { g: kugel(r * .17, 8, 6), f: '#ffffff', p: [x * .97 + r * .2, y + r * .28, z + r * .74] },
];

const GOLD = '#ffcf4a', GOLD2 = '#c98a1e';
const kranz = (n: number, r: number, y: number, g: () => THREE.BufferGeometry, f: string): Teil[] => Array.from({ length: n }, (_, i) => ({ g: g(), f, p: [Math.sin(i / n * 6.283) * r, y, Math.cos(i / n * 6.283) * r] }));
/** Eine weiche Feder entlang einer Bahn. breit = halbe Breite der Fahne, kiel = nur der helle Kiel in der Mitte. */
export function feder(punkte: [number, number, number][], breit: number, kiel = false): THREE.BufferGeometry {
  const bahn = new THREE.CatmullRomCurve3(punkte.map(q => new THREE.Vector3(...q))), N = 34, R = 12, p: number[] = [], ix: number[] = [], P = new THREE.Vector3(), T = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const t = i / N; bahn.getPointAt(t, P); bahn.getTangentAt(t, T); const b = kiel ? breit * .14 * (1 - t * .7) : Math.max(breit * .025, breit * Math.pow(Math.sin(Math.min(1, t * 1.02 + .06) * Math.PI), .6) * (i % 3 === 2 ? .88 : 1)), d = kiel ? breit * .39 * (1 - t * .7) : b * .34;
    for (let k = 0; k < R; k++) { const w = k / R * Math.PI * 2, q = Math.cos(w) * b; p.push(P.x + Math.sin(w) * d, P.y - T.z * q, P.z + T.y * q); }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < R; k++) { const a = i * R + k, c = i * R + (k + 1) % R; ix.push(a, c, a + R, c, c + R, a + R); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const federn = (punkte: [number, number, number][], breit: number, f: string, f2: string, kiel: string): Teil[] => [{ g: feder(punkte, breit), f, f2 }, { g: feder(punkte, breit, true), f: kiel }];
/** Der Hut des Hauptmanns: breite Krempe, vorn hochgeschlagen, mit roter Feder. h = Höhe über der Kopfmitte. */
export const RAEUBERHUT = (h: number): Teil[] => [{ g: drehform([[.47, .05], [.49, .09], [.3, .04], [.275, .25], [.2, .33], [.001, .34]], 24), f: '#5a4634', f2: '#3a2c20', p: [0, .15 + h, -.05], r: [-.14, 0, .04] }, { g: ring(.292, .03), f: '#a8332f', p: [0, .23 + h, -.055], r: [Math.PI / 2 - .14, .04, 0] }, { g: kasten(.1, .1, .03), f: GOLD, p: [0, .285 + h, .235], r: [-.2, 0, 0] }, ...federn([[.275, .2 + h, .02], [.3, .36 + h, -.02], [.32, .5 + h, -.16], [.32, .52 + h, -.34], [.31, .42 + h, -.48]], .075, '#d8423c', '#94202a', '#ffb9a8')];
export const rose = (x: number, y: number, z: number, f: string, g = 1): Teil[] => rosenTeile([x, y, z], [x, .12, z], .066 * g, f === '#fff0ea' ? WEISS : f === '#e2475f' ? ROT : f === '#ffb3c4' ? HELL : ROSA, { blatt: false });
export const ROSENKRANZ = (y = .2): Teil[] => [{ g: ring(.32, .03, Math.PI * 2, 28), f: '#6fa04a', f2: '#47733a', p: [0, y - .01, -.03], r: [Math.PI / 2 - .2, 0, 0] }, ...Array.from({ length: 12 }, (_, i): Teil[] => { const w = i * .5236, q = y + Math.cos(w) * .064, x = Math.sin(w) * .335, z = Math.cos(w) * .33 - .03; return i % 3 === 2 ? [{ g: kugel(.05, 7, 5), f: '#7fb356', p: [x, q, z], s: [1.2, .5, .8], r: [0, w, .5] }] : rose(x, q + .02, z, i % 2 ? '#f0728c' : '#fff0ea', 1.15); }).flat()];
export const KOCHMUETZE = (y = .2): Teil[] => [{ g: walze(.3, .31, .15, 24), f: '#fffdf6', f2: '#e3dccb', p: [0, y, -.04], r: [-.12, 0, 0] }, ...Array.from({ length: 9 }, (_, i): Teil => { const a = i / 9 * Math.PI * 2; return { g: kugel(.16, 12, 9), f: '#ffffff', f2: '#dfd8c8', p: [Math.sin(a) * .2, y + .19, Math.cos(a) * .2 - .07], s: [1, .95, 1] }; }), { g: kugel(.2, 12, 9), f: '#ffffff', p: [0, y + .25, -.07] }];
export const HUETE: Record<string, Teil[]> = {
  ohne: [], rosenkranz: ROSENKRANZ(),
  raeuberhut: RAEUBERHUT(0),
  barett: [{ g: ring(.32, .035), f: '#7d2a48', p: [0, .18, -.04], r: [Math.PI / 2 - .16, 0, 0] }, { g: kugel(.4, 22, 12), f: '#b03a62', f2: '#7d2a48', p: [.07, .27, -.08], s: [1.06, .4, 1], r: [-.12, 0, -.2] }, { g: kugel(.04, 10, 8), f: GOLD, p: [-.24, .24, .2] }, ...federn([[-.25, .22, .2], [-.31, .37, .15], [-.36, .5, 0], [-.37, .52, -.2], [-.36, .42, -.36]], .075, '#fff3cf', '#d9c48a', '#e0b85a')],
  bluetenzopf: [{ g: ring(.325, .05, Math.PI * 2, 30), f: '#ffd66e', f2: '#c98a2e', p: [0, .19, -.03], r: [Math.PI / 2 - .2, 0, 0] }, ...Array.from({ length: 26 }, (_, i): Teil => { const w = i * .2417, y = .2 + Math.cos(w) * .066; return { g: kugel(.06, 8, 6), f: ['#ffdc78', '#f3c04e', '#e7ad3e'][i % 3], f2: '#c98a2e', p: [Math.sin(w) * .335, y + (i % 2 ? .02 : -.015), Math.cos(w) * .335 - .03], s: [1.25, .75, .9], r: [0, w, i % 2 ? .5 : -.5] }; }), ...Array.from({ length: 7 }, (_, i): Teil[] => { const w = (i - 3) * .52, y = .24 + Math.cos(w) * .066, x = Math.sin(w) * .37, z = Math.cos(w) * .37 - .03; return [...[0, 1, 2, 3, 4].map((k): Teil => ({ g: kugel(.03, 7, 5), f: ['#e58aa5', '#ffffff', '#8fb0f0'][i % 3], p: [x + Math.cos(k * 1.257) * .038 * Math.cos(w), y + Math.sin(k * 1.257) * .038, z - Math.cos(k * 1.257) * .038 * Math.sin(w)] })), { g: kugel(.024, 7, 5), f: '#ffe38a', p: [x * 1.06, y, z * 1.06] }]; }).flat()],
  zwergenmuetze: [{ g: drehform([[.37, 0], [.345, .1], [.25, .32], [.1, .54], [.001, .66]], 22), f: '#c8443c', f2: '#94302c', p: [0, .1, -.06], r: [-.32, 0, 0] }, { g: ring(.36, .045), f: '#f3ead6', p: [0, .14, -.04], r: [Math.PI / 2 - .32, 0, 0] }, { g: kugel(.075, 10, 8), f: '#fff6d8', p: [0, .7, -.28] }, { g: walze(.09, .1, .1, 14), f: '#8a6a3a', f2: '#5f4626', p: [0, .28, .27], r: [Math.PI / 2 - .3, 0, 0] }, { g: kugel(.078, 12, 9), f: '#fff3b0', f2: '#ffd45e', p: [0, .295, .325], s: [1, 1, .5] }],
  strohhut: [{ g: walze(.45, .47, .03, 24), f: '#e6c069', p: [0, .2, -.05], r: [-.14, 0, 0] }, { g: drehform(Array.from({ length: 13 }, (_, i) => { const w = i / 12 * Math.PI / 2; return [Math.max(.001, .335 * Math.pow(Math.cos(w), .62)), .3 * Math.pow(Math.sin(w), .9)] as [number, number]; }), 32), f: '#efcf7e', f2: '#d9ad52', p: [0, .2, -.05], r: [-.14, 0, 0] }, { g: ring(.336, .026), f: '#b5473c', p: [0, .245, -.056], r: [Math.PI / 2 - .14, 0, 0] }],
  diadem: [{ g: ring(.325, .02), f: GOLD, p: [0, .2, -.02], r: [Math.PI / 2 - .3, 0, 0] }, { g: kegel(.075, .17, 4), f: GOLD, f2: GOLD2, p: [0, .35, .27], r: [-.25, 0, 0], s: [1, 1, .4] }, ...[-1, 1].map((x): Teil => ({ g: kegel(.05, .11, 4), f: GOLD, f2: GOLD2, p: [x * .12, .32, .25], r: [-.25, 0, -x * .25], s: [1, 1, .4] })), { g: kugel(.036, 10, 8), f: '#3fae6a', p: [0, .31, .325] }],
  krone: [{ g: walze(.23, .21, .12, 18), f: GOLD, f2: GOLD2, p: [0, .4, -.03] }, ...kranz(7, .2, .5, () => kegel(.05, .15, 6), GOLD).map(x => ({ ...x, p: [x.p![0], x.p![1], x.p![2] - .03] as [number, number, number] })), ...kranz(7, .225, .4, () => kugel(.025, 8, 6), '#3fae6a').map(x => ({ ...x, p: [x.p![0], x.p![1], x.p![2] - .03] as [number, number, number] }))],
  hoerner: [{ g: new THREE.SphereGeometry(.375, 24, 14, 0, Math.PI * 2, 0, Math.PI * .52), f: '#f6f1e6', f2: '#d5ccbd', p: [0, .1, -.075], r: [-.45, 0, 0] }, ...Array.from({ length: 18 }, (_, i): Teil => { const w = i * .349, v = Math.cos(w) * .355; return { g: kugel(.066, 8, 6), f: '#ffffff', f2: '#e4dccd', p: [Math.sin(w) * .355, .1 + v * .435, -.075 + v * .9] }; }), ...[-1, 1].flatMap((x): Teil[] => [{ g: kegel(.055, .2, 10), f: '#c9b797', f2: '#8f7c66', p: [x * .15, .5, -.04], r: [-.35, 0, -x * .3] }, { g: kugel(.1, 10, 8), f: '#e9e2d4', f2: '#cdbfae', p: [x * .41, .2, -.03], s: [1.25, .5, .75], r: [0, 0, -x * .45] }])],
  kaeppchen: [{ g: new THREE.SphereGeometry(.375, 24, 14, 0, Math.PI * 2, 0, Math.PI * .52), f: '#cf2f30', f2: '#94202a', p: [0, .09, -.075], r: [-.5, 0, 0] }, { g: ring(.352, .03, Math.PI * 2, 30), f: '#e85a4f', p: [0, .12, -.03], r: [Math.PI / 2 - .5, 0, 0] }],
  haube: [{ g: new THREE.SphereGeometry(.375, 24, 14, 0, Math.PI * 2, 0, Math.PI * .52), f: '#fffaf0', f2: '#dcd3c2', p: [0, .1, -.075], r: [-.45, 0, 0] }, ...Array.from({ length: 19 }, (_, i): Teil => { const w = (i - 9) * .21; return { g: kugel(.052, 7, 5), f: '#ffffff', f2: '#ecdfe0', p: [Math.sin(w) * .365, .28 - Math.abs(w) * .1, Math.cos(w) * .285 - .0] }; }), ...[-1, 1].map((x): Teil => ({ g: kugel(.07, 8, 6), f: '#e58aa5', p: [x * .075, .41, .2], s: [1.3, .8, .5], r: [0, 0, x * .3] })), { g: kugel(.035, 8, 6), f: '#c8607d', p: [0, .41, .23] }],
  filzhut: [{ g: new THREE.LatheGeometry([[.44, 0], [.45, .03], [.3, .055], [.25, .27], [.001, .31]].map(([x, y]) => new THREE.Vector2(x, y)), 24), f: '#5f7a4c', f2: '#42583a', p: [0, .2, -.05], r: [-.18, 0, .06] }, { g: ring(.292, .026), f: '#a8583a', p: [0, .275, -.06], r: [Math.PI / 2 - .18, .06, 0] }, ...federn([[.27, .24, 0], [.29, .36, -.04], [.3, .47, -.15], [.3, .5, -.3]], .05, '#fdfaf2', '#cfd6e0', '#c9b88f')],
  perlenkrone: [{ g: walze(.235, .24, .07, 20), f: '#dfe3ea', f2: '#aeb6c4', p: [0, .31, -.03] }, ...kranz(9, .2, .41, () => kegel(.035, .17, 6), '#dfe3ea').map(x => ({ ...x, p: [x.p![0], x.p![1], x.p![2] - .03] as [number, number, number] })), ...kranz(9, .2, .51, () => kugel(.042, 10, 8), '#fff8f2').map(x => ({ ...x, p: [x.p![0], x.p![1], x.p![2] - .03] as [number, number, number] })), ...kranz(18, .225, .31, () => kugel(.024, 8, 6), '#fbe9ef').map(x => ({ ...x, p: [x.p![0], x.p![1], x.p![2] - .03] as [number, number, number] })), { g: new THREE.OctahedronGeometry(.055, 0), f: '#e2475a', p: [0, .35, .2], s: [.8, 1.1, .5] }],
  federkrone: [{ g: walze(.2, .185, .07, 18), f: GOLD, f2: '#a8762a', p: [0, .33, -.02] }, ...Array.from({ length: 7 }, (_, i): Teil => ({ g: kegel(.04, .12, 6), f: GOLD, p: [Math.sin(i * .898) * .18, .42, Math.cos(i * .898) * .18 - .02] })), { g: kugel(.1, 14, 10), f: '#a8733f', f2: '#e6cfa6', p: [0, .44, -.02], s: [.95, .9, 1.2] }, { g: kugel(.068, 12, 9), f: '#a8733f', p: [0, .54, .07] }, { g: kegel(.018, .07, 6), f: '#4a3524', p: [0, .535, .16], r: [Math.PI / 2, 0, 0] }, { g: kasten(.05, .13, .02), f: '#7d5330', p: [0, .55, -.14], r: [-.35, 0, 0] }, ...[-1, 1].flatMap((x): Teil[] => [{ g: kugel(.012, 6, 5), f: '#1d1310', p: [x * .045, .555, .115] }, { g: kugel(.06, 8, 6), f: '#7d5330', p: [x * .085, .45, -.04], s: [.35, .8, 1.3] }])],
  federhut: [{ g: walze(.34, .36, .07, 20), f: '#3f6b45', p: [0, .2, -.05], r: [-.12, 0, 0] }, { g: kegel(.31, .34, 18), f: '#5a8f5a', f2: '#3f6b45', p: [0, .38, -.09], r: [-.25, 0, 0] }, ...federn([[.3, .2, -.02], [.3, .38, -.06], [.31, .56, -.18], [.31, .65, -.36], [.31, .6, -.52]], .075, '#ffffff', '#cfd9e6', '#d8b45a')],
};
export function taube(): Figur {
  const f = new Figur(false, .2);
  f.teil('koerper', bauen([
    { g: kugel(.13, 16, 12), f: '#fbf7ee', f2: '#d7d3d6', p: [0, .17, 0], s: [.9, .92, 1.35] }, { g: kasten(.12, .02, .2), f: '#e4e0e2', p: [0, .17, -.24], r: [.2, 0, 0] },
    { g: kapsel(.055, .08), f: '#cfc7d8', p: [0, .28, .12], r: [.3, 0, 0] }, ...[-.04, .04].map((x): Teil => ({ g: walze(.009, .009, .08, 6), f: '#d9705a', p: [x, .04, .02] }))]));
  f.teil('kopf', bauen([{ g: kugel(.075, 14, 10), f: '#fbf7ee' }, { g: kegel(.018, .06, 8), f: '#e2a045', p: [0, -.01, .09], r: [Math.PI / 2, 0, 0] }, { g: kugel(.013), f: '#1d1310', p: [-.055, .015, .04] }, { g: kugel(.013), f: '#1d1310', p: [.055, .015, .04] }]), [0, .37, .15], 'koerper');
  for (const [n, x] of [['L', -1], ['R', 1]] as const) f.teil('fluegel' + n, bauen([{ g: kugel(.13, 12, 8), f: '#ece8ec', f2: '#bdb7c4', p: [x * .015, -.03, -.06], s: [.2, .62, 1.25] }]), [x * .11, .22, 0], 'koerper');
  f.userData.flug = 0; f.userData.pick = Math.random() * 5;
  f.bewegung = (g, dt) => {
    const fl = g.userData.flug, s = Math.sin(g.zeit * 22) * fl; g.teile.fluegelL.rotation.z = -fl * 1.3 + s; g.teile.fluegelR.rotation.z = fl * 1.3 - s;
    g.userData.pick -= dt; if (!fl) { g.teile.koerper.rotation.x = g.userData.pick < .5 ? Math.abs(Math.sin(g.zeit * 12)) * .7 : 0; if (g.userData.pick < 0) g.userData.pick = 2 + Math.random() * 5; } else g.teile.koerper.rotation.x = 0;
  };
  f.hoehe = .6; return f;
}
const pferdKoerper = () => bauen([
  { g: kugel(.34, 18, 14), f: '#fdfaf2', f2: '#ddd6cf', p: [0, 1.15, 0], s: [.85, .95, 1.85] }, { g: kapsel(.17, .5), f: '#f7f2e8', p: [0, 1.5, .68], r: [.65, 0, 0] },
  { g: kapsel(.13, .28), f: '#fdfaf2', p: [0, 1.82, 1.0], r: [1.75, 0, 0] }, { g: kugel(.1), f: '#e6cfc2', p: [0, 1.76, 1.21], s: [1, .9, .9] },
  ...[-1, 1].flatMap((x): Teil[] => [{ g: kegel(.05, .16, 8), f: '#f0e8dc', p: [x * .08, 2.02, .84] }, { g: kugel(.028), f: '#241812', p: [x * .115, 1.88, 1.02] }]),
  ...[0, 1, 2, 3, 4].map((i): Teil => ({ g: kugel(.11, 10, 8), f: '#d8c39a', p: [0, 1.95 - i * .13, .68 - i * .09], s: [.5, 1, .9] })),
  { g: kapsel(.08, .45), f: '#d8c39a', p: [0, 1.05, -.7], r: [-.25, 0, 0] }, { g: ring(.3, .03), f: '#b3423e', p: [0, 1.22, .3], r: [.35, 0, 0], s: [.95, 1.15, 1] }]);
export function pferd(): Figur {
  const f = new Figur(false, .8); f.teil('koerper', pferdKoerper());
  for (const [n, x] of [['L', -1], ['R', 1]] as const) f.teil('bein' + n, bauen([.42, -.42].flatMap((z): Teil[] => [{ g: walze(.075, .055, .8, 8), f: '#efe8dc', p: [0, -.42, z] }, { g: walze(.07, .085, .1, 8), f: '#6b5444', p: [0, -.83, z] }])), [x * .18, .9, 0]);
  f.hoehe = 2.2; return f;
}
export function kutsche(): THREE.Group {
  const g = new THREE.Group(), m = mat(false);
  const wagen = new THREE.Mesh(bauen([
    { g: drehform([[.001, .75], [.75, .8], [1.02, 1.2], [1.05, 1.6], [.95, 1.7]], 24), f: '#b3423e', f2: '#7e2d30', s: [1, 1, 1.3] }, { g: drehform([[1.0, 1.66], [1.04, 1.72], [1.0, 1.78]], 24), f: '#ffd45e', s: [1, 1, 1.3] },
    { g: drehform([[1.12, 2.55], [.9, 2.85], [.4, 3.02], [.001, 3.06]], 24), f: '#e4b64c', f2: '#c08c2c', s: [1, 1, 1.3] }, { g: kugel(.12), f: '#ffd45e', p: [0, 3.14, 0] },
    ...[[.75, .95], [-.75, .95], [.75, -.95], [-.75, -.95]].map(([x, z]): Teil => ({ g: walze(.04, .04, 1, 8), f: '#ffd45e', p: [x, 2.15, z] })),
    { g: kasten(1.1, .12, .6), f: '#5d3820', p: [0, .85, -1.6] }, { g: walze(.05, .05, 2.6, 8), f: '#5d3820', p: [0, .7, 2.1], r: [Math.PI / 2, 0, 0] }]), m);
  g.add(wagen); g.userData.raeder = [];
  const rad = bauen([{ g: ring(.5, .06), f: '#e4b64c' }, { g: kugel(.1), f: '#b3423e' }, ...[0, 1, 2, 3].map((i): Teil => ({ g: walze(.03, .03, .95, 6), f: '#8c5a2f', r: [0, 0, i * Math.PI / 4] }))]);
  for (const [x, z] of [[1.05, .95], [-1.05, .95], [1.05, -.95], [-1.05, -.95]]) { const r = new THREE.Mesh(rad, m), h = new THREE.Group(); h.rotation.y = Math.PI / 2; h.position.set(x, .55, z); h.add(r); g.add(h); g.userData.raeder.push(r); }
  return g;
}
