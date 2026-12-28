// Ein echter geflochtener Zopf: Drei Haarsträhnen laufen über- und untereinander an einer Bahn entlang. Feine Linien zeigen das Haar.
import * as THREE from 'three';
import { farbMat } from './material';

const pi = Math.PI, RING = 10, sanft = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);
let bild: THREE.CanvasTexture | null = null; const matten = new Map<boolean, THREE.MeshLambertMaterial>();
/** Haarlinien: Sie laufen der Länge nach durch jede Strähne. */
function haarbild() {
  if (bild) return bild; const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d')!; g.fillStyle = '#f3ead8'; g.fillRect(0, 0, 128, 128); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 74; i++) { const x = r() * 128, v = r(), w = (r() - .5) * 5; g.strokeStyle = v < .42 ? `rgba(120,72,20,${.18 + r() * .3})` : `rgba(255,255,244,${.3 + r() * .5})`; g.lineWidth = .8 + r() * 1.7; for (const d of [-128, 0, 128]) { g.beginPath(); g.moveTo(x + d, 0); g.bezierCurveTo(x + d + w, 42, x + d - w, 86, x + d, 128); g.stroke(); } }
  bild = new THREE.CanvasTexture(c); bild.wrapS = bild.wrapT = THREE.RepeatWrapping; bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 4; return bild;
}
export const haarStoff = (bunt: boolean) => { let m = matten.get(bunt); if (!m) matten.set(bunt, m = farbMat({ immerBunt: bunt }, { map: haarbild() })); return m; };

const P = new THREE.Vector3(), T = new THREE.Vector3(), T0 = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Quaternion(), A = new THREE.Vector3(), X = new THREE.Vector3();
export interface FlechtOpt { /** Wie oft sich eine Strähne hin- und herschlängelt. */ windungen: number; /** Halbe Breite des Zopfs. */ dick?: number; /** Quaste am Ende, dahinter das Band. */ quaste?: boolean; /** Dorthin zeigt die flache Oberseite am Anfang. */ oben?: [number, number, number] }
export class Flechte extends THREE.BufferGeometry {
  private n: number; private mitte: Float32Array; private rahmen: Float32Array; /** Hier sitzt die Schleife. */ readonly band = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  constructor(private o: FlechtOpt) {
    super(); const n = this.n = Math.round(o.windungen * 15) + 1, z = 3 * n * RING, uv = new Float32Array(z * 2), farbe = new Float32Array(z * 3), idx: number[] = [], hell = [new THREE.Color('#ffe08a'), new THREE.Color('#fbd06a'), new THREE.Color('#f4c458')], tief = new THREE.Color('#a86a22'), f = new THREE.Color(); this.mitte = new Float32Array(3 * n * 3); this.rahmen = new Float32Array(n * 6);
    for (let s = 0; s < 3; s++) for (let i = 0; i < n; i++) for (let k = 0; k < RING; k++) { const v = (s * n + i) * RING + k, w = k / RING * pi * 2; uv[v * 2] = k / RING * 2; if (k > RING / 2) uv[v * 2] = 2 - uv[v * 2]; uv[v * 2 + 1] = i / 15 * 1.6 + s * .37; const lage = this.lage(s, i)[1]; f.copy(tief).lerp(hell[s], THREE.MathUtils.clamp(.62 + Math.sin(w) * .3 + lage * .22, .15, 1)); f.toArray(farbe, v * 3); if (i < n - 1) { const a = v, b = (s * n + i) * RING + (k + 1) % RING; idx.push(a, a + RING, b, b, a + RING, b + RING); } }
    this.setAttribute('position', new THREE.BufferAttribute(new Float32Array(z * 3), 3)); this.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(z * 3), 3)); this.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); this.setAttribute('color', new THREE.BufferAttribute(farbe, 3)); this.setIndex(idx);
  }
  /** Quer und hoch: So liegt eine Strähne an der Stelle i im Geflecht, je von −1 bis 1. */
  private lage(s: number, i: number): [number, number] { const w = i / (this.n - 1) * this.o.windungen * pi * 2 + s * pi * 2 / 3; return [Math.sin(w), Math.sin(w * 2)]; }
  /** Wie dick ist der Zopf hier? Hinter dem Band wird er zur Quaste. */
  private breite(u: number) { const anfang = .72 + .28 * sanft(0, .07, u); if (!this.o.quaste) return anfang; return u < .93 ? anfang * (1 - .3 * sanft(.6, .93, u)) : (.46 + .3 * sanft(.93, .965, u)) * (1 - .9 * sanft(.965, 1, u)); }
  legen(bahn: THREE.Curve<THREE.Vector3>) {
    const { n, mitte: M, rahmen: R, o } = this, dick = o.dick ?? .24, p = this.attributes.position as THREE.BufferAttribute, no = this.attributes.normal as THREE.BufferAttribute; N.set(...(o.oben ?? [0, 0, -1]));
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1), b = this.breite(u) * dick; bahn.getPointAt(u, P); bahn.getTangentAt(u, T); if (i) N.applyQuaternion(Q.setFromUnitVectors(T0, T)); T0.copy(T); N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N); N.toArray(R, i * 6); B.toArray(R, i * 6 + 3);
      const eng = u > .93 && o.quaste ? .55 : 1; for (let s = 0; s < 3; s++) { const [q, h] = this.lage(s, i), j = (s * n + i) * 3; M[j] = P.x + B.x * q * b * .56 * eng + N.x * h * b * .27; M[j + 1] = P.y + B.y * q * b * .56 * eng + N.y * h * b * .27; M[j + 2] = P.z + B.z * q * b * .56 * eng + N.z * h * b * .27; }
      if (o.quaste && i === Math.round((n - 1) * .93)) { this.band.p.copy(P); this.band.q.setFromRotationMatrix(LAGE.makeBasis(B, T, D.crossVectors(B, T))); }
    }
    for (let s = 0; s < 3; s++) for (let i = 0; i < n; i++) {
      const j = (s * n + i) * 3, v = (s * n + Math.max(0, i - 1)) * 3, h = (s * n + Math.min(n - 1, i + 1)) * 3, b = this.breite(i / (n - 1)) * dick; T.set(M[h] - M[v], M[h + 1] - M[v + 1], M[h + 2] - M[v + 2]).normalize(); N.fromArray(R, i * 6); B.crossVectors(T, N).normalize(); N.crossVectors(B, T);
      for (let k = 0; k < RING; k++) { const w = k / RING * pi * 2, c = Math.cos(w), d = Math.sin(w), z = (s * n + i) * RING + k; A.copy(B).multiplyScalar(c * b * .5).addScaledVector(N, d * b * .36); X.copy(B).multiplyScalar(c / .5).addScaledVector(N, d / .36).normalize(); p.setXYZ(z, M[j] + A.x, M[j + 1] + A.y, M[j + 2] + A.z); no.setXYZ(z, X.x, X.y, X.z); }
    }
    p.needsUpdate = no.needsUpdate = true; return this;
  }
}
const LAGE = new THREE.Matrix4();
/** Ein fertiger Zopf, der sich nicht mehr biegt. */
export const geflochten = (punkte: THREE.Vector3[], o: FlechtOpt) => new Flechte(o).legen(new THREE.CatmullRomCurve3(punkte));
