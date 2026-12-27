// Wörtliche Rede: Zeichen aus dem Vorrat nehmen und an die richtige Stelle im Satz setzen. Jede falsche Stelle bekommt eine passende Begründung.
import { merken, spiel } from '../kern/spielstand';
import { Aufgabe, el, fuellen, knopf, mitWoerter, offen } from '../ui/ui';
import type { Kontext } from './bausteine';

const ZEICHEN: [string, string][] = [['„', 'Anführungszeichen unten'], ['“', 'Anführungszeichen oben'], [':', 'Doppelpunkt'], [',', 'Komma'], ['.', 'Punkt'], ['!', 'Ausrufezeichen'], ['?', 'Fragezeichen']];
const SCHLUSS = '.!?';
interface Wort { wort: string; vor: string; nach: string; da: number; offen: boolean }
/** Zerlegt den fertigen Satz in Wörter und die Zeichen davor und dahinter. */
export const zerlegen = (t: string): Wort[] => t.split(' ').map(x => { const m = /^(„?)([\p{L}]+)([“:,.!?]*)$/u.exec(x)!; return { wort: m[2], vor: m[1], nach: m[3], da: 0, offen: false }; });
/** Wo steht der Begleitsatz? */
export const satzform = (t: string) => !t.startsWith('„') ? 'vorn' : (t.match(/„/g)?.length ?? 0) > 1 ? 'mitte' : 'hinten';

export async function redezeichen(d: any, { id, b, schritt }: Kontext) {
  await b.ansicht(schritt.ansicht ?? 'erzaehlen', true); const S: any[] = d.saetze, G = d.gruende, stern = schritt.inhalt === 'zusatz', marke = (i: number) => `${id}:rede${i}`; let start = 0; if (!stern) while (start < S.length && spiel.stand.gesehen.includes(marke(start))) start++; if (start >= S.length) start = 0; b.turm?.(start, true);
  const a = new Aufgabe(d.auftrag), stand = el('p', 'stand', '', a.inhalt), davor = el('p', 'davor', '', a.inhalt), platz = el('div', '', '', a.inhalt), rueck = el('div', 'geschichte', '', a.inhalt), fertig = S.slice(0, start).map(s => s.text as string);
  const runde = async (s: any, titel: string) => {
    let fehler = 0; stand.innerHTML = `<b>${titel}</b>`; davor.innerHTML = s.davor ? mitWoerter(s.davor) : ''; platz.innerHTML = ''; rueck.innerHTML = ''; a.melden('', 'gut'); a.inhalt.scrollTop = 0;
    if (s.begleit) { const q = s.begleit; a.auftrag(q.frage); el('div', 'geschichte', `<p class="jetzt">${q.rede}</p>`, platz); a.hilfe(q.hilfe, () => platz.querySelector('[data-antwort=richtig]')?.classList.add('tippHier')); fehler += (await a.auswahl(q.richtig, q.falsch, q.lob, platz)).fehler; await a.weiter(); platz.innerHTML = ''; }
    a.auftrag(d.auftrag); const W = zerlegen(s.text), form = satzform(s.text), einsetzen = (t: string) => fuellen(fuellen(t, { sprecher: s.sprecher, begleitsatz: s.begleitsatz, klingt: s.klingt }), {}), erstesEnde = W.findIndex(w => w.nach.includes('“')), rest = () => W.reduce((n, w) => n + (w.vor && !w.offen ? 1 : 0) + w.nach.length - w.da, 0);
    const satz = el('p', 'tippsatz rede', '', platz), vorrat = el('div', 'vorrat', '', platz), hinweis = el('p', 'hinweis', d.hinweis, platz); let hand = '';
    const naechstes = (): [string, number] => { for (const [i, w] of W.entries()) { if (w.vor && !w.offen) return ['„', i]; if (w.da < w.nach.length) return [w.nach[w.da], i]; } return ['', -1]; };
    /** Mehrere Zeichen dürfen zugleich passen, denn das Kind entscheidet, wo es anfängt. */
    const passt = (z: string, i: number) => { const w = W[i]; return z === '„' ? !!w.vor && !w.offen : w.nach[w.da] === z || z === '“' && !!s.frei && w.nach[w.da] === '!'; };
    const grund = (z: string, i: number) => {
      const w = W[i], dran = w.nach[w.da], spaeter = w.nach.slice(w.da).includes(z), redeEnde = w.nach.includes('“') || (form === 'mitte' && i === erstesEnde);
      if (z === '„') return w.offen ? G.da : form === 'mitte' ? G.aufMitte : G.auf;
      if (z === ':') return w.nach.slice(0, w.da).includes(':') ? G.da : form === 'vorn' ? G.doppelpunktOrt : G.doppelpunktNie;
      if (z === '“') return spaeter && SCHLUSS.includes(dran) ? G.erstSchluss : w.nach.slice(0, w.da).includes(z) ? G.da : G.zu;
      if (z === ',') return spaeter ? (dran === '“' ? G.erstZu : G.erstSchluss) : w.nach.slice(0, w.da).includes(z) ? G.da : form === 'vorn' ? G.kommaNie : G.kommaOrt;
      if (w.nach.slice(0, w.da).includes(z)) return G.da;
      if (z === '.') return redeEnde && /[!?]/.test(w.nach) && w.da === 0 ? G.punktArt : redeEnde && i < W.length - 1 ? G.punktRede : i === W.length - 1 ? G.art : G.punktOrt;
      return redeEnde && [...w.nach].some(x => SCHLUSS.includes(x)) && w.da === 0 ? G.art : redeEnde || i === W.length - 1 ? G.keins : G.ort;
    };
    await offen<void>(ok => {
      const zeichnen = () => {
        satz.innerHTML = vorrat.innerHTML = '';
        W.forEach((w, i) => { const k = knopf(`${w.offen ? '<i>„</i>' : ''}${w.wort}${w.da ? `<i>${w.nach.slice(0, w.da)}</i>` : ''}`, '', () => setzen(i), satz); k.dataset.stelle = String(i); if (hand) k.dataset.antwort = passt(hand, i) ? 'richtig' : 'falsch'; });
        for (const [z, name] of ZEICHEN) { const k = knopf(z, z === hand ? 'gewaehlt' : '', () => { hand = z === hand ? '' : z; a.melden('', 'gut'); zeichnen(); }, vorrat); k.setAttribute('aria-label', name); k.setAttribute('aria-pressed', String(z === hand)); k.dataset.zeichen = z; if (!hand) k.dataset.antwort = W.some((_, i) => passt(z, i)) ? 'richtig' : 'falsch'; }
        satz.classList.toggle('bereit', !!hand); const n = rest(); hinweis.textContent = hand ? d.gewaehlt : n === 1 ? d.letztes : `${fuellen(d.rest, { n: String(n) })} ${n > 2 ? d.hinweis : ''}`;
      };
      const setzen = (i: number) => {
        if (!hand) return a.melden(d.auftrag, 'hilfe', 'Zuerst'); const w = W[i], z = hand; let nebenbei = ''; if (z === '“' && s.frei && w.nach[w.da] === '!') { w.nach = w.nach.replace('!', ''); nebenbei = d.auchOhne; }
        if (z === '„' && w.vor && !w.offen) w.offen = true; else if (z !== '„' && w.nach[w.da] === z) w.da++; else { fehler++; a.melden(einsetzen(grund(z, i)), 'hm'); hand = ''; zeichnen(); satz.children[i].classList.add('daneben'); return; }
        hand = ''; a.melden(nebenbei, 'gut'); zeichnen(); satz.children[i].classList.add('sitzt'); if (!rest()) ok();
      };
      a.hilfe([s.tipp, d.regeln[form], fuellen(d.hilfe[2], { richtig: s.text })], () => { hand = ''; zeichnen(); const [z, i] = naechstes(); vorrat.querySelector(`[data-zeichen="${z}"]`)?.classList.add('tippHier'); satz.children[i]?.classList.add('tippHier'); }); zeichnen();
    });
    satz.querySelectorAll('button').forEach(k => { k.disabled = true; k.classList.remove('sitzt'); }); satz.classList.remove('bereit'); satz.classList.add('fertig'); vorrat.remove(); hinweis.remove(); a.melden(s.lob, 'gut'); b.redet(s.sprecher); return fehler + (a.hilfeBenutzt === 3 ? 1 : 0);
  };
  const schwer: any[] = []; for (let i = start; i < S.length; i++) { if (await runde(S[i], fuellen(d.stand, { n: String(i + 1), alle: String(S.length) })) && S[i].nochmal) schwer.push(S[i].nochmal); if (!stern) merken.gesehen(marke(i)); fertig.push(S[i].text); await a.szene(() => b.turm?.(i + 1, false), S[i].text); await a.weiter(); }
  for (const s of schwer.slice(0, 3)) { await runde(s, d.standNochmal); await a.weiter(); }
  a.seite(); stand.innerHTML = davor.innerHTML = platz.innerHTML = ''; a.melden('', 'gut'); a.auftrag(d.fertig); a.fuss.querySelector('[data-hilfe]')?.remove(); rueck.innerHTML = fertig.map(t => `<p>${t.replace(/[„“:,.!?]+/g, '<b class="eingesetzt">$&</b>')}</p>`).join(''); a.inhalt.scrollTop = 0; el('div', 'meldung hilfe', `<b>Merke dir:</b> ${mitWoerter(d.regel)}`, a.inhalt); await a.weiter(); a.schliessen();
}
