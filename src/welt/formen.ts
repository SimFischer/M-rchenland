// Kleine Werkstatt: baut aus einfachen Formen eingefärbte, zusammengefasste Modelle.
import * as THREE from 'three';

type V3 = [number, number, number];
export interface Teil { g: THREE.BufferGeometry; f: THREE.ColorRepresentation; f2?: THREE.ColorRepresentation; p?: V3; r?: V3; s?: V3 | number }
export const kugel = (r = 1, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
export const walze = (o: number, un: number, h: number, n = 16) => new THREE.CylinderGeometry(o, un, h, n);
export const kegel = (r: number, h: number, n = 12) => new THREE.ConeGeometry(r, h, n);
export const kasten = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
export const kapsel = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 4, 10);
export const ring = (r: number, d: number, bogen = Math.PI * 2, n = 28) => new THREE.TorusGeometry(r, d, 8, n, bogen);
export const drehform = (p: [number, number][], n = 18) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);

/** Findet gleiche Ecken. werte: z Zahlen je Ecke, gerastert. Liefert zu jeder Ecke ihre neue Nummer und die Liste der ersten Vorkommen. */
export function gleicheEcken(werte: Int32Array, z: number): { nummer: Uint32Array; erste: number[] } {
  const n = werte.length / z, nummer = new Uint32Array(n), erste: number[] = []; let g = 64; while (g < n * 2) g *= 2; const tafel = new Int32Array(g).fill(-1);
  for (let i = 0; i < n; i++) {
    const a = i * z; let h = 2166136261; for (let j = 0; j < z; j++) h = Math.imul(h ^ werte[a + j], 16777619) ^ (h >>> 15);
    for (h = (h ^ (h >>> 13)) & (g - 1); ; h = (h + 1) & (g - 1)) {
      const k = tafel[h]; if (k < 0) { tafel[h] = nummer[i] = erste.length; erste.push(i); break; }
      const b = erste[k] * z; let j = 0; while (j < z && werte[a + j] === werte[b + j]) j++; if (j === z) { nummer[i] = k; break; }
    }
  }
  return { nummer, erste };
}
const matrix = new THREE.Matrix4(), normalen = new THREE.Matrix3(), ort = new THREE.Vector3(), dreh = new THREE.Quaternion(), winkel = new THREE.Euler(), mass = new THREE.Vector3();
/** Setzt Teile zu einem Modell zusammen. Läuft beim Laden sehr oft, darum ohne Zwischenobjekte. */
export function bauen(teile: Teil[]): THREE.BufferGeometry {
  let alle = 0, ecken = 0; for (const { g } of teile) { const n = g.attributes.position.count; alle += n; ecken += g.index ? g.index.count : n; }
  const P = new Float32Array(alle * 3), N = new Float32Array(alle * 3), C = new Float32Array(alle * 3), folge = new Uint32Array(ecken), a = new THREE.Color(), b = new THREE.Color(); let v = 0, f = 0;
  for (const t of teile) {
    const { position, normal, farbe } = t.g.attributes, n = position.count, s = t.s ?? 1; if (typeof s === 'number') mass.set(s, s, s); else mass.set(...s);
    matrix.compose(ort.set(...(t.p ?? [0, 0, 0])), dreh.setFromEuler(winkel.set(...(t.r ?? [0, 0, 0]))), mass); normalen.getNormalMatrix(matrix); const m = matrix.elements, q = normalen.elements; let unten = Infinity, oben = -Infinity;
    for (let i = 0, k = v * 3; i < n; i++, k += 3) {
      const x = position.getX(i), y = position.getY(i), z = position.getZ(i), nx = normal.getX(i), ny = normal.getY(i), nz = normal.getZ(i);
      P[k] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; P[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; if (P[k + 1] < unten) unten = P[k + 1]; if (P[k + 1] > oben) oben = P[k + 1];
      const ax = q[0] * nx + q[3] * ny + q[6] * nz, ay = q[1] * nx + q[4] * ny + q[7] * nz, az = q[2] * nx + q[5] * ny + q[8] * nz, l = Math.sqrt(ax * ax + ay * ay + az * az) || 1; N[k] = ax / l; N[k + 1] = ay / l; N[k + 2] = az / l;
    }
    a.set(t.f); b.set(t.f2 ?? t.f); const h = Math.max(1e-4, oben - unten);
    for (let i = 0, k = v * 3; i < n; i++, k += 3) { const w = farbe ? farbe.getX(i) : (P[k + 1] - unten) / h; C[k] = b.r + (a.r - b.r) * w; C[k + 1] = b.g + (a.g - b.g) * w; C[k + 2] = b.b + (a.b - b.b) * w; }
    const ix = t.g.index; if (ix) for (let i = 0; i < ix.count; i++) folge[f++] = v + ix.getX(i); else for (let i = 0; i < n; i++) folge[f++] = v + i; v += n;
  }
  // Gleiche Ecken nur einmal rechnen, in der Reihenfolge ihres ersten Auftretens. Unbenutzte Ecken fallen weg.
  const R = new Int32Array(alle * 9); for (let i = 0; i < alle; i++) for (let j = 0; j < 3; j++) { R[i * 9 + j] = P[i * 3 + j] * 1000 + .5; R[i * 9 + 3 + j] = N[i * 3 + j] * 1000 + .5; R[i * 9 + 6 + j] = C[i * 3 + j] * 1000 + .5; }
  const { nummer, erste } = gleicheEcken(R, 9), neu = new Int32Array(erste.length).fill(-1), quelle: number[] = [], index = erste.length > 65535 ? new Uint32Array(ecken) : new Uint16Array(ecken);
  for (let i = 0; i < ecken; i++) { const e = nummer[folge[i]]; if (neu[e] < 0) { neu[e] = quelle.length; quelle.push(folge[i]); } index[i] = neu[e]; }
  const g = new THREE.BufferGeometry(), zieh = (l: Float32Array) => { const o = new Float32Array(quelle.length * 3); for (let i = 0; i < quelle.length; i++) { const k = quelle[i] * 3; o[i * 3] = l[k]; o[i * 3 + 1] = l[k + 1]; o[i * 3 + 2] = l[k + 2]; } return new THREE.BufferAttribute(o, 3); };
  g.setAttribute('position', zieh(P)); g.setAttribute('normal', zieh(N)); g.setAttribute('color', zieh(C)); g.setIndex(new THREE.BufferAttribute(index, 1)); return g;
}
