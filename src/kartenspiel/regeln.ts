// Spielregeln ohne Bild. Seite 0 = das Kind, Seite 1 = der Computer. Jede Buchseite hat je drei Plätze.
import { K, SEITEN, type Merkmal } from './karten';

export const RUNDEN = 6, PLAETZE = 3, HAND = 4, KOMBO = 3, FRAGEBONUS = 3;
export interface Gelegt { nr: number; id: string; runde: number; plus: number; doppel?: boolean }
export interface Seite { hand: { nr: number; id: string }[]; deck: { nr: number; id: string }[]; tisch: Gelegt[][]; kombo: number[]; geprueft: boolean[]; /** Welche Märchenfrage hier schon gestellt wurde: 0 keine, 1 leicht, 2 schwer. */ wissen: number[]; naechste: number }
export interface Stand { runde: number; dran: 0 | 1; s: [Seite, Seite]; ende: boolean; nr: number }
const mischen = <T>(l: T[], z: () => number) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(z() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function neu(deck0: string[], deck1: string[], z: () => number = Math.random): Stand {
  let nr = 0; const seite = (d: string[]): Seite => { const deck = mischen(d, z).map(id => ({ nr: ++nr, id })); return { hand: deck.splice(0, HAND), deck, tisch: SEITEN.map(() => []), kombo: SEITEN.map(() => 0), geprueft: SEITEN.map(() => false), wissen: SEITEN.map(() => 0), naechste: 0 }; };
  return { runde: 1, dran: 0, s: [seite(deck0), seite(deck1)], ende: false, nr: 1000 };
}
/** So viele Runden liegt die Karte schon. */
const alter = (st: Stand, g: Gelegt) => st.runde - g.runde;
/** Der Froschkönig nach zwei Runden, Dornröschen nach drei oder sobald ihr Prinz da ist. */
export const verwandelt = (st: Stand, g: Gelegt) => (g.id === 'frosch' && alter(st, g) >= 2) || (g.id === 'dornroeschen' && (alter(st, g) >= 3 || st.s.some(s => s.tisch.some(l => l.includes(g)) && s.tisch.some(l => l.some(x => x.id === 'rosenprinz')))));
/** Märchen-Bund: andere Figuren aus demselben Märchen auf derselben Seite. Gleiche Karten zählen nur einmal. */
export const bund = (g: Gelegt, l: Gelegt[]) => new Set(l.filter(x => x.id !== g.id && K[x.id].maerchen === K[g.id].maerchen).map(x => x.id)).size;

/** Kraft jeder Karte auf dem Tisch, nach ihrer Nummer. Reihenfolge: eigene Regel und Bund, Gold, Hilfe, Nachahmen, Schwächen. */
export function kraefte(st: Stand): Map<number, number> {
  const m = new Map<number, number>(), alle = [0, 1].map(w => st.s[w].tisch.flat());
  /** Kann diese Karte geschwächt werden? */
  const offen = (g: Gelegt, l: Gelegt[]) => g.id !== 'geisslein' && g.id !== 'siebengeisslein' && !l.some(x => x.id === 'jaeger' && x !== g);
  const hat = (w: number, id: string) => alle[w].some(g => g.id === id);
  for (const w of [0, 1]) for (let i = 0; i < SEITEN.length; i++) {
    const ich = st.s[w].tisch[i], du = st.s[1 - w].tisch[i];
    for (const g of ich) {
      const k = K[g.id], andere = ich.filter(x => x !== g); let v = k.kraft;
      if (g.id === 'esel' && ich.indexOf(g) < ich.length - 1) v += 2;
      else if (g.id === 'hund') v += du.length;
      else if (g.id === 'katze' && i === 1) v += 2;
      else if (g.id === 'haensel' && andere.some(x => x.id === 'gretel')) v += 2;
      else if (g.id === 'gretel' && du.some(x => K[x.id].merkmale.includes('boese') && x.id !== 'du')) v += 2;
      else if (g.id === 'zwerg') v += alle[w].filter(x => x !== g && K[x.id].merkmale.includes('zahl')).length;
      else if (g.id === 'rotkaeppchen') v += (i === 0 ? 2 : 0) + (hat(w, 'grossmutter') ? 3 : 0);
      else if (g.id === 'heinrich' && i === 2) v += 2;
      else if (g.id === 'hase' && i === 2) v = 2;
      else if (g.id === 'raeuber' && du.some(x => K[x.id].merkmale.includes('tier') && x.id !== 'du')) v -= 2;
      else if (g.id === 'schneiderlein') v += du.length * 2;
      else if (g.id === 'frosch' && verwandelt(st, g)) v = 7;
      else if (g.id === 'dornroeschen' && verwandelt(st, g)) v = 9;
      else if (g.id === 'aschenputtel' && hat(w, 'taube')) v += 3;
      else if (g.id === 'kater' && ich.length < du.length) v += 3;
      else if (g.id === 'prinzessin' && hat(w, 'frosch')) v += 2;
      else if (g.id === 'koch' && ich.length === PLAETZE) v += 2;
      else if (g.id === 'koenigssohn' && hat(w, 'rapunzel')) v += 2;
      else if (g.id === 'koenig') v -= andere.filter(x => K[x.id].maerchen !== k.maerchen).length;
      else if (g.id === 'geissenmutter') v += alle[w].filter(x => x !== g && K[x.id].maerchen === k.maerchen).length * 2;
      else if (g.id === 'muellerstochter') v += Math.min(3, alter(st, g)) * 2;
      else if (g.id === 'siebengeisslein' && hat(w, 'geissenmutter')) v += 2;
      else if (g.id === 'du') v += new Set(andere.map(x => K[x.id].maerchen)).size;
      v += bund(g, ich);
      if (g.id !== 'rumpelstilzchen' && andere.some(x => x.id === 'rumpelstilzchen')) v += k.kraft;
      for (const x of andere) v += x.id === 'taube' ? 1 : x.id === 'holle' ? 2 : x.id === 'hahn' && k.merkmale.includes('tier') ? 1 : x.id === 'riese' && offen(g, ich) ? -1 : 0;
      m.set(g.nr, Math.max(0, v + g.plus));
    }
    if (ich.some(g => g.id === 'weisefrau')) { const l = ich.filter(g => g.id !== 'weisefrau'), z = l.reduce<Gelegt | null>((b, g) => (!b || m.get(g.nr)! < m.get(b.nr)! ? g : b), null); if (z) m.set(z.nr, m.get(z.nr)! + 4); }
  }
  const staerkste = (l: Gelegt[]) => l.reduce<Gelegt | null>((b, g) => (!b || m.get(g.nr)! > m.get(b.nr)! ? g : b), null);
  // Wolf und Königin ahmen nach. Sie richten sich nie nacheinander, sonst gäbe es kein Ende.
  const vorher = new Map(m), hoch = (l: Gelegt[]) => Math.max(0, ...l.filter(g => g.id !== 'wolf' && g.id !== 'koenigin').map(g => vorher.get(g.nr)!));
  for (const w of [0, 1]) for (let i = 0; i < SEITEN.length; i++) for (const g of st.s[w].tisch[i]) {
    if (g.id === 'wolf') m.set(g.nr, Math.max(m.get(g.nr)!, hoch(st.s[w].tisch[i]) + bund(g, st.s[w].tisch[i]) + g.plus));
    if (g.id === 'koenigin') m.set(g.nr, Math.max(m.get(g.nr)!, hoch(st.s[1 - w].tisch[i]) + 1 + bund(g, st.s[w].tisch[i]) + g.plus));
  }
  for (const w of [0, 1]) for (let i = 0; i < SEITEN.length; i++) {
    const ich = st.s[w].tisch[i], du = st.s[1 - w].tisch[i], ziele = du.filter(g => offen(g, du)), weniger = (g: Gelegt | null, n: number) => { if (g) m.set(g.nr, Math.max(0, m.get(g.nr)! - n)); };
    if (ich.some(g => g.id === 'pyramide')) for (const g of ziele) weniger(g, 1);
    if (ich.some(g => g.id === 'hexe')) weniger(staerkste(ziele), 3);
    if (ich.some(g => g.id === 'kreidewolf')) weniger(ziele.reduce<Gelegt | null>((b, g) => (!b || m.get(g.nr)! < m.get(b.nr)! ? g : b), null), 2);
  }
  return m;
}
/** Märchenkraft je Buchseite: [Kind, Computer]. */
export function summen(st: Stand, m = kraefte(st)): [number, number][] {
  return SEITEN.map((_, i) => [0, 1].map(w => { const s = st.s[w]; return s.tisch[i].reduce((n, g) => n + m.get(g.nr)!, 0) + s.kombo[i] + s.tisch.reduce((n, l, j) => n + (j !== i ? l.filter(g => g.id === 'sterntaler').length * 2 : 0), 0); }) as [number, number]);
}
/** Gewonnene Seiten. Gleichstand gehört dem Kind. */
export const gewonnen = (st: Stand) => summen(st).filter(([a, b]) => a >= b).length;
export const platzFrei = (st: Stand, w: number, seite: number) => st.s[w].tisch[seite].length < PLAETZE;
export const ziehen = (s: Seite, n: number) => { const l = s.deck.splice(0, n); s.hand.push(...l); return l.length; };

/** Legt eine Karte. Liefert, was außer der Karte selbst noch erscheint. */
export function legen(st: Stand, nr: number, seite: number): { gelegt: Gelegt; zweite?: { g: Gelegt; seite: number }; gezogen: number } | null {
  const s = st.s[st.dran], i = s.hand.findIndex(h => h.nr === nr); if (st.ende || i < 0 || !platzFrei(st, st.dran, seite)) return null;
  const [h] = s.hand.splice(i, 1), g: Gelegt = { ...h, runde: st.runde, plus: s.naechste }; s.naechste = 0; s.tisch[seite].push(g); let zweite, gezogen = 0;
  if (g.id === 'igel') { const n = [1, 2].map(x => (seite + x) % 3).find(x => platzFrei(st, st.dran, x)); if (n !== undefined) { const z = { nr: ++st.nr, id: 'igel', runde: st.runde, plus: 0, doppel: true }; s.tisch[n].push(z); zweite = { g: z, seite: n }; } }
  if (g.id === 'hans') gezogen = ziehen(s, 1); if (g.id === 'rapunzel') gezogen = ziehen(s, 2); if (g.id === 'ente') s.naechste += 2;
  return { gelegt: g, zweite, gezogen };
}
/** Merkmale, die alle drei Karten einer vollen Buchseite teilen. Leer, wenn es keine Kombo gibt oder sie schon geprüft ist. */
export function komboMerkmale(st: Stand, w: number, seite: number): Merkmal[] { const l = st.s[w].tisch[seite]; if (l.length < PLAETZE || st.s[w].geprueft[seite]) return []; return K[l[0].id].merkmale.filter(x => l.every(g => K[g.id].merkmale.includes(x))); }
/** Wo wartet noch eine Märchenfrage? Bei zwei Figuren aus demselben Märchen auf einer Seite eine leichte, bei dreien eine schwere. */
export function bundFrage(st: Stand, w: number): { seite: number; maerchen: string; stufe: 1 | 2 } | null {
  for (const [seite, l] of st.s[w].tisch.entries()) for (const m of new Set(l.map(g => K[g.id].maerchen))) { const n = new Set(l.filter(g => K[g.id].maerchen === m).map(g => g.id)).size, stufe = n - 1; if (stufe > st.s[w].wissen[seite]) return { seite, maerchen: m, stufe: stufe as 1 | 2 }; } return null;
}
/** Richtig beantwortet: Jede Karte aus diesem Märchen auf der Seite wird um 1 stärker. */
export function bundLohn(st: Stand, w: number, f: { seite: number; maerchen: string; stufe: number }, gut: boolean) { st.s[w].wissen[f.seite] = f.stufe; if (gut) for (const g of st.s[w].tisch[f.seite]) if (K[g.id].maerchen === f.maerchen) g.plus++; }
/** So gut kennt der Computer sein Märchen: Lehrling, Geselle, Meister. */ export const WISSEN = [0, .5, .8]; /** So gut legt er seine Karten, je Gegner und Schwierigkeit. */ export const KOENNEN = [[.3, .6, .85], [.45, .75, .95], [.6, .9, 1]];
/** Nächster Zug. Nach dem Computer beginnt eine neue Runde. */
export function weiter(st: Stand) {
  if (st.dran === 0) { st.dran = 1; return; }
  st.dran = 0; st.runde++; if (st.runde > RUNDEN) { st.ende = true; return; } for (const s of st.s) ziehen(s, 1);
}
export const kannLegen = (st: Stand) => { const s = st.s[st.dran]; return s.hand.length > 0 && s.tisch.some(l => l.length < PLAETZE); };

const kopie = (st: Stand): Stand => ({ ...st, s: st.s.map(s => ({ ...s, hand: [...s.hand], deck: [...s.deck], tisch: s.tisch.map(l => [...l]), kombo: [...s.kombo], geprueft: [...s.geprueft], wissen: [...s.wissen] })) as [Seite, Seite] });
/** Der Computer (oder ein Probespieler) sucht einen Zug. koennen 0 bis 1: Je kleiner, desto mehr rät er. Er sieht die Hand des Kindes nicht. */
export function computerZug(st: Stand, koennen: number, z: () => number = Math.random): { nr: number; seite: number } | null {
  const w = st.dran; let beste: { nr: number; seite: number } | null = null, hoch = -1e9;
  for (const h of st.s[w].hand) for (let i = 0; i < SEITEN.length; i++) {
    if (!platzFrei(st, w, i)) continue; const t = kopie(st), e = legen(t, h.nr, i)!; if (komboMerkmale(t, w, i).length) t.s[w].kombo[i] = KOMBO; t.runde = RUNDEN + 1; // So zählt mit, was später noch erwacht.
    let v = e.gezogen * .5 + (t.s[w].naechste ? 1 : 0); const rest = RUNDEN - st.runde; for (const [a, b] of summen(t)) { const d = (w ? b - a : a - b) + (w ? -.5 : .5); v += 6 * Math.tanh(d / (3 + rest * 1.6)); }
    v += z() * (1 - koennen) * 9; if (v > hoch) { hoch = v; beste = { nr: h.nr, seite: i }; }
  }
  return beste;
}
