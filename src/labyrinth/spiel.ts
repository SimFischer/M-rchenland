// Bonusspiel „Der große Irrgarten“: jedes Mal andere Wege und Fragen, Stoppuhr und eigene Bestzeit. Beim Lesen steht die Uhr. Texte: inhalte/labyrinth.yaml
import * as THREE from 'three';
import { fragenZiehen, irrgartenBeleben, LABYRINTH, type Lauf } from '../begegnungen/labyrinth';
import { einstellungen, platzWaehlen, spiel } from '../kern/spielstand';
import { Abbruch, allesAbbrechen, el, fuellen, knopf, mitWoerter, neuerAblauf, schilderSetzen, setzeBeimSprechen, waehlen, weg, wurzel } from '../ui/ui';
import { joystick } from '../ui/joystick';
import { ZEICHEN } from '../ui/zeichen';
import { irrgartenBauen, planen } from '../welt/irrgarten';
import { u } from '../welt/material';
import { figurenLaden } from '../welt/modellfigur';
import { physikLaden } from '../welt/physik';
import { spielfigur } from '../welt/spielfigur';
import { Welt } from '../welt/welt';

interface Groesse { id: string; name: string; gabeln: number; breit: number; hoch: number }
const T = LABYRINTH.irrgarten, GROESSEN: Groesse[] = T.groessen, adresse = new URLSearchParams(location.search), platz = Math.min(2, Math.max(0, Number(adresse.get('platz')) || 0)), FACH = `maerchen.irrgarten${platz}`;
let zeiten: Record<string, number> = {}; try { zeiten = JSON.parse(localStorage.getItem(FACH) ?? '{}') ?? {}; } catch { /* ohne Speicher */ }
/** Millisekunden als „2:07,4“. */
export const alsZeit = (ms: number) => { const z = Math.floor(ms / 100); return `${Math.floor(z / 600)}:${String(Math.floor(z / 10) % 60).padStart(2, '0')},${z % 10}`; };
const leinwand = document.getElementById('bild') as HTMLCanvasElement, laden = el('div', 'laden', 'Der Irrgarten wächst …', wurzel); el('div', 'drehen', 'Drehe dein iPad ins Querformat.<br>Dann passt der ganze Irrgarten aufs Bild.', wurzel);
let w: Welt, beschaeftigt = false, nah: HTMLElement | null = null; const leiste = el('div', 'leiste', '', wurzel), uhr = el('div', 'stoppuhr papier', '', wurzel); uhr.style.display = 'none'; uhr.setAttribute('role', 'timer');
const buch = () => { sessionStorage.setItem('maerchen.weiter', String(platz)); location.href = import.meta.env.BASE_URL; };
async function erleben(f: () => Promise<void>, danach: () => void) { if (beschaeftigt) return; beschaeftigt = true; neuerAblauf(); weg(nah); nah = null; w.knueppel.x = w.knueppel.y = w.umsehen.x = w.umsehen.y = 0; leisteBauen(); try { await f(); } catch (e) { if (!(e instanceof Abbruch)) throw e; } finally { neuerAblauf(); setzeBeimSprechen(() => {}); danach(); beschaeftigt = false; leisteBauen(); w.naechstes = null; } }
let aufhoeren: () => void = () => {};
function leisteBauen() { leiste.replaceChildren(); if (beschaeftigt) { knopf(ZEICHEN.pause, 'rund', () => allesAbbrechen(), leiste).setAttribute('aria-label', 'Weiterlaufen'); return; } const b = knopf(ZEICHEN.pause, 'rund', () => aufhoeren(), leiste); b.setAttribute('aria-label', T.aufhoeren); b.dataset.aufhoeren = ''; }
function startseite(): Promise<Groesse> {
  leiste.replaceChildren(); uhr.style.display = 'none'; return new Promise(ok => {
    const o = el('div', 'overlay irrstart', '', wurzel), k = el('div', 'kasten papier', `<h1>${T.titel}</h1><p>${mitWoerter(T.text)}</p>`, o), l = el('div', 'irrwahl', '', k);
    for (const g of GROESSEN) { const b = knopf(`<b>${g.name}</b><span>${fuellen(T.gabeln, { n: String(g.gabeln) })}</span><small>${zeiten[g.id] ? fuellen(T.bestzeit, { zeit: alsZeit(zeiten[g.id]) }) : T.ohneZeit}</small>`, '', () => { o.remove(); ok(g); }, l); b.dataset.groesse = g.id; }
    knopf(T.buch, 'klein', buch, k).dataset.zurueck = '';
  });
}
/** Ein Durchgang. Liefert, ob dieselbe Größe noch einmal gespielt wird. */
async function runde(g: Groesse): Promise<boolean> {
  const s = el('div', 'schleier', '<p class="gleich">Der Irrgarten wächst …</p>', wurzel); w.bildAn = false; await new Promise(f => setTimeout(f, 60)); const saat = Number(adresse.get('saat')) || Math.floor(Math.random() * 1e9), plan = planen(g.gabeln, g.breit, g.hoch, saat);
  await w.betreten(async () => irrgartenBauen('irrgarten', plan, saat)); for (const x of u.uWellen.value) x.z = -50; void w.farbwelle(0, 0, -8, 900, true); u.uPapier.value = 0; let ms = 0, los = false; const G = w.gegend, start = G.eingaenge.tor;
  return new Promise<boolean>(fertig => {
    const lauf: Lauf = irrgartenBeleben(G, { w, fragen: fragenZiehen(g.gabeln), geloest: 0, beschaeftigt: () => beschaeftigt, erleben, beiGabel: () => zeigen(), beiZiel: () => { void erleben(async () => { const neu = await ende(); setTimeout(() => fertig(neu)); }, () => {}); } });
    const zeigen = () => { uhr.innerHTML = `<b></b><span>🌹 ${lauf.gabel} / ${g.gabeln}</span>`; };
    // Die Uhr startet mit dem ersten Schritt und steht, solange eine Frage oder ein Fenster offen ist.
    G.proBild.push(dt => { const p = w.spieler.position; if (!los && Math.hypot(p.x - start.x, p.z - start.z) > .4) los = true; const laeuft = los && !beschaeftigt && w.steuerbar; if (laeuft) ms += dt * 1000; uhr.classList.toggle('steht', !laeuft); uhr.firstElementChild!.textContent = alsZeit(ms); });
    aufhoeren = () => { void erleben(async () => { w.steuerbar = false; w.halt(); if (await waehlen('', T.aufhoerenFrage, [['nein', T.weiterlaufen], ['ja', T.aufhoeren]]) === 'ja') setTimeout(() => { fertig(false); }); }, () => { w.steuerbar = true; }); };
    async function ende() {
      w.steuerbar = false; w.halt(); uhr.style.display = 'none'; const gold = G.gruppe.userData.gold.position as THREE.Vector3, p = w.spieler.position, a = Math.atan2(p.x - gold.x, p.z - gold.z); w.spieler.jubel = 3; for (let i = 0; i < 6; i++) setTimeout(() => w.funkeln(gold.clone().add(new THREE.Vector3(Math.sin(i * 2) * .8, .3, Math.cos(i * 2) * .8)), 40, 3), i * 260); await w.kameraFahrt(new THREE.Vector3(gold.x + Math.sin(a + .6) * 5.6, 2.9, gold.z + Math.cos(a + .6) * 5.6), new THREE.Vector3((gold.x + p.x) / 2, 1.3, (gold.z + p.z) / 2), 1.6); await new Promise(f => setTimeout(f, 900));
      const alt = zeiten[g.id], rekord = !alt || ms < alt, n = lauf.fehler.length; if (rekord) { zeiten[g.id] = Math.round(ms); try { localStorage.setItem(FACH, JSON.stringify(zeiten)); } catch { /* gilt nur für diese Sitzung */ } }
      const wahl = await waehlen(rekord ? T.rekord : T.geschafft, `<p class="grosszeit">${mitWoerter(fuellen(T.deineZeit, { zeit: alsZeit(ms) }))}</p>${rekord ? '' : `<p>${fuellen(T.alteZeit, { zeit: alsZeit(alt) })}</p>`}<p>${n === 0 ? T.fehlerlos : n === 1 ? T.fehlerEins : fuellen(T.fehler, { n: String(n) })}</p>${n ? `<div class="irrueben"><b>${T.ueben}</b><ul>${[...new Set(lauf.fehler)].map(f => `<li>${f.frage}<br><b>✓ ${f.richtig}</b></li>`).join('')}</ul></div>` : ''}`, [['neu', T.neu], ['wahl', T.auswahl], ['buch', T.buch]]); if (wahl === 'buch') buch(); return wahl === 'neu';
    }
    void (async () => { zeigen(); w.setzen(start.x, start.z, start.blick); w.spieler.visible = true; w.kamera.updateMatrixWorld(); u.uKam.value.copy(w.kamera.matrixWorld); await w.r.compileAsync(w.szene, w.kamera); w.schattenBacken(); w.kameraFolgen(); w.bildAn = true; w.steuerbar = true; uhr.style.display = ''; leisteBauen(); s.style.transition = 'opacity .5s'; s.style.opacity = '0'; setTimeout(() => s.remove(), 550); })();
  });
}
async function start() {
  platzWaehlen(platz); document.body.classList.toggle('ruhig', einstellungen.ruhig); const basis = import.meta.env.BASE_URL, r = new THREE.WebGLRenderer({ canvas: leinwand, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' }); await Promise.all([figurenLaden(basis), physikLaden(), ...['700 40px Almendra', '400 20px Andika', '700 20px Andika'].map(f => document.fonts.load(f))]);
  w = new Welt(r, leinwand); if (spiel.stand.figur.wer) w.spielerTauschen(spielfigur(spiel.stand.figur)); w.qualitaet(einstellungen.qualitaet); w.proBild.push(() => schilderSetzen()); r.shadowMap.autoUpdate = false;
  w.beiNaehe = z => { weg(nah); nah?.remove(); nah = null; if (z && !beschaeftigt) { nah = knopf(typeof z.text === 'function' ? z.text() : z.text, 'haupt naehe', () => z.aktion(), wurzel); nah.dataset.ziel = z.id; } };
  if (einstellungen.knueppel) for (const [seite, name, wert] of [['links', 'Laufen', w.knueppel], ['rechts', 'Umsehen', w.umsehen]] as const) joystick(seite, name, wert);
  w.starten(); laden.remove(); if (adresse.has('pruefung') || import.meta.env.DEV) Object.assign(window, { w, THREE });
  for (;;) { const g = await startseite(); while (await runde(g)); w.steuerbar = false; w.bildAn = false; weg(nah); nah = null; }
}
start().catch(e => { console.error(e); laden.innerHTML = 'Der Irrgarten braucht 3D.<br>Auf diesem Gerät klappt das leider nicht.'; wurzel.append(laden); knopf(T.buch, 'haupt', buch, laden); });
