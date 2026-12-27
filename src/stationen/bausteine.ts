// Die gemeinsamen Minispiel-Bausteine. Jeder bekommt seinen Text aus der Inhaltsdatei und seine Bilder von der Bühne.
// Alle benutzen dieselbe Pergamentfläche (Aufgabe) mit Hilfen, Rückmeldung und Pause.
import { merken, spiel } from '../kern/spielstand';
import { sortieren } from '../ui/sortieren';
import { Aufgabe, band, el, fuellen, knopf, mitWoerter, offen, schild, sprich, tippSatz, warte, weg, type Zeile } from '../ui/ui';
import { motivBild } from '../buch/buchbilder';
import type { Buehne, Schritt } from './station';

import { ordnen, satzfinden, verstecke, zuordnen } from './bausteine-ordnen';
import { absatz, steine, umstellen } from './bausteine-erzaehlen';
import { belege, detektiv } from './bausteine-belegen';
import { aufwecken, hecke } from './bausteine-sprache';
import { redezeichen } from './bausteine-reden';
import { heft, rueckfragen, ueberschrift, weben } from './bausteine-weben';
import { behauptungen, stellen, umschreiben } from './bausteine-urteilen';
export interface Kontext { id: string; b: Buehne; schritt: Schritt; gerettet: boolean }
type Baustein = (d: any, k: Kontext) => Promise<void>;
const eingesetzt = (satz: string, form: string) => mitWoerter(satz).replace('___', `<span class="eingesetzt">${form}</span>`), luecke = (satz: string) => mitWoerter(satz).replace('___', '<span class="luecke">&nbsp;?&nbsp;</span>');
const zeigAntwort = (wo: HTMLElement) => () => wo.querySelector('[data-antwort=richtig]')?.classList.add('tippHier');

/** Ein Gespräch. „werDanach“ nennt den Sprecher, wenn der Ort schon gerettet ist. */
const dialog: Baustein = async (d, { b, schritt, gerettet }) => {
  await b.ansicht(schritt.ansicht ?? 'erzaehlen', false); const l: (Zeile & { werDanach?: string })[] = Array.isArray(d) ? d : [d]; await sprich(l.map(z => ({ wer: gerettet && z.werDanach ? z.werDanach : z.wer, text: z.text })));
};
/** Ein Text zum Lesen. */
const lesen: Baustein = async (d, { b, schritt }) => {
  await b.ansicht(schritt.ansicht ?? 'erzaehlen', true); const a = new Aufgabe(d.auftrag); a.fuss.replaceChildren();
  if (d.seiten) { // ein längeres Märchen: Seite für Seite, mit Bild und zum Zurückblättern
    for (let i = 0; i < d.seiten.length;) {
      const q = d.seiten[i]; a.fuss.replaceChildren(); a.inhalt.innerHTML = ''; const bild = el('div', 'maerchenbild', '', a.inhalt); bild.append(motivBild(q.bild)); a.inhalt.insertAdjacentHTML('beforeend', q.text.map((t: string) => `<p>${mitWoerter(t)}</p>`).join('')); a.inhalt.scrollTop = 0;
      i = await offen<number>(ok => { if (i) knopf('◀ Zurück', '', () => ok(i - 1), a.fuss); el('span', 'seitenzahl', `Seite ${i + 1} von ${d.seiten.length}`, a.fuss); const v = knopf('Weiter', 'haupt', () => ok(i + 1), a.fuss); v.dataset.weiter = ''; v.focus({ preventScroll: true }); });
    }
    a.schliessen(); return;
  }
  a.inhalt.innerHTML = d.text.map((t: string) => `<p>${mitWoerter(t)}</p>`).join(''); await a.weiter(); a.schliessen();
};
/** Eine Frage mit mehreren Antworten, danach eine Merkregel. */
const auswahl: Baustein = async (d, { b, schritt }) => {
  b.paar?.(true); await b.ansicht(schritt.ansicht ?? 'erzaehlen', true); const a = new Aufgabe(d.frage); a.hilfe(d.hilfe, zeigAntwort(a.inhalt)); const w = a.auswahl(d.richtig, d.falsch, d.lob); if (d.saetze) a.inhalt.querySelector('.optionen')!.classList.add('saetze'); if (d.nachlesen) { a.inhalt.querySelector('.optionen')!.classList.add('saetze'); el('div', 'geschichte nachlesen', d.nachlesen.map((t: string) => `<p>${mitWoerter(t)}</p>`).join(''), a.inhalt); } await w; b.paar?.(false);
  if (d.regel) el('div', 'meldung hilfe', `<b>Merke dir:</b> ${mitWoerter(d.regel)}`, a.inhalt).style.marginTop = '14px'; await a.weiter(); a.schliessen();
};
/** Dinge aussuchen und Lücken füllen. Jeder gelöste Satz ergänzt den geretteten Text. Schwierige kommen noch einmal. */
const luecken: Baustein = async (d, { id, b, schritt }) => {
  const V: any[] = d.verben, merk = (i: number) => `${id}:${V[i].verb}`, fertig = () => V.map((_, i) => i).filter(i => spiel.stand.gesehen.includes(merk(i)));
  await b.ansicht(schritt.ansicht ?? 'kugeln', true); b.kugeln!(V.length, fertig()); const nochmal: number[] = [];
  const a = new Aufgabe(d.auftrag), satzfeld = el('div', 'geschichte', '', a.inhalt), platz = el('div', '', '', a.inhalt), g = el('div', 'geschichte', '', a.inhalt);
  const text = (jetzt = -1, satz = '') => { satzfeld.innerHTML = satz ? `<p class="jetzt">${satz}</p>` : ''; const da = fertig(); g.innerHTML = V.map((v, i) => i !== jetzt && da.includes(i) ? `<p class="alt">${eingesetzt(v.satz, v.richtig)}</p>` : '').join('') || (satz ? '' : `<p>${d.leer}</p>`); a.inhalt.scrollTop = 0; };
  const runde = async (i: number, zweit: boolean) => {
    const v = V[i], q = zweit ? v.nochmal : v; b.heben!(i); platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(zweit ? d.wiederholung : fuellen(d.auftragSatz, { verb: v.verb }));
    if (zweit) { satzfeld.innerHTML = `<p class="jetzt">${luecke(q.satz)}</p>`; g.innerHTML = ''; } else text(i, luecke(q.satz)); a.hilfe(d.hilfe.map((h: string) => fuellen(h, { richtig: q.richtig, warum: v.warum })), zeigAntwort(platz));
    const { fehler } = await a.auswahl(q.richtig, q.falsch, v.warum, platz); if (zweit) satzfeld.innerHTML = `<p class="jetzt">${eingesetzt(q.satz, q.richtig)}</p>`; else { merken.gesehen(merk(i)); if (fehler) { nochmal.push(i); merken.schwierig(v.verb); } text(i, eingesetzt(q.satz, q.richtig)); b.farbe?.(3 + fertig().length * .45); }
    await a.szene(() => b.befreit!(i), eingesetzt(q.satz, q.richtig)); await a.weiter(); platz.innerHTML = '';
  };
  while (fertig().length < V.length) {
    text(); a.auftrag(d.auftrag); a.hilfe(d.aussuchen.hilfe); const da = fertig(), uebrig = V.map((_, i) => i).filter(i => !da.includes(i));
    const i = await offen<number>(ok => { for (const i of uebrig) schild(V[i].verb, 'kugelschild', b.kugelWo!(i), () => ok(i)).dataset.kugel = V[i].verb; }).finally(() => document.querySelectorAll<HTMLElement>('.kugelschild').forEach(x => weg(x)));
    await runde(i, false);
  }
  for (const i of nochmal) { b.zurueck!(i); await runde(i, true); }
  platz.innerHTML = ''; a.seite(); text(); a.auftrag(d.nachlesen.auftrag); g.scrollIntoView(); a.hilfe(d.nachlesen.hilfe); await a.weiter(); a.schliessen();
};
/** In zwei Gefäße sortieren. */
const sortierung: Baustein = async (d, { b, schritt }) => { await b.ansicht(schritt.ansicht ?? 'sortieren', true); const a = await sortieren(d, b.sort!, d.hinweis); await a.weiter(); a.schliessen(); };
/** In jedem Satz das richtige Wort antippen. */
const tippen: Baustein = async (d, { b, schritt }) => {
  await b.ansicht(schritt.ansicht ?? 'falle', true); const a = new Aufgabe(d.auftrag);
  for (const s of d.saetze) {
    a.inhalt.innerHTML = ''; a.melden('', 'gut'); let fertig = false; await offen<void>(ok => { const p = tippSatz(s.text, a.inhalt, (w, k) => { if (fertig) return; if (w === s.richtig) { fertig = true; k.classList.add('richtig'); a.melden(fuellen(d.lob, { wort: w }), 'gut'); ok(); } else { k.classList.add('falsch'); a.melden(fuellen(s.erzaehlt?.includes(w) ? d.falschErzaehlt : d.falschAnderes, { wort: w }), 'hm'); } }); a.hilfe(d.hilfe.map((h: string) => fuellen(h, { richtig: s.richtig })), () => p.querySelector(`[data-wortlaut="${s.richtig}"]`)?.classList.add('tippHier')); }); if (d.sprecher) b.redet(d.sprecher); await a.weiter();
  }
  a.inhalt.innerHTML = `<div class="meldung hilfe"><b>Merke dir:</b> ${mitWoerter(d.regel)}</div>`; a.auftrag(d.geschafft); await a.weiter(); a.schliessen();
};
/** Das Verb im Satz finden und dann umformen. Die Bühne spielt den Satz nach. */
const umformen: Baustein = async (d, { b }) => {
  const a = new Aufgabe(d.auftragFinden), platz = el('div', '', '', a.inhalt), g = el('div', 'geschichte', '', a.inhalt), fertig: string[] = [];
  for (let i = 0; i < d.saetze.length; i++) {
    const s = d.saetze[i], h = d.hilfe.map((x: string) => fuellen(x, { verb: s.verb, richtig: s.richtig, warum: s.warum })); g.innerHTML = fertig.map(t => `<p class="alt">${t}</p>`).join(''); platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(d.auftragFinden); await b.geschichte?.(i, false); let zu = false;
    await offen<void>(ok => { const p = tippSatz(s.text, platz, (w, k) => { if (zu) return; if (w === s.verb) { zu = true; k.classList.add('richtig'); ok(); } else { k.classList.add('falsch'); a.melden(w === s.bleibt ? s.bleibtGrund : fuellen(d.falschesWort, { wort: w }), 'hm'); } }); a.hilfe(h, () => p.querySelector(`[data-wortlaut="${s.verb}"]`)?.classList.add('tippHier')); });
    a.melden('', 'gut'); a.auftrag(d.auftragForm); a.hilfe(h, zeigAntwort(platz)); await a.auswahl(s.richtig, s.falsch, s.warum, platz); const neu = s.text.replace(s.verb, `<span class="eingesetzt">${s.richtig}</span>`); fertig.push(neu); platz.querySelector('.tippsatz')!.innerHTML = neu; await a.szene(() => b.geschichte?.(i, true), neu); await a.weiter();
  }
  a.seite(); g.innerHTML = fertig.map(t => `<p>${t}</p>`).join(''); platz.innerHTML = ''; a.auftrag(d.nachlesen.auftrag); a.hilfe(d.nachlesen.hilfe); await a.weiter(); a.schliessen(); b.geschichteEnde?.();
};
/** Fehler in einem Text finden und verbessern. */
const fehlertext: Baustein = async (z, { b, schritt }) => {
  await b.ansicht(schritt.ansicht ?? 'erzaehlen', true); const a = new Aufgabe(z.auftrag), platz = el('div', '', '', a.inhalt), rest = new Set<string>(z.fehler.map((f: any) => f.wort)), dran: { f: any; k: HTMLButtonElement }[] = []; let melde: () => void = () => {}, beschaeftigt = false;
  tippSatz(z.text, el('div', '', '', a.inhalt), (w, k) => { if (beschaeftigt) return; if (rest.has(w)) { beschaeftigt = true; rest.delete(w); dran.push({ f: z.fehler.find((f: any) => f.wort === w), k }); melde(); } else if (!k.classList.contains('richtig')) a.melden(fuellen(z.falschesWort, { wort: w }), 'hm'); });
  for (let n = 0; n < z.fehler.length; n++) { a.hilfe(z.hilfe); if (!dran.length) await offen<void>(ok => { melde = ok; }); const { f, k } = dran.shift()!; a.melden('', 'gut'); k.classList.add('tippHier'); platz.innerHTML = `<p><b>${f.wort}</b> ist falsch. Wie heißt es richtig?</p>`; a.inhalt.scrollTop = 0; a.hilfe(z.hilfeForm.map((h: string) => fuellen(h, { wort: f.wort, richtig: f.richtig })), zeigAntwort(platz)); await a.auswahl(f.richtig, f.falsch, `Richtig: ${f.richtig}.`, platz); k.textContent = f.richtig; k.classList.remove('tippHier'); k.classList.add('richtig'); await warte(.5); platz.innerHTML = ''; beschaeftigt = false; }
  await a.weiter(z.knopf ?? 'Weiter'); a.schliessen();
};
/** Diese Aufgaben lösen Szenen aus. Kann die Bühne die Szene zeigen, liegt die Aufgabe als Bauchbinde unten. */
const SZENEN: Record<string, keyof Buehne> = { luecken: 'befreit', sortieren: 'sort', umformen: 'geschichte', zuordnen: 'durchTor', ordnen: 'szene', behauptungen: 'entlarvt', steine: 'stein', umstellen: 'szene', redezeichen: 'turm', belege: 'stufe', aufwecken: 'stufe', hecke: 'ersetzt', weben: 'faden' };
const ZUM_PRUEFEN = /[?&]band/.test(location.search);
const mitBand = (l: Record<string, Baustein>) => Object.fromEntries(Object.entries(l).map(([art, f]): [string, Baustein] => [art, async (d, k) => { band.an = art in SZENEN && (ZUM_PRUEFEN || !k.b.flach && !!k.b[SZENEN[art]]); try { await f(d, k); } finally { band.an = false; } }]));
export const BAUSTEINE: Record<string, Baustein> = mitBand({ dialog, lesen, auswahl, luecken, sortieren: sortierung, tippen, umformen, fehlertext, zuordnen, verstecke, ordnen, satzfinden, behauptungen, stellen, umschreiben, steine, umstellen, absatz, redezeichen, belege, detektiv, hecke, aufwecken, weben, rueckfragen, heft, ueberschrift });
