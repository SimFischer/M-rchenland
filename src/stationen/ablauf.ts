// Spielt jede Station nach demselben Muster: Abschnitte, Verwandlung, Merkseite, Geschenk, Zauberspruch, Zusatzaufgabe.
import { codeZeigen } from '../buch/menue';
import { leereSeite, planGross } from '../buch/schreibplan';
import { schenken } from '../buch/truhe';
import { gerettet as selbst, istFertig, merken, spiel, VERTIEFUNGEN } from '../kern/spielstand';
import { setzeBeimSprechen, sprich, waehlen } from '../ui/ui';
import { BAUSTEINE } from './bausteine';
import type { Buehne, Schritt, Station } from './station';

const buehnen = new Map<string, Buehne>();
/** Meldet die Bühne einer Station an. Beim Entfernen der Gegend wieder abmelden. */
export function buehneAnmelden(id: string, b: Buehne) { buehnen.set(id, b); if (istFertig(id)) b.nachher(); return () => { if (buehnen.get(id) === b) buehnen.delete(id); }; }
export const stationEnde = (s: Station) => buehnen.get(s.id)?.ende();
const block = (s: Station, name: string) => name.split('.').reduce((o: any, n) => o[n], s.inhalt);
const schrittSpielen = (s: Station, x: Schritt, gerettet: boolean) => BAUSTEINE[x.art](block(s, x.inhalt), { id: s.id, b: buehnen.get(s.id)!, schritt: x, gerettet });

/** Alle offenen Abschnitte. Eine Pause setzt genau am letzten offenen Schritt fort. */
export async function spielen(s: Station) {
  const b = buehnen.get(s.id)!, { ablauf } = s.inhalt, gerettet = istFertig(s.id); setzeBeimSprechen(w => b.redet(w)); if (gerettet) merken.nochmal(s.id, selbst(s.id) ? 1 : 0);
  for (let t = spiel.stand.teil[s.id] ?? 0; t < ablauf.length; t++) {
    for (let i = spiel.stand.stelle[s.id] ?? 0; i < ablauf[t].length; i++) { const x = ablauf[t][i]; if (!x.vertiefung || VERTIEFUNGEN) await schrittSpielen(s, x, gerettet); merken.stelle(s.id, i + 1); }
    merken.teil(s.id, t + 1);
  }
  if (!gerettet) { await b.ansicht('erzaehlen', false); await sprich(s.inhalt.verwandeln); merken.fertig(s.id); await b.verwandeln(); await sprich(s.inhalt.nachher); } else merken.fertig(s.id);
}
export async function zusatz(s: Station, fragen = true) {
  const z = s.inhalt.zusatz; if (!z || !VERTIEFUNGEN || fragen && await waehlen('Goldene Zusatzaufgabe', z.angebot, [['ja', 'Ja, gern!'], ['nein', 'Nein, danke']]) !== 'ja') return; const b = buehnen.get(s.id)!; setzeBeimSprechen(w => b.redet(w));
  await schrittSpielen(s, { art: z.art ?? 'fehlertext', inhalt: 'zusatz', ansicht: z.ansicht }, true); merken.stern(s.id); await b.ansicht(z.lobAnsicht ?? 'erzaehlen', false); await sprich(z.lob);
}
/** Das große Finale: Alle kommen zusammen, dann bleibt eine leere Seite für das eigene Märchen. */
async function feiern(s: Station) {
  const f = s.inhalt.finale, b = buehnen.get(s.id)!; setzeBeimSprechen(w => b.redet(w)); await b.ansicht('erzaehlen', false); await sprich(f.einladung); await b.fest?.(); await sprich(f.rede); await leereSeite(f.leereSeite, f.leererKnopf); await planGross();
}
/** Der ganze Besuch: beim ersten Mal mit Belohnungen, danach mit Auswahl. */
export async function besuchen(s: Station) {
  if (istFertig(s.id)) { const w = await waehlen(s.karte.text.replace(/^\S+ /, ''), selbst(s.id) ? 'Dieser Ort ist schon gerettet. Was möchtest du tun?' : 'Dieser Ort ist schon bunt. Du musst hier nichts lösen, aber du darfst.', [...(!s.inhalt.zusatz || !VERTIEFUNGEN || spiel.stand.sterne.includes(s.id) ? [] : [['stern', '⭐ Goldene Zusatzaufgabe'] as [string, string]]), ...(s.inhalt.finale ? [['plan', '✍️ ' + s.inhalt.plan.titel], ['fest', s.inhalt.finale.auswahl]] as [string, string][] : []), ['noch', selbst(s.id) ? 'Noch einmal üben' : 'Märchen und Aufgaben ansehen'], ['nein', 'Zurück']]); if (w === 'stern') await zusatz(s); if (w === 'noch') await spielen(s); if (w === 'plan') await planGross(); if (w === 'fest') await feiern(s); return; }
  await spielen(s); const m = s.inhalt.seite; await waehlen('Eine neue Seite für dein Buch', `<h3>${m.titel}</h3><ul class="regel" style="text-align:left">${m.merkregel.map(x => `<li>${x}</li>`).join('')}</ul>`, [['ok', 'Ins Buch legen']]); await schenken(s.id); await codeZeigen(); await zusatz(s); if (s.inhalt.finale) await feiern(s);
}
