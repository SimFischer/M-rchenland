// Bühne für die gemalte 2D-Karte. Passt für jede Station, ganz ohne eigenen Code.
import { warte, type Punkt } from '../ui/ui';
import type { SortBuehne } from '../ui/sortieren';
import type { Flach } from '../welt/flach';
import { teppichMalen } from '../buch/wandteppich';
import type { Buehne } from './station';
export class FlachBuehne implements Buehne {
  readonly flach = true;
  constructor(private f: Flach, private id: string) {} private p = (x: number, y: number): Punkt => () => ({ x: x * innerWidth, y: y * innerHeight });
  async ansicht(a: string, panel: boolean) { this.f.eng(panel); if (a !== 'hecke') this.weg(); if (a === 'weben') this.teppich(); } ende() { this.f.eng(false); this.weg(); }
  // Der Wandteppich der Märchenweberei
  teppich() { this.weg(); const e = this.bild = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;width:52%;height:100%;display:grid;place-items:center;pointer-events:none'; const c = teppichMalen(); c.style.cssText = 'width:88%;border-radius:6px;box-shadow:0 10px 30px #0006'; e.append(c); this.f.e.append(e); }
  // Gemalte Dornenranke hinter den Wörtern
  private bild?: HTMLElement; private weg() { this.bild?.remove(); this.bild = undefined; }
  ranke() {
    if (this.bild) return; const e = this.bild = document.createElement('div'); e.style.cssText = 'position:absolute;left:0;top:0;width:52%;height:100%;pointer-events:none';
    const linie = (y: number, h: number, f: string, b: number) => { let d = `M-20 ${y}`; for (let x = -20; x < 620; x += 80) d += `q40 ${(x / 80 | 0) % 2 ? h : -h} 80 0`; return `<path d="${d}" fill="none" stroke="${f}" stroke-width="${b}" stroke-linecap="round"/>`; };
    const dorn = (y: number) => Array.from({ length: 15 }, (_, i) => { const x = 8 + i * 42, o = i % 2 ? -1 : 1; return `<path d="M${x} ${y}l8 ${o * 26}l8 ${-o * 26}Z" fill="#6b5a35"/>`; }).join('');
    e.innerHTML = `<svg viewBox="0 0 600 820" preserveAspectRatio="none" style="width:100%;height:100%"><path d="M0 205Q75 165 150 200T300 195T450 200T600 190V590Q520 620 440 592T280 600T120 594T0 604Z" fill="#4d6b3f" opacity=".93"/>${[245, 295, 395, 440, 492, 550].map((y, i) => linie(y, 34 + i % 3 * 10, i % 2 ? '#5b4a2c' : '#38522f', 11) + dorn(y)).join('')}</svg>`; this.f.e.append(e);
  } kugeln() {} heben() {} async befreit() {} zurueck() {}
  kugelWo(i: number) { const r = i < 3 ? 0 : i < 7 ? 1 : 2, k = r === 0 ? i - 1 : i - (r === 1 ? 3 : 7) - 1.5; return this.p(.265 + k * .125, .4 + r * .16); }
  versteckWo(i: number) { return this.p(.13 + (i % 3) * .15, .26 + Math.floor(i / 3) * .2); }
  torWo(i: number) { return this.p(.28, .26 + i * .2); }
  wortWo(i: number) { return this.p(i % 2 ? .385 : .145, i < 2 ? .36 : .6); }
  sort: SortBuehne = { punkt: n => n === 'kugel' ? this.p(.26, .32) : this.p(n === 'vokal' ? .14 : .39, .68), erscheinen() {}, werfen: async () => {}, schuetteln() {} };
  async verwandeln() { this.f.retten(this.id); await warte(2.5); } nachher() { this.f.retten(this.id); } redet() {}
}
