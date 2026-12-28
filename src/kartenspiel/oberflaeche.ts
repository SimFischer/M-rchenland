// Gemeinsame Bausteine der Oberfläche: flache Karten, Steckbriefe, Dialoge und Fragen.
import { einstellungen } from '../kern/spielstand';
import { el, knopf } from '../ui/ui';
import { K, MERKMALE, SELTEN, type Frage, type Merkmal, type Stufe } from './karten';
import { darin, nochNeu, sichern, stand } from './sammlung';
import { TON, type Tisch } from './tisch';
import { BUCHART, buchZeichen, MERKMALZEICHEN, STUFENZEICHEN, Z } from './zeichen';

/** Alles, was die Seiten miteinander teilen. los() in spiel.ts füllt es. */
export const spiel = {} as { tisch: Tisch; ebene: HTMLElement; bilder: Record<string, HTMLCanvasElement>; gross: Record<string, HTMLCanvasElement> };
/** Die Seiten des Spiels rufen einander über diese Wege auf. */
export const wege = {} as { start: () => void; sammlung: () => void; buecher: () => void };
export const warte = (s: number) => new Promise<void>(ok => setTimeout(ok, (einstellungen.ruhig ? .5 : 1) * s * 1000));
const kopie = (q: HTMLCanvasElement) => { const c = el('canvas'); c.width = q.width; c.height = q.height; c.getContext('2d')!.drawImage(q, 0, 0); c.setAttribute('aria-hidden', 'true'); return c; };
export const bild = (id: string) => kopie(spiel.bilder[id]), ganzeFigur = (id: string) => kopie(spiel.gross[id]);
export const merkmalText = (l: Merkmal[], lang = false) => l.map(m => `<span class="mm" title="${MERKMALE[m].name}">${MERKMALZEICHEN[m]}${lang ? MERKMALE[m].name : ''}</span>`).join('');
export const stufenText = (s: Stufe, text = SELTEN[s].name) => `<span class="stz" style="--ton:${TON[s][0]}">${STUFENZEICHEN[s]}${text}</span>`;
/** Beim Nachzählen: 0 für einen selbst, 1 für zwei. */ export const zahlwort = (n: number) => ['keine', 'eine', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn'][n] ?? String(n);

export function karte(id: string, o: { kraft?: number; merkmale?: boolean; tun?: () => void; klasse?: string } = {}) {
  const k = K[id], b = el(o.tun ? 'button' : 'div', `karte-klein ${k.stufe} ${o.klasse ?? ''}`) as HTMLElement; b.append(bild(id)); b.insertAdjacentHTML('beforeend', `<b class="kraft">${o.kraft ?? k.kraft}</b>${o.merkmale ? `<i class="mleiste">${merkmalText(k.merkmale)}</i>` : ''}<span class="kname">${k.name}</span>${stand.gold.includes(id) ? '<em class="glanz"></em>' : ''}`);
  b.style.setProperty('--ton', TON[k.stufe][0]); b.setAttribute('aria-label', `${k.name}, Kraft ${k.kraft}, ${SELTEN[k.stufe].name}. ${k.regel}`); b.dataset.karte = id; if (o.tun) { (b as HTMLButtonElement).type = 'button'; b.addEventListener('click', o.tun); } return b;
}
export const steckbrief = (id: string, merkmale = true) => { const k = K[id]; return `<h3>${k.name}</h3><p class="stufe">${stufenText(k.stufe)} · Kraft ${k.kraft}</p><p class="kregel">${k.regel}</p>${merkmale ? `<p class="mzeile">${merkmalText(k.merkmale, true)}</p>` : ''}`; };
export function kasten(klasse = '') { const o = el('div', 'overlay', '', spiel.ebene), k = el('div', 'kasten papier ' + klasse, '', o); k.setAttribute('role', 'dialog'); return { k, zu: () => o.remove() }; }
/** „Der verkleidete Wolf“ wird nach „gegen“ zu „den verkleideten Wolf“. */
export const wen = (n: string) => n.replace(/^Der (\S+)e /, 'den $1en ').replace(/^Die /, 'die ').replace(/^Das /, 'das ');
export const leeren = () => { spiel.ebene.replaceChildren(); spiel.tisch.beiBild = () => {}; };
/** Aussehen eines Wunderbuchs nach seiner Stufe: Leder, Silber, Violett, Gold. */
export const buchart = (buch: number) => buch === 0 ? 0 : darin(buch).length - 1;
/** Was steckt in dem Buch, das man hier gewinnt? */
export const buchInhalt = (buch: number) => { const n = nochNeu(buch); return `<div class="buchinhalt">${buchZeichen(buchart(buch))}<div><b>${BUCHART[buchart(buch)].name}</b><span class="stufen">${darin(buch).map(s => stufenText(s)).join('')}</span><small>${n ? `Hier ${n === 1 ? 'ist noch eine neue Karte' : `sind noch ${n} neue Karten`} zu finden.` : 'Alle Karten von hier hast du schon. Jetzt werden sie golden.'}</small></div></div>`; };

/** Eine Frage mit einer Antwort. Danach steht immer da, warum. */
export function fragen(titel: string, text: string, antworten: [string, string][], pruefen: (a: string) => { ok: boolean; grund: string }, gewinn: string, trost = ''): Promise<boolean> {
  return new Promise(ok => {
    const { k, zu } = kasten('frage'); k.innerHTML = `<h2>${titel}</h2><p class="fragetext">${text}</p>`; const o = el('div', 'optionen', '', k), m = el('div', 'meldeplatz', '', k); m.setAttribute('aria-live', 'polite');
    for (const [a, zeigt] of antworten) { const b = knopf(zeigt, 'zeichen', () => { const e = pruefen(a); o.querySelectorAll('button').forEach(x => { x.disabled = true; if (pruefen(x.dataset.antwort!).ok) x.classList.add('richtig'); }); if (!e.ok) b.classList.add('falsch'); el('p', 'meldung ' + (e.ok ? 'gut' : 'hm'), `<b>${e.ok ? 'Richtig! ' + gewinn : 'Leider nicht.'}</b> ${e.grund}${e.ok ? '' : trost}`, m); const w = knopf('Weiter', 'haupt', () => { zu(); ok(e.ok); }, el('div', 'knoepfe', '', k)); w.dataset.weiter = ''; w.focus({ preventScroll: true }); w.scrollIntoView({ block: 'nearest' }); }, o); b.dataset.antwort = a; }
  });
}
/** Wählt eine Frage. Was schon einmal falsch war, kommt eher wieder. */
export function aussuchen(l: Frage[], gestellt: Set<string>): Frage {
  if (l.every(f => gestellt.has(f.frage))) l.forEach(f => gestellt.delete(f.frage)); const frei = l.filter(f => !gestellt.has(f.frage)), schwer = frei.filter(f => stand.schwer[f.frage]), t = schwer.length && Math.random() < .6 ? schwer : frei, f = t[Math.floor(Math.random() * t.length)]; gestellt.add(f.frage); return f;
}
export async function wissensfrage(titel: string, f: Frage, gewinn: string, trost = '') {
  const l: [string, string][] = [f.richtig, ...f.falsch.map(x => x.form)].map(x => [x, x]); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  const gut = await fragen(titel, f.frage, l, a => a === f.richtig ? { ok: true, grund: f.lob } : { ok: false, grund: f.falsch.find(x => x.form === a)!.grund }, gewinn, trost); if (gut) delete stand.schwer[f.frage]; else stand.schwer[f.frage] = (stand.schwer[f.frage] ?? 0) + 1; sichern(); return gut;
}
export { Z };
