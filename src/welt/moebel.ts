// Möbel und Kleinkram für Innenräume. Alles, was aufgestellt wird, verschmilzt je Material zu einem Netz.
// So kostet auch ein voller Raum nur eine Handvoll Zeichenaufrufe.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { malen } from './material';

export class Moebel {
  private teile = new Map<string, THREE.BufferGeometry[]>(); private stoffe = new Map<string, THREE.MeshStandardMaterial>();
  private constructor(private szene: THREE.Group) {}
  /** datei: moebel (Innenräume) oder dorf (Häuser, Zäune, Wagen) */
  static async laden(basis: string, datei = 'moebel') { return new Moebel((await new GLTFLoader().loadAsync(`${basis}modelle/${datei}.glb`)).scene); }
  /** Stellt ein Stück auf: Ort, Drehung um die Hochachse, Größe. Die Vorderseite zeigt ohne Drehung nach +z. */
  stelle(name: string, x: number, y: number, z: number, dreh = 0, groesse: number | [number, number, number] = 1) {
    const o = this.szene.getObjectByName(name); if (!o) throw new Error('Möbel fehlt: ' + name);
    this.szene.updateMatrixWorld(true); const lage = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), dreh), typeof groesse === 'number' ? new THREE.Vector3(groesse, groesse, groesse) : new THREE.Vector3(...groesse));
    o.traverse(k => {
      const m = k as THREE.Mesh; if (!m.isMesh) return; const q = m.geometry, n = q.attributes.position.count, g = new THREE.BufferGeometry(), mat = m.material as THREE.MeshStandardMaterial;
      for (const [a, c] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]] as const) { const v = q.getAttribute(a), f = new Float32Array(n * c).fill(1); if (v) for (let i = 0; i < n; i++) for (let j = 0; j < c; j++) f[i * c + j] = v.getComponent(i, j); g.setAttribute(a, new THREE.BufferAttribute(f, c)); }
      const haut = m as THREE.SkinnedMesh; if (haut.isSkinnedMesh) { // Bewegliche Teile wie ein Truhendeckel sitzen erst mit ihrem Skelett richtig
        const P = g.attributes.position, N = g.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3(); for (let i = 0; i < n; i++) { a.fromBufferAttribute(P, i); b.fromBufferAttribute(N, i).multiplyScalar(.01).add(a); haut.applyBoneTransform(i, a); haut.applyBoneTransform(i, b); b.sub(a).normalize(); P.setXYZ(i, a.x, a.y, a.z); N.setXYZ(i, b.x, b.y, b.z); }
      }
      g.setIndex(q.index ? Array.from(q.index.array) : Array.from({ length: n }, (_, i) => i)); g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(lage, m.matrixWorld));
      this.stoffe.set(mat.name, mat); this.teile.set(mat.name, [...this.teile.get(mat.name) ?? [], g]);
    });
  }
  /** Zum Schluss aufrufen: fertige Netze für die Gegend. */
  fertig(stoff?: (m: THREE.MeshStandardMaterial) => THREE.Material): THREE.Group {
    const G = new THREE.Group();
    for (const [name, l] of this.teile) { const m = new THREE.Mesh(mergeGeometries(l)!, stoff ? stoff(this.stoffe.get(name)!) : malen(new THREE.MeshLambertMaterial({ map: this.stoffe.get(name)!.map, vertexColors: true, color: new THREE.Color(1.3, 1.26, 1.16) }))); m.name = name; G.add(m); }
    this.teile.clear(); return G;
  }
}
