// Alle Figuren sind selbst gebaut, nach den Beschreibungen bei Grimm.
import * as THREE from 'three';
import { bauen, drehform, kapsel, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
import { farbMat, malen } from './material';

const matten = new Map<string, THREE.Material>();
const mat = (bunt: boolean) => { const k = 'm' + bunt; if (!matten.has(k)) matten.set(k, farbMat({ immerBunt: bunt })); return matten.get(k)!; };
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
const auge = (x: number, y: number, z: number, r: number, iris: string): Teil[] => [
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
function mensch(o: MenschOpt): Figur {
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

export function kind(): Figur { // die Spielfigur, bleibt immer farbig
  const r = .31;
  return mensch({
    bunt: true, r, haar: '#6a4024', iris: '#4a6b3a', aermel: '#efe0bd', bein: '#6b5138', schuh: '#4a2f1e', kopfY: 1.27, armY: .93,
    koerper: [
      { g: drehform([[.001, .36], [.27, .38], [.25, .6], [.19, .9], [.12, 1.02], [.001, 1.04]]), f: '#efe0bd', f2: '#c9a66b' },
      { g: drehform([[.43, .3], [.36, .62], [.25, .9], [.14, 1.05], [.1, 1.07]], 20).scale(1, 1, .9), f: '#2f7f86', f2: '#1e5a66', p: [0, 0, -.06] },
      { g: ring(.16, .045), f: '#e4b64c', p: [0, 1.0, .0], r: [Math.PI / 2, 0, 0] }, { g: kugel(.05), f: '#ffd66b', p: [0, .97, .19] },
      { g: kasten(.17, .2, .08), f: '#8c5a2f', p: [.27, .55, .1], r: [0, .5, 0] }],
    kopfTeile: [
      { g: new THREE.SphereGeometry(r * 1.09, 22, 14, 0, Math.PI * 2, 0, Math.PI * .5), f: '#7a4a2a', f2: '#5d3820', p: [0, r * .16, -r * .1], r: [-.28, 0, 0] },
      ...[-.6, -.2, .25, .62].map((x, i): Teil => ({ g: kugel(r * .33, 12, 8), f: '#7a4a2a', p: [x * r * 1.15, r * (.72 - Math.abs(x) * .28), r * (.66 - Math.abs(x) * .3)], s: [1, .55, .7], r: [0, 0, -x * .9 + i * .08] })),
      { g: kegel(.05, .2, 8), f: '#7a4a2a', p: [.05, r * 1.18, -.05], r: [-.5, 0, -.5] }],
  });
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
export function igel(): Figur { // Begleiter, bleibt immer farbig
  const f = new Figur(true, .4), st: Teil[] = [];
  for (let i = 0; i < 190; i++) {
    const y = 1 - (i + .5) / 190 * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), n = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q);
    if (n.z > .38 || n.y < -.72) continue;
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.clone().add(new THREE.Vector3(0, .15, -.35)).normalize()));
    st.push({ g: kegel(.032, .2, 5), f: '#e9d3a5', f2: '#5a3c26', p: [n.x * .31, .42 + n.y * .37, n.z * .3 - .02], r: [e.x, e.y, e.z] });
  }
  f.teil('koerper', bauen([
    { g: kugel(.31, 20, 16), f: '#7a5535', p: [0, .42, -.02], s: [1, 1.18, .96] }, { g: kugel(.25, 18, 14), f: '#f3dcb2', p: [0, .37, .12], s: [.95, 1.2, .8] }, ...st,
    { g: drehform([[.3, .2], [.325, .36], [.27, .6]], 22), f: '#3f6e8c', f2: '#2f5670', p: [0, 0, .005], s: [1, 1, 1.02] }, { g: kapsel(.012, .3), f: '#f3dcb2', p: [0, .4, .335], r: [-.05, 0, 0] },
    { g: ring(.2, .055), f: '#c8443c', p: [0, .66, .05], r: [Math.PI / 2 + .2, 0, 0] }, { g: kasten(.1, .24, .035), f: '#c8443c', f2: '#a8332f', p: [.12, .54, .29], r: [-.12, 0, .18] },
    { g: kugel(.022), f: '#ffd45e', p: [.05, .46, .335] }, { g: kugel(.022), f: '#ffd45e', p: [.05, .35, .345] }]));
  const kopfSt: Teil[] = [];
  for (let i = 0; i < 70; i++) { const a = i * 2.39996, q = Math.sqrt((i + .5) / 70), n = new THREE.Vector3(Math.cos(a) * q, .55 * (1 - q) + .25, Math.sin(a) * q * .8 - .55).normalize(); const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)); kopfSt.push({ g: kegel(.03, .16, 5), f: '#e9d3a5', f2: '#5a3c26', p: [n.x * .23, n.y * .22 + .02, n.z * .23], r: [e.x, e.y, e.z] }); }
  f.teil('kopf', bauen([
    { g: kugel(.23, 20, 16), f: '#f3dcb2' }, { g: kegel(.13, .24, 16), f: '#f0d3a3', p: [0, -.045, .24], r: [Math.PI / 2, 0, 0] }, { g: kugel(.048, 12, 10), f: '#2b1a14', p: [0, -.04, .365] },
    { g: kugel(.075, 12, 8), f: '#c99a6b', p: [-.19, .14, .02], s: [1, 1, .5] }, { g: kugel(.075, 12, 8), f: '#c99a6b', p: [.19, .14, .02], s: [1, 1, .5] },
    { g: ring(.07, .009, Math.PI * .8, 12), f: '#7a3b2c', p: [0, -.1, .2], r: [.5, 0, Math.PI * 1.1] }, { g: kugel(.04, 8, 6), f: '#eb9d86', p: [-.14, -.05, .17] }, { g: kugel(.04, 8, 6), f: '#eb9d86', p: [.14, -.05, .17] }, ...kopfSt]), [0, .84, .07], 'koerper');
  f.teil('augen', bauen([...auge(-.09, .06, .185, .055, '#3a2618'), ...auge(.09, .06, .185, .055, '#3a2618')]), [0, 0, 0], 'kopf', false);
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
