import * as THREE from 'three';
import begegnungen from './inhalte/begegnungen.yaml';
import texte from './inhalte/buch.yaml';
import { Tauben, TAUBEN_ORT } from './begegnungen/tauben';
import { Einstieg } from './buch/einstieg';
import { buchOeffnen, codeEingeben, codeZeigen } from './buch/menue';
import { anziehen, figurFragen, schenken, truheVerbinden } from './buch/truhe';
import { einstellungen, istFertig, platzLesen, PLAETZE, platzWaehlen, sichern, spiel, STATIONEN } from './kern/spielstand';
import { brunnen, brunnenEnde } from './stationen/brunnen';
import { Abbruch, allesAbbrechen, el, fuellen, knopf, neuerAblauf, schild, schilderSetzen, setzeBeimSprechen, sprich, waehlen, weg, wurzel } from './ui/ui';
import { hase, igel, type Figur } from './welt/figuren';
import { Flach } from './welt/flach';
import { bauen, kasten, kegel, kugel, walze } from './welt/formen';
import { farbMat, u } from './welt/material';
import { hoehe, ORTE } from './welt/tal';
import { Welt } from './welt/welt';

const ohne3D = new URLSearchParams(location.search).has('flach'), leinwand = document.getElementById('bild') as HTMLCanvasElement; let welt: Welt | null = null, flach: Flach | undefined, tauben: Tauben, beschaeftigt = false, leiste: HTMLElement, nah: HTMLElement | null = null, bildrate: HTMLElement | null = null, stick: HTMLElement | null = null;
el('div', 'drehen', 'Drehe dein iPad ins Querformat.<br>Dann passt das ganze Märchenland aufs Bild.', wurzel); const laden = el('div', 'laden', 'Das Märchenbuch wird<br>aus dem Regal geholt …', wurzel);
const S = new THREE.Vector3(); const pos = (x: number, z: number, y = 1) => () => S.set(x, hoehe(x, z) + y, z).clone();

function anwenden() {
  document.body.classList.toggle('ruhig', einstellungen.ruhig); welt?.qualitaet(einstellungen.qualitaet); if (!einstellungen.bildrate) { bildrate?.remove(); bildrate = null; } else bildrate ??= el('div', 'fps', '', wurzel);
  if (!einstellungen.knueppel) { stick?.remove(); stick = null; } else if (!stick && welt) { stick = el('div', 'stick', '<i></i>', wurzel); const i = stick.firstElementChild as HTMLElement; let id = -1; const b = (e: PointerEvent) => { const r = stick!.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; welt!.knueppel.x = x; welt!.knueppel.y = y; i.style.transform = `translate(${x * 42}px,${y * 42}px)`; }; stick.addEventListener('pointerdown', e => { id = e.pointerId; stick!.setPointerCapture(id); b(e); }); stick.addEventListener('pointermove', e => { if (e.pointerId === id) b(e); }); const aus = () => { id = -1; welt!.knueppel.x = welt!.knueppel.y = 0; i.style.transform = ''; }; stick.addEventListener('pointerup', aus); stick.addEventListener('pointercancel', aus); }
}
setInterval(() => { if (bildrate && welt) { const i = welt.info(); bildrate.textContent = `${i.fps} Bilder/s · Stufe ${i.stufe} · ${i.aufrufe} Aufrufe · ${Math.round(i.dreiecke / 1000)}k Dreiecke`; } }, 500);

/** Führt ein Erlebnis aus. Währenddessen kann man nicht laufen, aber jederzeit eine Pause machen. */
async function erleben(f: () => Promise<void>, danach: () => void) {
  if (beschaeftigt) return; beschaeftigt = true; neuerAblauf(); nah && weg(nah); nah = null; leiste.replaceChildren(); knopf('⏸', 'rund', () => { allesAbbrechen(); }, leiste).setAttribute('aria-label', 'Pause, zurück in die Welt'); stick && (stick.style.display = 'none');
  try { await f(); } catch (e) { if (!(e instanceof Abbruch)) throw e; } finally { neuerAblauf(); document.querySelectorAll(".aufgabe,.blase").forEach(x => x.remove()); danach(); beschaeftigt = false; leisteBauen(); stick && (stick.style.display = ''); if (welt) { welt.naechstes = null; faden(); } }
}
function leisteBauen() { leiste.replaceChildren(); const b = knopf('📖', 'rund', () => menue(), leiste); b.setAttribute('aria-label', 'Buch öffnen'); b.dataset.buch = ''; }
function menue(reiter = 0) { if (beschaeftigt) return; if (welt) { welt.steuerbar = false; welt.halt(); } nah && (nah.style.display = 'none'); buchOeffnen({ stationen: [brunnen], reisen: id => { if (id === 'brunnen' && welt) welt.setzen(-1, 11, Math.PI); }, neuLaden: () => { sessionStorage.setItem('maerchen.weiter', String(spiel.platz)); location.reload(); }, anwenden }, () => { if (welt) welt.steuerbar = true; nah && (nah.style.display = ''); }, reiter); }
const frei = () => { if (welt) { welt.kameraFolgen(); welt.spieler.visible = true; welt.steuerbar = true; } };
const faden = () => { if (welt) welt.fadenZiel = !istFertig('brunnen') ? ORTE.brunnen : !spiel.stand.gesehen.includes('tauben') ? new THREE.Vector2(TAUBEN_ORT.x, TAUBEN_ORT.z) : ORTE.tor; };

async function stationBrunnen() {
  const vorher = istFertig('brunnen'); if (vorher) { const w = await waehlen('Am Brunnen', 'Dieser Ort ist schon gerettet. Was möchtest du tun?', [...(spiel.stand.sterne.includes('brunnen') ? [] : [['stern', '⭐ Goldene Zusatzaufgabe'] as [string, string]]), ['noch', 'Noch einmal üben'], ['nein', 'Zurück']]); if (w === 'stern') return brunnen.zusatz!(); if (w === 'nein') return; }
  await brunnen.spielen(); if (vorher) return; await waehlen('Eine neue Seite für dein Buch', `<h3>${brunnen.seite.titel}</h3><ul class="regel" style="text-align:left">${brunnen.seite.merkregel.map(x => `<li>${x}</li>`).join('')}</ul>`, [['ok', 'Ins Buch legen']]); await schenken('brunnen'); await codeZeigen(); await brunnen.zusatz!();
}
async function taubenBesuch() { const vorher = spiel.stand.seiten.length; await tauben.treffen(istFertig('brunnen')); if (spiel.stand.seiten.length > vorher) await schenken('tauben'); }
async function igelSpricht(ort: string) { const t = begegnungen.igel, l: string[] = ort === 'brunnen' && istFertig('brunnen') ? t.brunnenFertig : t[ort]; await sprich(l.map(text => ({ wer: 'Igel', text }))); if (ort === 'tor') await codeZeigen(); }

function weltBeleben(w: Welt) {
  brunnen.aufbauen({ welt: w }, istFertig('brunnen')); tauben = new Tauben(w); if (istFertig('brunnen')) void w.farbwelle(0, 1, 5, 78, true);
  const igelOrte: [string, number, number, number][] = [['start', -4.6, 58.5, 1.2], ['brunnen', -3.4, 9.2, .5], ['muehle', 25.2, -38.4, -.9], ['tor', -12.6, -75.6, .6]]; const igelF: Record<string, Figur> = {};
  for (const [n, x, z, r] of igelOrte) { const f = w.figur(igel(), x, z, r); igelF[n] = f; let gerufen = false; w.ziele.push({ id: 'igel-' + n, pos: pos(x, z, .6), radius: 1, naehe: 2.8, text: '🦔 Mit dem Igel sprechen', aktiv: () => !beschaeftigt, aktion: () => void erleben(async () => { w.steuerbar = false; w.halt(); f.redet = 4; const q = f.position, s = Math.sin(r), c = Math.cos(r); await w.kameraFahrt(new THREE.Vector3(q.x + s * 3.4 + c * .9, q.y + 1.5, q.z + c * 3.4 - s * .9), new THREE.Vector3(q.x, q.y + .75, q.z), .9); await igelSpricht(n); }, frei) }); w.proBild.push(() => { const d = f.position.distanceTo(w.spieler.position); if (d > 26) gerufen = false; if (!gerufen && d < 10 && w.steuerbar && !beschaeftigt) { gerufen = true; f.jubel = 1.4; const s = schild('Ick bün all hier!', 'ruf', () => w.bildschirm(f.position.clone().add(new THREE.Vector3(0, 1.75, 0)))); setTimeout(() => weg(s), 3200); } }); }
  setzeBeimSprechen(() => {}); const ziel = (id: string, x: number, z: number, text: string, naehe: number, radius: number, y: number, aktion: () => void, aktiv = () => true) => w.ziele.push({ id, pos: pos(x, z, y), radius, naehe, text, aktiv: () => !beschaeftigt && aktiv(), aktion });
  ziel('brunnen', 2.9, 6.4, istFertig('brunnen') ? '👑 Am Brunnen' : '👑 Mit der Prinzessin sprechen', 3.4, 1.7, .9, () => void erleben(stationBrunnen, brunnenEnde));
  ziel('tauben', TAUBEN_ORT.x, TAUBEN_ORT.z, '🕊️ Zu den Tauben', 3.6, 2.2, .5, () => void erleben(taubenBesuch, () => tauben.ende()));
  const E = begegnungen.entdeckungen, klein = (z: any) => () => void erleben(async () => { w.steuerbar = false; w.halt(); await sprich(z(), 'Aha!'); }, frei);
  // Wegweiser, Vogelscheuche
  const wy = hoehe(1.6, 48.5), weiser = new THREE.Mesh(bauen([{ g: walze(.08, .11, 2.5, 8), f: '#8c5f38', p: [0, 1.25, 0] }, { g: kasten(1.3, .32, .07), f: '#b98852', p: [.35, 2.15, .06], r: [0, 0, .05] }, { g: kasten(1.2, .3, .07), f: '#a87848', p: [.4, 1.72, .06], r: [0, .3, -.06] }, { g: kegel(.18, .22, 8), f: '#a8584a', p: [0, 2.6, 0] }, { g: kasten(.8, .035, .02), f: '#4a2d18', p: [.35, 2.16, .1], r: [0, 0, .05] }, { g: kasten(.7, .035, .02), f: '#4a2d18', p: [.41, 1.73, .1], r: [0, .3, -.06] }]), farbMat()); weiser.position.set(1.6, wy, 48.5); w.szene.add(weiser); ziel('wegweiser', 1.6, 48.5, '🪧 Wegweiser lesen', 2.6, 1.1, 1.5, klein(() => E.wegweiser)); w.tal.hindernisse.push({ x: 1.6, z: 48.5, r: .3 });
  const vs = new THREE.Mesh(bauen([{ g: walze(.05, .06, 2.1, 7), f: '#7a5535', p: [0, 1.05, 0] }, { g: walze(.045, .045, 1.9, 7), f: '#7a5535', p: [0, 1.4, 0], r: [0, 0, 1.57] }, { g: kasten(.62, .8, .34), f: '#5f82a8', f2: '#486789', p: [0, 1.15, 0] }, { g: kasten(.55, .26, .26), f: '#5f82a8', p: [-.55, 1.42, 0] }, { g: kasten(.55, .26, .26), f: '#5f82a8', p: [.55, 1.42, 0] }, { g: kugel(.26), f: '#ecd39b', p: [0, 1.85, 0] }, { g: walze(.42, .46, .05, 14), f: '#c99a45', p: [0, 2.02, 0] }, { g: kegel(.27, .42, 12), f: '#d9ab52', p: [0, 2.24, 0] }, ...[-1, 1].flatMap(s => [{ g: kugel(.035), f: '#33211a', p: [s * .09, 1.9, .23] as [number, number, number] }, { g: kegel(.09, .3, 6), f: '#e3c15f', p: [s * .92, 1.4, 0] as [number, number, number], r: [0, 0, s * 1.57] as [number, number, number] }]), { g: kasten(.16, .02, .02), f: '#a34a3d', p: [0, 1.75, .245] }, { g: kasten(.2, .2, .02), f: '#c8443c', p: [.12, 1.05, .18], r: [0, 0, .3] }]), farbMat()); vs.position.set(12.6, hoehe(12.6, 27), 27); vs.rotation.y = -.7; w.szene.add(vs); w.proBild.push(() => { vs.rotation.z = Math.sin(u.uZeit.value * 1.1) * .035; }); w.tal.hindernisse.push({ x: 12.6, z: 27, r: .4 }); ziel('vogelscheuche', 12.6, 27, '🎩 Vogelscheuche ansprechen', 3.2, 1.2, 1.3, klein(() => istFertig('brunnen') ? E.vogelscheucheBunt : E.vogelscheuche));
  ziel('linde', -5.6, -2.6, '🌳 In die Linde schauen', 2.6, 1.6, 2, klein(() => E.linde)); ziel('schafe', -14.6, 14.6, '🐑 Zu den Schafen', 5, 2.6, .6, klein(() => E.schafe), () => w.tal.leben.visible); ziel('muehle', 33.4, -43.4, '🚪 An der Mühlentür lauschen', 2.4, 1.3, 1.2, klein(() => E.muehle));
  // Der Hase rennt ab und zu vorbei
  const h = w.figur(hase(), 0, 90); h.visible = false; h.userData.starr = true; let warteH = 16, lauf = -1; const von = new THREE.Vector2(), nach = new THREE.Vector2(); w.proBild.push(dt => { if (lauf < 0) { warteH -= w.steuerbar ? dt : 0; if (warteH < 0) { warteH = 42 + Math.random() * 25; lauf = 0; const p = w.spieler.position, k = w.kamera.position, v = new THREE.Vector2(p.x - k.x, p.z - k.z).normalize(), m = new THREE.Vector2(p.x, p.z).addScaledVector(v, 7), q = new THREE.Vector2(-v.y, v.x); von.copy(m).addScaledVector(q, -20); nach.copy(m).addScaledVector(q, 20).addScaledVector(v, 6); h.visible = true; const s = schild('Hechel, hechel!', 'ruf', () => (h.visible ? w.bildschirm(h.position.clone().add(new THREE.Vector3(0, 1.5, 0))) : null)); setTimeout(() => weg(s), 3600); } return; } lauf += dt / 4.6; const t = Math.min(1, lauf), x = von.x + (nach.x - von.x) * t, z = von.y + (nach.y - von.y) * t; h.position.set(x, hoehe(x, z) + Math.abs(Math.sin(t * 46)) * .38, z); h.rotation.y = Math.atan2(nach.x - von.x, nach.y - von.y); h.tempo = 5; if (t >= 1) { h.visible = false; lauf = -1; } });
  let schritt = 0; w.proBild.push(dt => { schritt += w.spieler.tempo * dt; if (schritt > 1.5) { schritt = 0; const p = w.spieler.position; if (p.y < -.55) w.funkeln(p.clone(), 5, 1); } });
  w.beiNaehe = z => { weg(nah); nah?.remove(); nah = null; if (z && !beschaeftigt) { nah = knopf(z.text, 'haupt naehe', () => z.aktion(), wurzel); nah.dataset.ziel = z.id; } }; return igelF;
}

async function start() {
  await Promise.all(['700 40px Almendra', '400 20px Andika', '700 20px Andika'].map(f => document.fonts.load(f))).catch(() => {}); let r: THREE.WebGLRenderer | null = null;
  if (!ohne3D) try { r = new THREE.WebGLRenderer({ canvas: leinwand, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' }); } catch { r = null; }
  leiste = el('div', 'leiste', '', wurzel); let einstieg: Einstieg | null = null, weltDa: Promise<void> | null = null;
  if (r) { r.debug.checkShaderErrors = new URLSearchParams(location.search).has('shader'); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setPixelRatio(Math.min(devicePixelRatio, 1.6)); r.setSize(innerWidth, innerHeight, false); einstieg = new Einstieg(r); await r.compileAsync(einstieg.szene, einstieg.kamera); addEventListener('resize', () => einstieg?.bildgroesse()); const e = einstieg; r.setAnimationLoop(() => { e.bild(); });
    // Die Welt lädt im Hintergrund, während die Startseite schon zu sehen ist.
    const r0 = r; weltDa = (async () => { await new Promise(f => setTimeout(f, 250)); const w = new Welt(r0, leinwand); r0.shadowMap.autoUpdate = true; await w.laden(import.meta.env.BASE_URL); await r0.compileAsync(w.szene, w.kamera); welt = w; anwenden(); })(); weltDa.catch(() => {});
    leinwand.addEventListener('webglcontextlost', x => { x.preventDefault(); const n = Number(sessionStorage.getItem('maerchen.verlust') ?? 0) + 1; sessionStorage.setItem('maerchen.verlust', String(n)); const q = new URLSearchParams(location.search); if (n > 2) q.set('flach', '1'); location.search = q.toString(); if (n <= 2) location.reload(); }); } else leinwand.style.display = 'none';
  anwenden(); laden.style.opacity = '0'; setTimeout(() => laden.remove(), 800);
  const weiter = sessionStorage.getItem('maerchen.weiter'); sessionStorage.removeItem('maerchen.weiter'); let neu = false, direkt = false;
  if (weiter !== null) { platzWaehlen(Number(weiter)); direkt = true; neu = !platzLesen(Number(weiter)); }
  else await new Promise<void>(ok => {
    const s = el('div', 'start', '<p>Tippe auf dein Lesezeichen.</p>', wurzel), p = el('div', 'plaetze', '', s); const los = () => { s.remove(); ok(); };
    PLAETZE.forEach((x, i) => { const d = platzLesen(i), b = knopf(`<b>${x.zeichen}</b><span>${x.name}</span><small>${d ? `${d.fertig.length} von ${STATIONEN.filter(q => q.an).length} Orten gerettet` : 'Neues Spiel'}</small>`, 'platz papier', () => { platzWaehlen(i); neu = !d; los(); }, p); b.dataset.platz = String(i); });
    knopf('🔑 Ich habe einen Zauberspruch', 'klein', () => { const o = el('div', 'overlay', '', wurzel), k = el('div', 'kasten papier', '', o); k.style.maxWidth = '860px'; codeEingeben(k, () => { o.remove(); sichern(); los(); }); knopf('Zurück', '', () => o.remove(), k).style.marginLeft = '12px'; const l = [0, 1, 2].find(i => !platzLesen(i)); if (l === undefined) el('p', '', `Achtung: Der Spielstand „${PLAETZE[2].name}“ wird dabei überschrieben.`, k); platzWaehlen(l ?? 2); }, s).dataset.spruch = '';
  });
  truheVerbinden(r, () => welt); await figurFragen(); if (!platzLesen(spiel.platz)) sichern(); const bunt = istFertig('brunnen');
  if (weltDa && r) {
    const r0 = r, bereit = weltDa.then(async () => { anziehen(); weltBeleben(welt!); await r0.compileAsync(welt!.szene, welt!.kamera); }); bereit.catch(() => {}); if (einstieg && !direkt) await einstieg.oeffnen(!neu); const s = el('div', 'schleier', '', wurzel); s.style.transition = 'opacity .7s'; s.style.opacity = '1'; const hinweis = setTimeout(() => el('p', 'gleich', 'Gleich geht es los …', s), 1200); await Promise.all([bereit, new Promise(f => setTimeout(f, 750))]); clearTimeout(hinweis); const w = welt!;
    r.setAnimationLoop(null); einstieg?.aufraeumen(); einstieg = null; r.shadowMap.autoUpdate = false; u.uPapier.value = 1; if (bunt) w.setzen(-1, 11, Math.PI); else w.setzen(ORTE.start.x, ORTE.start.y, Math.PI - .15); w.groesse(); const k = w.kamera.position.clone(), z = w.spieler.position.clone().add(new THREE.Vector3(0, 1.35, 0)); w.proBild.push(() => schilderSetzen()); w.kamera.updateMatrixWorld(); u.uKam.value.copy(w.kamera.matrixWorld); w.schattenBacken(); w.starten();
    w.steuerbar = false; if (!direkt) { w.kamera.position.set(z.x - 6, z.y + 26, z.z + 26); } s.style.opacity = '0'; setTimeout(() => s.remove(), 900); await Promise.all([w.kameraFahrt(k, z, direkt ? .1 : 4.5), w.verlauf(einstellungen.ruhig ? .3 : 3.8, t => { u.uPapier.value = 1 - t; })]); w.kameraFolgen(); w.steuerbar = true;
  } else {
    flach = new Flach([{ id: 'brunnen', text: '👑 Am Brunnen', x: .25, y: .78, tun: () => void erleben(stationBrunnen, brunnenEnde) }, { id: 'tauben', text: '🕊️ Tauben an der Mühle', x: .8, y: .56, tun: () => void erleben(() => { flach!.eng(true); return taubenBesuch(); }, () => flach!.eng(false)) }, { id: 'igel', text: '🦔 Igel', x: .55, y: .88, tun: () => void erleben(async () => { flach!.eng(true); await igelSpricht(istFertig('brunnen') ? 'tor' : 'brunnen'); }, () => flach!.eng(false)) }]);
    brunnen.aufbauen({ welt: null, flach }, bunt); tauben = new Tauben(null); if (bunt) flach.retten('brunnen'); const f = () => { schilderSetzen(); requestAnimationFrame(f); }; f();
  }
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('pruefung')) Object.assign(window, { w: welt, THREE, spiel, menue });
  leisteBauen(); faden(); const orte = STATIONEN.filter(s => istFertig(s.id)).map(s => s.titel), t = begegnungen.igel;
  if (neu) await erleben(() => sprich(t.start.map((text: string) => ({ wer: 'Igel', text }))), frei); else await erleben(() => sprich({ wer: 'Igel', text: orte.length ? fuellen(t.zurueck[0], { geschafft: orte.join(', ') }) : t.zurueckLeer[0] }), frei);
}
void start().catch(e => { console.error(e); laden.innerHTML = 'Das Buch klemmt.<br>Bitte lade die Seite neu.'; laden.style.opacity = '1'; wurzel.append(laden); });
