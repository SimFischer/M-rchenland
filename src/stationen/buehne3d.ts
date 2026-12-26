// Gemeinsames Handwerkszeug für 3D-Bühnen: Figuren stellen, gehen lassen, Rufe zeigen, Farbinseln.
import * as THREE from 'three';
import { istFertig } from '../kern/spielstand';
import { schild, weg, type Punkt } from '../ui/ui';
import type { Figur } from '../welt/figuren';
import type { Gegend } from '../welt/gegend';
import { u } from '../welt/material';
import { Tier } from '../welt/tiere';
import type { Welt } from '../welt/welt';

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export class Buehne3D {
  protected nr = 0; protected bild = ''; private rufe: HTMLElement[] = [];
  constructor(protected w: Welt, protected g: Gegend, protected id: string) {}
  protected h(x: number, z: number) { return this.g.hoehe(x, z); }
  protected punkt(f: () => THREE.Vector3): Punkt { return () => this.w.bildschirm(f()); }
  protected hin(f: Figur, x: number, z: number, blick = 0, y = this.h(x, z)) { f.visible = true; f.tempo = 0; f.position.set(x, y, z); f.rotation.set(0, blick, 0); if (f instanceof Tier) { f.haltung = ''; f.grast = false; } }
  /** Bewegung für eine gewisse Zeit. Hört auf, sobald eine andere Szene beginnt. */
  protected zeit(d: number, f: (t: number) => void) { const n = this.nr; return this.w.verlauf(d, t => { if (n === this.nr) f(t); }); }
  protected async geh(f: Figur, x: number, z: number, v = 2) { const a = f.position.clone(), l = Math.hypot(x - a.x, z - a.z), b = Math.atan2(x - a.x, z - a.z), n = this.nr; if (l < .05) return; const r0 = f.rotation.y, dr = Math.atan2(Math.sin(b - r0), Math.cos(b - r0)); await this.zeit(l / v, t => { f.tempo = t < 1 ? v : 0; f.position.set(a.x + (x - a.x) * t, 0, a.z + (z - a.z) * t); f.position.y = this.h(f.position.x, f.position.z); f.rotation.y = r0 + dr * Math.min(1, t * l / v * 4); }); if (n === this.nr) f.tempo = 0; }
  protected drehe(f: Figur, blick: number, d = .3) { const a = f.rotation.y, b = Math.atan2(Math.sin(blick - a), Math.cos(blick - a)); return this.zeit(d, t => { f.rotation.y = a + b * t; }); }
  protected ruf(t: string, wo: () => THREE.Vector3, d = 2.4) { const s = schild(t, 'ruf', this.punkt(wo)); this.rufe.push(s); setTimeout(() => weg(s), d * 1000); }
  protected rufeWeg() { this.rufe.splice(0).forEach(r => weg(r)); }
  /** Farbinsel: Wo die Kinder etwas gelöst haben, kommt die Farbe schon zurück. */
  protected insel(nr: number, x: number, z: number, r: number) { if (istFertig(this.id)) return; const v = u.uWellen.value[nr], a = v.x === x && v.y === z ? Math.max(0, v.z) : 0; v.x = x; v.y = z; if (!a) v.z = 0; void this.w.verlauf(1.6, t => { if (v.x === x && v.y === z) v.z = Math.max(v.z, a + (r - a) * t); }); }
}
