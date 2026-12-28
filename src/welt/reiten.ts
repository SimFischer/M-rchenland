// Das eigene Pferd: rufen, aufsteigen, reiten, absteigen. Es gehört zur Welt, nicht zu einer Gegend.
import * as THREE from 'three';
import type { Koerper } from './physik';
import { REITTIER, reittier, Tier } from './tiere';
import type { Welt } from './welt';

const RITT = 7.6; // Höchsttempo. Maße der Reittiere: tiere.ts
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
export class Reiten {
  pferd: Tier | null = null; sitzt = false; /** Ist das Pferd schon freigeschaltet? */ da = false; beiWechsel = () => {};
  /** Um so viel sitzt man höher als man steht. Weich, damit die Kamera nicht springt. */
  hoch = 0; private sitz = new THREE.Group(); private auf = 1; private von = new THREE.Vector3(); private stein: Koerper | null = null; private kippt = 0; private v = 0;
  private lauf: { weg: THREE.Vector3[]; zeit: number } | null = null; private nochmal = false; private form = REITTIER.pferd;
  constructor(private w: Welt) {}
  /** Legt das Reittier an (unsichtbar, bis es freigeschaltet ist). Eine andere Tierart tritt an dieselbe Stelle. */
  bringen(fell: string, da: boolean) {
    const f = reittier(fell); if (this.pferd && f !== this.form) { const s = this.sitzt; if (s) this.absteigen(); this.lauf = null; this.sperren(false); const alt = this.pferd, n = this.pferd = new Tier(f.art, true, fell, f.mass); this.form = f; n.position.copy(alt.position); n.rotation.y = alt.rotation.y; n.visible = alt.visible; this.w.szene.add(n); alt.aufraeumen(); this.da = da; if (s) this.aufsteigen(); else if (alt.visible) this.sperren(true); return; }
    if (!this.pferd) { this.form = f; this.pferd = new Tier(f.art, true, fell, f.mass); this.pferd.visible = false; this.w.szene.add(this.pferd); } this.pferd.umfaerben(fell); this.da = da; }
  get rennt() { return !!this.lauf; }
  /** Stellt das Pferd an eine freie Stelle in der Nähe. */
  hinstellen(x: number, z: number, blick = 0) { const p = this.pferd; if (!p || this.sitzt) return; this.lauf = null; const s = this.platz(x, z, 0, 9) ?? new THREE.Vector3(x, this.w.gegend.hoehe(x, z), z); p.position.copy(s); p.rotation.y = blick; p.tempo = 0; this.sperren(true); }
  /** Freier Platz im Abstand von r0 bis r1 um einen Punkt. richtung = womit die Suche beginnt. */
  private platz(x: number, z: number, r0: number, r1: number, richtung = 0) { const f = this.w.gegend.physik, y0 = this.w.spieler.position.y; this.sperren(false); for (let r = r0; r <= r1; r += .8) for (let i = 0; i < 12; i++) { const w = richtung + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5236, a = x + Math.sin(w) * r, b = z + Math.cos(w) * r, h = f.bodenUnter(a, Math.max(y0, this.w.gegend.hoehe(a, b)) + 3, b, 12); if (h === null || h < -.6) continue; let ok = f.frei(a, h, b); for (let j = 0; ok && j < 6; j++) ok = f.frei(a + Math.sin(j * 1.047) * 1, h, b + Math.cos(j * 1.047) * 1); if (ok) return new THREE.Vector3(a, h, b); if (!r) break; } return null; }
  private sperren(an: boolean) { const G = this.w.gegend, f = G.physik; if (this.stein) { if (this.steinIn === G) f.loeschen(this.stein); this.stein = null; G.wege.leeren(); } if (an && this.pferd && this.da) { const p = this.pferd.position, r = this.pferd.rotation.y; this.stein = f.saeule(p.x + Math.sin(r) * this.form.rueck, p.y, p.z + Math.cos(r) * this.form.rueck, .55, 1.8); this.steinIn = G; f.fertig(); G.wege.leeren(); } }
  private steinIn: unknown = null;
  /** Der Knopf mit dem Pferd: ruft es, steigt auf oder ab. */
  knopf() { if (!this.da || this.w.gegend.innen || this.lauf) return; if (this.sitzt) this.absteigen(); else if (this.pferd!.position.distanceTo(this.w.spieler.position) < 3.6) this.aufsteigen(); else this.rufen(); }
  private rufen() {
    const w = this.w, p = this.pferd!, s = w.spieler; w.halt(); s.jubel = 1; const G = w.gegend, k = w.kamera.position, hinten = Math.atan2(k.x - s.position.x, k.z - s.position.z), suche = (von: THREE.Vector3) => { this.sperren(false); if (G.wege.uebergaenge(von, s.position).length) return null; let r = null as THREE.Vector3[] | null; for (const g = G.wege.suchen(von.clone(), s.position.clone(), 1.6); !r;) { const n = g.next(); if (n.done) r = n.value; } const e = r[r.length - 1]; return e && e.distanceTo(s.position) < 3 ? r : null; };
    let weg = p.position.distanceTo(s.position) < 24 ? suche(p.position) : null; for (const r of [13, 9, 5]) { if (weg) break; const q = this.platz(s.position.x, s.position.z, r, r + 3, hinten); if (!q) continue; const a = suche(q); if (a) { p.position.copy(q); p.rotation.y = Math.atan2(s.position.x - q.x, s.position.z - q.z); weg = a; } }
    if (!weg) { p.position.copy(s.position); return this.aufsteigen(); } w.steuerbar = false; this.lauf = { weg, zeit: 0 }; this.v = 3;
  }
  aufsteigen() {
    const w = this.w, s = w.spieler, p = this.pferd!; if (this.sitzt || !this.da) return; w.halt(); this.lauf = null; this.sperren(false); this.sitzt = true; const r = p.rotation.y; v1.set(p.position.x, p.position.y, p.position.z); this.von.copy(s.position).sub(v1).applyAxisAngle(achseY, -r);
    s.position.copy(v1); s.rotation.y = r; s.children[0].visible = false; p.children[0].visible = true; s.add(p); p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); s.add(this.sitz); this.sitz.add(s.leib); s.reitet = true; this.auf = 0; this.v = 0; w.gegend.physik.form(.6, .3); w.gegend.wege.leeren(); w.gegend.physik.setzen(s.position); w.beiZielwechsel(); this.beiWechsel();
  }
  absteigen() {
    const w = this.w, s = w.spieler, p = this.pferd; if (!this.sitzt || !p) return; w.halt(); this.loesen(); const r = s.rotation.y, o = s.position.clone(), f = w.gegend.physik; w.szene.add(p); p.position.copy(o); p.rotation.set(0, r, 0); p.tempo = 0; f.form(); w.gegend.wege.leeren(); this.sperren(true);
    for (const [q, l] of [[1.57, 1.15], [-1.57, 1.15], [0, 1.7], [2.4, 1.5], [-2.4, 1.5], [3.14, 2.4], [1.57, 2]] as const) { const x = o.x + Math.sin(r + q) * l, z = o.z + Math.cos(r + q) * l, y = f.bodenUnter(x, o.y + 1.2, z, 3); if (y !== null && y > -.7 && f.frei(x, y, z)) { s.position.set(x, y, z); break; } } f.setzen(s.position); w.beiZielwechsel(); this.beiWechsel();
  }
  private loesen() { const s = this.w.spieler; this.sitzt = false; s.add(s.leib); s.reitet = false; s.children[0].visible = true; this.sitz.removeFromParent(); s.tempo = 0; }
  /** Vor einer Szene absteigen. Danach geht es mit „weiter“ wieder in den Sattel. */
  pause() { this.nochmal = this.sitzt; if (this.lauf) { this.lauf = null; this.sperren(true); } this.absteigen(); }
  weiter() { if (this.nochmal && this.pferd && this.pferd.position.distanceTo(this.w.spieler.position) < 8) this.aufsteigen(); this.nochmal = false; }
  /** Vor jedem Ortswechsel. */
  verlassen() { this.lauf = null; this.absteigen(); this.stein = null; if (this.pferd) this.pferd.visible = false; }
  /** Neue Kleidung im Sattel. */
  mitTausch(tausch: () => void) { const s = this.sitzt; if (s) { const p = this.pferd!; this.loesen(); this.w.szene.add(p); p.position.copy(this.w.spieler.position); p.rotation.y = this.w.spieler.rotation.y; } tausch(); if (s) { this.aufsteigen(); this.auf = 1; } }
  /** Reittempo: anreiten, vor dem Ziel und in Kurven langsamer werden, ausrollen. */
  tempo(will: number, rest: number, kurve: number, dt: number) { const z = Math.min(will * RITT, 1.4 + rest * 1.7) * Math.max(.3, Math.cos(Math.min(1.3, kurve))); this.v += THREE.MathUtils.clamp(z - this.v, -15 * dt, 6.5 * dt); return this.v < .12 ? 0 : this.v; }
  get rollt() { return this.v > .4; } anhalten() { this.v = 0; }
  /** Mit Flügeln hebt es im vollen Galopp vom Boden ab. */ private flug = 0; private staub = 0;
  schritt(dt: number) {
    const w = this.w, G = w.gegend, p = this.pferd, s = w.spieler; const fliegt = this.sitzt && !!p?.fluegel && s.tempo > RITT * .72; this.flug += ((fliegt ? 1.25 : 0) - this.flug) * Math.min(1, dt * (fliegt ? 1.6 : 2.6)); this.hoch += ((this.sitzt ? 1.05 : 0) + this.flug * .7 - this.hoch) * Math.min(1, dt * 4); if (!p) return; if (p.fluegel) p.fluegel.flug = this.flug / 1.25;
    if (this.flug > .6 && (this.staub -= dt) < 0) { this.staub = .16; w.funkeln(v1.set(s.position.x - Math.sin(s.rotation.y) * 1.1, s.position.y + this.flug + .5, s.position.z - Math.cos(s.rotation.y) * 1.1), 3, .7); }
    if (!this.sitzt) {
      p.visible = this.da && !G.innen && !w.szeneLaeuft; if (!p.visible) return; const l = this.lauf;
      if (l) { l.zeit += dt; const q = l.weg[0], x = q ? q.x - p.position.x : 0, z = q ? q.z - p.position.z : 0, d = Math.hypot(x, z), nah = p.position.distanceTo(s.position); if (!q || nah < 1.9 || l.zeit > 6) { this.lauf = null; p.tempo = 0; w.steuerbar = true; this.aufsteigen(); return; }
        this.v += THREE.MathUtils.clamp(Math.min(RITT + 1, 2 + nah * 1.3) - this.v, -14 * dt, 9 * dt); const m = Math.min(d, this.v * dt); if (d < .3) l.weg.shift(); else { p.position.x += x / d * m; p.position.z += z / d * m; this.drehen(p, Math.atan2(x, z), dt * 7); } p.position.y = G.physik.bodenUnter(p.position.x, p.position.y + 1.2, p.position.z, 5) ?? p.position.y; p.tempo = this.v; }
      const d = p.position.distanceTo(w.kamera.position); p.ferne(d); if (d < 42) { p.blickZiel ??= new THREE.Vector3(); if (p.position.distanceTo(s.position) < 7) p.blickZiel.copy(s.position).setY(s.position.y + 1.3); else p.blickZiel = null; this.kippen(p, p.rotation.y, p.position, dt); p.aktualisieren(dt); } return;
    }
    p.visible = true; p.blickZiel = null; p.grast = s.tempo < .1; p.tempo = s.tempo; p.ferne(0); p.leib.position.z = 0; this.kippen(p, s.rotation.y, s.position, dt); p.aktualisieren(dt);
    // Der Sitz folgt dem Rücken, so federt die Figur im Takt des Galopps mit.
    s.updateMatrixWorld(true); const b = p.knochen.Torso2, t = Math.min(1, this.auf += dt * 2.6); b.getWorldPosition(v1); s.worldToLocal(v1); v2.set(0, v1.y + (this.form.sitz - this.form.knochen) * p.mass - s.huefte, v1.z - .02 - (this.form.zurueck ?? 0) * p.mass); const e = t * t * (3 - 2 * t); this.sitz.position.lerpVectors(this.von, v2, e); this.sitz.position.y += Math.sin(e * Math.PI) * .45; this.sitz.rotation.x = (this.kippt * .6 + Math.min(.2, s.tempo * .026)) * e;
  }
  private drehen(o: THREE.Object3D, ziel: number, k: number) { const d = ziel - o.rotation.y; o.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, k); }
  /** Vorder- und Hinterhufe stehen am Hang verschieden hoch: Der Körper kippt mit. */
  private kippen(p: Tier, r: number, o: THREE.Vector3, dt: number) {
    const f = this.w.gegend.physik, x = Math.sin(r), z = Math.cos(r), m = p.mass, RUECK = this.form.rueck, vorn = this.form.vorn * m + RUECK, hint = this.form.hint * m + RUECK, a = f.bodenUnter(o.x + x * vorn, o.y + 1.2, o.z + z * vorn, 3) ?? o.y, b = f.bodenUnter(o.x + x * hint, o.y + 1.2, o.z + z * hint, 3) ?? o.y; const n = THREE.MathUtils.clamp(-Math.atan2(a - b, vorn - hint), -.6, .6); this.kippt += (n - this.kippt) * Math.min(1, dt * 9);
    p.leib.rotation.x = this.kippt; const mitte = (a + b) / 2 - o.y, zm = (vorn + hint) / 2; p.leib.position.set(0, mitte + Math.sin(this.kippt) * (zm - RUECK) + (this.sitzt ? this.flug : 0), RUECK); p.children[0].position.z = RUECK;
  }
}
const achseY = new THREE.Vector3(0, 1, 0);
