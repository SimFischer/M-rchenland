import './stil.css';
import './zierde.css';
import './gross.css';
import { bandFarbe, ZEICHEN } from './zeichen';
import woerter from '../inhalte/worterklaerungen.yaml';

export class Abbruch extends Error { constructor() { super('abgebrochen'); } }
export type Punkt = () => { x: number; y: number; vorn?: boolean } | null;
export const wurzel = document.getElementById('ui')!;
export function el<K extends keyof HTMLElementTagNameMap>(n: K, klasse = '', html = '', eltern?: HTMLElement): HTMLElementTagNameMap[K] { const e = document.createElement(n); if (klasse) e.className = klasse; if (html) e.innerHTML = html; eltern?.append(e); return e; }
export function knopf(text: string, klasse: string, tun: () => void, eltern?: HTMLElement) { const b = el('button', klasse, text, eltern); b.type = 'button'; b.addEventListener('click', () => tun()); return b; }
export const mischen = <T>(l: T[]) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const warte = (s: number) => offen<void>(ok => { setTimeout(ok, s * 1000); });
export const fuellen = (t: string, w: Record<string, string>) => t.replace(/\{(\w+)\}/g, (_, k) => w[k] ?? '');
export const fett = (t: string) => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

// Alle wartenden Aufgaben lassen sich gemeinsam abbrechen (Knopf „Pause“).
const abbrecher = new Set<() => void>();
// Bleibt gesetzt, bis der Ablauf wirklich zu Ende ist. So wirkt die Pause auch mitten in einer Animation.
let abgebrochen = false; export const neuerAblauf = () => { abgebrochen = false; };
export function offen<T>(f: (ok: (v: T) => void) => void): Promise<T> { if (abgebrochen) return Promise.reject(new Abbruch()); return new Promise((ok, nein) => { const a = () => { abbrecher.delete(a); nein(new Abbruch()); }; abbrecher.add(a); f(v => { abbrecher.delete(a); ok(v); }); }); }
export function allesAbbrechen() { abgebrochen = true; for (const a of [...abbrecher]) a(); aufraeumen(); }

const muster = new RegExp(`(^|[^\\p{L}])(${Object.keys(woerter).join('|')})(?![\\p{L}])`, 'gu');
export const mitWoerter = (t: string) => fett(t).replace(muster, (_, v, w) => `${v}<button type="button" class="wort" data-wort="${w}">${w}</button>`);
document.addEventListener('click', e => { document.querySelector('.erklaerung')?.remove(); const w = (e.target as HTMLElement).closest<HTMLElement>('.wort')?.dataset.wort; if (!w) return; const k = el('div', 'erklaerung papier', `<b>${w}</b><br>${woerter[w]}`, wurzel); k.setAttribute('role', 'status'); setTimeout(() => k.remove(), 8000); });

// Schilder hängen an Punkten der 3D-Welt
const schilder = new Map<HTMLElement, Punkt>();
export function schild(text: string, klasse: string, wo: Punkt, tun?: () => void) { const b = tun ? knopf(text, 'schild ' + klasse, tun, wurzel) : el('div', 'schild ' + klasse, text, wurzel); schilder.set(b, wo); schilderSetzen(); return b; }
export function weg(...l: (HTMLElement | null | undefined)[]) { for (const b of l) if (b) { schilder.delete(b); b.remove(); } }
export function schilderSetzen() { const unten = bandHoehe(), rechts = unten ? innerWidth : document.querySelector('.aufgabe')?.getBoundingClientRect().left ?? innerWidth, tief = innerHeight - Math.max(0, unten); for (const [b, wo] of schilder) { const p = wo(); b.style.visibility = p && p.vorn !== false ? '' : 'hidden'; if (p) { const h = b.offsetWidth / 2 + 4; b.style.transform = `translate(-50%,-50%) translate(${Math.min(rechts - h - (rechts < innerWidth ? 18 : 4), Math.max(h, p.x)).toFixed(1)}px,${Math.min(tief - 30, Math.max(30, p.y)).toFixed(1)}px)`; } } }
export function aufraeumen() { document.querySelectorAll<HTMLElement>('.aufgabe,.blase,.overlay.aufg').forEach(e => e.remove()); document.querySelectorAll<HTMLElement>('.schild').forEach(e => weg(e)); }

export interface Zeile { wer: string; text: string }
export let beimSprechen: (wer: string) => void = () => {}; export const setzeBeimSprechen = (f: typeof beimSprechen) => { beimSprechen = f; };
export async function sprich(l: Zeile[] | Zeile, letzter = 'Weiter') {
  const z = Array.isArray(l) ? l : [l];
  for (let i = 0; i < z.length; i++) {
    const b = el('div', 'blase papier' + (i ? ' offen' : ''), `<div class="name ${bandFarbe(z[i].wer)}">${z[i].wer}</div><p>${mitWoerter(z[i].text)}</p>`, wurzel); b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', z[i].wer); const f = el('div', 'fuss', '', b);
    beimSprechen(z[i].wer);
    try { await offen<void>(ok => { const w = knopf(i === z.length - 1 ? letzter : 'Weiter', 'haupt', () => ok(), f); w.dataset.weiter = ''; w.focus({ preventScroll: true }); }); } finally { b.remove(); }
  }
}
export async function waehlen(titel: string, text: string, knoepfe: [string, string][], klasse = ''): Promise<string> {
  const o = el('div', 'overlay aufg', '', wurzel), k = el('div', 'kasten papier ' + klasse, `${titel ? `<h2>${titel}</h2>` : ''}<div>${mitWoerter(text)}</div>`, o), f = el('div', 'knoepfe', '', k);
  try { return await offen<string>(ok => { knoepfe.forEach(([id, t], i) => { const b = knopf(t, i === 0 ? 'haupt' : '', () => ok(id), f); b.dataset.wahl = id; }); }); } finally { o.remove(); }
}

/** Läuft gerade eine Aufgabe, die eine Märchenszene auslöst? Dann liegt sie als Bauchbinde unten, und das Bild bleibt frei. */
export const band = { an: false };
/** Wie viel vom Bild unten verdeckt ist. -1: Die Bauchbinde kommt gleich. 0: keine Bauchbinde. */
export const bandHoehe = () => { const e = document.querySelector<HTMLElement>('.aufgabe'); return e ? e.classList.contains('band') ? e.getBoundingClientRect().height + 18 : 0 : band.an ? -1 : 0; };

/** Die Pergamentfläche rechts oder unten, mit Auftrag, Inhalt, Rückmeldung und drei Hilfestufen. */
export class Aufgabe {
  e: HTMLElement; inhalt: HTMLElement; fuss: HTMLElement; private kopf: HTMLElement; private meldeplatz: HTMLElement; private stufe = 0; private hilfen: string[] = []; private zeigen: () => void = () => {}; private stufen = ['Denkanstoß', 'Regel', 'Lösung']; private hk: HTMLButtonElement; hilfeBenutzt = 0;
  constructor(auftrag: string) {
    document.querySelectorAll('.aufgabe').forEach(x => x.remove()); this.e = el('section', 'aufgabe papier', '', wurzel); const k = el('div', 'kopf', '', this.e); this.kopf = el('p', 'auftrag', '', k);
    this.inhalt = el('div', 'inhalt', '', this.e); this.meldeplatz = el('div', 'meldeplatz', '', this.e); this.meldeplatz.setAttribute('aria-live', 'polite'); this.fuss = el('div', 'fuss', '', this.e);
    this.hk = knopf(ZEICHEN.igel + 'Hilfe', '', () => this.hilfeZeigen(), this.fuss); this.hk.dataset.hilfe = ''; this.auftrag(auftrag); if (band.an) this.e.classList.add('band');
  }
  auftrag(t: string) { this.voll(); this.kopf.innerHTML = mitWoerter(t); }
  /** Die Bauchbinde macht Platz: Nur eine schmale Zeile bleibt, solange die Szene spielt. Ohne Bauchbinde läuft die Szene einfach ab. */
  async szene(f: () => Promise<void> | void, text = '') { if (this.e.classList.contains('band')) { this.voll(); this.e.classList.add('schmal'); if (text) this.kopf.parentElement!.insertAdjacentElement('beforebegin', el('p', 'bildtext', text)); } await f(); }
  /** Die Bauchbinde zeigt wieder Frage und Antworten. */
  voll() { this.e.classList.remove('schmal'); this.e.querySelector('.bildtext')?.remove(); }
  /** Zum Nachlesen längerer Texte rückt die Fläche an die Seite. */
  seite() { this.voll(); this.e.classList.remove('band'); }
  /** letzte: Name der dritten Stufe. Wo es keine Lösung gibt, heißt sie „Beispiel“. */
  hilfe(h: string[], zeigen: () => void = () => {}, letzte = 'Lösung') { this.stufen[2] = letzte; this.hilfen = h; this.zeigen = zeigen; this.stufe = 0; this.hilfeBenutzt = 0; this.hk.disabled = false; this.hk.innerHTML = ZEICHEN.igel + 'Hilfe'; }
  private hilfeZeigen() { const i = Math.min(this.stufe, 2); this.melden(this.hilfen[i], 'hilfe', this.stufen[i]); this.stufe = Math.min(3, i + 1); this.hilfeBenutzt = Math.max(this.hilfeBenutzt, i + 1); if (i === 2) this.zeigen(); this.hk.innerHTML = ZEICHEN.igel + (i < 2 ? 'Noch mehr Hilfe' : `${this.stufen[2]} zeigen`); }
  melden(t: string, art: 'gut' | 'hm' | 'hilfe', titel = '') { this.meldeplatz.innerHTML = ''; if (!t) return; el('p', 'meldung ' + art, `${titel || (art === 'gut' ? '✓' : art === 'hm' ? '✗' : '') ? `<b>${titel ? titel + ':' : art === 'gut' ? '✓' : '✗'}</b> ` : ''}${mitWoerter(t)}`, this.meldeplatz); }
  weiter(t = 'Weiter') { return offen<void>(ok => { const b = knopf(t, 'haupt', () => { b.remove(); this.melden('', 'gut'); ok(); }, this.fuss); b.style.marginLeft = 'auto'; b.dataset.weiter = ''; b.focus({ preventScroll: true }); }); }
  /** Auswahl mit Begründung. Liefert, ob es Fehler gab. */
  auswahl(richtig: string, falsch: { form: string; grund: string }[], lob: string, platz = this.inhalt): Promise<{ fehler: number }> {
    const o = el('div', 'optionen', '', platz); let fehler = 0;
    return offen(ok => { for (const t of mischen([richtig, ...falsch.map(f => f.form)])) { const b = knopf(t, 'zeichen', () => { if (t === richtig) { b.classList.add('richtig'); b.classList.remove('tippHier'); o.querySelectorAll('button').forEach(x => (x.disabled = true)); this.melden(lob, 'gut'); ok({ fehler: fehler + (this.hilfeBenutzt === 3 ? 1 : 0) }); } else { fehler++; b.classList.add('falsch'); b.disabled = true; this.melden(falsch.find(f => f.form === t)!.grund, 'hm'); } }, o); b.dataset.antwort = t === richtig ? 'richtig' : 'falsch'; } });
  }
  schliessen() { this.e.remove(); }
}
/** Ein Satz, in dem jedes Wort antippbar ist. */
export function tippSatz(text: string, platz: HTMLElement, tun: (wort: string, b: HTMLButtonElement) => void) { const p = el('p', 'tippsatz', '', platz); for (const t of text.match(/[\p{L}]+|[^\p{L}]+/gu) ?? []) { if (/\p{L}/u.test(t)) { const b = knopf(t, '', () => tun(t, b), p); b.dataset.wortlaut = t; } else p.append(t); } return p; }
