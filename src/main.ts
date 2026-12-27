import * as THREE from 'three';
import begegnungen from './inhalte/begegnungen.yaml';
import { Tauben } from './begegnungen/tauben';
import { Einstieg } from './buch/einstieg';
import { buchOeffnen, codeEingeben, codeHtml, codeZeigen } from './buch/menue';
import { igelEinfuehrung, laufenLernen } from './begegnungen/igelmaerchen';
import { stiefelSuchen } from './begegnungen/kater';
import { WALDSUCHE, waldfeeBesuch } from './begegnungen/waldsuche';
import { mahlwerkBesuch, type Mahlort } from './begegnungen/mahlwerk';
import mahltexte from './inhalte/mahlwerk.yaml';
import { RAEUBERNACHT, raeubernachtBesuch, type Nachtort } from './begegnungen/raeubernacht';
import { SCHNEIDERLEIN, schneiderleinBesuch } from './begegnungen/schneiderlein';
import { SCHLOSSHOF, schlosshofBesuch, type Hofort } from './begegnungen/schlosshof';
import { TURMZIMMER, turmzimmerBesuch, type Detektivort } from './begegnungen/turmzimmer';
import { ZWERGE, zwergeBesuch } from './begegnungen/zwerge';
import { hexenhausBesuch, type Hexenort } from './begegnungen/hexenhaus';
import { GROSSMUTTER, grossmutterBesuch, type Grossmutterort } from './begegnungen/grossmutter';
import { tierErzaehlt, TIERMAERCHEN, type Erzaehlort } from './begegnungen/tiermaerchen';
import { ZEICHEN } from './ui/zeichen';
import { anziehen, figurFragen, meinPferd, schenken, truheVerbinden } from './buch/truhe';
import { GEGENDEN } from './gegenden';
import type { Leitung } from './gegenden/leitung';
import { ausDenWolken } from './buch/ankunft';
import { aktuellHalten } from './kern/aktuell';
import { klasse, klasseNeu, klasseWorte } from './kern/klasse';
import { beiAenderung, einstellungen, gerettet, istFertig, wieVieleGerettet, merken, neuBeginnen, platzLesen, PLAETZE, platzWaehlen, sichern, spiel, STATIONEN } from './kern/spielstand';
import { BAUTEN } from './stationen';
import { besuchen, buehneAnmelden, spielen, stationEnde } from './stationen/ablauf';
import { FlachBuehne } from './stationen/flach-buehne';
import { bandHoehe, Abbruch, allesAbbrechen, el, fuellen, knopf, neuerAblauf, schilderSetzen, setzeBeimSprechen, sprich, weg, wurzel } from './ui/ui';
import { Flach } from './welt/flach';
import { u } from './welt/material';
import { physikLaden } from './welt/physik';
import { spielfigur } from './welt/spielfigur';
import * as grimm from './welt/grimmfiguren';
import * as tierfiguren from './welt/tierfiguren';
import { figurenLaden, ModellFigur } from './welt/modellfigur';
import { Welt } from './welt/welt';

const ohne3D = new URLSearchParams(location.search).has('flach'), leinwand = document.getElementById('bild') as HTMLCanvasElement; let welt: Welt | null = null, flach: Flach | undefined, tauben: Tauben, beschaeftigt = false, leiste: HTMLElement, nah: HTMLElement | null = null, bildrate: HTMLElement | null = null, sticks: HTMLElement[] = [];
/** Ein Joystick für den Daumen. Schreibt seine Auslenkung (-1 bis 1) nach wert. */
function joystick(seite: string, name: string, wert: { x: number; y: number }) {
  const s = el('div', `stick ${seite}`, `<i></i><small>${name}</small>`, wurzel), i = s.firstElementChild as HTMLElement; let id = -1; s.setAttribute('aria-hidden', 'true');
  const b = (e: PointerEvent) => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; wert.x = x; wert.y = y; i.style.transform = `translate(${x * 46}px,${y * 46}px)`; };
  const aus = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; wert.x = wert.y = 0; i.style.transform = ''; };
  s.addEventListener('pointerdown', e => { if (id !== -1) return; id = e.pointerId; s.setPointerCapture(id); b(e); }); s.addEventListener('pointermove', e => { if (e.pointerId === id) b(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) s.addEventListener(n, aus); return s;
}
el('div', 'drehen', 'Drehe dein iPad ins Querformat.<br>Dann passt das ganze Märchenland aufs Bild.', wurzel); const laden = el('div', 'laden', 'Das Märchenbuch wird<br>aus dem Regal geholt …', wurzel);

let imSpiel = false; // Joysticks erst zeigen, wenn das Buch offen ist
function anwenden() {
  document.body.classList.toggle('ruhig', einstellungen.ruhig); welt?.qualitaet(einstellungen.qualitaet); if (!einstellungen.bildrate) { bildrate?.remove(); bildrate = null; } else bildrate ??= el('div', 'fps', '', wurzel);
  if (!einstellungen.knueppel) { sticks.forEach(s => s.remove()); sticks = []; } else if (!sticks.length && welt && imSpiel) sticks = [joystick('links', 'Laufen', welt.knueppel), joystick('rechts', 'Umsehen', welt.umsehen)];
}
setInterval(() => { if (bildrate && welt) { const i = welt.info(); bildrate.textContent = `${i.fps} Bilder/s · Stufe ${i.stufe} · ${i.aufrufe} Aufrufe · ${Math.round(i.dreiecke / 1000)}k Dreiecke`; } }, 500);

/** Führt ein Erlebnis aus. Währenddessen kann man nicht laufen, aber jederzeit eine Pause machen. */
async function erleben(f: () => Promise<void>, danach: () => void) {
  if (beschaeftigt) return; beschaeftigt = true; neuerAblauf(); nah && weg(nah); nah = null; leiste.replaceChildren(); knopf(ZEICHEN.pause, 'rund', () => { allesAbbrechen(); }, leiste).setAttribute('aria-label', 'Pause, zurück in die Welt'); sticks.forEach(s => (s.style.display = 'none')); if (welt) welt.knueppel.x = welt.knueppel.y = welt.umsehen.x = welt.umsehen.y = 0;
  try { await f(); } catch (e) { if (!(e instanceof Abbruch)) throw e; } finally { neuerAblauf(); setzeBeimSprechen(() => {}); document.querySelectorAll('.aufgabe,.blase').forEach(x => x.remove()); danach(); beschaeftigt = false; leisteBauen(); sticks.forEach(s => (s.style.display = '')); if (welt) welt.naechstes = null; }
}
function leisteBauen() { leiste.replaceChildren(); const b = knopf(ZEICHEN.buch, 'rund', () => menue(), leiste); b.setAttribute('aria-label', 'Buch öffnen'); b.dataset.buch = ''; const w = welt, r = w?.reiten; if (r?.da && w!.gegend && !w!.gegend.innen) { const p = knopf(r.sitzt ? ZEICHEN.spuren : ZEICHEN.hufeisen, 'rund', () => { if (!beschaeftigt && !wechselt) r.knopf(); }, leiste); p.setAttribute('aria-label', r.sitzt ? 'Absteigen' : 'Reittier rufen'); p.dataset.pferd = r.sitzt ? 'ab' : 'auf'; } }
/** Stellt das Pferd bereit, sobald es freigeschaltet ist. */
function pferdBereit(eingang = 'weide') { const w = welt; if (!w?.gegend) return; const p = meinPferd(), neu = !w.reiten.da; w.reiten.bringen(p ?? 'braun', !!p); if (p && !w.gegend.innen && !w.reiten.sitzt && (neu || eingang !== 'weide')) { const e = w.gegend.eingaenge[eingang] ?? w.gegend.eingaenge.weide; w.reiten.hinstellen(e.x + (eingang === 'weide' ? 0 : 2.5), e.z + (eingang === 'weide' ? 0 : 2.5), e.blick); } }
function menue(reiter = 0) { if (beschaeftigt || wechselt) return; if (welt) { welt.steuerbar = false; welt.halt(); welt.bildAn = false; } nah && (nah.style.display = 'none'); buchOeffnen({ stationen: BAUTEN, reisen: id => { const s = BAUTEN.find(s => s.id === id); if (s && welt) void reisen(s.gegend, id); }, neuLaden: () => { sessionStorage.setItem('maerchen.weiter', String(spiel.platz)); location.reload(); }, anwenden }, () => { if (welt) { welt.bildAn = true; welt.steuerbar = true; } nah && (nah.style.display = ''); }, reiter); }
const frei = () => { if (welt) { welt.kameraFolgen(); welt.spieler.visible = true; welt.steuerbar = true; } };
let wechselt = false;
/** Wechselt den Ort. In derselben Gegend nur ein Sprung, sonst wird die alte Gegend entladen und die neue geladen. */
async function reisen(gegend: string, eingang: string) {
  const w = welt!; if (wechselt) return; if (w.gegend.id === gegend) { const e = w.gegend.eingaenge[eingang]; w.setzen(e.x, e.z, e.blick, e.y); return; }
  wechselt = true; w.steuerbar = false; w.halt(); w.reiten.absteigen(); nah && weg(nah); nah = null; const s = el('div', 'schleier', '', wurzel); s.style.transition = 'opacity .35s'; void s.offsetWidth; s.style.opacity = '1'; const hinweis = setTimeout(() => el('p', 'gleich', 'Das Buch blättert um …', s), 900); await new Promise(f => setTimeout(f, 380)); w.bildAn = false;
  try { await ortLaden(gegend, eingang); } finally { clearTimeout(hinweis); w.bildAn = true; w.steuerbar = true; wechselt = false; s.style.opacity = '0'; setTimeout(() => s.remove(), 400); }
}
async function ortLaden(gegend: string, eingang: string) {
  const w = welt!, plan = GEGENDEN[gegend]; await w.betreten(plan.bauen); plan.beleben(w.gegend, leitung()); const e = w.gegend.eingaenge[eingang]; w.setzen(e.x, e.z, e.blick, e.y); if (!w.gegend.innen) pferdBereit(eingang === 'brunnen' ? 'weide' : eingang); if (eingang === 'brunnen' && w.reiten.da) { const v = w.gegend.eingaenge.weide; w.reiten.hinstellen(v.x, v.z, v.blick); } leisteBauen(); w.kamera.updateMatrixWorld(); u.uKam.value.copy(w.kamera.matrixWorld); await w.r.compileAsync(w.szene, w.kamera); w.schattenBacken();
}
const leitung = (): Leitung => ({
  w: welt!, beschaeftigt: () => beschaeftigt || wechselt, erleben: (f, danach = frei) => { const p = welt!.reiten; p.pause(); void erleben(f, () => { danach(); p.weiter(); }); }, reisen: (g, e) => { void reisen(g, e); }, igel: igelSpricht, tier: tierBesuch, kater: async o => { await stiefelSuchen(o); await tierBesuch('kater', o); }, grossmutter: grossmutter, hexenhaus, waldfee, mahlwerk, raeubernacht, schneiderlein, zwerge, turmzimmer, schlosshof,
  entdeckung: z => () => { void erleben(async () => { welt!.steuerbar = false; welt!.halt(); await sprich(z(), 'Aha!'); }, frei); },
  tauben: { besuch: () => taubenBesuch(), ende: () => tauben.ende(), anmelden: g => { tauben = new Tauben(welt, g); } },
});

async function taubenBesuch() { const vorher = spiel.stand.seiten.length; await tauben.treffen(istFertig('brunnen')); if (spiel.stand.seiten.length > vorher) await schenken('tauben'); }
async function mahlwerk(o: Mahlort) { if (await mahlwerkBesuch(o)) await schenken('mahlwerk'); }
async function waldfee(o: Erzaehlort) { if (await waldfeeBesuch(o, !!welt)) await schenken('waldfee'); }
async function raeubernacht(o: Nachtort) { if (await raeubernachtBesuch(o)) await schenken('raeubernacht'); }
async function schneiderlein(o: Erzaehlort) { if (await schneiderleinBesuch(o)) await schenken('schneiderlein'); }
async function zwerge(o: Erzaehlort) { if (await zwergeBesuch(o)) await schenken('zwerge'); }
async function turmzimmer(o: Detektivort) { if (await turmzimmerBesuch(o)) await schenken('detektiv'); }
async function schlosshof(o: Hofort) { if (await schlosshofBesuch(o)) await schenken('schlosshof'); }
async function hexenhaus(o: Hexenort) { if (await hexenhausBesuch(o)) await schenken('hexenhaus'); }
async function grossmutter(o: Grossmutterort) { if (await grossmutterBesuch(o)) await schenken('grossmutter'); }
async function tierBesuch(id: string, o: Erzaehlort) { if (await tierErzaehlt(id, o)) await schenken(id); }
/** Station, nach deren Rettung der Igel an diesem Posten etwas anderes sagt. */
const POSTEN: Record<string, string> = { brunnen: 'brunnen', waldrand: 'waldweg', waldende: 'waldweg', knusperwald: 'knusperhaus', knusperende: 'knusperhaus', raeuberwald: 'raeuberhaus', raeuberende: 'raeuberhaus', zauberberge: 'turm', bergende: 'turm', dornenweg: 'hecke', schlosstor: 'schloss', saal: 'schloss' };
async function igelSpricht(ort: string) { if (ort === 'start') return igelEinfuehrung(welt); const t = begegnungen.igel, fertig = !!t[ort + 'Fertig'] && istFertig(POSTEN[ort] ?? 'ziegenhof'); await sprich((t[ort + (fertig ? 'Fertig' : '')] as string[]).map(text => ({ wer: t.werIstDa[ort] ?? 'Igel', text }))); if (ort === 'schlosstor') await codeZeigen(); }

function weltVerbinden(w: Welt) {
  w.verdecktAb = () => bandHoehe() ? innerWidth : document.querySelector('.aufgabe')?.getBoundingClientRect().left ?? innerWidth; w.verdecktUnten = bandHoehe;
  w.reiten.beiWechsel = () => { if (!beschaeftigt) leisteBauen(); }; beiAenderung(() => { if (!w.reiten.da && meinPferd()) { pferdBereit(); if (!beschaeftigt) leisteBauen(); } });
  w.beiNaehe = z => { weg(nah); nah?.remove(); nah = null; if (z && !beschaeftigt && !wechselt) { nah = knopf(typeof z.text === 'function' ? z.text() : z.text, 'haupt naehe', () => z.aktion(), wurzel); nah.dataset.ziel = z.id; } };
}

async function start() {
  await Promise.all(['700 40px Almendra', '400 20px Andika', '700 20px Andika'].map(f => document.fonts.load(f))).catch(() => {}); let r: THREE.WebGLRenderer | null = null;
  if (!ohne3D) try { r = new THREE.WebGLRenderer({ canvas: leinwand, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' }); } catch { r = null; }
  leiste = el('div', 'leiste', '', wurzel); let einstieg: Einstieg | null = null, weltDa: Promise<void> | null = null;
  if (r) { r.debug.checkShaderErrors = new URLSearchParams(location.search).has('shader'); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setPixelRatio(Math.min(devicePixelRatio, 1.6)); r.setSize(innerWidth, innerHeight, false); einstieg = new Einstieg(r); await r.compileAsync(einstieg.szene, einstieg.kamera); addEventListener('resize', () => einstieg?.bildgroesse()); const e = einstieg; r.setAnimationLoop(() => { e.bild(); });
    // Die Welt lädt im Hintergrund, während die Startseite schon zu sehen ist.
    const r0 = r; weltDa = (async () => { await new Promise(f => setTimeout(f, 250)); await figurenLaden(import.meta.env.BASE_URL); const w = new Welt(r0, leinwand); r0.shadowMap.autoUpdate = true; await physikLaden(); await w.betreten(GEGENDEN.tal.bauen); w.qualitaet(einstellungen.qualitaet); await r0.compileAsync(w.szene, w.kamera); welt = w; anwenden(); })(); weltDa.catch(() => {});
    leinwand.addEventListener('webglcontextlost', x => { x.preventDefault(); const n = Number(sessionStorage.getItem('maerchen.verlust') ?? 0) + 1; sessionStorage.setItem('maerchen.verlust', String(n)); const q = new URLSearchParams(location.search); if (n > 2) q.set('flach', '1'); location.search = q.toString(); if (n <= 2) location.reload(); }); } else leinwand.style.display = 'none';
  anwenden(); laden.style.opacity = '0'; setTimeout(() => laden.remove(), 800);
  const weiter = sessionStorage.getItem('maerchen.weiter'); sessionStorage.removeItem('maerchen.weiter'); let neu = false, direkt = false;
  if (weiter !== null) { platzWaehlen(Number(weiter)); direkt = true; neu = !platzLesen(Number(weiter)); }
  else await new Promise<void>(ok => {
    const s = el('div', 'start', '<p>Tippe auf dein Lesezeichen.</p>', wurzel), p = el('div', 'plaetze', '', s); const los = () => { s.remove(); ok(); };
    const malen = () => { p.innerHTML = ''; PLAETZE.forEach((x, i) => { const d = platzLesen(i), z = el('div', 'fach', '', p), b = knopf(`<b>${x.zeichen}</b><span>${x.name}</span><small>${d ? `${wieVieleGerettet(d)} von ${STATIONEN.filter(q => q.an).length} Orten gerettet` : 'Neues Spiel'}</small>`, 'platz papier', () => { platzWaehlen(i); neu = !d; los(); }, z); b.dataset.platz = String(i); if (d) { const l = knopf('🗑️ Löschen', 'klein', () => loeschen(i), z); l.dataset.loeschen = String(i); l.setAttribute('aria-label', `Spielstand ${x.name} löschen`); } }); };
    // Erst nachfragen und den Zauberspruch zeigen, denn gelöscht ist gelöscht.
    const loeschen = (i: number) => { const n = platzLesen(i)?.fertig.length ?? 0, o = el('div', 'overlay', '', wurzel); platzWaehlen(i); const k = el('div', 'kasten papier', `<h2>${PLAETZE[i].zeichen} Spielstand „${PLAETZE[i].name}“ löschen?</h2><p>${n ? `Hier ${n === 1 ? 'ist schon ein Ort' : `sind schon ${n} Orte`} gerettet. ` : ''}Alles aus diesem Spiel verschwindet, auch Kleider und Geschenke. Das Märchen beginnt dann ganz von vorn.</p>${n ? `<p>Mit diesem Zauberspruch kannst du die geretteten Orte später zurückholen:</p>${codeHtml()}` : ''}`, o); k.setAttribute('role', 'alertdialog'); const r = el('div', 'knoepfe', '', k); knopf('Nein, behalten', 'haupt', () => o.remove(), r).dataset.behalten = ''; knopf('Ja, löschen', '', () => { neuBeginnen(i); o.remove(); malen(); }, r).dataset.weg = ''; };
    malen(); if (klasseNeu) el('p', 'neuefassung papier', `Eingestellt: ${klasseWorte(klasse) || 'das ganze Spiel'}`, s).setAttribute('role', 'status');
    knopf('🔑 Ich habe einen Zauberspruch', 'klein', () => { const o = el('div', 'overlay', '', wurzel), k = el('div', 'kasten papier', '', o); k.style.maxWidth = '860px'; codeEingeben(k, () => { o.remove(); sichern(); los(); }); knopf('Zurück', '', () => o.remove(), k).style.marginLeft = '12px'; const l = [0, 1, 2].find(i => !platzLesen(i)); if (l === undefined) el('p', '', `Achtung: Der Spielstand „${PLAETZE[2].name}“ wird dabei überschrieben.`, k); platzWaehlen(l ?? 2); }, s).dataset.spruch = ''; aktuellHalten();
  });
  truheVerbinden(r, () => welt); await figurFragen(); if (!platzLesen(spiel.platz)) sichern(); const bunt = gerettet('brunnen');
  if (weltDa && r) {
    const r0 = r, bereit = weltDa.then(async () => { anziehen(); GEGENDEN.tal.beleben(welt!.gegend, leitung()); weltVerbinden(welt!); pferdBereit(); await r0.compileAsync(welt!.szene, welt!.kamera); }); bereit.catch(() => {}); if (einstieg && !direkt) await einstieg.oeffnen(!neu); const s = el('div', 'schleier', '', wurzel); s.style.transition = 'opacity .7s'; s.style.opacity = '1'; const hinweis = setTimeout(() => el('p', 'gleich', 'Gleich geht es los …', s), 1200); await Promise.all([bereit, new Promise(f => setTimeout(f, 750))]); clearTimeout(hinweis); const w = welt!;
    r.setAnimationLoop(null); einstieg?.aufraeumen(); einstieg = null; r.shadowMap.autoUpdate = false; u.uPapier.value = 1; const e = w.gegend.eingaenge[bunt ? 'brunnen' : 'start']; w.setzen(e.x, e.z, e.blick); w.groesse(); const k = w.kamera.position.clone(), z = w.spieler.position.clone().add(new THREE.Vector3(0, 1.35, 0)); w.proBild.push(() => schilderSetzen()); w.kamera.updateMatrixWorld(); u.uKam.value.copy(w.kamera.matrixWorld); w.schattenBacken(); w.starten(); imSpiel = true; anwenden();
    w.steuerbar = false; s.style.opacity = '0'; setTimeout(() => s.remove(), 900);
    if (direkt || einstellungen.ruhig) await Promise.all([w.kameraFahrt(k, z, .1), w.verlauf(einstellungen.ruhig ? .3 : 3.8, t => { u.uPapier.value = 1 - t; })]); else await ausDenWolken(w, k, z); w.kameraFolgen(); w.steuerbar = true;
  } else {
    const zu = (id: string) => !klasse.offen && !istFertig(id);
    flach = new Flach([...BAUTEN.map(s => ({ id: s.id, ...s.karte, tun: () => void erleben(() => s.id === 'ziegenhof' && zu('brunnen') ? sprich(begegnungen.entdeckungen.torZu) : s.id === 'waldweg' && zu('ziegenhof') ? sprich(begegnungen.entdeckungen.waldtorZu) : s.id === 'knusperhaus' && zu('waldweg') ? sprich({ wer: 'Igelkind', text: begegnungen.igel.waldende[0] }) : s.id === 'raeuberhaus' && zu('knusperhaus') ? sprich({ wer: 'Igelkind', text: begegnungen.igel.knusperende[0] }) : s.id === 'turm' && zu('raeuberhaus') ? sprich({ wer: 'Igelkind', text: begegnungen.igel.raeuberende[0] }) : s.id === 'hecke' && zu('turm') ? sprich({ wer: 'Igelkind', text: begegnungen.igel.bergende[0] }) : s.id === 'schloss' && zu('hecke') ? sprich({ wer: 'Igel', text: begegnungen.igel.schlossZu[0] }) : besuchen(s), () => stationEnde(s)) })), { id: 'tauben', text: '🕊️ Tauben an der Mühle', x: .8, y: .56, tun: () => void erleben(() => { flach!.eng(true); return taubenBesuch(); }, () => flach!.eng(false)) }, ...([['pferd', '🐴 Pferd', .45, .74], ['fuchs', '🦊 Fuchs', .7, .66], ['reh', '🦌 Reh', .09, .62], ['esel', '🫏 Esel', .93, .66], ['kuh', '🐄 Kuh', .1, .88], ['kater', '🐈 Kater in der Mühle', .8, .44], ['eule', '🦉 Eule', .08, .28], ['ente', '🦆 Ente', .57, .52]] as const).map(([id, text, x, y]) => ({ id, text, x, y, tun: () => void erleben(() => { flach!.eng(true); if (id === 'ente' && !istFertig('knusperhaus')) return sprich(begegnungen.entdeckungen.ente); if (id === 'eule' && !istFertig('waldweg')) return sprich({ wer: 'Eule', text: begegnungen.waldGrau }); if (istFertig('brunnen') && id === 'kater') return stiefelSuchen(null).then(() => tierBesuch(id, { sicht: async () => {}, freut() {} })); return istFertig('brunnen') ? tierBesuch(id, { sicht: async () => {}, freut() {} }) : sprich({ wer: TIERMAERCHEN[id].wer, text: begegnungen.tiereGrau }); }, () => flach!.eng(false)) })), { id: 'grossmutter', text: '👵 Großmutters Haus', x: .28, y: .24, tun: () => void erleben(() => { flach!.eng(true); return istFertig('waldweg') ? grossmutter({ ansicht: async (_n, panel) => flach!.eng(panel || true), redet() {}, freut() {} }) : sprich({ wer: 'Rotkäppchen', text: begegnungen.waldGrau }); }, () => flach!.eng(false)) }, { id: 'hexenhaus', text: '🍪 Im Knusperhaus', x: .5, y: .62, tun: () => void erleben(() => { flach!.eng(true); return istFertig('knusperhaus') ? hexenhaus({ ansicht: async () => flach!.eng(true), redet() {}, freut() {} }) : sprich(begegnungen.entdeckungen.knuspertuer); }, () => flach!.eng(false)) }, { id: 'raeubernacht', text: '🐈 Im Räuberhaus', x: .86, y: .84, tun: () => void erleben(() => { flach!.eng(true); return istFertig('raeuberhaus') ? raeubernacht({ ansicht: async () => flach!.eng(true), redet() {}, szene: async () => {} }) : sprich({ wer: 'Katze', text: RAEUBERNACHT.grau }); }, () => flach!.eng(false)) }, { id: 'schneiderlein', text: '🧵 Schneiderlein', x: .86, y: .92, tun: () => void erleben(() => { flach!.eng(true); return istFertig('knusperhaus') ? schneiderlein({ sicht: async () => {}, freut() {} }) : sprich({ wer: SCHNEIDERLEIN.wer, text: SCHNEIDERLEIN.grau }); }, () => flach!.eng(false)) }, { id: 'schlosshof', text: '💤 Im Schlosshof', x: .62, y: .27, tun: () => void erleben(() => { flach!.eng(true); return istFertig('hecke') ? schlosshof({ ansicht: async () => flach!.eng(true), redet() {}, stufe() {} }) : sprich(SCHLOSSHOF.grau); }, () => flach!.eng(false)) }, { id: 'turmzimmer', text: '🔍 Im Turmzimmer', x: .86, y: .2, tun: () => void erleben(() => { flach!.eng(true); return istFertig('turm') ? turmzimmer({ ansicht: async () => flach!.eng(true), redet() {}, stufe() {} }) : sprich({ wer: 'Rapunzel', text: TURMZIMMER.grau }); }, () => flach!.eng(false)) }, { id: 'zwerge', text: '⛏️ Sieben Zwerge', x: .86, y: .27, tun: () => void erleben(() => { flach!.eng(true); return istFertig('raeuberhaus') ? zwerge({ sicht: async () => {}, freut() {} }) : sprich({ wer: ZWERGE.wer, text: ZWERGE.grau }); }, () => flach!.eng(false)) }, { id: 'mahlwerk', text: '⚙️ Müllerrätsel', x: .8, y: .365, tun: () => void erleben(() => { flach!.eng(true); return istFertig('brunnen') ? mahlwerk({ sicht: async () => {}, schritt: async () => {}, freut() {} }) : sprich({ wer: mahltexte.wer, text: mahltexte.grau }); }, () => flach!.eng(false)) }, { id: 'waldfee', text: WALDSUCHE.knopf.replace('Mit der Waldfee sprechen', 'Waldfee'), x: .41, y: .32, tun: () => void erleben(() => { flach!.eng(true); return waldfee({ sicht: async () => {}, freut() {} }); }, () => flach!.eng(false)) }, { id: 'igel', text: '🦔 Igel', x: .55, y: .88, tun: () => void erleben(async () => { flach!.eng(true); await igelSpricht(istFertig('turm') ? 'bergende' : istFertig('raeuberhaus') ? 'raeuberende' : istFertig('knusperhaus') ? 'knusperende' : istFertig('waldweg') ? 'waldende' : istFertig('ziegenhof') ? 'wald' : istFertig('brunnen') ? 'tor' : 'brunnen'); }, () => flach!.eng(false)) }]);
    for (const s of BAUTEN) buehneAnmelden(s.id, new FlachBuehne(flach, s.id)); tauben = new Tauben(null); const f = () => { schilderSetzen(); requestAnimationFrame(f); }; f();
  }
  if (import.meta.env.DEV || new URLSearchParams(location.search).has('pruefung')) Object.assign(window, { w: welt, THREE, spielfigur, ModellFigur, grimm, tierfiguren, schenken, spiel, menue, reisen, merken, BAUTEN, spielen, erleben, buehneAnmelden, FlachBuehne, flach });
  leisteBauen(); const orte = STATIONEN.filter(s => gerettet(s.id)).map(s => s.titel), t = begegnungen.igel;
  const lernt = !spiel.stand.gesehen.includes('lernen') && !spiel.stand.fertig.length;
  if (lernt) { if (!spiel.stand.gesehen.includes('igel')) await erleben(() => igelEinfuehrung(welt), frei); if (welt) laufenLernen(welt, f => { void erleben(f, frei); }); } else await erleben(() => sprich({ wer: 'Igel', text: orte.length ? fuellen(t.zurueck[0], { geschafft: orte.join(', ') }) : t.zurueckLeer[0] }), frei);
}
void start().catch(e => { console.error(e); laden.innerHTML = 'Das Buch klemmt.<br>Bitte lade die Seite neu.'; laden.style.opacity = '1'; wurzel.append(laden); });
