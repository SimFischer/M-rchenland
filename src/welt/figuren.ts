// Alle Figuren sind selbst gebaut, nach den Beschreibungen bei Grimm.
import * as THREE from 'three';
import { bauen, drehform, kapsel, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
import { farbMat, malen } from './material';
import { rundTextur } from './tal';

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

const HAUT = '#f0c19c';
export const auge = (x: number, y: number, z: number, r: number, iris: string): Teil[] => [
  { g: kugel(r, 14, 10), f: '#fffaf0', p: [x, y, z], s: [.82, 1.12, .55] },
  { g: kugel(r * .62, 12, 8), f: iris, p: [x * .97, y - r * .05, z + r * .36], s: [.9, 1.1, .5] },
  { g: kugel(r * .34, 10, 8), f: '#1d1310', p: [x * .97, y - r * .05, z + r * .58], s: [1, 1.1, .5] },
  { g: kugel(r * .17, 8, 6), f: '#ffffff', p: [x * .97 + r * .2, y + r * .28, z + r * .74] },
];
const gesicht = (r: number, brauen: string): Teil[] => [
  { g: kugel(r * .1, 10, 8), f: '#e8ab86', p: [0, -r * .12, r * .97] },
  { g: ring(r * .2, r * .022, Math.PI * .8, 14), f: '#a34a3d', p: [0, -r * .3, r * .9], r: [-.25, 0, Math.PI * 1.1] },
  { g: kugel(r * .17, 10, 8), f: '#eb9d86', p: [-r * .5, -r * .26, r * .74], s: [1, .65, .35], r: [0, -.55, 0] },
  { g: kugel(r * .17, 10, 8), f: '#eb9d86', p: [r * .5, -r * .26, r * .74], s: [1, .65, .35], r: [0, .55, 0] },
  { g: kapsel(r * .035, r * .2), f: brauen, p: [-r * .36, r * .38, r * .87], r: [0, 0, Math.PI / 2 + .15] },
  { g: kapsel(r * .035, r * .2), f: brauen, p: [r * .36, r * .38, r * .87], r: [0, 0, Math.PI / 2 - .15] },
];
interface MenschOpt { bunt?: boolean; r?: number; haar: string; iris: string; aermel: string; kopfTeile: Teil[]; koerper: Teil[]; bein: string; schuh: string; armY?: number; armX?: number; kopfY: number; beinY?: number }
export function mensch(o: MenschOpt): Figur {
  const f = new Figur(o.bunt, .55), r = o.r ?? .3, by = o.beinY ?? .42;
  f.teil('koerper', bauen(o.koerper), [0, 0, 0]);
  f.teil('kopf', bauen([{ g: kugel(r, 26, 20), f: HAUT, s: [1, 1.04, .97] }, { g: kugel(r * .2), f: HAUT, p: [-r * .97, -r * .08, 0], s: [.5, 1, .8] }, { g: kugel(r * .2), f: HAUT, p: [r * .97, -r * .08, 0], s: [.5, 1, .8] }, ...gesicht(r, o.haar), ...o.kopfTeile]), [0, o.kopfY, 0], 'koerper');
  f.teil('augen', bauen([...auge(-r * .36, r * .08, r * .83, r * .2, o.iris), ...auge(r * .36, r * .08, r * .83, r * .2, o.iris)]), [0, 0, 0], 'kopf', false);
  for (const [n, x] of [['L', -1], ['R', 1]] as const) {
    f.teil('arm' + n, bauen([{ g: kapsel(.065, .26), f: o.aermel, p: [x * .05, -.17, 0], r: [0, 0, x * .16] }, { g: kugel(.075, 12, 10), f: HAUT, p: [x * .1, -.41, .01] }, { g: kugel(.03, 8, 6), f: HAUT, p: [x * .05, -.4, .06] }]), [x * (o.armX ?? .22), o.armY ?? .98, 0], 'koerper');
    f.teil('bein' + n, bauen([{ g: walze(.075, .065, by - .06, 10), f: o.bein, p: [0, -(by - .06) / 2, 0] }, { g: kugel(.1, 12, 8), f: o.schuh, p: [0, -by + .06, .05], s: [.85, .62, 1.45] }]), [x * .11, by, 0]);
  }
  f.hoehe = o.kopfY + r + .15; return f;
}

const GOLD = '#ffcf4a', GOLD2 = '#c98a1e';
const kranz = (n: number, r: number, y: number, g: () => THREE.BufferGeometry, f: string): Teil[] => Array.from({ length: n }, (_, i) => ({ g: g(), f, p: [Math.sin(i / n * 6.283) * r, y, Math.cos(i / n * 6.283) * r] }));
/** Der Hut des Hauptmanns: breite Krempe, vorn hochgeschlagen, mit roter Feder. h = Höhe über der Kopfmitte. */
export const RAEUBERHUT = (h: number): Teil[] => [{ g: drehform([[.47, .05], [.49, .09], [.3, .04], [.275, .25], [.2, .33], [.001, .34]], 24), f: '#5a4634', f2: '#3a2c20', p: [0, .15 + h, -.05], r: [-.14, 0, .04] }, { g: ring(.292, .03), f: '#a8332f', p: [0, .23 + h, -.055], r: [Math.PI / 2 - .14, .04, 0] }, { g: kasten(.1, .1, .03), f: GOLD, p: [0, .25 + h, .24], r: [-.2, 0, 0] }, ...[0, 1, 2, 3, 4].map((i): Teil => ({ g: kugel(.062 - i * .006, 9, 7), f: i % 2 ? '#e2574a' : '#c8332f', f2: '#94202a', p: [.27 + i * .035, .32 + h + i * .075, -.1 - i * .035], s: [.45, 1.3, 1], r: [-.3, 0, -.35] }))];
export const rose = (x: number, y: number, z: number, f: string, g = 1): Teil[] => [{ g: kugel(.052 * g, 8, 6), f, f2: '#b8324f', p: [x, y, z] }, { g: kugel(.03 * g, 7, 5), f: '#c7304e', p: [x * 1.05, y + .015, z * 1.05 + .01] }];
export const ROSENKRANZ = (y = .2): Teil[] => [{ g: ring(.32, .03, Math.PI * 2, 28), f: '#6fa04a', f2: '#47733a', p: [0, y - .01, -.03], r: [Math.PI / 2 - .2, 0, 0] }, ...Array.from({ length: 12 }, (_, i): Teil[] => { const w = i * .5236, q = y + Math.cos(w) * .064, x = Math.sin(w) * .335, z = Math.cos(w) * .33 - .03; return i % 3 === 2 ? [{ g: kugel(.05, 7, 5), f: '#7fb356', p: [x, q, z], s: [1.2, .5, .8], r: [0, w, .5] }] : rose(x, q + .02, z, i % 2 ? '#f0728c' : '#fff0ea', 1.15); }).flat()];
export const KOCHMUETZE = (y = .2): Teil[] => [{ g: walze(.3, .31, .15, 24), f: '#fffdf6', f2: '#e3dccb', p: [0, y, -.04], r: [-.12, 0, 0] }, ...Array.from({ length: 9 }, (_, i): Teil => { const a = i / 9 * Math.PI * 2; return { g: kugel(.16, 12, 9), f: '#ffffff', f2: '#dfd8c8', p: [Math.sin(a) * .2, y + .19, Math.cos(a) * .2 - .07], s: [1, .95, 1] }; }), { g: kugel(.2, 12, 9), f: '#ffffff', p: [0, y + .25, -.07] }];
const HUETE: Record<string, Teil[]> = {
  ohne: [], rosenkranz: ROSENKRANZ(), kochmuetze: KOCHMUETZE(),
  raeuberhut: RAEUBERHUT(0),
  barett: [{ g: ring(.32, .035), f: '#7d2a48', p: [0, .18, -.04], r: [Math.PI / 2 - .16, 0, 0] }, { g: kugel(.4, 22, 12), f: '#b03a62', f2: '#7d2a48', p: [.07, .27, -.08], s: [1.06, .4, 1], r: [-.12, 0, -.2] }, { g: kugel(.04, 10, 8), f: GOLD, p: [-.24, .24, .2] }, ...[0, 1, 2, 3, 4, 5].map((i): Teil => ({ g: kugel(.058 - i * .005, 9, 7), f: i % 2 ? '#fffaf0' : '#ffe9a8', f2: '#d9c48a', p: [-.27 - i * .03, .28 + i * .07, .16 - i * .075], s: [.42, 1.2, 1], r: [-.7, 0, .35] }))],
  bluetenzopf: [{ g: ring(.325, .05, Math.PI * 2, 30), f: '#ffd66e', f2: '#c98a2e', p: [0, .19, -.03], r: [Math.PI / 2 - .2, 0, 0] }, ...Array.from({ length: 26 }, (_, i): Teil => { const w = i * .2417, y = .2 + Math.cos(w) * .066; return { g: kugel(.06, 8, 6), f: ['#ffdc78', '#f3c04e', '#e7ad3e'][i % 3], f2: '#c98a2e', p: [Math.sin(w) * .335, y + (i % 2 ? .02 : -.015), Math.cos(w) * .335 - .03], s: [1.25, .75, .9], r: [0, w, i % 2 ? .5 : -.5] }; }), ...Array.from({ length: 7 }, (_, i): Teil[] => { const w = (i - 3) * .52, y = .24 + Math.cos(w) * .066, x = Math.sin(w) * .37, z = Math.cos(w) * .37 - .03; return [...[0, 1, 2, 3, 4].map((k): Teil => ({ g: kugel(.03, 7, 5), f: ['#e58aa5', '#ffffff', '#8fb0f0'][i % 3], p: [x + Math.cos(k * 1.257) * .038 * Math.cos(w), y + Math.sin(k * 1.257) * .038, z - Math.cos(k * 1.257) * .038 * Math.sin(w)] })), { g: kugel(.024, 7, 5), f: '#ffe38a', p: [x * 1.06, y, z * 1.06] }]; }).flat()],
  detektiv: [{ g: kugel(.35, 22, 14), f: '#a8845a', f2: '#7a5c3c', p: [0, .15, -.05], s: [1, .82, 1.02] }, ...[-1, 0, 1].map((x): Teil => ({ g: ring(.345, .011, Math.PI, 20), f: '#5f7a5a', p: [x * .13, .15, -.05], r: [0, Math.PI / 2, 0], s: [1 - Math.abs(x) * .07, .84 - Math.abs(x) * .05, 1] })), ...[0, 1].map((i): Teil => ({ g: ring(.35 - i * .05, .011, Math.PI * 2, 24), f: '#6a4a30', p: [0, .2 + i * .1, -.05], r: [Math.PI / 2, 0, 0] })), { g: kugel(.21, 14, 8), f: '#8f6c46', f2: '#6a4a30', p: [0, .16, .3], s: [1.15, .16, .8], r: [.3, 0, 0] }, { g: kugel(.21, 14, 8), f: '#8f6c46', f2: '#6a4a30', p: [0, .13, -.38], s: [1.15, .16, .7], r: [-.4, 0, 0] }, ...[-1, 1].map((s): Teil => ({ g: kugel(.075, 9, 7), f: '#c8443c', p: [s * .075, .47, -.05], s: [1.2, .7, .5], r: [0, 0, s * .35] })), { g: kugel(.035, 8, 6), f: '#a8332f', p: [0, .47, -.02] }],
  zwergenmuetze: [{ g: drehform([[.37, 0], [.345, .1], [.25, .32], [.1, .54], [.001, .66]], 22), f: '#c8443c', f2: '#94302c', p: [0, .1, -.06], r: [-.32, 0, 0] }, { g: ring(.36, .045), f: '#f3ead6', p: [0, .14, -.04], r: [Math.PI / 2 - .32, 0, 0] }, { g: kugel(.075, 10, 8), f: '#fff6d8', p: [0, .7, -.28] }, { g: walze(.09, .1, .1, 14), f: '#8a6a3a', f2: '#5f4626', p: [0, .28, .27], r: [Math.PI / 2 - .3, 0, 0] }, { g: kugel(.078, 12, 9), f: '#fff3b0', f2: '#ffd45e', p: [0, .295, .325], s: [1, 1, .5] }],
  strohhut: [{ g: walze(.45, .47, .03, 24), f: '#e6c069', p: [0, .2, -.05], r: [-.14, 0, 0] }, { g: kugel(.33, 18, 12), f: '#efcf7e', f2: '#d9ad52', p: [0, .22, -.06], s: [1, .78, 1] }, { g: ring(.325, .028), f: '#b5473c', p: [0, .25, -.055], r: [Math.PI / 2 - .14, 0, 0] }],
  diadem: [{ g: ring(.325, .02), f: GOLD, p: [0, .2, -.02], r: [Math.PI / 2 - .3, 0, 0] }, { g: kegel(.075, .17, 4), f: GOLD, f2: GOLD2, p: [0, .35, .27], r: [-.25, 0, 0], s: [1, 1, .4] }, ...[-1, 1].map((x): Teil => ({ g: kegel(.05, .11, 4), f: GOLD, f2: GOLD2, p: [x * .12, .32, .25], r: [-.25, 0, -x * .25], s: [1, 1, .4] })), { g: kugel(.036, 10, 8), f: '#3fae6a', p: [0, .31, .325] }],
  krone: [{ g: walze(.23, .21, .12, 18), f: GOLD, f2: GOLD2, p: [0, .4, -.03] }, ...kranz(7, .2, .5, () => kegel(.05, .15, 6), GOLD).map(x => ({ ...x, p: [x.p![0], x.p![1], x.p![2] - .03] as [number, number, number] })), ...kranz(7, .225, .4, () => kugel(.025, 8, 6), '#3fae6a').map(x => ({ ...x, p: [x.p![0], x.p![1], x.p![2] - .03] as [number, number, number] }))],
  erdbeerkranz: [{ g: ring(.315, .035, Math.PI * 2, 28), f: '#6fa04a', f2: '#47733a', p: [0, .19, -.03], r: [Math.PI / 2 - .2, 0, 0] }, ...Array.from({ length: 16 }, (_, i): Teil => { const w = i * .3927, y = .2 + Math.cos(w) * .062; return { g: kugel(.05, 7, 5), f: i % 2 ? '#7fb356' : '#5f9444', p: [Math.sin(w) * .33, y + (i % 2) * .03, Math.cos(w) * .325 - .03], s: [1.2, .45, .8], r: [0, w, .5] }; }), ...Array.from({ length: 8 }, (_, i): Teil[] => { const w = i * .7854 + .2, y = .235 + Math.cos(w) * .062, x = Math.sin(w) * .35, z = Math.cos(w) * .345 - .03; return i % 4 === 3 ? [{ g: kugel(.045, 8, 6), f: '#fffaf0', p: [x, y, z], s: [1, .6, 1] }, { g: kugel(.018, 6, 5), f: '#ffd45e', p: [x * 1.06, y + .025, z * 1.06] }] : [{ g: kegel(.055, .11, 9), f: '#d8303a', f2: '#e8574f', p: [x, y, z], r: [Math.PI, 0, 0] }, { g: kugel(.05, 9, 7), f: '#d8303a', p: [x, y + .045, z], s: [1.08, .6, 1.08] }, { g: kegel(.045, .03, 5), f: '#5f9444', p: [x, y + .083, z] }]; }).flat()],
  muellermuetze: [{ g: walze(.335, .345, .11, 24), f: '#f3ead6', f2: '#cbbd9d', p: [0, .19, -.05], r: [-.14, 0, 0] }, { g: kugel(.37, 20, 12), f: '#fffdf6', f2: '#ddd3bd', p: [.05, .33, -.1], s: [1.05, .52, 1], r: [-.12, 0, -.16] }, { g: ring(.342, .016), f: '#5b7fe0', p: [0, .165, -.045], r: [Math.PI / 2 - .14, 0, 0] }, { g: walze(.008, .01, .3, 4), f: '#d8a83c', p: [-.3, .32, .1], r: [.1, 0, .35] }, ...Array.from({ length: 8 }, (_, i): Teil => ({ g: kugel(.03, 6, 5), f: '#f0c455', f2: '#c98f2e', p: [-.345 - i * .012 + (i % 2 ? .025 : -.025), .38 + i * .026, .11], s: [.7, 1.4, .7], r: [0, 0, i % 2 ? -.4 : .8] })), ...[[-.27, .22, .2], [-.2, .24, .255]].flatMap(([x, y, z]): Teil[] => [{ g: kugel(.048, 8, 6), f: '#5b7fe0', f2: '#3a55a8', p: [x, y, z], s: [1, .9, .7] }, { g: kugel(.02, 6, 5), f: '#2f3a86', p: [x * 1.08, y, z * 1.13] }])],
  hoerner: [{ g: kugel(.345, 20, 14), f: '#f6f1e6', f2: '#d5ccbd', p: [0, .1, -.06], s: [1, .92, 1] }, ...kranz(15, .315, .12, () => kugel(.062, 8, 6), '#ffffff').map(x => ({ ...x, p: [x.p![0], x.p![1] + x.p![2] * .22, x.p![2] - .03] as [number, number, number] })), ...[-1, 1].flatMap((x): Teil[] => [{ g: kegel(.055, .2, 10), f: '#c9b797', f2: '#8f7c66', p: [x * .15, .46, -.02], r: [-.35, 0, -x * .3] }, { g: kugel(.1, 10, 8), f: '#e9e2d4', f2: '#cdbfae', p: [x * .37, .2, -.05], s: [1.25, .5, .75], r: [0, 0, -x * .45] }])],
  glueck: [{ g: walze(.42, .45, .04, 24), f: '#8a5a38', p: [0, .2, -.05], r: [-.12, 0, 0] }, { g: kugel(.32, 18, 12), f: '#a87048', f2: '#7d5030', p: [0, .24, -.07], s: [1, .82, 1] }, { g: ring(.318, .032), f: '#3f7a3a', p: [0, .27, -.06], r: [Math.PI / 2 - .12, 0, 0] }, ...[0, 1, 2, 3].map((i): Teil => ({ g: kugel(.062, 10, 8), f: '#5fae4a', f2: '#3f8a35', p: [.13 + Math.cos(i * 1.571 + .785) * .068, .37 + Math.sin(i * 1.571 + .785) * .068, .235], s: [1, 1, .4], r: [-.35, .3, 0] })), { g: kugel(.02, 8, 6), f: '#e4f2c0', p: [.135, .37, .265] }],
  kaeppchen: [{ g: new THREE.SphereGeometry(.375, 24, 14, 0, Math.PI * 2, 0, Math.PI * .52), f: '#cf2f30', f2: '#94202a', p: [0, .09, -.075], r: [-.5, 0, 0] }, { g: ring(.352, .03, Math.PI * 2, 30), f: '#e85a4f', p: [0, .12, -.03], r: [Math.PI / 2 - .5, 0, 0] }],
  haube: [{ g: new THREE.SphereGeometry(.375, 24, 14, 0, Math.PI * 2, 0, Math.PI * .52), f: '#fffaf0', f2: '#dcd3c2', p: [0, .1, -.075], r: [-.45, 0, 0] }, ...Array.from({ length: 19 }, (_, i): Teil => { const w = (i - 9) * .21; return { g: kugel(.052, 7, 5), f: '#ffffff', f2: '#ecdfe0', p: [Math.sin(w) * .365, .28 - Math.abs(w) * .1, Math.cos(w) * .285 - .0] }; }), ...[-1, 1].map((x): Teil => ({ g: kugel(.07, 8, 6), f: '#e58aa5', p: [x * .075, .41, .2], s: [1.3, .8, .5], r: [0, 0, x * .3] })), { g: kugel(.035, 8, 6), f: '#c8607d', p: [0, .41, .23] }],
  filzhut: [{ g: new THREE.LatheGeometry([[.44, 0], [.45, .03], [.3, .055], [.25, .27], [.001, .31]].map(([x, y]) => new THREE.Vector2(x, y)), 24), f: '#5f7a4c', f2: '#42583a', p: [0, .2, -.05], r: [-.18, 0, .06] }, { g: ring(.292, .026), f: '#a8583a', p: [0, .275, -.06], r: [Math.PI / 2 - .18, .06, 0] }, { g: kegel(.045, .3, 6), f: '#fdfaf2', f2: '#cfd6e0', p: [.27, .42, -.08], r: [-.3, 0, -.45], s: [1, 1, .35] }],
  perlenkrone: [{ g: walze(.235, .24, .07, 20), f: '#dfe3ea', f2: '#aeb6c4', p: [0, .31, -.03] }, ...kranz(9, .2, .41, () => kegel(.035, .17, 6), '#dfe3ea').map(x => ({ ...x, p: [x.p![0], x.p![1], x.p![2] - .03] as [number, number, number] })), ...kranz(9, .2, .51, () => kugel(.042, 10, 8), '#fff8f2').map(x => ({ ...x, p: [x.p![0], x.p![1], x.p![2] - .03] as [number, number, number] })), ...kranz(18, .225, .31, () => kugel(.024, 8, 6), '#fbe9ef').map(x => ({ ...x, p: [x.p![0], x.p![1], x.p![2] - .03] as [number, number, number] })), { g: new THREE.OctahedronGeometry(.055, 0), f: '#e2475a', p: [0, .35, .2], s: [.8, 1.1, .5] }],
  federkrone: [{ g: walze(.2, .185, .07, 18), f: GOLD, f2: '#a8762a', p: [0, .33, -.02] }, ...Array.from({ length: 7 }, (_, i): Teil => ({ g: kegel(.04, .12, 6), f: GOLD, p: [Math.sin(i * .898) * .18, .42, Math.cos(i * .898) * .18 - .02] })), { g: kugel(.1, 14, 10), f: '#a8733f', f2: '#e6cfa6', p: [0, .44, -.02], s: [.95, .9, 1.2] }, { g: kugel(.068, 12, 9), f: '#a8733f', p: [0, .54, .07] }, { g: kegel(.018, .07, 6), f: '#4a3524', p: [0, .535, .16], r: [Math.PI / 2, 0, 0] }, { g: kasten(.05, .13, .02), f: '#7d5330', p: [0, .55, -.14], r: [-.35, 0, 0] }, ...[-1, 1].flatMap((x): Teil[] => [{ g: kugel(.012, 6, 5), f: '#1d1310', p: [x * .045, .555, .115] }, { g: kugel(.06, 8, 6), f: '#7d5330', p: [x * .085, .45, -.04], s: [.35, .8, 1.3] }])],
  federhut: [{ g: walze(.34, .36, .07, 20), f: '#3f6b45', p: [0, .2, -.05], r: [-.12, 0, 0] }, { g: kegel(.31, .34, 18), f: '#5a8f5a', f2: '#3f6b45', p: [0, .38, -.09], r: [-.25, 0, 0] }, { g: kugel(.07, 10, 8), f: '#ffffff', f2: '#cfd9e6', p: [.27, .45, -.08], s: [.45, 3.4, 1], r: [-.5, 0, -.45] }, { g: kugel(.05, 10, 8), f: '#dfe8f2', f2: '#b5c4d6', p: [.25, .38, .02], s: [.45, 3, 1], r: [-.2, 0, -.65] }],
};
/** Die Spielfigur, bleibt immer farbig. Beginnt als Bauernkind, Hüte und Kleider kommen als Geschenke dazu. */
/** Laterne in der Hand, um die Glühwürmchen kreisen. */
const wurm = new THREE.SpriteMaterial({ color: '#ffe88a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), schein = new THREE.SpriteMaterial({ color: '#ffd46a', transparent: true, opacity: .5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
function laterneTragen(f: Figur) {
  wurm.map ??= schein.map ??= rundTextur(); f.teil('laterne', bauen([{ g: ring(.05, .012, Math.PI * 2, 14), f: '#8a6a3a', p: [0, 0, 0] }, { g: kegel(.11, .08, 8), f: '#8a6a3a', f2: '#5f4626', p: [0, -.09, 0] }, { g: walze(.075, .09, .17, 10), f: '#ffe9a0', f2: '#ffd45e', p: [0, -.21, 0] }, { g: walze(.1, .1, .03, 10), f: '#5f4626', p: [0, -.31, 0] }, ...[0, 1, 2, 3].map((i): Teil => ({ g: walze(.008, .008, .18, 4), f: '#5f4626', p: [Math.cos(i * 1.571) * .088, -.21, Math.sin(i * 1.571) * .088] }))]), [.1, -.46, .05], 'armR');
  const s = new THREE.Sprite(schein); s.position.y = -.21; s.scale.setScalar(.75); f.teile.laterne.add(s); const l = Array.from({ length: 6 }, () => { const q = new THREE.Sprite(wurm); q.scale.setScalar(.13); f.add(q); return q; });
  f.bewegung = q => { const arm = q.teile.armR.rotation; if (q.jubel <= 0) { arm.x = -.95 + arm.x * .12; arm.z = .18; } q.teile.laterne.rotation.x = -arm.x; l.forEach((x, i) => { const t = q.zeit * (.7 + i * .09) + i * 1.05; x.position.set(Math.cos(t) * (.62 + (i % 3) * .16), .75 + (i % 4) * .28 + Math.sin(q.zeit * 1.6 + i * 2) * .14, Math.sin(t) * (.62 + (i % 3) * .16)); }); };
}
export function kind(a: { wer: string; hut: string; kleid: string; licht?: string } = { wer: 'maedchen', hut: 'ohne', kleid: 'bauer' }): Figur {
  const r = .31, junge = a.wer === 'junge', edel = a.kleid === 'koenig', H = junge ? '#7a4a2a' : '#8f4f26', H2 = junge ? '#5d3820' : '#6b3719', hut = HUETE[a.hut] ?? [], bedeckt = a.hut === 'detektiv' || a.hut === 'zwergenmuetze' || a.hut === 'muellermuetze' || a.hut === 'raeuberhut' || a.hut === 'barett' || a.hut === 'glueck' || a.hut === 'hoerner' || a.hut === 'strohhut' || a.hut === 'federhut' || a.hut === 'krone' || a.hut === 'filzhut' || a.hut === 'perlenkrone' || a.hut === 'kaeppchen' || a.hut === 'haube' || a.hut === 'kochmuetze';
  const hemd = edel ? (junge ? '#3b5fa3' : '#a93f62') : '#efe0bd', stoff = edel ? (junge ? '#2f4a86' : '#c4567a') : junge ? '#8a6038' : '#2f7f86', stoff2 = edel ? (junge ? '#22376a' : '#8f3352') : junge ? '#6b4727' : '#1e5a66';
  const zopf = (x: number): Teil[] => [...Array.from({ length: 5 }, (_, i): Teil => ({ g: kugel(.075 - i * .005, 10, 8), f: i % 2 ? H : '#a3602f', p: [x * (.29 + i * .018), -.13 - i * .085, .03 + i * .012], s: [1, .82, .9] })), { g: ring(.045, .02), f: edel ? GOLD : '#d9534a', p: [x * .37, -.53, .08], r: [Math.PI / 2, 0, 0] }, { g: kugel(.05, 8, 6), f: '#a3602f', p: [x * .375, -.6, .085], s: [.8, 1.3, .8] }];
  const koerper: Teil[] = junge ? [
    { g: drehform([[.001, .4], [.25, .41], [.24, .6], [.2, .88], [.12, 1.02], [.001, 1.04]]), f: hemd, f2: edel ? '#2f4a86' : '#d9c08c' },
    { g: drehform([[.262, .55], [.255, .66], [.222, .84], [.17, .96]]), f: stoff, f2: stoff2 }, { g: drehform([[.001, .3], [.2, .31], [.255, .44], [.25, .52]]), f: edel ? '#e9dcc0' : '#6b5a45', f2: edel ? '#cdbb92' : '#4f4233' },
    { g: ring(.25, .028), f: edel ? GOLD : '#4a2f1e', p: [0, .54, 0], r: [Math.PI / 2, 0, 0] }, { g: kasten(.075, .07, .03), f: '#e4b64c', p: [0, .54, .265] }, ...[0, 1].map((i): Teil => ({ g: kugel(.02, 8, 6), f: '#e4b64c', p: [0, .68 + i * .12, .25 - i * .025] })),
  ] : [
    { g: drehform([[.001, .7], [.2, .72], [.19, .9], [.12, 1.02], [.001, 1.04]]), f: hemd },
    { g: drehform([[.001, .24], [.42, .25], [.43, .29], [.33, .52], [.215, .74], [.2, .78]], 24), f: stoff, f2: stoff2 }, { g: drehform([[.44, .27], [.425, .34]], 24), f: edel ? GOLD : '#e4b64c' },
    { g: drehform([[.212, .72], [.215, .86], [.18, .95]]), f: edel ? '#8f3352' : '#8a4b35', f2: edel ? '#6f2540' : '#6f3a29' }, { g: ring(.21, .024), f: '#e4b64c', p: [0, .76, 0], r: [Math.PI / 2, 0, 0] },
    ...(edel ? [] : [{ g: kasten(.26, .34, .02), f: '#f6ead0', f2: '#e3cfa0', p: [0, .53, .315] as [number, number, number], r: [-.42, 0, 0] as [number, number, number] }]),
  ];
  const samt = a.kleid === 'rot', sohn = a.kleid === 'sohn'; if (a.kleid === 'umhang' || edel || samt || sohn) { const u = sohn ? '#4f74ad' : samt ? '#cf2f30' : edel ? '#a8332f' : '#f4f6fa', u2 = sohn ? '#2c4678' : samt ? '#94202a' : edel ? '#7d2326' : '#b9c7da'; koerper.push({ g: new THREE.CylinderGeometry(.17, .5, .8, 22, 1, true, Math.PI * .32, Math.PI * 1.36), f: u, f2: u2, p: [0, .64, -.05] }, { g: ring(.17, .05), f: sohn ? GOLD : samt ? '#e85a4f' : edel ? '#fbf6ea' : '#dfe8f2', p: [0, 1.0, 0], r: [Math.PI / 2, 0, 0] }, { g: kugel(.045), f: GOLD, p: [0, .97, .2] }); if (sohn) { koerper.push({ g: new THREE.CylinderGeometry(.485, .505, .055, 22, 1, true, Math.PI * .32, Math.PI * 1.36), f: GOLD, p: [0, .27, -.05] }); for (let i = 0; i < 14; i++) { const w = Math.PI * (.42 + (i % 7) / 6 * 1.16), z = i > 6 ? 1 : 0, q = .345 + z * .085; koerper.push({ g: new THREE.OctahedronGeometry(.042, 0), f: GOLD, p: [Math.sin(w) * q, .66 - z * .2, Math.cos(w) * q - .05], s: [1, 1.3, .5], r: [0, w, 0] }); } } else if (!edel && !samt) for (let z = 0; z < 4; z++) for (let i = 0; i < 9; i++) { const w = Math.PI * (.4 + (i + (z % 2) * .5) / 9 * 1.24), q = .27 + z * .075; koerper.push({ g: kugel(.07, 7, 5), f: z % 2 ? '#ffffff' : '#dbe5f0', p: [Math.sin(w) * q, .84 - z * .17, Math.cos(w) * q - .05], s: [1, 1.35, .4], r: [0, w, 0] }); } }
  else if (a.kleid === 'rosen') { const r0 = junge ? .28 : .24; koerper.push({ g: drehform(junge ? [[.3, .5], [.285, .68], [.245, .86], [.18, .98]] : [[.265, .56], [.25, .72], [.235, .86], [.19, .98]], 24), f: '#f08aa4', f2: '#c4486c' }, ...(junge ? [] : [{ g: drehform([[.48, .23], [.48, .3], [.41, .46], [.3, .64], [.24, .75]], 24), f: '#f08aa4', f2: '#c4486c' }]), { g: ring(r0 + .025, .024), f: '#6fa04a', p: [0, junge ? .58 : .74, 0] as [number, number, number], r: [Math.PI / 2, 0, 0] as [number, number, number] }, { g: ring(.145, .045), f: '#fff6ee', p: [0, 1.01, 0], r: [Math.PI / 2, 0, 0] }, ...Array.from({ length: junge ? 7 : 11 }, (_, i): Teil[] => { const n = junge ? 7 : 11, w = i / n * Math.PI * 2, R = junge ? .3 : .475, y = junge ? .56 : .31, x = Math.sin(w) * R, z = Math.cos(w) * R; return [{ g: kugel(.046, 8, 6), f: i % 2 ? '#fff0ea' : '#e2475f', f2: '#b8324f', p: [x, y, z] }, { g: kugel(.026, 7, 5), f: '#c7304e', p: [x * 1.07, y + .012, z * 1.07] }]; }).flat(), { g: kugel(.05, 9, 7), f: '#e2475f', f2: '#a8283c', p: [.12, .9, r0 - .015] }, { g: kugel(.028, 7, 5), f: '#ff9aae', p: [.125, .91, r0 + .025] }); }
  else if (a.kleid === 'wolle') { const r0 = junge ? .275 : .25; koerper.push({ g: drehform([[r0 + .02, .56], [r0 + .015, .66], [r0 - .02, .84], [.18, .97], [.13, 1.02]], 22), f: '#f6f1e6', f2: '#ddd2c0' }, { g: ring(.15, .06), f: '#ffffff', p: [0, 1.01, 0], r: [Math.PI / 2, 0, 0] }, ...kranz(16, r0 + .015, .57, () => kugel(.05, 7, 5), '#ffffff'), ...[0, 1, 2].map((i): Teil => ({ g: kugel(.028, 8, 6), f: '#a86b3c', p: [0, .66 + i * .11, r0 + .015 - i * .026] }))); }
  else if (a.kleid === 'kater') { const r0 = junge ? .28 : .255; koerper.push({ g: drehform([[r0 + .1, .42], [r0 + .03, .56], [r0, .7], [r0 - .03, .86], [.17, .98]], 24), f: '#b23a34', f2: '#7d2326' }, { g: drehform([[r0 + .105, .41], [r0 + .09, .45]], 24), f: GOLD }, { g: ring(r0 + .025, .03), f: '#3a2417', p: [0, .57, 0], r: [Math.PI / 2, 0, 0] }, { g: kasten(.1, .09, .03), f: GOLD, p: [0, .57, r0 + .04] }, { g: ring(.15, .055), f: '#fffaf0', p: [0, 1.0, 0], r: [Math.PI / 2, 0, 0] }, { g: kegel(.075, .2, 10), f: '#fffaf0', f2: '#e6dcc8', p: [0, .89, .2], s: [1, 1, .45] }, ...[0, 1].map((i): Teil => ({ g: kugel(.022, 8, 6), f: GOLD, p: [0, .66 + i * .08, r0 + .005 - i * .012] }))); }
  else if (a.kleid === 'musikant') { const r0 = junge ? .285 : .26; for (let i = 0; i < 12; i++) koerper.push({ g: new THREE.CylinderGeometry(r0 - .07, r0 + .07, .48, 3, 1, true, i * .5236, .5236), f: i % 2 ? '#3f6fa8' : '#f0c65a', f2: i % 2 ? '#2a4d7c' : '#cf9a35', p: [0, .7, 0] }); koerper.push({ g: ring(r0 + .035, .026), f: '#7d2a48', p: [0, .56, 0], r: [Math.PI / 2, 0, 0] }, ...kranz(12, .19, .98, () => kugel(.055, 8, 6), '#fffaf0'), { g: walze(.016, .016, .95, 6), f: '#7a4a2a', p: [0, .76, .24], r: [-.12, 0, .72] }, { g: kugel(.2, 16, 12), f: '#c9843f', f2: '#8f5528', p: [.1, .62, -.34], s: [.95, 1.25, .45], r: [0, 0, -.5] }, { g: walze(.052, .052, .012, 14), f: '#3a2417', p: [.09, .66, -.435], r: [Math.PI / 2, 0, 0] }, { g: kasten(.05, .52, .04), f: '#5f3a20', p: [-.12, .98, -.36], r: [0, 0, .5] }, { g: kasten(.1, .13, .05), f: '#7a4a2a', p: [-.26, 1.22, -.37], r: [0, 0, .5] }); }
  else if (a.kleid === 'schneider') { const r0 = junge ? .275 : .235; koerper.push({ g: drehform([[r0 + .035, .56], [r0 + .015, .7], [r0 - .02, .86], [.18, .98]], 24), f: '#3f8a86', f2: '#27605f' }, { g: walze(r0 + .045, r0 + .05, .12, 24), f: '#f0d58a', f2: '#d8b45a', p: [0, .6, 0] }, ...Array.from({ length: 7 }, (_, i): Teil[] => { const w = (i - 3) * .27, R = r0 + .055; return [{ g: kugel(.02, 7, 5), f: '#2a2028', p: [Math.sin(w) * R, .6, Math.cos(w) * R] }, ...[-1, 1].map((s): Teil => ({ g: kugel(.016, 6, 4), f: '#fffaf0', p: [Math.sin(w + s * .06) * (R + .005), .622, Math.cos(w + s * .06) * (R + .005)], s: [1, .8, .5] }))]; }).flat(), { g: ring(.14, .028), f: '#f2c84a', p: [0, 1.0, 0], r: [Math.PI / 2, 0, 0] }, ...[-1, 1].map((s): Teil => ({ g: kasten(.05, .3, .014), f: '#f2c84a', p: [s * .1, .83, r0 - .02], r: [-.16, 0, s * .06] })), { g: walze(.012, .003, .7, 7), f: '#dfe3ea', f2: '#9aa2ae', p: [r0 + .06, .5, -.08], r: [.5, 0, -.2] }); }
  else if (a.kleid === 'wald') { const r0 = junge ? .275 : .235; koerper.push({ g: drehform(junge ? [[.29, .54], [.285, .68], [.245, .86], [.18, .98]] : [[.262, .56], [.25, .72], [.235, .86], [.19, .98]], 24), f: '#5f9a6a', f2: '#3f6f4c' }, ...(junge ? [] : [{ g: drehform([[.46, .235], [.46, .3], [.4, .46], [.3, .64], [.24, .75]], 24), f: '#5f9a6a', f2: '#3f6f4c' }]), { g: ring(r0 + .02, .022), f: '#d9b95f', p: [0, junge ? .56 : .74, 0] as [number, number, number], r: [Math.PI / 2, 0, 0] as [number, number, number] }, { g: kasten(.13, .13, .02), f: '#d9b95f', p: [.1, .72, r0 - .015], r: [-.12, .3, .12] }, ...[0, 1, 2].map((i): Teil => ({ g: kugel(.022, 8, 6), f: '#a8583a', p: [0, .64 + i * .11, r0 + .01 - i * .022] })), { g: ring(.14, .042), f: '#a8583a', p: [0, 1.01, 0], r: [Math.PI / 2, 0, 0] }); }
  else koerper.push(junge ? { g: ring(.135, .04), f: '#b5473c', p: [0, 1.01, 0], r: [Math.PI / 2, 0, 0] } : { g: ring(.13, .03), f: '#f6ead0', p: [0, 1.01, 0], r: [Math.PI / 2, 0, 0] });
  const f = mensch({
    bunt: true, r, haar: H2, iris: junge ? '#4a6b3a' : '#4b6f94', aermel: hemd, bein: a.kleid === 'kater' ? '#8c3a26' : junge ? (edel ? '#e9dcc0' : '#6b5a45') : '#efe0bd', schuh: a.kleid === 'kater' ? '#6e2a1c' : '#4a2f1e', kopfY: 1.27, armY: .93, koerper,
    kopfTeile: [
      { g: new THREE.SphereGeometry(r * 1.09, 22, 14, 0, Math.PI * 2, 0, Math.PI * (junge ? .5 : .56)), f: H, f2: H2, p: [0, r * .16, -r * .1], r: [junge ? -.28 : -.38, 0, 0] },
      ...(junge ? [-.6, -.2, .25, .62].map((x, i): Teil => ({ g: kugel(r * .33, 12, 8), f: H, p: [x * r * 1.15, r * (.72 - Math.abs(x) * .28), r * (.66 - Math.abs(x) * .3)], s: [1, .55, .7], r: [0, 0, -x * .9 + i * .08] })) : [...[-1, 1].map((x): Teil => ({ g: kugel(r * .52, 14, 10), f: H, p: [x * r * .42, r * .72, r * .48], s: [1.05, .42, .7], r: [.2, 0, -x * .55] })), ...zopf(-1), ...zopf(1)]),
      ...(junge && !bedeckt ? [{ g: kegel(.05, .2, 8), f: H, p: [.05, r * 1.18, -.05] as [number, number, number], r: [-.5, 0, -.5] as [number, number, number] }] : []), ...hut],
  }); if (a.licht === 'laterne') laterneTragen(f); return f;
}
export function prinzessin(): Figur { // Leinenkleid und langer Zopf statt Ballkleid
  const r = .29;
  const zopf: Teil[] = []; for (let i = 0; i < 8; i++) zopf.push({ g: kugel(.078 - i * .003, 12, 8), f: i % 2 ? '#d9a441' : '#e7b95a', p: [.17 + i * .012, -.2 - i * .092, .1 - i * .012 + (i > 1 ? .07 : 0)], s: [1, .82, .85] });
  const f = mensch({
    r, haar: '#b98432', iris: '#3f6f9b', aermel: '#f3e6c8', bein: '#e8d5b0', schuh: '#8a4b35', kopfY: 1.42, armY: 1.1, armX: .19,
    koerper: [
      { g: drehform([[.001, .1], [.46, .1], [.48, .14], [.36, .45], [.22, .78], [.165, .9], [.2, 1.05], [.15, 1.17], [.08, 1.2], [.001, 1.21]], 28), f: '#f0dfb8', f2: '#d8b98a' },
      { g: drehform([[.485, .13], [.5, .17], [.465, .22]], 28), f: '#8e3b46' },
      { g: drehform([[.225, .76], [.18, .9], [.212, 1.04], [.17, 1.12]], 24), f: '#8e3b46', f2: '#702c38' },
      { g: ring(.185, .022), f: '#d8a63c', p: [0, .88, 0], r: [Math.PI / 2, 0, 0] },
      ...[0, 1, 2].map((i): Teil => ({ g: kapsel(.008, .09), f: '#f0d78a', p: [0, .95 + i * .06, .195 + i * .006], r: [0, 0, i % 2 ? .8 : -.8] }))],
    kopfTeile: [
      { g: new THREE.SphereGeometry(r * 1.08, 24, 16, 0, Math.PI * 2, 0, Math.PI * .56), f: '#e7b95a', f2: '#cf9638', p: [0, r * .14, -r * .12], r: [-.42, 0, 0] },
      { g: kugel(r * .5, 14, 10), f: '#e0ae4c', p: [-r * .42, r * .7, r * .5], s: [1.05, .42, .7], r: [.2, 0, .55] },
      { g: kugel(r * .5, 14, 10), f: '#e0ae4c', p: [r * .42, r * .7, r * .5], s: [1.05, .42, .7], r: [.2, 0, -.55] },
      ...zopf, { g: kegel(.05, .12, 10), f: '#e7b95a', p: [.26, -.98, .09], r: [Math.PI, 0, 0] }, { g: ring(.045, .02), f: '#8e3b46', p: [.255, -.91, .09], r: [Math.PI / 2, 0, 0] },
      { g: ring(r * .93, .018), f: '#ffd45e', p: [0, r * .52, 0], r: [Math.PI / 2 - .18, 0, 0] }, { g: kugel(.03), f: '#d9484f', p: [0, r * .62, r * .92] }],
  });
  f.teile.beinL.visible = f.teile.beinR.visible = false; return f;
}
export function prinz(): Figur {
  const r = .29;
  return mensch({
    r, haar: '#4a2d1c', iris: '#4d7a3a', aermel: '#4d7d4a', bein: '#e9dcc0', schuh: '#5a3620', kopfY: 1.46, armY: 1.13, beinY: .55,
    koerper: [
      { g: drehform([[.001, .48], [.27, .48], [.25, .7], [.2, .86], [.24, 1.05], [.16, 1.2], [.08, 1.24], [.001, 1.25]]), f: '#5f9457', f2: '#3e6d42' },
      { g: ring(.215, .032), f: '#7a4a2a', p: [0, .84, 0], r: [Math.PI / 2, 0, 0] }, { g: kugel(.045), f: '#ffd45e', p: [0, .84, .22] },
      { g: drehform([[.4, .4], [.36, .7], [.27, 1.05], [.13, 1.24]], 20), f: '#a8433f', f2: '#7e2d30', p: [0, 0, -.13], s: [1, 1, .8] }],
    kopfTeile: [
      { g: new THREE.SphereGeometry(r * 1.09, 22, 14, 0, Math.PI * 2, 0, Math.PI * .54), f: '#5b3a24', f2: '#432817', p: [0, r * .14, -r * .12], r: [-.36, 0, 0] },
      ...[-.5, 0, .5].map((x): Teil => ({ g: kugel(r * .4, 12, 8), f: '#5b3a24', p: [x * r, r * .8, r * .5], s: [1, .5, .7], r: [0, 0, -x] })),
      { g: ring(r * .82, .03), f: '#ffd45e', p: [0, r * .82, -.02], r: [Math.PI / 2 - .1, 0, 0] },
      ...[0, 1, 2, 3, 4, 5, 6].map((i): Teil => { const a = i / 7 * Math.PI * 2; return { g: kegel(.035, .11, 6), f: '#ffd45e', p: [Math.sin(a) * r * .82, r * .82 + .06, Math.cos(a) * r * .82 - .02] }; })],
  });
}
export function heinrich(): Figur {
  const r = .3;
  const f = mensch({
    r, haar: '#8d8478', iris: '#5a4a35', aermel: '#5b6f95', bein: '#d9cdb4', schuh: '#33261d', kopfY: 1.4, armY: 1.08, beinY: .5,
    koerper: [
      { g: drehform([[.001, .44], [.3, .44], [.32, .66], [.29, .9], [.2, 1.12], [.09, 1.18], [.001, 1.19]]), f: '#6d83ab', f2: '#475a80' },
      ...[0, 1, 2].map((i): Teil => ({ g: kugel(.03), f: '#ffd45e', p: [0, .6 + i * .16, .32 - i * .035] }))],
    kopfTeile: [
      { g: new THREE.SphereGeometry(r * 1.07, 20, 12, 0, Math.PI * 2, 0, Math.PI * .5), f: '#a39a8d', p: [0, r * .1, -r * .14], r: [-.4, 0, 0] },
      { g: walze(.24, .27, .16, 18), f: '#475a80', p: [0, r * .98, -.03] }, { g: walze(.38, .38, .03, 22), f: '#3b4b6d', p: [0, r * .74, -.02] },
      { g: kapsel(.035, .2), f: '#a39a8d', p: [0, -r * .2, r * .98], r: [0, 0, Math.PI / 2] }],
  });
  const band = new THREE.Group();
  for (const y of [.74, .86, .98]) band.add(new THREE.Mesh(bauen([{ g: ring(.33 - (y - .74) * .22, .024), f: '#8b929b', p: [0, y, 0], r: [Math.PI / 2, 0, 0] }]), mat(false)));
  f.teile.koerper.add(band); f.teile.band = band; return f;
}
export function frosch(): Figur {
  const f = new Figur(false, .4);
  f.teil('koerper', bauen([
    { g: kugel(.3, 22, 16), f: '#7fb04a', f2: '#5d8a35', p: [0, .27, 0], s: [1.08, .88, 1.05] }, { g: kugel(.26, 18, 14), f: '#e6e5a4', p: [0, .22, .1], s: [.95, .8, .9] },
    ...[-1, 1].flatMap((x): Teil[] => [
      { g: kugel(.17, 14, 10), f: '#6d9d40', p: [x * .29, .17, -.05], s: [.75, .9, 1.35] }, { g: kapsel(.045, .2), f: '#7fb04a', p: [x * .22, .12, .24], r: [.35, 0, x * .25] },
      { g: kugel(.075, 10, 8), f: '#6d9d40', p: [x * .25, .03, .34], s: [1.3, .35, 1.4] }, { g: kugel(.1, 10, 8), f: '#6d9d40', p: [x * .37, .03, .15], s: [1.1, .3, 1.6] }]),
    ...[[.1, .5, -.12], [-.13, .47, -.16], [.02, .42, -.27], [.2, .36, -.2]].map((p): Teil => ({ g: kugel(.035, 8, 6), f: '#4f7a2e', p: p as any }))]));
  f.teil('kopf', bauen([
    { g: kugel(.25, 22, 16), f: '#86b84e', f2: '#7fb04a', s: [1.18, .74, 1] }, { g: ring(.2, .012, Math.PI * .9, 18), f: '#4a6328', p: [0, .02, .13], r: [-.55, 0, Math.PI * 1.05], s: [1.05, .55, 1] },
    { g: kugel(.105, 14, 10), f: '#86b84e', p: [-.15, .15, .06] }, { g: kugel(.105, 14, 10), f: '#86b84e', p: [.15, .15, .06] },
    { g: kugel(.05, 8, 6), f: '#e9a27e', p: [-.2, -.03, .17], s: [1, .6, .4] }, { g: kugel(.05, 8, 6), f: '#e9a27e', p: [.2, -.03, .17], s: [1, .6, .4] },
    { g: ring(.085, .016), f: '#ffd45e', p: [0, .2, -.02], r: [Math.PI / 2, 0, 0] },
    ...[0, 1, 2, 3, 4].map((i): Teil => { const a = i / 5 * Math.PI * 2; return { g: kegel(.024, .08, 6), f: '#ffd45e', p: [Math.sin(a) * .085, .245, Math.cos(a) * .085 - .02] }; })]), [0, .52, .06], 'koerper');
  f.teil('augen', bauen([...auge(-.15, .16, .12, .078, '#d6a02e'), ...auge(.15, .16, .12, .078, '#d6a02e')]), [0, 0, 0], 'kopf', false);
  f.teil('kehle', bauen([{ g: kugel(.13, 14, 10), f: '#f2f0b8' }]), [0, .4, .2], 'koerper', false);
  f.bewegung = g => { const q = 1 + Math.max(0, Math.sin(g.zeit * 2.2)) * .22 + (g.redet > 0 ? Math.abs(Math.sin(g.zeit * 11)) * .5 : 0); g.teile.kehle.scale.setScalar(q); };
  f.hoehe = .95; return f;
}
/** Einzelner Stachel: dunkler Schaft, helle Spitze. */
function stachel(p: THREE.Vector3, n: THREE.Vector3, l: number, d: number, k: number): Teil[] {
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)), r: [number, number, number] = [e.x, e.y, e.z], q = (s: number): [number, number, number] => [p.x + n.x * s, p.y + n.y * s, p.z + n.z * s], braun = ['#4a2e1c', '#5d3b24', '#3d2517'][k % 3];
  return [{ g: walze(d * .55, d, l * .62, 5), f: braun, p: q(l * .31), r }, { g: kegel(d * .55, l * .42, 5), f: '#f6e3b4', p: q(l * .83), r }];
}
export function igel(): Figur { // Begleiter, bleibt immer farbig. Ein dichtes Stachelkleid umrahmt Gesicht und Bauch.
  const f = new Figur(true, .45), st: Teil[] = [], N = 150;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i + .5) / N * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), n = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q);
    if (n.z > .22 || n.y < -.78 || n.y > .86) continue;
    st.push(...stachel(new THREE.Vector3(n.x * .3, .43 + n.y * .36, n.z * .3 - .06), n.clone().add(new THREE.Vector3(0, .28, -.12)).normalize(), .2 + (i % 4) * .018, .036, i));
  }
  f.teil('koerper', bauen([
    { g: kugel(.32, 20, 16), f: '#4f321f', p: [0, .43, -.05], s: [1, 1.18, .96] }, { g: kugel(.27, 18, 14), f: '#f6e2ba', f2: '#e6c891', p: [0, .39, .1], s: [.96, 1.2, .85] }, ...st,
    { g: ring(.19, .05), f: '#d14a3f', p: [0, .68, .08], r: [Math.PI / 2 + .25, 0, 0] }, { g: kasten(.1, .22, .035), f: '#d14a3f', f2: '#a8332f', p: [.1, .55, .315], r: [-.1, 0, .18] }]));
  const kopfSt: Teil[] = [], M = 74;
  for (let i = 0; i < M; i++) { const y = 1 - (i + .5) / M * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), n = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); if (n.z > .34 || n.y < -.45 || (n.z > 0 && n.y < .3)) continue; kopfSt.push(...stachel(new THREE.Vector3(n.x * .21, n.y * .21 + .01, n.z * .2 - .02), n.clone().add(new THREE.Vector3(0, .22, -.2)).normalize(), .19 + (i % 3) * .018, .033, i)); }
  f.teil('kopf', bauen([
    { g: kugel(.225, 20, 16), f: '#f6e2ba', p: [0, 0, .02] }, { g: kugel(.215, 18, 12), f: '#4f321f', p: [0, .035, -.045] }, { g: kegel(.125, .26, 16), f: '#f0d3a3', p: [0, -.05, .27], r: [Math.PI / 2 - .12, 0, 0] }, { g: kugel(.052, 12, 10), f: '#2b1a14', p: [0, -.03, .405] },
    { g: kugel(.06, 12, 8), f: '#c99a6b', p: [-.185, .11, .1], s: [1, 1, .5] }, { g: kugel(.06, 12, 8), f: '#c99a6b', p: [.185, .11, .1], s: [1, 1, .5] },
    { g: ring(.07, .009, Math.PI * .8, 12), f: '#7a3b2c', p: [0, -.11, .22], r: [.5, 0, Math.PI * 1.1] }, { g: kugel(.04, 8, 6), f: '#eb9d86', p: [-.14, -.05, .19] }, { g: kugel(.04, 8, 6), f: '#eb9d86', p: [.14, -.05, .19] }, ...kopfSt]), [0, .87, .07], 'koerper');
  f.teil('augen', bauen([...auge(-.09, .06, .205, .055, '#3a2618'), ...auge(.09, .06, .205, .055, '#3a2618')]), [0, 0, 0], 'kopf', false);
  for (const [n, x] of [['L', -1], ['R', 1]] as const) {
    f.teil('arm' + n, bauen([{ g: kapsel(.045, .13), f: '#c99a6b', p: [x * .03, -.09, .02], r: [-.3, 0, x * .3] }, { g: kugel(.055, 10, 8), f: '#f0d3a3', p: [x * .06, -.2, .06] }]), [x * .27, .58, .08], 'koerper');
    f.teil('bein' + n, bauen([{ g: kugel(.09, 12, 8), f: '#c99a6b', p: [0, -.05, .06], s: [.9, .55, 1.5] }]), [x * .13, .09, 0]);
  }
  f.hoehe = 1.25; return f;
}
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
export function hase(): Figur {
  const f = new Figur(false, .4);
  f.teil('koerper', bauen([{ g: kugel(.2, 16, 12), f: '#b98f63', p: [0, .4, 0], s: [.9, .95, 1.7] }, { g: kugel(.085), f: '#fff6e4', p: [0, .5, -.35] }, { g: kugel(.13, 12, 10), f: '#f3e2c4', p: [0, .34, .12], s: [.8, .8, 1.2] }]));
  f.teil('kopf', bauen([{ g: kugel(.15, 16, 12), f: '#c39a6d', s: [.9, 1, 1.12] }, { g: kapsel(.042, .28), f: '#b98f63', p: [-.07, .26, -.06], r: [-.45, 0, .12] }, { g: kapsel(.042, .28), f: '#b98f63', p: [.07, .26, -.06], r: [-.45, 0, -.12] }, { g: kugel(.03), f: '#d9705a', p: [0, .0, .17] }, { g: kugel(.03), f: '#1d1310', p: [-.1, .05, .09] }, { g: kugel(.03), f: '#1d1310', p: [.1, .05, .09] }]), [0, .62, .3], 'koerper');
  for (const [n, x] of [['L', -1], ['R', 1]] as const) f.teil('bein' + n, bauen([{ g: kapsel(.045, .24), f: '#a67d53', p: [0, -.12, .17] }, { g: kapsel(.055, .24), f: '#a67d53', p: [0, -.12, -.2] }]), [x * .11, .3, 0]);
  f.hoehe = 1; return f;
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
