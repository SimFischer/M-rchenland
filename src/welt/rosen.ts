// Gewickelte Rosen für das ganze Spiel. Ein Blütenband windet sich in einer Spirale nach außen: helle Ränder, dunkle Tiefe, kein Knopf in der Mitte.
import * as THREE from 'three';
import type { Teil } from './formen';

type P3 = [number, number, number];
export const ROSA = '#ff8fa8', ROT = '#e2475f', WEISS = '#fff3ee', HELL = '#ffc0cd', ROSENFARBEN = [ROSA, WEISS, ROT];
const TIEFE: Record<string, string> = { [ROSA]: '#b53a5c', [ROT]: '#7d1830', [WEISS]: '#d98a98', [HELL]: '#c25a78' };
const formen = new Map<string, THREE.BufferGeometry>();
/** Blüte mit Radius 1, die nach +z schaut. „farbe“ sagt bauen(), wie hell jede Ecke ist. */
function form(fein: boolean) {
  const alt = formen.get(String(fein)); if (alt) return alt;
  const W = fein ? 2.6 : 2, je = fein ? 15 : 6, reihen = fein ? 2 : 1, n = Math.round(W * je), pos: number[] = [], hell: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n, a = s * W * Math.PI * 2, blatt = Math.abs(Math.sin(a * 1.25)), R = (.05 + .95 * s ** .85) * (fein ? .84 + .16 * blatt : 1), z = .62 * (1 - s ** 1.4) + (fein ? .05 * blatt : 0);
    for (let k = 0; k <= reihen; k++) { const q = k / reihen, r = R * (.42 + .58 * q ** 1.3), zz = z - .5 * (1 - q) ** 1.4 * (.4 + .6 * s) - .1 * s * q * q; pos.push(Math.cos(a) * r, Math.sin(a) * r, zz); hell.push(q * (.72 + .28 * s)); }
  }
  const z = reihen + 1; for (let i = 0; i < n; i++) for (let k = 0; k < reihen; k++) { const a = i * z + k, b = a + 1, c = a + z, d = c + 1; idx.push(a, b, c, b, d, c); }
  // Rückseite der äußeren Windung, damit die Blüte auch von der Seite geschlossen ist
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('farbe', new THREE.Float32BufferAttribute(hell, 1)); g.setIndex(idx); g.computeVertexNormals();
  const vorn = g.toNonIndexed(), m = vorn.attributes.position.count, ab = Math.floor(m * (W - 1) / W / 6) * 6, P: number[] = [], N: number[] = [], H: number[] = [], nimm = (i: number, v: number) => { P.push(vorn.attributes.position.getX(i), vorn.attributes.position.getY(i), vorn.attributes.position.getZ(i)); N.push(v * vorn.attributes.normal.getX(i), v * vorn.attributes.normal.getY(i), v * vorn.attributes.normal.getZ(i)); H.push(vorn.attributes.farbe.getX(i) * (v < 0 ? .75 : 1)); };
  for (let i = 0; i < m; i++) nimm(i, 1); for (let i = ab; i < m; i += 3) { nimm(i, -1); nimm(i + 2, -1); nimm(i + 1, -1); }
  // Dunkler Grund, damit man in der Mitte nicht hindurchsieht
  const ecken = fein ? 8 : 5; for (let i = 0; i < ecken; i++) for (const [x, y] of [[0, 0], ...[i, i + 1].map(k => [Math.cos(k / ecken * Math.PI * 2) * .5, Math.sin(k / ecken * Math.PI * 2) * .5])]) { P.push(x, y, .06); N.push(0, 0, 1); H.push(.22); }
  const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); f.setAttribute('farbe', new THREE.Float32BufferAttribute(H, 1)); formen.set(String(fein), f); return f;
}
const Z = new THREE.Vector3(0, 0, 1);
/** Eine Rose an der Stelle p, die in die Richtung v schaut. blatt = zwei grüne Blättchen dahinter. */
export function rosenTeile(p: P3, v: P3, r: number, f = ROSA, { fein = true, blatt = true, tief = TIEFE[f] ?? '#b53a5c' } = {}): Teil[] {
  const q = new THREE.Quaternion().setFromUnitVectors(Z, new THREE.Vector3(...v).normalize()), e = new THREE.Euler().setFromQuaternion(q), dreh: P3 = [e.x, e.y, e.z], l: Teil[] = [{ g: form(fein).clone().rotateZ(p[0] * 9 + p[1] * 5).scale(r, r, r), f, f2: tief, p, r: dreh }];
  if (blatt) for (const s of [0, 1]) { const a = p[0] * 7 + p[2] * 3 + s * 2.6, o = new THREE.Vector3(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, -r * .12).applyQuaternion(q); l.push({ g: new THREE.OctahedronGeometry(1, 0).scale(r * .55, r * .28, r * .09).rotateZ(a), f: '#7fb356', f2: '#4d8040', p: [p[0] + o.x, p[1] + o.y, p[2] + o.z], r: dreh }); }
  return l;
}
