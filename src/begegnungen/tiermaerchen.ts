// Tiere am Wegrand erzählen ihr Märchen und stellen Fragen dazu. Texte: inhalte/tiermaerchen.yaml
import d from '../inhalte/tiermaerchen.yaml';
import { merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, fuellen, knopf, mitWoerter, offen, sprich, waehlen } from '../ui/ui';

export const TIERMAERCHEN: Record<string, any> = d.tiere;
/** Ohne goldene Seite (Bär) merkt sich nur das Gerät, dass das Märchen gelesen ist. */
export const kenntMaerchen = (id: string) => TIERMAERCHEN[id].seite ? spiel.stand.seiten.includes(TIERMAERCHEN[id].seite) : spiel.stand.gesehen.includes(id);
export interface Erzaehlort { sicht(panel: boolean): Promise<void>; freut(): void }
const absaetze = (s: string[][], roh = false) => s.map(a => `<p>${roh ? a.join(" ") : mitWoerter(a.join(" "))}</p>`).join("");
/** Das ganze Märchen, zum Beispiel für das Buch. */
export const maerchenHtml = (id: string) => TIERMAERCHEN[id].text.map((s: string[][]) => absaetze(s)).join('');

/** Liefert true, wenn das Kind die goldene Seite gerade gewonnen hat. */
export async function tierErzaehlt(id: string, o: Erzaehlort): Promise<boolean> {
  const t = TIERMAERCHEN[id], K = d.knoepfe, kennt = kenntMaerchen(id); await o.sicht(false); await sprich((kennt ? t.gruss.slice(-1) : t.gruss).map((text: string) => ({ wer: t.wer, text })));
  if (await waehlen(t.titel, kennt ? d.nochmalLesen : t.angebot, [['ja', K.ja], ['nein', K.nein]]) !== 'ja') return false;
  await o.sicht(true); const l = new Aufgabe(t.titel); l.fuss.replaceChildren();
  for (let i = 0; i < t.text.length; i++) { l.inhalt.innerHTML = absaetze(t.text[i]); l.inhalt.scrollTop = 0; el('small', 'seitenzahl', `Seite ${i + 1} von ${t.text.length}`, l.inhalt); await l.weiter(i < t.text.length - 1 ? K.blaettern : kennt ? K.fertig : K.fragen); }
  l.schliessen(); if (kennt) return false;
  const a = new Aufgabe(''), stand = el('p', 'stand', '', a.inhalt), platz = el('div', '', '', a.inhalt), nochmal: any[] = [], alle = t.fragen.length;
  knopf(K.nachlesen, '', () => { void waehlen(t.titel, absaetze(t.text.flat(), true), [['ok', K.zurueck]], 'lesetext').catch(() => {}); }, a.fuss).dataset.nachlesen = '';
  const fragen = async (f: any, titel: string) => {
    platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(f.frage); stand.innerHTML = `<b>${titel}</b>`; a.inhalt.scrollTop = 0; const zeigen = () => { const r = platz.querySelector('[data-antwort=richtig]'); r?.classList.add('tippHier'); r?.scrollIntoView({ block: 'nearest' }); }; let fehler = 0;
    if (f.belegSeite) {
      const s: string[] = t.text[f.belegSeite - 1].flat(), p = el('div', 'optionen saetze', '', platz); a.hilfe(d.hilfeBeleg.map((h: string) => fuellen(h, { richtig: s[f.richtig[0] - 1] })), zeigen);
      await offen<void>(ok => s.forEach((x, i) => { const gut = f.richtig.includes(i + 1), b = knopf(x, '', () => { if (gut) { b.classList.remove('tippHier'); b.classList.add('richtig'); p.querySelectorAll('button').forEach(q => (q.disabled = true)); a.melden(f.lob, 'gut'); ok(); } else { fehler++; b.classList.add('falsch'); b.disabled = true; a.melden(d.belegFalsch, 'hm'); } }, p); b.dataset.antwort = gut ? 'richtig' : 'falsch'; })); if (a.hilfeBenutzt === 3) fehler++;
    } else { a.hilfe(d.hilfeFrage.map((h: string) => fuellen(h, { stelle: f.stelle, richtig: f.richtig })), zeigen); fehler = (await a.auswahl(f.richtig, f.falsch, f.lob, platz)).fehler; platz.querySelector('.optionen')?.classList.add('saetze'); }
    o.freut(); if (fehler && f.nochmal) nochmal.push(f.nochmal); await a.weiter();
  };
  for (let i = 0; i < alle; i++) await fragen(t.fragen[i], fuellen(d.stand, { n: String(i + 1), alle: String(alle) }));
  while (nochmal.length) await fragen(nochmal.shift(), d.standNochmal);
  a.schliessen(); await o.sicht(false); if (t.seite) merken.seite(t.seite); else merken.gesehen(id); o.freut(); await sprich({ wer: t.wer, text: t.dank }); await waehlen(`✨ ${t.goldseite.titel}`, t.goldseite.text, [['ok', t.seite ? K.behalten : K.fertig]]); return true;
}
