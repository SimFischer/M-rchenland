// Die Talwiesen: Gelände, Bach, Pflanzen, Brunnen, Mühle, Schloss in der Ferne.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { bauen, drehform, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
import { platzFrei, talZauber, type Talzauber } from './talzauber';
import { farbMat, malen, pinselTextur, u } from './material';

let saat = 5; const zufall = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export const rausch = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b); return (hash(i, j) * (1 - p) + hash(i + 1, j) * p) * (1 - q) + (hash(i, j + 1) * (1 - p) + hash(i + 1, j + 1) * p) * q; };
export const stufe = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const ORTE = { start: new THREE.Vector2(-8, 62), brunnen: new THREE.Vector2(0, 2), muehle: new THREE.Vector2(35, -45), tor: new THREE.Vector2(-16, -80), bruecke: new THREE.Vector2(21.5, -27) };
export const kurve = (p: number[][], n: number) => new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(n).map(v => new THREE.Vector2(v.x, v.z));
/** Der kleine Acker neben dem Start: Hier liefen der Hase und der Igel um die Wette. Ringsum bleibt die Sicht frei. */
export const RENNACKER = { x0: -2.6, x1: 9, z0: 53.6, z1: 58.4 }, amRennacker = (x: number, z: number, rand = 0) => x > RENNACKER.x0 - rand && x < RENNACKER.x1 + rand && z > RENNACKER.z0 - rand && z < RENNACKER.z1 + rand;
const freieSicht = (x: number, z: number) => (x > -6.5 && x < 13 && z > 49.5 && z < 77) || !platzFrei(x, z);
export const WEG = kurve([[-8, 66], [-6, 56], [4, 44], [9, 32], [3, 20], [-1, 11], [6, 7], [11, -3], [18, -14], [21, -23], [22, -31], [21, -39], [10, -49], [-2, -56], [-10, -68], [-16, -80], [-18, -92]], 170);
export const BACH = kurve([[-120, -8], [-85, -20], [-50, -14], [-22, -25], [4, -30], [21.5, -27], [30, -31], [36.6, -38.4], [39.6, -44.7], [42.6, -50.9], [49, -53.5], [60, -45], [75, -28], [120, -40]], 190);
/** Weg von der Brücke zur Mühlentür. */
export const MUEHLWEG = kurve([[21.4, -35], [24.5, -38.6], [29, -39.6], [31.9, -41], [33.6, -44.2]], 24);
export const abstand = (l: THREE.Vector2[], x: number, z: number) => { let m = 1e9; for (const p of l) { const d = (p.x - x) ** 2 + (p.y - z) ** 2; if (d < m) m = d; } return Math.sqrt(m); };

function hoeheRoh(x: number, z: number) {
  let h = (rausch(x * .03 + 7, z * .03) - .5) * 3.4 + (rausch(x * .09, z * .09 + 3) - .5) * .7;
  const r = Math.hypot(x * .95, (z + 8) * .82); h += stufe(66, 118, r) * (12 + rausch(x * .035, z * .035) * 16);
  const flach = Math.min(stufe(6, 16, Math.hypot(x, z - 2)), stufe(9, 18, Math.hypot(x - 35, z + 47)), .25 + .75 * stufe(1.5, 7, abstand(WEG, x, z)));
  h *= flach; const bett = 1 - stufe(1.6, 5.5, abstand(BACH, x, z)); return h + (-1.4 - h) * bett; // Bachbett überall gleich tief, höchstens hüfthohes Wasser
}
const N = 160, GR = 260, feld = new Float32Array((N + 1) * (N + 1));
let feldFertig = false;
const feldFuellen = () => { if (feldFertig) return; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) feld[j * (N + 1) + i] = hoeheRoh(-GR / 2 + i * GR / N, -GR / 2 + j * GR / N); feldFertig = true; };
export const WASSER = -.75;
const aufBruecke = (x: number, z: number) => Math.abs(x - ORTE.bruecke.x) < 1.6 && Math.abs(z - ORTE.bruecke.y) < 5;
export function hoehe(x: number, z: number): number {
  feldFuellen();
  const a = THREE.MathUtils.clamp((x + GR / 2) / GR * N, 0, N - .001), b = THREE.MathUtils.clamp((z + GR / 2) / GR * N, 0, N - .001), i = a | 0, j = b | 0, p = a - i, q = b - j, n = N + 1;
  // gleiche Dreiecke wie im Gelände
  const h00 = feld[j * n + i], h10 = feld[j * n + i + 1], h01 = feld[(j + 1) * n + i], h11 = feld[(j + 1) * n + i + 1];
  const h = p + q < 1 ? h00 + (h10 - h00) * p + (h01 - h00) * q : h11 + (h01 - h11) * (1 - p) + (h10 - h11) * (1 - q);
  if (aufBruecke(x, z)) { const t = (z - ORTE.bruecke.y) / 5; return Math.max(h, .28 + .62 * (1 - t * t)); }
  return h;
}
export interface Hindernis { x: number; z: number; r: number }
/** Quader auf dem Boden: Mitte, halbe Breite und Tiefe, Höhe, Drehung. haus = versperrt auch der Kamera die Sicht. */
export interface Quader { x: number; z: number; hx: number; hz: number; h: number; d?: number; haus?: boolean }
export interface Baum { x: number; y: number; z: number; g: number; d: number; art: number }
export interface Tal { gruppe: THREE.Group; hindernisse: Hindernis[]; quader: Quader[]; muehlrad: THREE.Object3D; himmel: THREE.Mesh; aktualisieren(k: THREE.Camera, dt: number, ruhe?: boolean): void; schattenModus(an: boolean): void; dichte(n: number): void; rauch: THREE.Points; leben: THREE.Group; zauber: Talzauber }

// Eigene Pflanzen in runden Bilderbuchformen
function beule(r: number, n: number, k: number) { const g = new THREE.IcosahedronGeometry(r, n), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const q = 1 + (Math.sin(v.x * 4.1 / r + k) * Math.sin(v.y * 3.7 / r + k * 2) * Math.sin(v.z * 4.3 / r)) * .16; p.setXYZ(i, v.x * q, v.y * q, v.z * q); } const w = g.attributes.position; const n2 = new Float32Array(w.count * 3); for (let i = 0; i < w.count; i++) { v.fromBufferAttribute(w, i).normalize(); n2.set([v.x, v.y, v.z], i * 3); } g.setAttribute('normal', new THREE.BufferAttribute(n2, 3)); return g; }
export function laubbaum(k: number) {
  const l: Teil[] = [{ g: drehform([[.5, 0], [.3, .35], [.23, 1.4], [.2, 2.7], [.12, 3.4]], 9), f: '#8a6443', f2: '#6a4a32' }, { g: walze(.06, .12, 1.7, 6), f: '#8a6443', p: [.5, 2.6, .1], r: [0, 0, -.75] }, { g: walze(.06, .11, 1.6, 6), f: '#8a6443', p: [-.45, 2.8, -.1], r: [0, 0, .7] }];
  const p = k === 1 ? [[0, 4.4, 0, 1.75], [1.25, 3.7, .3, 1.15], [-1.25, 3.85, -.2, 1.2], [.2, 3.6, 1.15, 1.05], [-.2, 3.7, -1.2, 1.1], [.45, 5.6, .1, 1.15]] : [[0, 4, 0, 1.5], [.8, 3.4, .55, 1], [-.85, 3.5, .3, 1.05], [.05, 5.3, 0, 1.2], [.1, 3.4, -.9, .95]];
  p.forEach(([x, y, z, r], i) => l.push({ g: beule(r, 2, i + k), f: k === 1 ? ['#a5cb58', '#93bd4e'][i % 2] : ['#b4d163', '#9fc455'][i % 2], f2: k === 1 ? '#4f8a3a' : '#5f9640', p: [x, y, z] })); return bauen(l);
}
export function tanne(k: number) { const l: Teil[] = [{ g: walze(.13, .25, 1.8, 7), f: '#76553b', p: [0, .9, 0] }]; for (let i = 0; i < 5; i++) l.push({ g: drehform([[1.5 - i * .26, 0], [1.32 - i * .24, .16], [.5 - i * .07, 1.05], [.01, 1.75]], 11), f: ['#79ab66', '#6ba05f'][(i + k) % 2], f2: '#3c7049', p: [0, 1.15 + i * (k === 4 ? 1.12 : .95), 0], r: [0, i * .9, (i % 2 - .5) * .05] }); return bauen(l); }
export function busch(bluete: boolean) { const l: Teil[] = [[0, .55, 0, .75], [.62, .4, .1, .5], [-.6, .42, .15, .52], [.05, .38, .55, .5]].map(([x, y, z, r], i) => ({ g: beule(r, 1, i), f: ['#9cc456', '#86b44c'][i % 2], f2: '#477f38', p: [x, y, z] as [number, number, number] })); if (bluete) for (let i = 0; i < 16; i++) { const a = i * 2.4, h = .35 + (i % 5) * .19, r = .98 - h * .32; l.push({ g: new THREE.IcosahedronGeometry(.085, 0), f: ['#ffb3c1', '#fff0f0', '#f58fa6'][i % 3], p: [Math.cos(a) * r, h, Math.sin(a) * r * .82 + .1] }); } return bauen(l); }
export function grasbueschel() { const p: number[] = [], c: number[] = [], n: number[] = [], u1 = new THREE.Color('#4f8a35'), o = new THREE.Color('#c0d868'); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .05 + (i % 3) * .05, h = .3 + (i * 7 % 5) * .06, w = .032, x = Math.cos(a) * r, z = Math.sin(a) * r, sx = -Math.sin(a) * w, sz = Math.cos(a) * w, nx = Math.cos(a), nz = Math.sin(a), m = [x + nx * .05, h * .6, z + nz * .05], s = [x + nx * .17, h, z + nz * .17]; const v = [[x - sx, 0, z - sz, 0], [x + sx, 0, z + sz, 0], [m[0] - sx * .8, m[1], m[2] - sz * .8, .6], [m[0] + sx * .8, m[1], m[2] + sz * .8, .6], [s[0], s[1], s[2], 1]]; for (const k of [0, 1, 2, 2, 1, 3, 2, 3, 4]) { p.push(v[k][0], v[k][1], v[k][2]); const f = u1.clone().lerp(o, v[k][3]); c.push(f.r, f.g, f.b); n.push(nx * .25, 1, nz * .25); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.userData.gras = true; return g; }

export function einzelGeo(o: THREE.Object3D): { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial }[] {
  o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(), nach = new Map<string, { l: THREE.BufferGeometry[]; mat: THREE.MeshStandardMaterial }>();
  o.traverse(k => {
    const m = k as THREE.Mesh; if (!m.isMesh) return;
    const g = new THREE.BufferGeometry();
    for (const n of ['position', 'normal', 'uv']) { const a = m.geometry.getAttribute(n); if (!a) continue; const f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) f[i * a.itemSize + c] = a.getComponent(i, c); g.setAttribute(n, new THREE.BufferAttribute(f, a.itemSize)); }
    if (m.geometry.index) g.setIndex(Array.from(m.geometry.index.array));
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    const mt = m.material as THREE.MeshStandardMaterial, e = nach.get(mt.name) ?? { l: [], mat: mt }; e.l.push(g); nach.set(mt.name, e);
  });
  return [...nach.values()].map(e => ({ geo: e.l.length > 1 ? mergeGeometries(e.l)! : e.l[0], mat: e.mat }));
}
const stoffe = new Map<string, THREE.Material>();
/** Nach dem Entladen einer Gegend neu anfangen, denn ihre Bilder sind freigegeben. */
export const stoffeLeeren = () => stoffe.clear();
export function stoff(m: THREE.MeshStandardMaterial): THREE.Material {
  if (!stoffe.has(m.name)) {
    const blatt = /Leaves|Leaf|Grass|Flower|Vine/.test(m.name);
    const p: THREE.MeshLambertMaterialParameters = { map: m.map, color: m.map ? (blatt ? new THREE.Color(1.5, 1.5, 1.4) : new THREE.Color(1.2, 1.18, 1.12)) : m.color, side: blatt ? THREE.DoubleSide : THREE.FrontSide, alphaTest: blatt ? .45 : 0 };
    if (/Glass/.test(m.name)) { p.color = '#ffd98a'; p.map = null; p.emissive = new THREE.Color('#7a5520'); }
    if (/RoundTiles/.test(m.name)) p.color = new THREE.Color(1.15, .78, .62);
    const l = new THREE.MeshLambertMaterial(p); l.name = m.name;
    stoffe.set(m.name, malen(l, { wind: /Grass|Flower|^MI_Leaves$|^Leaves$/.test(m.name) ? .07 : /Leaves|Leaf/.test(m.name) ? .012 : 0 }));
  }
  return stoffe.get(m.name)!;
}

/** Himmel mit ziehenden Wolken. uFarbe: 0 = verflucht, 1 = bunt. */
export function himmelBauen() {
  const himmel = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 18), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uFarbe: { value: 0 }, uAbend: { value: 0 }, uNacht: { value: 0 }, uSterne: { value: 1 }, uZeit: u.uZeit, uPapier: u.uPapier },
    vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 v; uniform float uFarbe, uZeit, uPapier, uAbend, uNacht, uSterne;
      float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec3 d=normalize(v); float y=max(0.,d.y); vec3 c=mix(vec3(1.,.86,.66),vec3(.45,.69,.86),smoothstep(0.,.5,y));
        float s=max(0.,dot(d,normalize(vec3(-.8,.34,-.42)))); c+=vec3(1.,.72,.36)*(pow(s,6.)*.28+pow(s,300.)*1.4);
        vec2 p=d.xz/(d.y+.22)*1.7; p.x+=uZeit*.012; float w=n(p)*.55+n(p*2.3)*.3+n(p*5.1)*.15; w=smoothstep(.5,.78,w)*smoothstep(.02,.2,y);
        c=mix(c,vec3(1.,.96,.88),w*.8); if(uAbend>0.){ vec3 a=mix(vec3(.93,.62,.6),vec3(.2,.21,.42),smoothstep(0.,.45,y)); a=mix(a,mix(vec3(.36,.4,.62),vec3(.08,.1,.27),smoothstep(0.,.5,y)),uNacht); vec2 q=d.xz/(d.y+.4)*46.; vec2 e=fract(q)-.5; a+=uSterne*vec3(1.,.95,.8)*step(.93,h(floor(q)))*smoothstep(.2,.03,length(e))*smoothstep(.1,.35,y); vec3 mo=normalize(vec3(.45,.5,-.75)); float t=dot(d,mo); a+=uSterne*vec3(1.,.95,.8)*(smoothstep(.9965,.9972,t)*.75+pow(max(0.,t),40.)*.16); a=mix(a,mix(vec3(.75,.6,.72),vec3(.4,.44,.66),uNacht),w*.35); c=mix(c,a,uAbend); } float l=dot(c,vec3(.3,.59,.11)); vec3 g=mix(vec3(.55,.53,.52),vec3(.87,.84,.79),smoothstep(.45,1.,l));
        c=mix(g,c,uFarbe); gl_FragColor=vec4(mix(c,vec3(.97,.93,.83),uPapier),1.); }`,
  })); himmel.renderOrder = -10; himmel.frustumCulled = false; return himmel;
}
/** Das Schloss in der Ferne, hinter der Dornenhecke. */
export function schlossBauen() {
  const ts: Teil[] = [], turm = (x: number, z: number, r: number, h: number) => ts.push({ g: walze(r, r * 1.08, h, 12), f: '#f3e3c3', f2: '#cbb796', p: [x, h / 2, z] }, { g: walze(r * 1.18, r * 1.1, h * .05, 12), f: '#dcc8a2', p: [x, h, z] }, { g: kegel(r * 1.35, h * .42, 12), f: '#6d83ab', f2: '#465b86', p: [x, h * 1.23, z] }, { g: kasten(r * .3, h * .07, r * 2.12), f: '#ffd98a', p: [x, h * .78, z] });
  turm(0, 0, 4, 34); turm(-9, 3, 3.2, 25); turm(9, 3, 3.2, 27); turm(-17, 6, 2.8, 18); turm(17, 6, 2.8, 17); turm(5, -6, 2.4, 40); ts.push({ g: kasten(34, 11, 8), f: '#eddcb9', f2: '#c4ae8b', p: [0, 5.5, 4] }, { g: drehform([[60, -48], [44, -30], [33, -12], [27, -2], [.01, .5]], 26), f: '#93ad72', f2: '#5f8055' });
  for (let i = 0; i < 26; i++) ts.push({ g: new THREE.IcosahedronGeometry(3.4, 0), f: '#5c6f45', f2: '#36462f', p: [(i - 12.5) * 2.9, -1 + Math.sin(i * 1.7), 15 + Math.sin(i) * 1.5] });
  return new THREE.Mesh(bauen(ts), farbMat());
}
/** Steinernes Tor mit Holztür, 5 Meter hoch. */
export function torBauen() { const pi = Math.PI, holz = '#8c5f38', holz2 = '#6a4427'; return new THREE.Mesh(bauen([...[-1, 1].flatMap((s): Teil[] => [{ g: walze(.55, .65, 4.2, 10), f: '#b9ac98', f2: '#8d8172', p: [s * 1.9, 2, 0] }, { g: walze(.75, .75, .3, 10), f: '#a1947f', p: [s * 1.9, 4.2, 0] }, { g: kegel(.8, 1, 10), f: '#a8584a', p: [s * 1.9, 4.85, 0] }]), { g: ring(1.9, .38, pi, 20), f: '#b9ac98', p: [0, 4, 0] }, ...Array.from({ length: 7 }, (_, i): Teil => ({ g: kasten(.4, 3.5 + Math.sin(i / 6 * pi) * 1.3, .14), f: i % 2 ? holz : holz2, p: [(i - 3) * .43, 1.85 + Math.sin(i / 6 * pi) * .65, 0] })), { g: ring(.16, .035), f: '#e4b64c', p: [.35, 2, .13] }]), farbMat()); }

export async function talBauen(basis: string): Promise<Tal> {
  feldFuellen(); saat = 5; stoffe.clear(); // immer dasselbe Tal, auch nach der Rückkehr
  const lader = new GLTFLoader();
  const [natur, dorf] = await Promise.all([lader.loadAsync(basis + 'modelle/natur.glb'), lader.loadAsync(basis + 'modelle/dorf.glb')]);
  const G = new THREE.Group(), hindernisse: Hindernis[] = [], quader: Quader[] = [];
  const nat = (n: string) => einzelGeo(natur.scene.getObjectByName(n)!);
  // Himmel
  const himmel = himmelBauen(); G.add(himmel);
  // Gelände
  const geo = new THREE.BufferGeometry(), n1 = N + 1, pos = new Float32Array(n1 * n1 * 3), col = new Float32Array(n1 * n1 * 3), uv = new Float32Array(n1 * n1 * 2), idx: number[] = [];
  const f1 = new THREE.Color('#93bd4c'), f2 = new THREE.Color('#bdd166'), f3 = new THREE.Color('#74a848'), weg = new THREE.Color('#ecca90'), sand = new THREE.Color('#b59b6c'), acker = new THREE.Color('#dfb84f'), c = new THREE.Color();
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const k = j * n1 + i, x = -GR / 2 + i * GR / N, z = -GR / 2 + j * GR / N; pos.set([x, feld[k], z], k * 3); uv.set([x / 9, z / 9], k * 2);
    c.copy(f1).lerp(f2, rausch(x * .06, z * .06)).lerp(f3, rausch(x * .02 + 9, z * .02) * .7);
    if (x < -30 && x > -62 && z > 4 && z < 34) c.lerp(acker, .75 * (Math.sin(x * 2.4) > 0 ? 1 : .72));
    if (amRennacker(x, z, .4)) c.lerp(acker, .85);
    c.lerp(sand, 1 - stufe(1.5, 4.2, abstand(BACH, x, z)));
    c.lerp(weg, (1 - stufe(.9, 2.6, Math.min(abstand(WEG, x, z), abstand(MUEHLWEG, x, z) + .25) + (rausch(x * .5, z * .5) - .5) * 1.1)) * .95); c.lerp(weg, (1 - stufe(3.6, 5.6, Math.hypot(x, z - 2) + rausch(x * .7, z * .7))) * .8);
    col.set([c.r, c.g, c.b], k * 3);
    if (i < N && j < N) idx.push(k, k + n1, k + 1, k + 1, k + n1, k + n1 + 1);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const boden = new THREE.Mesh(geo, farbMat({}, { map: pinselTextur(512, 232, 26) })); boden.receiveShadow = true; G.add(boden);
  // Bach
  const bp: number[] = [], bu: number[] = [], bi: number[] = []; BACH.forEach((p, i) => { const q = BACH[Math.min(i + 1, BACH.length - 1)], o = BACH[Math.max(i - 1, 0)], t = q.clone().sub(o).normalize(); for (const s of [-1, 1]) { bp.push(p.x - t.y * s * 4.2, WASSER, p.y + t.x * s * 4.2); bu.push(s, i * .8); } if (i) { const k = i * 2; bi.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); bg.setIndex(bi); bg.computeVertexNormals();
  G.add(new THREE.Mesh(bg, wasserStoff()));
  // Bäume: nahe ganz, ferne vereinfacht
  const baeume: Baum[] = [], frei = (x: number, z: number, w: number) => abstand(WEG, x, z) > w && abstand(MUEHLWEG, x, z) > 5 && abstand(BACH, x, z) > 5 && Math.hypot(x, z - 2) > 12 && Math.hypot(x - 35, z + 47) > 13 && !(x < -27 && x > -65 && z > 1 && z < 37);
  for (let i = 0; i < 2600 && baeume.length < 330; i++) {
    const x = (zufall() - .5) * 230, z = (zufall() - .5) * 230, r = Math.hypot(x * .95, (z + 8) * .82), hain = rausch(x * .05 + 20, z * .05); if (!frei(x, z, 4.5) || (r < 70 && hain < .66) || r > 112 || baeume.some(b => (b.x - x) ** 2 + (b.z - z) ** 2 < 11)) continue;
    const art = r > 84 ? (zufall() < .7 ? 2 + (zufall() * 2 | 0) : zufall() * 2 | 0) : (zufall() < .8 ? zufall() * 2 | 0 : 3); baeume.push({ x, z, y: hoehe(x, z) - .1, g: .85 + zufall() * .6, d: zufall() * 7, art });
  }
  baeume.splice(0, baeume.length, ...baeume.filter(b => !freieSicht(b.x, b.z)));
  { const l: Teil[] = []; for (let r = 0; r < 7; r++) for (let i = 0; i < 12; i++) { const z = RENNACKER.z0 + .3 + r * .7, x = RENNACKER.x0 + .5 + i * .96; l.push({ g: kugel(.6, 9, 6), f: r % 2 ? '#a8794f' : '#9c6e47', f2: '#6f4b30', p: [x, hoehe(x, z) - .03, z], s: [1.1, .26, .38] }); } const m = new THREE.Mesh(bauen(l), farbMat()); m.receiveShadow = true; G.add(m); }
  const zauber = talZauber(G, hoehe, WEG, (x, z) => abstand(WEG, x, z) > 1.8 && abstand(MUEHLWEG, x, z) > 1.8 && abstand(BACH, x, z) > 4.2 && !amRennacker(x, z, .5) && Math.hypot(x, z - 2) > 4.6); // Linde, Rosenbögen, Feenring, Ruine, Wichtelhäuser
  hindernisse.push(...zauber.hindernisse); for (const b of baeume) hindernisse.push({ x: b.x, z: b.z, r: .55 * b.g });
  const NAH = 24, arten = [laubbaum(1), laubbaum(2), tanne(3), tanne(4)].map(g => { const m = new THREE.InstancedMesh(g, farbMat({ wind: .008 }), 340); m.castShadow = true; m.frustumCulled = false; G.add(m); return [m]; });
  const fernLaub = bauen([{ g: walze(.16, .24, 2.4, 6), f: '#7a5a3c', p: [0, 1.2, 0] }, { g: new THREE.IcosahedronGeometry(1.3, 1), f: '#8fb84e', f2: '#4f7f37', p: [0, 3.6, 0], s: [1, 1.05, 1] }, { g: new THREE.IcosahedronGeometry(.95, 1), f: '#a3c65a', f2: '#639343', p: [.35, 5, .2] }]);
  const fernTanne = bauen([{ g: walze(.15, .22, 1.6, 6), f: '#6b4d35', p: [0, .8, 0] }, ...[0, 1, 2].map((i): Teil => ({ g: kegel(1.45 - i * .35, 2.7, 8), f: '#5f8f56', f2: '#335f41', p: [0, 2.5 + i * 1.6, 0] }))]);
  const fern = [fernLaub, fernTanne].map(g => { const m = new THREE.InstancedMesh(g, farbMat({ wind: .008 }), 340); m.frustumCulled = false; G.add(m); return m; });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), O = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), S = new THREE.Vector3(), blick = new THREE.Frustum(), kugelS = new THREE.Sphere();
  const matrix = (b: { x: number; y: number; z: number; g: number; d: number }) => M.compose(P.set(b.x, b.y, b.z), Q.setFromAxisAngle(O, b.d), S.setScalar(b.g));
  let alleNah = false, warte = 0;
  const baeumeOrdnen = (k?: THREE.Camera) => {
    if (k) blick.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse));
    const sicht = !k ? baeume.map(b => ({ b, e: 0 })) : baeume.filter(b => blick.intersectsSphere(kugelS.set(P.set(b.x, b.y + 4 * b.g, b.z), 5.5 * b.g))).map(b => ({ b, e: (b.x - k.position.x) ** 2 + (b.z - k.position.z) ** 2 })).sort((a, b) => a.e - b.e);
    const z = [0, 0, 0, 0], q = [0, 0];
    sicht.forEach(({ b, e }, i) => { matrix(b); if (alleNah || (i < NAH && e < 42 * 42)) { arten[b.art].forEach(m => m.setMatrixAt(z[b.art], M)); z[b.art]++; } else { const f = b.art < 2 ? 0 : 1; fern[f].setMatrixAt(q[f]++, M); } });
    arten.forEach((l, i) => l.forEach(m => { m.count = z[i]; m.visible = z[i] > 0; m.instanceMatrix.needsUpdate = true; })); fern.forEach((m, i) => { m.count = q[i]; m.instanceMatrix.needsUpdate = true; });
  };
  // Gras, Blumen, Büsche, Steine in Kacheln, damit nur Sichtbares gezeichnet wird
  const grasStoff = farbMat({ wind: .16 }, { side: THREE.DoubleSide }), buschStoff = farbMat({ wind: .02 });
  const kacheln: { m: THREE.InstancedMesh; voll: number }[] = [];
  const streuen = (name: string | THREE.BufferGeometry, anzahl: number, g0: number, g1: number, wahl: (x: number, z: number) => boolean, kachel = 40, hindernis = 0, duenn = true) => {
    const plaetze = new Map<string, THREE.Matrix4[]>(); let n = 0;
    for (let i = 0; i < anzahl * 9 && n < anzahl; i++) { const x = (zufall() - .5) * 170, z = (zufall() - .5) * 184 - 4; if (!wahl(x, z)) continue; n++; const g = g0 + zufall() * (g1 - g0), weg = hindernis || g > 1.36 ? freieSicht(x, z) : amRennacker(x, z); if (weg) { zufall(); continue; } const y = hoehe(x, z) - .03; const k = `${Math.floor(x / kachel)},${Math.floor(z / kachel)}`; const l = plaetze.get(k) ?? []; l.push(matrix({ x, y, z, g, d: zufall() * 7 }).clone()); plaetze.set(k, l); if (hindernis) hindernisse.push({ x, z, r: hindernis * g }); }
    for (const t of typeof name === 'string' ? nat(name).map(t => ({ geo: t.geo, stoff: stoff(t.mat) as THREE.Material })) : [{ geo: name, stoff: name.userData.gras ? grasStoff : buschStoff }]) for (const l of plaetze.values()) { const m = new THREE.InstancedMesh(t.geo, t.stoff, l.length); l.forEach((x, i) => m.setMatrixAt(i, x)); m.computeBoundingSphere(); G.add(m); if (duenn) kacheln.push({ m, voll: l.length }); }
  };
  const wiese = (x: number, z: number) => abstand(WEG, x, z) > 1.7 && abstand(MUEHLWEG, x, z) > 1.5 && abstand(BACH, x, z) > 3.4 && Math.hypot(x, z - 2) > 6 && Math.hypot(x - 35, z + 47) > 6.5 && !(x < -30 && x > -62 && z > 4 && z < 34);
  streuen(grasbueschel(), 5200, .75, 1.35, (x, z) => wiese(x, z) && (abstand(WEG, x, z) < 12 || rausch(x * .1, z * .1) > .62), 34);
  streuen('Flower_3_Group', 80, .35, .55, (x, z) => wiese(x, z) && abstand(WEG, x, z) < 13 && rausch(x * .14 + 4, z * .14) > .55, 60);
  streuen('Flower_4_Single', 90, .3, .5, (x, z) => wiese(x, z) && abstand(WEG, x, z) < 13 && rausch(x * .14 + 40, z * .14) > .55, 60);
  streuen(busch(false), 60, .8, 1.5, (x, z) => wiese(x, z) && abstand(WEG, x, z) > 3 && frei(x, z, 3) && abstand(WEG, x, z) < 24, 80, .7, false);
  streuen(busch(true), 34, .8, 1.3, (x, z) => wiese(x, z) && frei(x, z, 3) && abstand(WEG, x, z) < 14, 90, .7, false);
  streuen('Fern_1', 40, .12, .2, (x, z) => { const b = abstand(BACH, x, z); return b > 3 && b < 6 && abstand(WEG, x, z) > 2.4 && Math.hypot(x - 35, z + 47) > 9; }, 90);
  streuen('Rock_Medium_1', 16, .35, .9, (x, z) => { const b = abstand(BACH, x, z); return b > 2.2 && b < 5 && abstand(WEG, x, z) > 3 && Math.hypot(x - 35, z + 47) > 9; }, 200, 1.1, false);
  streuen('Rock_Medium_2', 18, .3, .8, (x, z) => frei(x, z, 3) && abstand(WEG, x, z) < 20, 200, 1.1, false);
  streuen('Pebble_Round_1', 90, .8, 1.8, (x, z) => { const w = abstand(WEG, x, z); return w > 1.1 && w < 2.4; }, 90);
  streuen('Mushroom_Common', 22, .8, 1.5, (x, z) => wiese(x, z) && abstand(WEG, x, z) < 9, 200);
  // Dorfteile setzen
  const teile = new Map<string, THREE.BufferGeometry[]>(), dst = new Map<string, THREE.MeshStandardMaterial>();
  const setze = (name: string, x: number, y: number, z: number, d = 0, s: number | [number, number, number] = 1, eltern = new THREE.Matrix4()) => { const v = typeof s === 'number' ? [s, s, s] : s; const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(O, d), new THREE.Vector3(...(v as [number, number, number]))).premultiply(eltern); for (const t of einzelGeo(dorf.scene.getObjectByName(name)!)) { const g = (t.geo.index ? t.geo.toNonIndexed() : t.geo).applyMatrix4(m); teile.set(t.mat.name, [...(teile.get(t.mat.name) ?? []), g]); dst.set(t.mat.name, t.mat); } };
  const by = hoehe(35, -47), H = new THREE.Matrix4().compose(new THREE.Vector3(35, by - .05, -47), new THREE.Quaternion().setFromAxisAngle(O, -.45), new THREE.Vector3(1, 1, 1)), pi = Math.PI;
  // Mühle: 6 × 6 Meter, zwei Stockwerke. Wände sind 2 m breit und 3 m hoch.
  for (const e of [0, 1]) for (const i of [-2, 0, 2]) {
    const st = e ? 'Wall_Plaster_WoodGrid' : 'Wall_UnevenBrick_Straight', y = e * 3;
    setze(e ? (i ? 'Wall_Plaster_Window_Wide_Round' : st) : i === 0 ? 'Wall_UnevenBrick_Door_Round' : 'Wall_UnevenBrick_Window_Thin_Round', i, y, 3, 0, 1, H); setze(st, i, y, -3, pi, 1, H); setze(st, 3, y, i, pi / 2, 1, H); setze(i === 0 && e ? 'Wall_Plaster_Window_Wide_Round' : st, -3, y, i, -pi / 2, 1, H);
    if (e && i) setze('Window_Wide_Round1', i, y, 3, 0, 1, H); if (e && !i) setze('Window_Wide_Round1', -3, y, 0, -pi / 2, 1, H); if (!e && i) setze('Window_Thin_Round1', i, y, 3, 0, 1, H);
  }
  for (const [x, z] of [[3, 3], [-3, 3], [3, -3], [-3, -3]]) { setze('Corner_Exterior_Wood', x, 3, z, 0, 1.6, H); setze('Corner_Exterior_Wood', x, 0, z, 0, [1.8, 1, 1.8], H); }
  setze('Door_1_Round', -.55, 0, 3, 0, 1, H); setze('Roof_RoundTiles_6x6', 0, 6, 0, 0, 1, H); setze('Roof_Front_Brick6', 0, 6, 3, 0, 1, H); setze('Roof_Front_Brick6', 0, 6, -3, pi, 1, H); setze('Prop_Chimney', 1.5, 6.2, -.8, 0, 1.2, H); setze('Prop_Vine1', 2.3, 5.4, 3.16, 0, 1, H); setze('Prop_Vine4', -2.6, 2.7, 3.16, 0, 1.2, H);
  setze('Prop_Crate', -2.6, 0, 3.75, .4, .8, H); setze('Prop_Crate', -3.6, 0, 4.1, 1.1, .6, H); setze('Prop_Wagon', -5.6, 0, 3.2, .7, .9, H); const amHaus = (x: number, z: number) => { const p = new THREE.Vector3(x, 0, z).applyMatrix4(H); return { x: p.x, z: p.z }; };
  quader.push({ ...amHaus(0, 0), hx: 3.15, hz: 3.15, h: 9, d: -.45, haus: true }, { ...amHaus(4.2, 0), hx: .8, hz: 2.4, h: 4, d: -.45 }); hindernisse.push({ ...amHaus(-2.6, 3.75), r: .5 }, { ...amHaus(-3.6, 4.1), r: .4 }, { ...amHaus(-5.6, 3.2), r: 1.4 });
  quader.push({ x: -29, z: 17.8, hx: .15, hz: 14.4, h: 1.5 }, { x: -40.6, z: 35.5, hx: 11.2, hz: .15, h: 1.5 }, { x: -8.35, z: -79.2, hx: 6.2, hz: .2, h: 1.8 }, { x: -23.65, z: -80.8, hx: 6.2, hz: .2, h: 1.8 }, { x: -16, z: -80, hx: 2.6, hz: .5, h: 5, d: .1 });
  for (let i = 0; i < 9; i++) { const x = -29, z = 5 + i * 3.2; setze('Prop_WoodenFence_Single', x, hoehe(x, z) - .05, z, pi / 2, [1.6, 1.15, 1.2]); }
  for (let i = 0; i < 7; i++) { const x = -31 - i * 3.2, z = 35.5; setze('Prop_WoodenFence_Single', x, hoehe(x, z) - .05, z, 0, [1.6, 1.15, 1.2]); }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = -16 + s * (3 + i * 3.1), z = -80 + s * .8; setze('Prop_WoodenFence_Single', x, hoehe(x, z) - .05, z, 0, [1.55, 1.3, 1.2]); }
  for (const [n, l] of teile) { const m = new THREE.Mesh(mergeGeometries(l)!, stoff(dst.get(n)!)); m.castShadow = true; m.receiveShadow = true; G.add(m); }
  // Mühlrad, Brücke, Tor, Brunnen, Lichtung, Schloss
  const holz = '#8c5f38', holz2 = '#6a4427', rad = new THREE.Mesh(bauen([{ g: ring(2.1, .1, Math.PI * 2, 32), f: holz, p: [0, 0, .5] }, { g: ring(2.1, .1, Math.PI * 2, 32), f: holz, p: [0, 0, -.5] }, { g: walze(.16, .16, 1.9, 10), f: holz2, r: [pi / 2, 0, 0] }, ...Array.from({ length: 8 }, (_, i): Teil => ({ g: kasten(.12, 4.2, .1), f: holz2, r: [0, 0, i * pi / 8], p: [0, 0, i % 2 ? .5 : -.5] })), ...Array.from({ length: 14 }, (_, i): Teil => { const a = i / 14 * pi * 2; return { g: kasten(.62, .06, 1.05), f: holz, p: [Math.cos(a) * 2.2, Math.sin(a) * 2.2, 0], r: [0, 0, a] }; })]), farbMat());
  const radH = new THREE.Group(); radH.add(rad); radH.rotation.y = pi / 2; radH.applyMatrix4(H); radH.position.copy(new THREE.Vector3(4.25, 1.2, 0).applyMatrix4(H)); // Das Rad taucht unten in den Bach.
  const sockel = new THREE.Mesh(bauen([{ g: kasten(6.5, 2.2, 6.5), f: '#a59a8b', f2: '#6f675c', p: [0, -1.08, 0] }, ...Array.from({ length: 26 }, (_, i): Teil => ({ g: new THREE.DodecahedronGeometry(.42, 0), f: ['#c4b69f', '#b0a28e', '#9d9282'][i % 3], p: [3.22, -.28 - (i % 2) * .5, -3.1 + (i >> 1) * .52], s: [.35, .6, .72] }))]), farbMat()); sockel.applyMatrix4(H); sockel.receiveShadow = true; G.add(sockel); rad.castShadow = true; G.add(radH);
  const bz = ORTE.bruecke, planken: Teil[] = []; for (let i = -10; i <= 10; i++) { const z = i * .5, t = z / 5; planken.push({ g: kasten(3.1, .1, .44), f: i % 2 ? '#a87848' : '#96683c', p: [0, .22 + .62 * (1 - t * t), z], r: [t * .25, 0, (i % 3 - 1) * .012] }); }
  for (const s of [-1, 1]) { for (const i of [-4.6, -2.3, 0, 2.3, 4.6]) planken.push({ g: walze(.08, .09, 1.35, 8), f: holz2, p: [s * 1.6, .75 + .62 * (1 - (i / 5) ** 2), i] }); for (let i = -4; i < 4; i++) { const a = i * 1.15, b = a + 1.15, h = (z: number) => 1.32 + .62 * (1 - (z / 5) ** 2); planken.push({ g: kasten(.1, .1, 1.22), f: holz, p: [s * 1.6, (h(a) + h(b)) / 2, (a + b) / 2], r: [-Math.atan2(h(b) - h(a), 1.15), 0, 0] }); } }
  const br = new THREE.Mesh(bauen(planken), farbMat()); br.position.set(bz.x, 0, bz.y); br.castShadow = br.receiveShadow = true; G.add(br);
  const ty = hoehe(-16, -80), tor = torBauen(); tor.position.set(-16, ty - .1, -80); tor.rotation.y = .1; tor.castShadow = true; G.add(tor);
  // Brunnen
  const steine: Teil[] = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 24; i++) { const a = (i + (r % 2) * .5) / 24 * pi * 2, q = zufall(); steine.push({ g: new THREE.DodecahedronGeometry(.42, 0), f: ['#c4b69f', '#b0a28e', '#cfc2ab', '#a59a8b'][q * 4 | 0], p: [Math.cos(a) * 2.95, .12 + r * .34, Math.sin(a) * 2.95], r: [0, -a, 0], s: [.75, .5, .98] }); }
  for (let i = 0; i < 20; i++) { const a = i / 20 * pi * 2; steine.push({ g: kasten(.86, .16, .95), f: i % 2 ? '#d8ccb4' : '#cabda5', p: [Math.cos(a) * 2.95, 1.12, Math.sin(a) * 2.95], r: [0, -a, 0] }); }
  steine.push({ g: drehform([[2.62, 1.1], [2.6, .1], [0.01, 0]], 30), f: '#8d8577', f2: '#4f5a5f' });
  const bs = new THREE.Mesh(bauen(steine), farbMat({}, { side: THREE.DoubleSide })); bs.position.set(0, hoehe(0, 2), 2); bs.castShadow = bs.receiveShadow = true; G.add(bs); hindernisse.push({ x: 0, z: 2, r: 3.45 });
  const w = new THREE.Mesh(new THREE.CircleGeometry(2.62, 36).rotateX(-pi / 2), wasserStoff(true)); w.position.set(0, hoehe(0, 2) + .82, 2); G.add(w);
  // Schloss in der Ferne, hinter der Dornenhecke
  const schloss = schlossBauen(); schloss.position.set(52, 34, -205); G.add(schloss);
  for (const [x, z, r, h] of [[-150, -190, 80, 60], [-40, -230, 90, 52], [150, -170, 85, 70], [190, -20, 80, 48], [-190, 0, 80, 46], [-150, 150, 80, 44], [150, 150, 80, 42], [0, 200, 90, 40]]) { const b = new THREE.Mesh(bauen([{ g: new THREE.IcosahedronGeometry(1, 3), f: '#93ad83', f2: '#7b9a6a', s: [r, h, r] }]), farbMat()); b.position.set(x, -14, z); G.add(b); }
  // Leben: Schafe, Schmetterlinge, Vögel erscheinen erst nach der Rettung
  const leben = new THREE.Group(); leben.visible = false; G.add(leben);
  const schafG = bauen([...Array.from({ length: 13 }, (_, i): Teil => ({ g: new THREE.IcosahedronGeometry(.27, 1), f: '#fff9ec', f2: '#e2d8c4', p: [Math.cos(i * 2.4) * .25, .68 + Math.sin(i * 1.7) * .16, (i - 6) * .075] })), { g: kugel(.17, 12, 10), f: '#4a3a33', p: [0, .82, .68], s: [.85, 1, 1.2] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(.07), f: '#4a3a33', p: [s * .17, .88, .6], s: [1.4, .5, .8] }, ...[.3, -.3].map((z): Teil => ({ g: walze(.05, .045, .45, 6), f: '#4a3a33', p: [s * .17, .22, z] }))])]);
  for (const [x, z, d] of [[-14, 12, 1], [-17, 15, 2.4], [-13, 18, 4], [14, 18, .4], [18, 15, 5], [-19, 9, 3]]) { const s = new THREE.Mesh(schafG, farbMat()); s.position.set(x, hoehe(x, z), z); s.rotation.y = d; s.userData = { x, z, d, schaf: true }; s.castShadow = false; leben.add(s); }
  const fs = new THREE.Shape(); fs.moveTo(0, 0); fs.bezierCurveTo(.05, .13, .15, .14, .14, .05); fs.bezierCurveTo(.13, 0, .06, 0, .04, -.01); fs.bezierCurveTo(.11, -.02, .1, -.12, .04, -.1); fs.lineTo(0, -.03); const fl = new THREE.ShapeGeometry(fs, 4).rotateX(-pi / 2); ['#ffb347', '#ff7f6e', '#fff1a8', '#9ecbff', '#ffb347', '#fff1a8', '#ff7f6e'].forEach((f, i) => { const s = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: f, side: THREE.DoubleSide }); const a = new THREE.Mesh(fl, m), b = new THREE.Mesh(fl, m); b.scale.x = -1; s.add(a, b); s.userData = { falter: true, i, a, b }; leben.add(s); });
  const vogelG = new THREE.BufferGeometry(); vogelG.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .3, 0, 0, -.25, 1.1, .1, -.1], 3)); for (let i = 0; i < 7; i++) { const s = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#5a4a48', side: THREE.DoubleSide }), a = new THREE.Mesh(vogelG, m), b = new THREE.Mesh(vogelG, m); b.scale.x = -1; s.add(a, b); s.userData = { vogel: true, i, a, b }; leben.add(s); }
  // Rauch aus dem Schornstein
  const rg = new THREE.BufferGeometry(), schorn = new THREE.Vector3(1.5, 10.2, -.8).applyMatrix4(H); rg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(36 * 3), 3)); const rauch = new THREE.Points(rg, new THREE.PointsMaterial({ size: 1.7, map: rundTextur(), transparent: true, opacity: .32, depthWrite: false, color: '#f4eee4' })); rauch.frustumCulled = false; G.add(rauch);
  baeumeOrdnen();
  return {
    gruppe: G, hindernisse, quader, muehlrad: rad, himmel, rauch, leben, zauber,
    schattenModus(an) { alleNah = an; if (an) baeumeOrdnen(); },
    dichte(n) { for (const k of kacheln) k.m.count = Math.ceil(k.voll * n); },
    aktualisieren(k, dt, ruhe = false) {
      himmel.position.copy(k.position); zauber.aktualisieren(k); warte -= dt; if (warte < 0) { warte = .22; baeumeOrdnen(k); for (const q of kacheln) { const s = q.m.boundingSphere!; q.m.visible = s.center.distanceTo(k.position) - s.radius < (q.m.material === grasStoff ? 24 : 48); } }
      const t = u.uZeit.value, p = rg.attributes.position as THREE.BufferAttribute; for (let i = 0; i < 36; i++) { const a = (t * .09 + i / 36) % 1; p.setXYZ(i, schorn.x + Math.sin(i * 5 + t * .4) * a * 1.4 + a * 3.5, schorn.y + a * 8, schorn.z + Math.cos(i * 3) * a); } p.needsUpdate = true; rauch.visible = leben.visible;
      if (leben.visible) {
        rad.rotation.z += dt * .5;
        for (const o of leben.children) { if (ruhe && !blick.intersectsSphere(kugelS.set(o.position, 4))) continue; const d = o.userData; if (d.falter) { const a = t * .35 + d.i * 1.9, x = Math.sin(a) * (5 + d.i) + Math.sin(t * 1.7 + d.i) * .8, z = 4 + Math.cos(a * 1.2) * (6 + d.i * .7); o.position.set(x, hoehe(x, z) + 1.1 + Math.sin(t * 2.3 + d.i) * .45, z); o.rotation.y = a + 1.6; const s = Math.sin(t * 16 + d.i) * 1.1; d.a.rotation.z = s; d.b.rotation.z = -s; } else if (d.vogel) { const a = t * .13 + d.i * .12; o.position.set(Math.cos(a) * 46 + (d.i % 2) * 2, 26 + Math.sin(t * .5 + d.i) * 1.5 + d.i * .4, Math.sin(a) * 46 - 10); o.rotation.y = -a; const s = Math.sin(t * 7 + d.i) * .55; d.a.rotation.z = s; d.b.rotation.z = -s; } else if (d.schaf) { o.position.y = hoehe(o.position.x, o.position.z) + (d.sprung ?? 0); o.rotation.x = Math.max(0, Math.sin(t * .5 + d.d * 3)) * .13; o.rotation.y = d.d + Math.sin(t * .2 + d.x) * .4; } }
      }
    },
  };
}
let rund: THREE.Texture | null = null;
export function rundTextur() { if (rund) return rund; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, v = g.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(.35, 'rgba(255,255,255,.55)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64); rund = new THREE.CanvasTexture(c); rund.userData.geteilt = true; return rund; }
export function wasserStoff(ruhig = false) {
  const m = new THREE.MeshLambertMaterial({ color: ruhig ? '#4f9fb0' : '#5fb0bd', transparent: true, opacity: .84, emissive: '#123a44', emissiveIntensity: .5 }); malen(m); const alt = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { alt.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>\n{ vec2 q=vWelt.xz*${ruhig ? '1.6' : '1.1'}; float a=mRausch(q+vec2(uZeit*.5,-uZeit*.3)), b=mRausch(q*1.9-vec2(uZeit*.4,uZeit*.55)); float g=smoothstep(.035,.0,abs(a-b)-.012); gl_FragColor.rgb+=vec3(.7,.85,.85)*g*.42; gl_FragColor.rgb*=.85+.3*a; }`); };
  m.customProgramCacheKey = () => 'wasser' + ruhig; return m;
}
/** Das Gelände als Dreiecke für die Physik, genau wie gezeichnet. */
export function gelaende() { feldFuellen(); const n = N + 1, p = new Float32Array(n * n * 3), i: number[] = []; for (let b = 0; b <= N; b++) for (let a = 0; a <= N; a++) { const k = b * n + a; p.set([-GR / 2 + a * GR / N, feld[k], -GR / 2 + b * GR / N], k * 3); if (a < N && b < N) i.push(k, k + n, k + 1, k + 1, k + n, k + n + 1); } return { p, i: new Uint32Array(i) }; }
