// Spielfigur aussuchen, Geschenke bekommen und anziehen. Texte: inhalte/geschenke.yaml
import * as THREE from 'three';
import d from '../inhalte/geschenke.yaml';
import { gerettet, merken, spiel, type Aussehen } from '../kern/spielstand';
import { el, knopf, waehlen } from '../ui/ui';
import { figurenLaden } from '../welt/modellfigur';
import { spielfigur } from '../welt/spielfigur';
import { reittier, REITTIER, Tier } from '../welt/tiere';
import type { Welt } from '../welt/welt';

interface Stueck { id: string; art: 'hut' | 'kleid' | 'licht' | 'seite' | 'pferd' | 'sattel' | 'zaum'; name: string; zeichen: string; braucht: string; wie?: string }
const stuecke: Stueck[] = d.stuecke;
/** Vorschau für Lehrkräfte: Mit „?pferde=alle“ in der Adresse sind alle Pferde frei. */
const allePferde = new URLSearchParams(location.search).get('pferde') === 'alle';
export const hatStueck = (s: Stueck) => (allePferde && ['pferd', 'sattel', 'zaum'].includes(s.art)) || s.braucht.split('+').every(b => b === 'start' || (b.startsWith('gesehen:') ? spiel.stand.gesehen.includes(b.slice(8)) : b.startsWith('seite:') ? spiel.stand.seiten.includes(Number(b.slice(6))) : gerettet(b)));

const gewaehlt = (art: 'pferd' | 'sattel' | 'zaum') => { const l = stuecke.filter(s => s.art === art && hatStueck(s)); return l.find(s => s.id === spiel.stand.figur[art]) ?? l[0]; };
/** Sättel und Zaumzeug passen auf jedes Tier. Solange es noch keine gibt, trägt ein Pferd das Übliche und ein anderes Tier sein Kissen. */
const ausruestung = (fell: string, sattel = gewaehlt('sattel')?.id, zaum = gewaehlt('zaum')?.id) => { const tier = REITTIER[fell]; return `${fell}+${sattel ?? (tier ? '' : 'rot')}+${zaum ?? (tier ? '' : 'leder')}`; };
/** Was die Figur trägt. Stücke, die es nicht mehr gibt, zählen als abgelegt. */
const getragen = (art: 'hut' | 'kleid' | 'licht' | 'seite') => { const id = spiel.stand.figur[art]; return id && stuecke.some(s => s.art === art && s.id === id) ? id : { hut: 'ohne', kleid: 'bauer', licht: 'keine', seite: 'nichts' }[art]; };
/** So dreht sich die Figur im Bild, damit man das Stück gut sieht. */ const DREHUNG: Record<string, number> = { schwert: -1.05, holzschwert: -2.1, ritterschild: -2.6, mehlsack: -.95, spitzhacke: -.95, schluessel: -.95 };
/** Das gewählte Reittier samt Ausrüstung oder null, solange keines freigeschaltet ist. */
export function meinPferd() { const s = gewaehlt('pferd'); return s ? ausruestung(s.id) : null; }
export const pferdZeichen = () => { const z = gewaehlt('pferd')?.zeichen; return !z || z === '🐎' ? '🐴' : z; };

let r: THREE.WebGLRenderer | null = null, welt: () => Welt | null = () => null, buehne: { s: THREE.Scene; k: THREE.PerspectiveCamera } | null = null;
export function truheVerbinden(renderer: THREE.WebGLRenderer | null, w: () => Welt | null) { r = renderer; welt = w; }
/** Zeichnet die Figur einmal und liefert ein kleines Bild. Ohne 3D ein Bildzeichen. */
function portraet(a: Aussehen, drehung = .35): HTMLElement {
  const e = el('div', 'portraet'); if (!r) { e.textContent = a.wer === 'junge' ? '👦' : '👧'; return e; }
  if (!buehne) { const s = new THREE.Scene(); s.background = new THREE.Color('#f3e3bb'); s.add(new THREE.HemisphereLight('#ffffff', '#c4a66c', 2.4)); const l = new THREE.DirectionalLight('#ffe2b0', 2.4); l.position.set(-2, 3, 4); s.add(l); buehne = { s, k: new THREE.PerspectiveCamera(26, 1, .1, 20) }; }
  const f = spielfigur(a), { s, k } = buehne, q = r.domElement, schatten = r.shadowMap.autoUpdate; f.zeit = 1; f.rotation.y = drehung; f.aktualisieren(.01); s.add(f); k.aspect = q.width / q.height; k.position.set(0, 1.2, 4.95); k.lookAt(0, .99, 0); k.updateProjectionMatrix(); r.shadowMap.autoUpdate = false; r.render(s, k); r.shadowMap.autoUpdate = schatten;
  const c = el('canvas', '', '', e), h = q.height, b = h * .78; c.width = 312; c.height = 400; c.getContext('2d')!.drawImage(q, (q.width - b) / 2, 0, b, h, 0, 0, 312, 400); s.remove(f); f.aufraeumen(); return e;
}
const pferdBilder = new Map<string, HTMLCanvasElement>();
function pferdBild(fell: string): HTMLElement {
  const e = el('div', 'pferdbild'); let c = pferdBilder.get(fell); if (!c) { portraet(spiel.stand.figur); const { s } = buehne!, q = r!.domElement, k = new THREE.PerspectiveCamera(24, q.width / q.height, .1, 30), m = reittier(fell), p = new Tier(m.art, true, fell, m.mass), schatten = r!.shadowMap.autoUpdate; p.grast = false; p.rotation.y = 1.05; p.aktualisieren(.01); s.add(p); const weit = Math.max(1, m.mass / .6); k.position.set(0, 1.5 * weit, 7.2 * weit); k.lookAt(m.art === 'baer' ? .28 : .1, 1.08 * weit, 0); r!.shadowMap.autoUpdate = false; r!.render(s, k); r!.shadowMap.autoUpdate = schatten; const h = q.height * .92, b = h * 1.2; c = el('canvas'); c.width = 288; c.height = 240; c.getContext('2d')!.drawImage(q, (q.width - b) / 2, q.height * .04, b, h, 0, 0, 288, 240); p.aufraeumen(); pferdBilder.set(fell, c); }
  const k = el('canvas', '', '', e); k.width = c.width; k.height = c.height; k.getContext('2d')!.drawImage(c, 0, 0); return e; // Dasselbe Bild kann mehrmals auf der Seite stehen.
}
export function anziehen() { const w = welt(); if (!w) return; const alt = w.spieler; w.spielerTauschen(spielfigur(spiel.stand.figur)); alt.aufraeumen(); }
export async function figurFragen() {
  if (r) await figurenLaden(import.meta.env.BASE_URL); if (spiel.stand.figur.wer) return; const p = waehlen(d.frage, `<div class="figurwahl"></div><small>${d.hinweis}</small>`, [['maedchen', d.maedchen], ['junge', d.junge]], 'gleichwertig'); const ks = [...document.querySelectorAll<HTMLElement>('.gleichwertig [data-wahl]')];
  for (const b of ks) b.prepend(portraet({ wer: b.dataset.wahl as 'junge', hut: 'ohne', kleid: 'bauer' })); merken.figur({ wer: await p as 'junge' });
}
export async function schenken(was: string) {
  const g = d.schenken[was]; if (!g || (g.nur3D && !welt())) return; const l = g.wahl.map((id: string) => stuecke.find(s => s.id === id)!) as Stueck[]; const p = waehlen(`🎁 ${g.titel}`, g.text, [...l.map(s => [s.id, s.name] as [string, string]), ['spaeter', d.schenken.spaeter]], 'gleichwertig');
  for (const s of l) document.querySelector(`.gleichwertig [data-wahl=${s.id}]`)!.prepend(s.art === 'pferd' ? pferdBild(ausruestung(s.id)) : portraet({ ...spiel.stand.figur, [s.art]: s.id }, DREHUNG[s.id] ?? .35));
  const wahl = await p, s = l.find(x => x.id === wahl); if (s) { merken.figur({ [s.art]: s.id }); if (s.art !== 'pferd') anziehen(); const x = welt(); if (x) { if (s.art === 'pferd') x.reiten.bringen(meinPferd()!, true); x.spieler.jubel = 2; x.funkeln(x.spieler.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 50, 2.5); } }
}
export function truheZeigen(l: HTMLElement, rechts: HTMLElement) {
  let blick = .35;
  const neu = () => { l.innerHTML = '<h2>Deine Figur</h2>'; l.append(portraet(spiel.stand.figur, blick)); const z = el('div', 'werwahl', '', l); for (const w of ['maedchen', 'junge'] as const) { const b = knopf(d[w], spiel.stand.figur.wer === w ? 'an' : '', () => { merken.figur({ wer: w }); fertig(); }, z); b.setAttribute('aria-pressed', String(spiel.stand.figur.wer === w)); b.dataset.wer = w; }
    if (r) knopf(d.umdrehen, '', () => { blick -= Math.PI / 2; neu(); welt()?.auffrischen(); l.querySelector<HTMLElement>('[data-drehen]')?.focus(); }, el('div', 'werwahl', '', l)).dataset.drehen = '';
    rechts.innerHTML = `<h2>Kleidertruhe</h2><p>${d.truhe}</p>`; for (const [art, titel] of [['hut', 'Hüte'], ['kleid', 'Kleider'], ['licht', 'In der Hand'], ['seite', 'Am Gürtel und auf dem Rücken'], ['pferd', 'Reittiere'], ['sattel', 'Sättel'], ['zaum', 'Zaumzeug']] as const) { const reit = art === 'pferd' || art === 'sattel' || art === 'zaum'; if (reit && !welt()) continue; el('h3', '', titel, rechts); const g = el('div', 'stuecke', '', rechts); for (const s of stuecke.filter(s => s.art === art)) { const da = hatStueck(s), an = reit ? gewaehlt(art)?.id === s.id : getragen(art) === s.id, b = knopf(`<b>${da ? s.zeichen : '🔒'}</b>${s.name}${da ? (an ? `<small>✓ ${art === 'pferd' ? 'dein Reittier' : reit ? 'angelegt' : art === 'licht' || art === 'seite' ? 'dabei' : 'angezogen'}</small>` : '') : `<small>${s.wie}</small>`}`, an ? 'an' : '', () => { merken.figur({ [art]: s.id }); fertig(); }, g); if (reit && da) { const p = gewaehlt('pferd')?.id ?? 'braun'; b.querySelector('b')!.replaceWith(pferdBild(art === 'pferd' ? ausruestung(s.id) : art === 'sattel' ? ausruestung(p, s.id) : ausruestung(p, undefined, s.id))); } b.disabled = !da; b.dataset.stueck = s.id; } } };
  const fertig = () => { anziehen(); const p = meinPferd(); if (p) welt()?.reiten.bringen(p, true); neu(); welt()?.auffrischen(); }; neu(); welt()?.auffrischen(); // Das Vorschaubild entsteht auf derselben Leinwand wie die Welt.
}
