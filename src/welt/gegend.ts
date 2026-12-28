// Eine Gegend ist alles, was man auf einmal betreten kann: Landschaft oder Innenraum, mit Figuren, Zielen und Physik.
// Wer sie verlässt, ruft entfernen() auf. Danach bleibt nichts von ihr im Speicher.
import * as THREE from 'three';
import type { Figur } from './figuren';
import { Physik, type Koerper } from './physik';
import { Wege } from './wege';

export interface Ziel { id: string; pos: () => THREE.Vector3; radius: number; naehe: number; text: string | (() => string); aktiv: () => boolean; aktion: () => void }
/** Gibt Geometrien, Materialien und Bilder frei. Gemeinsam Genutztes trägt userData.geteilt. */
export function wegwerfen(o: THREE.Object3D) {
  o.traverse(k => {
    const m = k as THREE.Mesh; m.geometry?.dispose(); if ((k as THREE.InstancedMesh).isInstancedMesh) (k as THREE.InstancedMesh).dispose(); if ((k as THREE.SkinnedMesh).isSkinnedMesh) (k as THREE.SkinnedMesh).skeleton.dispose();
    for (const s of [m.material].flat()) { if (!s || s.userData.geteilt) continue; const t = (s as THREE.MeshLambertMaterial).map; if (t && !t.userData.geteilt) { t.dispose(); (t.image as Partial<ImageBitmap> | null)?.close?.(); } s.dispose(); }
  });
}
export class Gegend {
  gruppe = new THREE.Group(); figuren: Figur[] = []; ziele: Ziel[] = []; proBild: ((dt: number) => void)[] = []; physik = new Physik(); wege: Wege; aufraeumer: (() => void)[] = [];
  innen = false; /** Zu eng für Reittiere. */ ohneReiten = false; kamera = { abstand: 6.4, neigung: .34 }; private stehen: { f: Figur; k: Koerper; an: boolean }[] = [];
  /** Bodenhöhe zum Aufstellen von Dingen. */
  hoehe: (x: number, z: number) => number = (x, z) => this.physik.bodenUnter(x, 40, z, 80) ?? 0;
  aktualisieren?(k: THREE.Camera, dt: number, ruhe: boolean): void; schattenModus?(an: boolean): void; dichte?(n: number): void; farbe?(v: number): void;
  weg: THREE.Vector2[] = []; fadenZiel: () => THREE.Vector2 | null = () => null; eingaenge: Record<string, { x: number; z: number; y?: number; blick: number }> = {};
  constructor(public id: string, kosten?: (x: number, y: number, z: number) => number) { this.wege = new Wege(this.physik, kosten); }
  figur(f: Figur, x: number, z: number, blick = 0, y?: number, fest = f.hoehe >= .8) {
    f.position.set(x, y ?? this.hoehe(x, z), z); f.rotation.y = blick; this.figuren.push(f); this.gruppe.add(f); if (fest) this.stehen.push({ f, k: this.physik.saeule(x, f.position.y, z, .42, 1.6), an: true }); return f;
  }
  /** Unsichtbare Figuren stehen nicht im Weg. */
  figurenPruefen() { for (const s of this.stehen) if (s.an !== s.f.visible) { s.an = s.f.visible; this.physik.schalten(s.k, s.an); this.wege.leeren(); } }
  entfernen() { for (const a of this.aufraeumer) a(); wegwerfen(this.gruppe); this.gruppe.removeFromParent(); this.gruppe.clear(); this.figuren.length = this.ziele.length = this.proBild.length = this.aufraeumer.length = this.stehen.length = 0; this.wege.leeren(); this.physik.entfernen(); this.aktualisieren = this.farbe = undefined; }
}
