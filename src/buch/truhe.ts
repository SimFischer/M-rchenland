// Spielfigur aussuchen, Geschenke bekommen und anziehen. Texte: inhalte/geschenke.yaml
import * as THREE from 'three';
import d from '../inhalte/geschenke.yaml';
import { istFertig, merken, spiel, type Aussehen } from '../kern/spielstand';
import { el, knopf, waehlen } from '../ui/ui';
import { kind, type Figur } from '../welt/figuren';
import type { Welt } from '../welt/welt';

interface Stueck { id: string; art: 'hut' | 'kleid'; name: string; zeichen: string; braucht: string; wie?: string }
const stuecke: Stueck[] = d.stuecke;
export const hatStueck = (s: Stueck) => s.braucht === 'start' || (s.braucht.startsWith('seite:') ? spiel.stand.seiten.includes(Number(s.braucht.slice(6))) : istFertig(s.braucht));

let r: THREE.WebGLRenderer | null = null, welt: () => Welt | null = () => null, buehne: { s: THREE.Scene; k: THREE.PerspectiveCamera } | null = null;
export function truheVerbinden(renderer: THREE.WebGLRenderer | null, w: () => Welt | null) { r = renderer; welt = w; }
const wegwerfen = (f: Figur) => f.traverse(o => (o as THREE.Mesh).geometry?.dispose());
/** Zeichnet die Figur einmal und liefert ein kleines Bild. Ohne 3D ein Bildzeichen. */
function portraet(a: Aussehen): HTMLElement {
  const e = el('div', 'portraet'); if (!r) { e.textContent = a.wer === 'junge' ? '👦' : '👧'; return e; }
  if (!buehne) { const s = new THREE.Scene(); s.background = new THREE.Color('#f3e3bb'); s.add(new THREE.HemisphereLight('#ffffff', '#c4a66c', 2.4)); const l = new THREE.DirectionalLight('#ffe2b0', 2.4); l.position.set(-2, 3, 4); s.add(l); buehne = { s, k: new THREE.PerspectiveCamera(26, 1, .1, 20) }; }
  const f = kind(a), { s, k } = buehne, q = r.domElement, schatten = r.shadowMap.autoUpdate; f.zeit = 1; f.blinzel = 9; f.rotation.y = .35; f.aktualisieren(.01); s.add(f); k.aspect = q.width / q.height; k.position.set(0, 1.15, 4.6); k.lookAt(0, .93, 0); k.updateProjectionMatrix(); r.shadowMap.autoUpdate = false; r.render(s, k); r.shadowMap.autoUpdate = schatten;
  const c = el('canvas', '', '', e), h = q.height, b = h * .78; c.width = 312; c.height = 400; c.getContext('2d')!.drawImage(q, (q.width - b) / 2, 0, b, h, 0, 0, 312, 400); s.remove(f); wegwerfen(f); return e;
}
export function anziehen() { const w = welt(); if (!w) return; const alt = w.spieler; w.spielerTauschen(kind(spiel.stand.figur)); wegwerfen(alt); }
export async function figurFragen() {
  if (spiel.stand.figur.wer) return; const p = waehlen(d.frage, `<div class="figurwahl"></div><small>${d.hinweis}</small>`, [['maedchen', d.maedchen], ['junge', d.junge]], 'gleichwertig'); const ks = [...document.querySelectorAll<HTMLElement>('.gleichwertig [data-wahl]')];
  for (const b of ks) b.prepend(portraet({ wer: b.dataset.wahl as 'junge', hut: 'ohne', kleid: 'bauer' })); merken.figur({ wer: await p as 'junge' });
}
export async function schenken(was: string) {
  const g = d.schenken[was]; if (!g) return; const l = g.wahl.map((id: string) => stuecke.find(s => s.id === id)!) as Stueck[]; const p = waehlen(`🎁 ${g.titel}`, g.text, [...l.map(s => [s.id, s.name] as [string, string]), ['spaeter', d.schenken.spaeter]], 'gleichwertig');
  for (const s of l) document.querySelector(`.gleichwertig [data-wahl=${s.id}]`)!.prepend(portraet({ ...spiel.stand.figur, [s.art]: s.id }));
  const wahl = await p, s = l.find(x => x.id === wahl); if (s) { merken.figur({ [s.art]: s.id }); anziehen(); const x = welt(); if (x) { x.spieler.jubel = 2; x.funkeln(x.spieler.position.clone().add(new THREE.Vector3(0, 1.2, 0)), 50, 2.5); } }
}
export function truheZeigen(l: HTMLElement, rechts: HTMLElement) {
  const neu = () => { l.innerHTML = '<h2>Deine Figur</h2>'; l.append(portraet(spiel.stand.figur)); const z = el('div', 'werwahl', '', l); for (const w of ['maedchen', 'junge'] as const) { const b = knopf(d[w], spiel.stand.figur.wer === w ? 'an' : '', () => { merken.figur({ wer: w }); fertig(); }, z); b.setAttribute('aria-pressed', String(spiel.stand.figur.wer === w)); b.dataset.wer = w; }
    rechts.innerHTML = `<h2>Kleidertruhe</h2><p>${d.truhe}</p>`; for (const [art, titel] of [['hut', 'Hüte'], ['kleid', 'Kleider']] as const) { el('h3', '', titel, rechts); const g = el('div', 'stuecke', '', rechts); for (const s of stuecke.filter(s => s.art === art)) { const da = hatStueck(s), an = spiel.stand.figur[art] === s.id, b = knopf(`<b>${da ? s.zeichen : '🔒'}</b>${s.name}${da ? (an ? '<small>✓ angezogen</small>' : '') : `<small>${s.wie}</small>`}`, an ? 'an' : '', () => { merken.figur({ [art]: s.id }); fertig(); }, g); b.disabled = !da; b.dataset.stueck = s.id; } } };
  const fertig = () => { anziehen(); neu(); welt()?.auffrischen(); }; neu(); welt()?.auffrischen(); // Das Vorschaubild entsteht auf derselben Leinwand wie die Welt.
}
