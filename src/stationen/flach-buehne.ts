// Bühne für die gemalte 2D-Karte. Passt für jede Station, ganz ohne eigenen Code.
import { warte, type Punkt } from '../ui/ui';
import type { SortBuehne } from '../ui/sortieren';
import type { Flach } from '../welt/flach';
import type { Buehne } from './station';
export class FlachBuehne implements Buehne {
  constructor(private f: Flach, private id: string) {} private p = (x: number, y: number): Punkt => () => ({ x: x * innerWidth, y: y * innerHeight });
  async ansicht(_a: string, panel: boolean) { this.f.eng(panel); } ende() { this.f.eng(false); } kugeln() {} heben() {} async befreit() {} zurueck() {}
  kugelWo(i: number) { const r = i < 3 ? 0 : i < 7 ? 1 : 2, k = r === 0 ? i - 1 : i - (r === 1 ? 3 : 7) - 1.5; return this.p(.265 + k * .125, .4 + r * .16); }
  versteckWo(i: number) { return this.p(.13 + (i % 3) * .15, .26 + Math.floor(i / 3) * .2); }
  torWo(i: number) { return this.p(.28, .26 + i * .2); }
  sort: SortBuehne = { punkt: n => n === 'kugel' ? this.p(.26, .32) : this.p(n === 'vokal' ? .14 : .39, .68), erscheinen() {}, werfen: async () => {}, schuetteln() {} };
  async verwandeln() { this.f.retten(this.id); await warte(2.5); } nachher() { this.f.retten(this.id); } redet() {}
}
