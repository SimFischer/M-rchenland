// Die Waldsuche: sieben verlorene Dinge finden und der Waldfee helfen, sie zurückzuschicken. Texte: inhalte/waldsuche.yaml
import d from '../inhalte/waldsuche.yaml';
import { istFertig, merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, fuellen, mischen, mitWoerter, sprich, waehlen } from '../ui/ui';
import type { Erzaehlort } from './tiermaerchen';

export const WALDSUCHE: any = d;
export interface Ding { id: string; name: string; zeichen: string; gegend: string; x: number; z: number; fund: string; wo: string; text: string; nochmal: string; tipp: string; richtig: string; falsch: { form: string; grund: string }[]; lob: string }
const DINGE: Ding[] = d.dinge, kennt = () => spiel.stand.seiten.includes(d.seite);
export const hatDing = (id: string) => kennt() || spiel.stand.gesehen.includes('suche:' + id);
const zahl = () => DINGE.filter(x => hatDing(x.id)).length;
/** Ein Ding aufheben. */
export async function dingFinden(x: Ding) {
  await sprich({ wer: x.name, text: x.fund }, d.einstecken); merken.gesehen('suche:' + x.id); const n = zahl(), traf = spiel.stand.gesehen.includes('waldfee');
  await sprich({ wer: 'Waldsuche', text: n === DINGE.length ? d.gefundenAlle : fuellen(d.gefunden, { n: String(n) }) + (traf ? '' : ' ' + d.gefundenErstes) });
}
/** Liefert true, wenn das Kind die goldene Seite gerade gewonnen hat. */
export async function waldfeeBesuch(o: Erzaehlort, in3D: boolean): Promise<boolean> {
  const wer = d.wer, sag = (l: string[]) => sprich(l.map(text => ({ wer, text }))), schon = kennt(), traf = spiel.stand.gesehen.includes('waldfee'); await o.sicht(false);
  if (!istFertig('waldweg')) { await sag([d.grau]); return false; }
  if (schon) { if (await waehlen('', d.nochmalFrage, [['ja', 'Ja, gern!'], ['nein', 'Nein, danke']]) !== 'ja') return false; }
  else if (!in3D) await sag(d.flach);
  else { const n = zahl(), fehlt = DINGE.find(x => !hatDing(x.id)); if (!traf) { await sag(d.gruss); merken.gesehen('waldfee'); } if (fehlt) { if (traf || n) await sag([fuellen(d.zwischenstand, { n: String(n), wo: fehlt.wo })]); return false; } await sag(d.alleDa); }
  await o.sicht(true); const a = new Aufgabe(d.auftrag), rede = el('div', 'geschichte raetsel', '', a.inhalt), platz = el('div', 'zweispaltig', '', a.inhalt), l: { x: Ding; neu: boolean }[] = mischen(DINGE.map(x => ({ x, neu: false }))); let fertig = 0;
  while (l.length) {
    const { x, neu } = l.shift()!; platz.innerHTML = ''; a.inhalt.scrollTop = 0; rede.innerHTML = `<p class="jetzt"><small>${neu ? d.standNochmal : fuellen(d.stand, { n: String(fertig + 1) })}</small> <b>${x.zeichen} ${x.name}</b><br>„${mitWoerter(neu ? x.nochmal : x.text)}“</p>`;
    a.hilfe(d.hilfe.map((h: string) => fuellen(h, { tipp: x.tipp, richtig: x.richtig, lob: x.lob })), () => platz.querySelector('[data-antwort=richtig]')?.classList.add('tippHier'));
    const { fehler } = await a.auswahl(x.richtig, x.falsch, x.lob, platz); if (!neu) fertig++; if (fehler && !neu) l.splice(Math.min(2, l.length), 0, { x, neu: true }); o.freut(); await a.weiter();
  }
  a.schliessen(); await o.sicht(false); if (schon) return false; merken.seite(d.seite); o.freut(); await sag([d.dank]); await waehlen(`✨ ${d.goldseite.titel}`, d.goldseite.text, [['ok', 'Ins Buch legen']]); return true;
}
