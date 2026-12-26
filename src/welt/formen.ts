// Kleine Werkstatt: baut aus einfachen Formen eingefärbte, zusammengefasste Modelle.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type V3 = [number, number, number];
export interface Teil { g: THREE.BufferGeometry; f: THREE.ColorRepresentation; f2?: THREE.ColorRepresentation; p?: V3; r?: V3; s?: V3 | number }
export const kugel = (r = 1, w = 14, h = 10) => new THREE.SphereGeometry(r, w, h);
export const walze = (o: number, un: number, h: number, n = 16) => new THREE.CylinderGeometry(o, un, h, n);
export const kegel = (r: number, h: number, n = 12) => new THREE.ConeGeometry(r, h, n);
export const kasten = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
export const kapsel = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 4, 10);
export const ring = (r: number, d: number, bogen = Math.PI * 2, n = 28) => new THREE.TorusGeometry(r, d, 8, n, bogen);
export const drehform = (p: [number, number][], n = 18) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), n);

export function bauen(teile: Teil[]): THREE.BufferGeometry {
  const l = teile.map(t => {
    let g = t.g.index ? t.g.toNonIndexed() : t.g.clone();
    const hell = g.attributes.farbe; for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a);
    const s = typeof t.s === 'number' ? [t.s, t.s, t.s] : t.s ?? [1, 1, 1];
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...(t.p ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(t.r ?? [0, 0, 0]))), new THREE.Vector3(...(s as V3))));
    const n = g.attributes.position.count, c = new Float32Array(n * 3), a = new THREE.Color(t.f), b = new THREE.Color(t.f2 ?? t.f), m = new THREE.Color();
    g.computeBoundingBox(); const y0 = g.boundingBox!.min.y, h = Math.max(1e-4, g.boundingBox!.max.y - y0);
    for (let i = 0; i < n; i++) { m.copy(b).lerp(a, hell ? hell.getX(i) : (g.attributes.position.getY(i) - y0) / h); c.set([m.r, m.g, m.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  });
  return mergeVertices(mergeGeometries(l)!, 1e-3); // gleiche Ecken nur einmal rechnen
}
