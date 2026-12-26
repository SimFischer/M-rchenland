// Wegsuche (A*) auf einem Raster, das erst beim Suchen entsteht. Kennt mehrere Stockwerke.
import * as THREE from 'three';
import type { Physik } from './physik';

const RASTER = .5, STEIGUNG = .95;
interface Knoten { i: number; j: number; y: number; g: number; f: number; her: Knoten | null; zu: boolean }
export class Wege {
  private boden = new Map<string, number | null>(); besucht = 0;
  constructor(private p: Physik, private kosten: (x: number, y: number, z: number) => number = () => 1) {}
  leeren() { this.boden.clear(); }
  /** Bodenhöhe einer Zelle, erreichbar von Höhe y aus. null = nicht begehbar. */
  private zelle(i: number, j: number, y: number): number | null {
    const k = `${i},${j},${Math.round(y / .5)}`; let h = this.boden.get(k); if (h !== undefined) return h;
    const x = i * RASTER, z = j * RASTER; h = this.p.bodenUnter(x, y + .9, z, 2.2); if (h !== null && !this.p.frei(x, h, z)) h = null; this.boden.set(k, h); return h;
  }
  /** Kann man geradeaus von a nach b gehen? */
  private gerade(a: THREE.Vector3, b: THREE.Vector3) {
    const l = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(l / .25); let y = a.y; const k0 = this.kosten(a.x, a.y, a.z);
    for (let i = 1; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n, h = this.p.bodenUnter(x, y + .9, z, 2.2); if (h === null || Math.abs(h - y) > .25 * STEIGUNG + .08 || !this.p.frei(x, h, z) || this.kosten(x, h, z) > k0 + .5) return false; y = h; }
    return Math.abs(y - b.y) < .6;
  }
  /** Übergänge auf dem Weg von a nach b, zum Beispiel eine Brücke. Die Gegend kennt sie. */
  uebergaenge: (a: THREE.Vector3, b: THREE.Vector3) => THREE.Vector3[] = () => [];
  /** Weg von a nach b, Übergang für Übergang. */
  *suchen(a: THREE.Vector3, b: THREE.Vector3, nah = 0): Generator<void, THREE.Vector3[]> { const l = [...this.uebergaenge(a, b), b], weg: THREE.Vector3[] = []; let von = a; for (const z of l) { const teil = yield* this.strecke(von, z, z === b ? nah : 0); if (!teil.length) break; weg.push(...teil); von = teil[teil.length - 1]; } return weg; }
  /** Eine Strecke. Ist b unerreichbar, führt der Weg so nah wie möglich heran. Macht regelmäßig Halt, damit lange Suchen kein Bild aufhalten. */
  private *strecke(a: THREE.Vector3, b: THREE.Vector3, nah = 0): Generator<void, THREE.Vector3[]> {
    if (this.gerade(a, b)) return [b.clone()];
    const zi = Math.round(b.x / RASTER), zj = Math.round(b.z / RASTER), alle = new Map<string, Knoten>(), halde: Knoten[] = [];
    const h = (i: number, j: number, y: number) => { const p = Math.abs(i - zi), q = Math.abs(j - zj); return (Math.max(p, q) + .414 * Math.min(p, q)) * RASTER * 1.25 + Math.abs(y - b.y) * .8; };
    const rein = (k: Knoten) => { halde.push(k); let c = halde.length - 1; while (c) { const e = (c - 1) >> 1; if (halde[e].f <= k.f) break; halde[c] = halde[e]; c = e; } halde[c] = k; };
    const raus = () => { const o = halde[0], k = halde.pop()!; if (halde.length) { let c = 0; for (;;) { let e = 2 * c + 1; if (e >= halde.length) break; if (e + 1 < halde.length && halde[e + 1].f < halde[e].f) e++; if (halde[e].f >= k.f) break; halde[c] = halde[e]; c = e; } halde[c] = k; } return o; };
    // Start: nächste freie Zellen um die Figur
    const si = Math.round(a.x / RASTER), sj = Math.round(a.z / RASTER); for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const y = this.zelle(si + di, sj + dj, a.y); if (y === null) continue; const g = Math.hypot((si + di) * RASTER - a.x, (sj + dj) * RASTER - a.z), k: Knoten = { i: si + di, j: sj + dj, y, g, f: g + h(si + di, sj + dj, y), her: null, zu: false }; alle.set(`${k.i},${k.j},${Math.round(y / 1.5)}`, k); rein(k); }
    let best: Knoten | null = null, bw = 1e9, seit = 0; this.besucht = 0;
    while (halde.length && this.besucht < 30000) {
      const k = raus(); if (k.zu) continue; if (this.besucht % 24 === 23) yield; k.zu = true; this.besucht++; const w = Math.hypot(k.i * RASTER - b.x, k.j * RASTER - b.z) + Math.abs(k.y - b.y) * .8; if (w < bw - .01) { bw = w; best = k; seit = this.besucht; } if (w < Math.max(nah, RASTER * .75)) break;
      if (bw < 3.5 && this.besucht - seit > 500) break; // Das Ziel selbst ist besetzt (Baum, Tier, Stein): Die nächste freie Stelle daneben genügt.
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue; const i = k.i + di, j = k.j + dj, l = di && dj ? 1.414 * RASTER : RASTER, y = this.zelle(i, j, k.y); if (y === null || Math.abs(y - k.y) > l * STEIGUNG) continue;
        if (di && dj && (this.zelle(k.i + di, k.j, k.y) === null || this.zelle(k.i, k.j + dj, k.y) === null)) continue; // nicht um Ecken schneiden
        const g = k.g + (l + Math.abs(y - k.y) * .5) * this.kosten(i * RASTER, y, j * RASTER), s = `${i},${j},${Math.round(y / 1.5)}`, alt = alle.get(s); if (alt && alt.g <= g) continue; const n: Knoten = { i, j, y, g, f: g + h(i, j, y), her: k, zu: false }; if (alt) alt.zu = true; alle.set(s, n); rein(n);
      }
    }
    if (!best) return []; const roh: THREE.Vector3[] = []; for (let k: Knoten | null = best; k; k = k.her) roh.unshift(new THREE.Vector3(k.i * RASTER, k.y, k.j * RASTER)); if (bw < RASTER * 1.5 && this.gerade(roh[roh.length - 1], b)) roh.push(b.clone());
    // Glätten: so weit wie möglich geradeaus
    const weg: THREE.Vector3[] = []; let von = a, i = 0; while (i < roh.length) { let n = Math.min(roh.length - 1, i + 24); while (n > i && !this.gerade(von, roh[n])) n = n - i > 4 ? n - Math.ceil((n - i) / 4) : n - 1; weg.push(roh[n]); von = roh[n]; i = n + 1; } return weg;
  }
}
