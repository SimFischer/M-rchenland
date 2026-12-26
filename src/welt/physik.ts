// Kollision mit Rapier. Jede Gegend hat ihre eigene kleine Physikwelt, die mit ihr verschwindet.
// Es gibt nur feste Körper und die Spielfigur. Alles Bewegte ist Animation.
import type * as THREE from 'three';
import type * as RT from '@dimforge/rapier3d-compat';

let R: typeof RT, laedt: Promise<void> | null = null;
export const physikLaden = () => (laedt ??= import('@dimforge/rapier3d-compat').then(async m => { R = ((m as unknown as { default?: typeof RT }).default ?? m) as typeof RT; await R.init(); }));

const BODEN = 1, WAND = 2, SICHT = 4, ALLES = 0xffff;
const gruppe = (mitglied: number, filter = ALLES) => ((mitglied << 16) | filter) >>> 0;
const RADIUS = .3, HALB = .35; // Kapsel der Spielfigur
export type Koerper = RT.Collider;

export class Physik {
  private welt = new R.World({ x: 0, y: -9.81, z: 0 }); private k: RT.KinematicCharacterController; private figur: RT.Collider; private vy = 0;
  private strahl = new R.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); private probe = new R.Capsule(HALB, RADIUS + .06); amBoden = true;
  private fuss = RADIUS + HALB;
  private sicher = { x: 0, y: 0, z: 0 }; private sicherIn = 0; gerettet = 0;
  constructor() {
    this.k = this.welt.createCharacterController(.02); this.k.setMaxSlopeClimbAngle(50 / 57.3); this.k.setMinSlopeSlideAngle(56 / 57.3); this.k.enableSnapToGround(.35); this.k.setSlideEnabled(true); this.k.enableAutostep(.3, .1, false);
    this.figur = this.welt.createCollider(R.ColliderDesc.capsule(HALB, RADIUS).setCollisionGroups(gruppe(8)));
  }
  /** Größe der bewegten Kapsel, zum Beispiel für das Pferd. Ohne Angabe die Spielfigur. */
  form(r = RADIUS, h = HALB) { this.fuss = r + h; this.figur.setShape(new R.Capsule(h, r)); this.probe = new R.Capsule(h, r + .06); }
  loeschen(k: Koerper) { this.welt.removeCollider(k, false); this.fertig(); }
  /** Begehbare Fläche aus Dreiecken. */
  boden(punkte: Float32Array, index: Uint32Array) { return this.welt.createCollider(R.ColliderDesc.trimesh(punkte, index).setCollisionGroups(gruppe(BODEN))); }
  /** Quader. x, y, z = Mitte, hx, hy, hz = halbe Kantenlängen, d = Drehung um die Hochachse, n = Neigung um die x-Achse. */
  kasten(x: number, y: number, z: number, hx: number, hy: number, hz: number, o: { d?: number; n?: number; art?: 'boden' | 'wand' | 'haus' | 'decke' } = {}) {
    const d = (o.d ?? 0) / 2, n = (o.n ?? 0) / 2, art = o.art === 'boden' ? BODEN : o.art === 'haus' ? WAND | SICHT : o.art === 'decke' ? BODEN | SICHT : WAND;
    return this.welt.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation({ x: Math.cos(d) * Math.sin(n), y: Math.sin(d) * Math.cos(n), z: -Math.sin(d) * Math.sin(n), w: Math.cos(d) * Math.cos(n) }).setCollisionGroups(gruppe(art)));
  }
  /** Runde Säule. y = Höhe des Fußpunkts. */
  saeule(x: number, y: number, z: number, r: number, h = 4) { return this.welt.createCollider(R.ColliderDesc.cylinder(h / 2 + .5, r).setTranslation(x, y + h / 2 - .5, z).setCollisionGroups(gruppe(WAND))); }
  /** Nach jeder Änderung an den Körpern aufrufen. */
  fertig() { this.welt.step(); }
  schalten(k: Koerper, an: boolean) { k.setEnabled(an); this.fertig(); }
  setzen(p: THREE.Vector3) { this.vy = 0; this.amBoden = false; Object.assign(this.sicher, { x: p.x, y: p.y, z: p.z }); this.sicherIn = 0; }
  /** Bewegt p (Fußpunkt). Gleitet an Wänden entlang und bleibt auf dem Boden. */
  bewegen(p: THREE.Vector3, dx: number, dz: number, dt: number, ausweichen = false) {
    this.vy = this.amBoden ? -1 : Math.max(-14, this.vy - 20 * dt); this.figur.setTranslation({ x: p.x, y: p.y + this.fuss + .02, z: p.z });
    const schritt = (w: number) => { const c = Math.cos(w), s = Math.sin(w); this.k.computeColliderMovement(this.figur, { x: dx * c - dz * s, y: this.vy * dt, z: dx * s + dz * c }, undefined, gruppe(ALLES, BODEN | WAND)); return this.k.computedMovement(); }, l = Math.hypot(dx, dz);
    let m = schritt(0); if (ausweichen && l > .005 && Math.hypot(m.x, m.z) < l * .3) for (const w of [.8, -.8, 1.4, -1.4]) { const q = schritt(w); if (Math.hypot(q.x, q.z) > l * .6) { m = q; break; } } // seitlich an runden Hindernissen vorbei
    p.x += m.x; p.y += m.y; p.z += m.z; this.amBoden = this.k.computedGrounded();
    // Netz und doppelter Boden: Wer doch einmal fällt, steht wieder am letzten sicheren Ort.
    if (!Number.isFinite(p.x + p.y + p.z) || p.y < this.sicher.y - 9) { p.set(this.sicher.x, this.sicher.y + .05, this.sicher.z); this.vy = 0; this.gerettet++; } else if (this.amBoden && (this.sicherIn -= dt) < 0) { this.sicherIn = 1; Object.assign(this.sicher, { x: p.x, y: p.y, z: p.z }); }
  }
  /** Höhe des Bodens unter einem Punkt oder null. */
  bodenUnter(x: number, y: number, z: number, tief = 60): number | null { const s = this.strahl; s.origin = { x, y, z }; s.dir = { x: 0, y: -1, z: 0 }; const t = this.welt.castRay(s, tief, true, undefined, gruppe(ALLES, BODEN)); return t ? y - t.timeOfImpact : null; }
  /** Passt die Figur an diese Stelle? */
  frei(x: number, y: number, z: number) { return !this.welt.intersectionWithShape({ x, y: y + this.fuss + .3, z }, { x: 0, y: 0, z: 0, w: 1 }, this.probe, undefined, gruppe(ALLES, WAND)); }
  /** Entfernung bis zum ersten Treffer. */
  treffer(o: THREE.Vector3, d: THREE.Vector3, weit: number, was: 'boden' | 'sicht'): number | null { const s = this.strahl; s.origin = { x: o.x, y: o.y, z: o.z }; s.dir = { x: d.x, y: d.y, z: d.z }; return this.welt.castRay(s, weit, true, undefined, gruppe(ALLES, was === 'boden' ? BODEN : SICHT))?.timeOfImpact ?? null; }
  entfernen() { this.welt.removeCharacterController(this.k); this.welt.free(); }
}
