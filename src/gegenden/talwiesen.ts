// Die Talwiesen: Brunnen, Bach, Brücke, Mühle von außen, Tor.
import * as THREE from 'three';
import begegnungen from '../inhalte/begegnungen.yaml';
import { kenntMaerchen } from '../begegnungen/tiermaerchen';
import { TAUBEN_ORT } from '../begegnungen/tauben';
import { istFertig, spiel } from '../kern/spielstand';
import { besuchen, buehneAnmelden, stationEnde } from '../stationen/ablauf';
import { BAUTEN } from '../stationen';
import { schild, weg } from '../ui/ui';
import { hase } from '../welt/figuren';
import { bauen, kasten, kegel, kugel, walze } from '../welt/formen';
import { Gegend } from '../welt/gegend';
import { farbMat, u } from '../welt/material';
import { BACH, gelaende, hoehe, ORTE, talBauen, WEG } from '../welt/tal';
import { tiereLaden } from '../welt/tiere';
import { tiereAufstellen } from './taltiere';
import { igelAufstellen, pferdZiel, zielBauer, type Bauplan, type Leitung } from './leitung';

function koerper(g: Gegend, t: Awaited<ReturnType<typeof talBauen>>) {
  const p = g.physik, b = gelaende(); p.boden(b.p, b.i);
  for (const h of t.hindernisse) if (Math.hypot(h.x * .95, (h.z + 8) * .82) < 96) p.saeule(h.x, hoehe(h.x, h.z), h.z, h.r);
  for (const q of t.quader) p.kasten(q.x, hoehe(q.x, q.z) + q.h / 2 - .5, q.z, q.hx, q.h / 2 + .5, q.hz, { d: q.d, art: q.haus ? 'haus' : 'wand' });
  // Brücke: gewölbte Lauffläche mit Auffahrten und Geländern
  const { x: bx, y: bz } = ORTE.bruecke, e = 6.6, v: number[] = [], f: number[] = [], n = 26; for (let i = 0; i <= n; i++) { const z = -e + 2 * e * i / n, a = Math.abs(z), s = Math.sign(z) * e, y = a <= 5 ? .28 + .62 * (1 - (z / 5) ** 2) : .28 + (hoehe(bx, bz + s) - .06 - .28) * (a - 5) / (e - 5); v.push(bx - 1.7, y, bz + z, bx + 1.7, y, bz + z); if (i < n) { const k = i * 2; f.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } } p.boden(new Float32Array(v), new Uint32Array(f));
  for (const s of [-1, 1]) { p.kasten(bx + s * 1.72, .6, bz, .1, 1.6, 5.4); p.kasten(bx + s * 3.1, 0, bz, 1.4, 1.6, 2.4); }
  // Tiefes Wasser: Bis zur Hüfte darf man hinein, hindurch geht es nur über die Brücke.
  for (let i = 1; i < BACH.length; i++) { const a = BACH[i - 1], c = BACH[i], x = (a.x + c.x) / 2, z = (a.y + c.y) / 2; if (Math.abs(x) > 104 || Math.abs(x - bx) < 3.2) continue; p.kasten(x, 0, z, a.distanceTo(c) / 2 + .4, 2.4, 1.9, { d: -Math.atan2(c.y - a.y, c.x - a.x) }); }
  // Neben dem Tor ist das Tal zu Ende
  p.kasten(-60, 2, -81, 30.2, 12, .5); p.kasten(41, 2, -79, 43.2, 12, .5);
  // Der Rand der Welt
  for (let i = 0; i < 80; i++) { const w = i / 80 * Math.PI * 2, x = Math.cos(w) * 92.6, z = Math.sin(w) * 107.3 - 8; p.kasten(x, hoehe(x, z), z, .5, 12, 4.8, { d: Math.atan2(Math.sin(w) * 92.6, Math.cos(w) * 107.3) * -1 }); }
  p.fertig();
}
async function bauenTal() {
  const [t] = await Promise.all([talBauen(import.meta.env.BASE_URL), tiereLaden(import.meta.env.BASE_URL)]), g = new Gegend('tal'); g.gruppe = t.gruppe; g.hoehe = hoehe; koerper(g, t); g.weg = WEG;
  // Ans andere Ufer geht es über die Brücke.
  const { x: bx, y: bz } = ORTE.bruecke, bachZ = (x: number) => { let i = 1; while (i < BACH.length - 1 && BACH[i].x < x) i++; const a = BACH[i - 1], c = BACH[i]; return a.y + (c.y - a.y) * THREE.MathUtils.clamp((x - a.x) / (c.x - a.x), 0, 1); }, seite = (p: THREE.Vector3) => p.z > bachZ(p.x) ? 1 : -1, kopf = (s: number) => new THREE.Vector3(bx, hoehe(bx, bz + s * 7.2), bz + s * 7.2);
  g.wege.uebergaenge = (a, b) => { const von = seite(a), nach = seite(b); if (von === nach) return []; return Math.abs(a.x - bx) < 1.7 && Math.abs(a.z - bz) < 7 ? [kopf(nach)] : [kopf(von), kopf(nach)]; };
  g.eingaenge = { start: { x: ORTE.start.x, z: ORTE.start.y, blick: Math.PI - .15 }, brunnen: { x: -1, z: 11, blick: Math.PI }, muehle: { x: 32.4, z: -41.6, blick: -.45 }, weide: { x: 6.5, z: 14.5, blick: -.9 }, tor: { x: ORTE.tor.x + .5, z: ORTE.tor.y + 4.2, blick: .3 } };
  g.aktualisieren = (k, dt, ruhe) => t.aktualisieren(k, dt, ruhe); g.schattenModus = an => t.schattenModus(an); g.dichte = n => t.dichte(n); g.farbe = v => { (t.himmel.material as THREE.ShaderMaterial).uniforms.uFarbe.value = v; t.leben.visible = v > 0; };
  return g;
}
function beleben(g: Gegend, l: Leitung) {
  const w = l.w, ziel = zielBauer(g, l), E = begegnungen.entdeckungen, bunt = () => istFertig('brunnen'); for (const x of u.uWellen.value) x.z = -50; g.farbe!(0); if (bunt()) void w.farbwelle(0, 1, 5, 78, true);
  for (const s of BAUTEN) if (s.gegend === g.id) g.aufraeumer.push(buehneAnmelden(s.id, s.buehne(w, g)));
  l.tauben.anmelden(g); g.fadenZiel = () => !bunt() ? ORTE.brunnen : !spiel.stand.gesehen.includes('tauben') ? new THREE.Vector2(TAUBEN_ORT.x, TAUBEN_ORT.z) : ORTE.tor;
  // Der Igel ist immer schon da
  igelAufstellen(g, l, [['start', -1.8, 56.4, -.75], ['brunnen', -3.4, 9.2, .5], ['muehle', 25.6, -36, -.5], ['tor', -12.6, -75.6, .6]]);
  const brunnen = BAUTEN[0]; ziel('brunnen', 2.9, 6.4, () => bunt() ? '👑 Am Brunnen' : '👑 Mit der Prinzessin sprechen', 3.4, 1.7, .9, () => l.erleben(() => besuchen(brunnen), () => stationEnde(brunnen)));
  ziel('tauben', TAUBEN_ORT.x, TAUBEN_ORT.z, '🕊️ Zu den Tauben', 3.6, 2.2, .5, () => l.erleben(() => l.tauben.besuch(), () => l.tauben.ende()));
  tiereAufstellen(g, l); pferdZiel(g, l);
  const torZu = l.entdeckung(() => E.torZu); ziel('tor', ORTE.tor.x, ORTE.tor.y + .7, () => bunt() ? '🐐 Durch das Tor zum Ziegenhof' : '🚪 Am Tor rütteln', 3.4, 2, 1.6, () => bunt() ? l.reisen('hof', 'tal') : torZu());
  // Wegweiser
  const weiser = new THREE.Mesh(bauen([{ g: walze(.08, .11, 2.5, 8), f: '#8c5f38', p: [0, 1.25, 0] }, { g: kasten(1.3, .32, .07), f: '#b98852', p: [.35, 2.15, .06], r: [0, 0, .05] }, { g: kasten(1.2, .3, .07), f: '#a87848', p: [.4, 1.72, .06], r: [0, .3, -.06] }, { g: kegel(.18, .22, 8), f: '#a8584a', p: [0, 2.6, 0] }, { g: kasten(.8, .035, .02), f: '#4a2d18', p: [.35, 2.16, .1], r: [0, 0, .05] }, { g: kasten(.7, .035, .02), f: '#4a2d18', p: [.41, 1.73, .1], r: [0, .3, -.06] }]), farbMat()); weiser.position.set(1.6, hoehe(1.6, 48.5), 48.5); g.gruppe.add(weiser); ziel('wegweiser', 1.6, 48.5, '🪧 Wegweiser lesen', 2.6, 1.1, 1.5, l.entdeckung(() => E.wegweiser)); g.physik.saeule(1.6, hoehe(1.6, 48.5), 48.5, .25);
  // Vogelscheuche
  const vs = new THREE.Mesh(bauen([{ g: walze(.05, .06, 2.1, 7), f: '#7a5535', p: [0, 1.05, 0] }, { g: walze(.045, .045, 1.9, 7), f: '#7a5535', p: [0, 1.4, 0], r: [0, 0, 1.57] }, { g: kasten(.62, .8, .34), f: '#5f82a8', f2: '#486789', p: [0, 1.15, 0] }, { g: kasten(.55, .26, .26), f: '#5f82a8', p: [-.55, 1.42, 0] }, { g: kasten(.55, .26, .26), f: '#5f82a8', p: [.55, 1.42, 0] }, { g: kugel(.26), f: '#ecd39b', p: [0, 1.85, 0] }, { g: walze(.42, .46, .05, 14), f: '#c99a45', p: [0, 2.02, 0] }, { g: kegel(.27, .42, 12), f: '#d9ab52', p: [0, 2.24, 0] }, ...[-1, 1].flatMap(s => [{ g: kugel(.035), f: '#33211a', p: [s * .09, 1.9, .23] as [number, number, number] }, { g: kegel(.09, .3, 6), f: '#e3c15f', p: [s * .92, 1.4, 0] as [number, number, number], r: [0, 0, s * 1.57] as [number, number, number] }]), { g: kasten(.16, .02, .02), f: '#a34a3d', p: [0, 1.75, .245] }, { g: kasten(.2, .2, .02), f: '#c8443c', p: [.12, 1.05, .18], r: [0, 0, .3] }]), farbMat()); vs.position.set(12.6, hoehe(12.6, 27), 27); vs.rotation.y = -.7; g.gruppe.add(vs); g.proBild.push(() => { vs.rotation.z = Math.sin(u.uZeit.value * 1.1) * .035; }); g.physik.saeule(12.6, hoehe(12.6, 27), 27, .4); ziel('vogelscheuche', 12.6, 27, '🎩 Vogelscheuche ansprechen', 3.2, 1.2, 1.3, l.entdeckung(() => bunt() ? E.vogelscheucheBunt : E.vogelscheuche));
  ziel('linde', -5.6, -2.6, '🌳 In die Linde schauen', 2.6, 1.6, 2, l.entdeckung(() => E.linde)); ziel('schafe', -14.6, 14.6, '🐑 Zu den Schafen', 5, 2.6, .6, l.entdeckung(() => E.schafe), bunt);
  const lauschen = l.entdeckung(() => E.muehle); ziel('muehle', 33.4, -43.4, () => bunt() ? '🚪 In die Mühle gehen' : '🚪 An der Mühlentür lauschen', 2.6, 1.3, 1.2, () => bunt() ? l.reisen('muehle', 'tuer') : lauschen());
  // Der Hase rennt ab und zu vorbei
  const h = g.figur(hase(), 0, 90, 0, undefined, false); h.visible = false; h.userData.starr = true; let warteH = 16, lauf = -1; const von = new THREE.Vector2(), nach = new THREE.Vector2(); g.proBild.push(dt => { if (lauf < 0) { warteH -= w.steuerbar ? dt : 0; if (warteH < 0) { warteH = 42 + Math.random() * 25; lauf = 0; const p = w.spieler.position, k = w.kamera.position, v = new THREE.Vector2(p.x - k.x, p.z - k.z).normalize(), m = new THREE.Vector2(p.x, p.z).addScaledVector(v, 7), q = new THREE.Vector2(-v.y, v.x); von.copy(m).addScaledVector(q, -20); nach.copy(m).addScaledVector(q, 20).addScaledVector(v, 6); h.visible = true; const s = schild('Hechel, hechel!', 'ruf', () => (h.visible ? w.bildschirm(h.position.clone().add(new THREE.Vector3(0, 1.5, 0))) : null)); setTimeout(() => weg(s), 3600); } return; } lauf += dt / 4.6; const t = Math.min(1, lauf), x = von.x + (nach.x - von.x) * t, z = von.y + (nach.y - von.y) * t; h.position.set(x, hoehe(x, z) + Math.abs(Math.sin(t * 46)) * .38, z); h.rotation.y = Math.atan2(nach.x - von.x, nach.y - von.y); h.tempo = 5; if (t >= 1) { h.visible = false; lauf = -1; } });
  // Ein Schild am Weg und eine Stimme hinter der Tür laden in die Mühle ein.
  const tafel = document.createElement('canvas'); tafel.width = 512; tafel.height = 224; const q = tafel.getContext('2d')!; q.fillStyle = '#b98852'; q.fillRect(0, 0, 512, 224); q.strokeStyle = '#6a4427'; q.lineWidth = 16; q.strokeRect(8, 8, 496, 208); q.fillStyle = '#3a2417'; q.textAlign = 'center'; q.font = '700 84px Almendra, serif'; q.fillText('Mühle', 256, 98); q.font = '700 52px Almendra, serif'; q.fillText('Tritt ein!', 256, 172); const bild = new THREE.CanvasTexture(tafel); bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 4;
  const sx = 31.3, sz = -43.2, sh = hoehe(sx, sz), pfahl = new THREE.Mesh(bauen([{ g: walze(.07, .09, 1.9, 8), f: '#7a5535', p: [0, .95, -.06] }, { g: kasten(1.36, .66, .06), f: '#8c5f38', p: [0, 1.5, -.02] }, { g: kasten(1.5, .08, .2), f: '#a8584a', p: [0, 1.87, 0] }]), farbMat()), flaeche = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .57), farbMat({}, { map: bild })); flaeche.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3)); flaeche.position.set(0, 1.5, .02); pfahl.add(flaeche); pfahl.position.set(sx, sh, sz); pfahl.rotation.y = -.45; g.gruppe.add(pfahl); g.physik.saeule(sx, sh, sz, .3, 2);
  const tuer = new THREE.Vector3(33.4, 0, -43.4); let miau = false; g.proBild.push(() => { const d = tuer.distanceTo(w.spieler.position); if (d > 18) miau = false; if (!miau && d < 9 && w.bildschirm(tuer)?.vorn !== false && Math.abs((w.bildschirm(tuer)?.x ?? -1e4) / innerWidth - .5) < .5 && bunt() && w.steuerbar && !l.beschaeftigt() && !kenntMaerchen('kater')) { miau = true; const s = schild(begegnungen.muehlenruf, 'ruf', () => w.bildschirm(new THREE.Vector3(33.6, hoehe(33.6, -44) + 2.9, -44))); setTimeout(() => weg(s), 4200); } });
  let schritt = 0; g.proBild.push(dt => { schritt += w.spieler.tempo * dt; if (schritt > 1.5) { schritt = 0; const p = w.spieler.position; if (p.y < -.8) w.funkeln(p.clone(), 5, 1); } });
  g.physik.fertig();
}
export const talwiesen: Bauplan = { bauen: bauenTal, beleben };
