// Die Buchseite „Mein Schreibplan“: Bausteine, Satzanfänge und Erinnerungen. Sie bleibt beim Schreiben sichtbar.
import inhalt from '../inhalte/station8-schloss.yaml';
import { spiel } from '../kern/spielstand';
import { el, fett, knopf, offen, wurzel } from '../ui/ui';
import { KAMMERN, nurImHeft, teppichMalen, type Feld } from './wandteppich';

const P = inhalt.plan;
/** Eigene Texte der Kinder gehören nie ungeprüft ins HTML. */
export const sicher = (t: string) => t.replace(/[&<>"]/g, z => `&#${z.charCodeAt(0)};`);
export const wert = (f: Feld): string => { const l = spiel.stand.plan.faeden[f.id] ?? []; return l.map((x, i) => (f.nummern && l.length > 1 ? `${i + 1}. ` : '') + sicher(x.t)).join(f.nummern ? '<br>' : ', '); };
/** Alle Bausteine einer Kammer als Liste. n zählt ab 1. */
export const bausteine = (n: number) => nurImHeft(n) ? `<p class="fehlt">📓 ${P.heft}</p>` : `<ul>${KAMMERN[n - 1].felder.map(f => { const w = wert(f); return `<li><b>${f.name}:</b> ${w ? (f.nummern ? '<br>' : '') + w : `<i class="fehlt">… ${P.fehlt}</i>`}</li>`; }).join('')}</ul>`;
const titel = () => spiel.stand.plan.titel ? `„${sicher(spiel.stand.plan.titel)}“` : P.ohneTitel;
const FRAGEN: any[] = [...inhalt.fragen1.fragen, ...inhalt.fragen2.fragen, ...inhalt.fragen3.fragen];
const notizen = () => { const a = spiel.stand.plan.antworten, offene = FRAGEN.filter(q => a[q.id] === '?'), da = FRAGEN.filter(q => a[q.id] && a[q.id] !== '?' && a[q.id] !== '!'); return { offene, da, a }; };

export async function planGross() {
  const o = el('div', 'overlay aufg planseite', '', wurzel), b = el('div', 'planblatt', '', o), { offene, da, a } = notizen();
  b.innerHTML = `<header><span></span><div><h2>${P.titel}</h2><h3>${titel()}</h3></div></header><div class="planspalten">${KAMMERN.map((k, i) => `<section><h3>${k.titel}</h3>${bausteine(k.nr)}${da.filter(q => k.felder.some(f => f.id === q.feld)).map(q => `<p class="notiz">✏️ ${sicher(a[q.id])}</p>`).join('')}<p class="anfang"><b>${P.anfaengeTitel}</b><br>${P.kammern[i].beginne.join('<br>')}</p></section>`).join('')}</div>${offene.length ? `<p class="erinnern"><b>${P.offen}</b> ${offene.map(q => q.text).join(' ')}</p>` : ''}<div class="erinnern zwei">${P.erinnerung.map((t: string) => `<p>${fett(t)}</p>`).join('')}</div>`;
  b.querySelector('header span')!.append(teppichMalen());
  // Beim Schreiben soll der Bildschirm nicht dunkel werden. Ältere iPads kennen das nicht.
  let wach: { release(): Promise<void> } | null = null, zu = false; const halten = async () => { try { const q = await (navigator as any).wakeLock?.request('screen'); if (zu) void q?.release(); else wach = q ?? null; } catch { /* dann eben nicht */ } }; const wieder = () => { if (!document.hidden) void halten(); }; document.addEventListener('visibilitychange', wieder); void halten();
  try { await offen<void>(ok => { knopf(P.fertig, 'haupt', () => ok(), b.querySelector('header')!).dataset.planZu = ''; }); } finally { zu = true; document.removeEventListener('visibilitychange', wieder); void (wach as { release(): Promise<void> } | null)?.release(); o.remove(); }
}
/** Der Reiter im Märchenbuch */
export function planReiter(l: HTMLElement, r: HTMLElement) {
  const da = spiel.stand.kammern > 0 || Object.keys(spiel.stand.plan.faeden).length > 0; l.innerHTML = `<h2>${P.titel}</h2>`; if (!da) { l.innerHTML += `<p>${P.leer}</p>`; return; }
  l.innerHTML += `<h3>${titel()}</h3>`; const c = teppichMalen(); c.className = 'teppichbild'; l.append(c); knopf('✍️ ' + P.gross, 'haupt', () => void planGross().catch(() => {}), l).dataset.planGross = ''; r.innerHTML = KAMMERN.map(k => `<div class="planliste"><h3>${k.titel}</h3>${bausteine(k.nr)}</div>`).join('');
}
/** Das Buch blättert auf eine leere Seite. */
export async function leereSeite(text: string, weiter: string) {
  const o = el('div', 'overlay aufg', '', wurzel), b = el('div', 'buch leer', '<div class="blatt links"></div><div class="blatt rechts"><i>✒️</i></div>', o); el('p', 'leerzeile', text, b.querySelector<HTMLElement>('.links')!);
  try { await offen<void>(ok => { knopf(weiter, 'haupt', () => ok(), b.querySelector<HTMLElement>('.links')!).dataset.leerWeiter = ''; }); } finally { o.remove(); }
}
