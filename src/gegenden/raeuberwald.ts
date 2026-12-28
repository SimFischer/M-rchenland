// Der Räuberwald bei Nacht: Station 5, das Schneiderlein und viele Entdeckungen. Nach der Rettung ist der Weg zu den Zauberbergen frei.
import * as THREE from 'three';
import { SCHNEIDERLEIN } from '../begegnungen/schneiderlein';
import begegnungen from '../inhalte/begegnungen.yaml';
import { istFertig, spiel } from '../kern/spielstand';
import { BAUTEN } from '../stationen';
import { besuchen, buehneAnmelden, stationEnde } from '../stationen/ablauf';
import type { Raeuberhaus3D } from '../stationen/raeuberhaus-bild';
import { schild, sprich, warte, weg } from '../ui/ui';
import { bauen, kugel, kegel, walze } from '../welt/formen';
import { Gegend } from '../welt/gegend';
import { tiereLaden } from '../welt/tiere';
import { farbMat, u } from '../welt/material';
import { schneiderlein } from '../welt/grimmfiguren';
import { RHAUS } from '../welt/raeuberhaus';
import { RAEUBERWEG, raeuberGelaende, raeuberHoehe, raeuberwaldBauen, RW, type Raeuberwald } from '../welt/raeuberwald';
import { igelAufstellen, pferdZiel, zielBauer, type Bauplan, type Leitung } from './leitung';
import { erzaehlerAufstellen } from './taltiere';
import { waldtiere } from './waldtiere';

async function bauenWald() {
  const [t] = await Promise.all([raeuberwaldBauen(import.meta.env.BASE_URL), tiereLaden(import.meta.env.BASE_URL)]), g = new Gegend('raeuberwald'), p = g.physik, b = raeuberGelaende(); g.gruppe = t.gruppe; g.hoehe = raeuberHoehe; g.weg = RAEUBERWEG; g.gruppe.userData.wald = t; const h = raeuberHoehe;
  p.boden(b.p, new Uint32Array(b.i)); for (const q of t.hindernisse) p.saeule(q.x, h(q.x, q.z), q.z, q.r); for (const q of t.quader) p.kasten(q.x, h(q.x, q.z) + q.h / 2 - .5, q.z, q.hx, q.h / 2 + .5, q.hz, { d: q.d, art: q.haus ? 'haus' : 'wand' });
  for (let i = 0; i < 40; i++) { const w = i / 40 * Math.PI * 2, x = Math.cos(w) * RW.rand, z = Math.sin(w) * RW.rand; p.kasten(x, h(x, z), z, .5, 12, 2.4, { d: -w }); } p.kasten(-24.4, 2, 4, .5, 8, 9); g.gruppe.userData.sperre = p.kasten(RW.ende.x, 2, RW.ende.y, 1.1, 2.4, 3); p.fertig();
  g.eingaenge = { wald: { x: -17.4, z: 4.6, blick: 1.6 }, raeuberhaus: { x: -1.5, z: 3.7, blick: 2.4 }, haus: { x: RW.haus.x + RHAUS.tx, z: RW.haus.y + 5, blick: -.4 }, weide: { x: -18.4, z: 6.4, blick: 1.7 }, berge: { x: 18.6, z: -.2, blick: -1.4 } };
  g.aktualisieren = (k, dt) => t.aktualisieren(k, dt); g.dichte = n => t.dichte(n); g.farbe = v => { (t.himmel.material as THREE.ShaderMaterial).uniforms.uFarbe.value = v; }; return g;
}
function beleben(g: Gegend, l: Leitung) {
  const w = l.w, ziel = zielBauer(g, l), E = begegnungen.entdeckungen, bunt = () => istFertig('raeuberhaus'), station = BAUTEN.find(s => s.id === 'raeuberhaus')!, rw: Raeuberwald = g.gruppe.userData.wald, h = raeuberHoehe;
  // Mondnacht. Beim Verlassen gilt wieder das alte Licht.
  const f = w.szene.fog as THREE.Fog, H = w.himmelslicht, S = w.sonne, alt = [f.near, f.far, f.color.getHex(), H.color.getHex(), H.groundColor.getHex(), S.color.getHex(), S.intensity, H.intensity] as const;
  f.near = 16; f.far = 70; f.color.set('#56608f'); H.color.set('#cdd3f2'); H.groundColor.set('#9c93a2'); H.intensity = 2.2; S.color.set('#e6e6fb'); S.intensity = 1.9;
  g.aufraeumer.push(() => { f.near = alt[0]; f.far = alt[1]; f.color.setHex(alt[2]); H.color.setHex(alt[3]); H.groundColor.setHex(alt[4]); S.color.setHex(alt[5]); S.intensity = alt[6]; H.intensity = alt[7]; });
  for (const x of u.uWellen.value) x.z = -50; g.farbe!(0); if (bunt()) void w.farbwelle(0, RW.haus.x, 0, 90, true);
  const b = station.buehne(w, g) as Raeuberhaus3D; g.aufraeumer.push(buehneAnmelden('raeuberhaus', b)); g.fadenZiel = () => !bunt() ? new THREE.Vector2(.4, 1.6) : !spiel.stand.gesehen.includes('raeubernacht') ? new THREE.Vector2(RW.haus.x + RHAUS.tx, RW.haus.y + 3.6) : RW.ende;
  igelAufstellen(g, l, [['raeuberwald', -18.4, 1.9, 1], ['raeuberende', 20.2, 1.4, -1.4]]); pferdZiel(g, l);
  const mitte = new THREE.Vector3(); g.ziele.push({ id: 'raeuberhaus', text: () => bunt() ? '🫏 Zu den Stadtmusikanten' : '🫏 Mit den Tieren sprechen', radius: 1.7, naehe: 3.8, pos: () => mitte.copy(b.ort()).setY(b.ort().y + .9), aktiv: () => !l.beschaeftigt(), aktion: () => l.erleben(() => besuchen(station), () => stationEnde(station)) });
  ziel('zumKnusperwald', RW.tor.x + .8, RW.tor.y, '🚪 Zurück zum Knusperhaus', 3, 2, 1.6, () => l.reisen('knusperwald', 'raeuber'));
  const zu = l.entdeckung(() => E.raeubertuer); ziel('raeubertuer', RW.haus.x + RHAUS.tx, RW.haus.y + RHAUS.t + .3, () => bunt() ? '🚪 Ins Räuberhaus gehen' : '🚪 An der Räubertür lauschen', 2.2, 1, 1.1, () => bunt() ? l.reisen('raeuberstube', 'tuer') : zu());
  ziel('zumBerg', RW.ende.x + 1.2, RW.ende.y, '🚪 In die Zauberberge gehen', 3.2, 2, 1.6, () => l.reisen('zauberberge', 'raeuber'), bunt); let offen: boolean | null = null; g.proBild.push(() => { if (offen === bunt()) return; offen = bunt(); rw.sperre.visible = !offen; g.physik.schalten(g.gruppe.userData.sperre, !offen); g.wege.leeren(); });
  /** Kamerafahrt, danach geschieht etwas, danach spricht jemand. */
  const schau = (k: THREE.Vector3, z: THREE.Vector3, tun: () => Promise<void> | void, zeile: () => any, d = 1.2, ohneKind = false) => () => l.erleben(async () => { w.steuerbar = false; w.halt(); if (ohneKind) w.spieler.visible = false; await w.kameraFahrt(k, z, d); await tun(); await sprich(zeile(), 'Aha!'); });
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, h(x, z) + y, z), ruf = (t: string, p: THREE.Vector3, d: number) => { const s = schild(t, 'ruf', () => w.bildschirm(p)); setTimeout(() => weg(s), d * 1000); };
  // Schneiderlein mit Tisch, Marmeladenbrot und sieben Fliegen
  { const { x, y: z } = RW.schneider, q = g.figur(schneiderlein(), x, z, 2.2), sicht = async (panel: boolean) => { w.steuerbar = false; w.halt(); w.spieler.visible = false; w.versatzZiel = panel ? .47 : 0; await w.kameraFahrt(V(x + 3.6, 1.7, z - 1.9), V(x + .3, 1, z + .2), 1.1); }; q.userData.starr = true;
    ziel('schneiderlein', x, z, SCHNEIDERLEIN.knopf, 2.8, .8, 1, () => l.erleben(async () => { q.redet = 3; await l.schneiderlein({ sicht, freut: () => { q.jubel = 1.4; w.funkeln(V(x, 1.3, z), 26, 1.8); } }); }));
    ziel('marmeladenbrot', x + 2.3, z + .1, '🍓 Marmeladenbrot ansehen', 1.7, .5, .9, schau(V(x + 2.7, 1.9, z - 1), V(x + 1.3, .85, z + .55), async () => { rw.fliegen(true); await warte(1); }, () => E.marmeladenbrot, 1.2, true)); g.proBild.push(() => { if (!l.beschaeftigt()) rw.fliegen(false); }); }
  // Lagerfeuer zum Anzünden
  { const { x, y: z } = RW.feuer; ziel('lagerfeuer', x, z, () => rw.flammenAn() ? '🔥 Lagerfeuer löschen' : '🔥 Lagerfeuer anzünden', 2.6, 1, .5, () => { const an = !rw.flammenAn(); schau(V(x + 2.8, 2, z + 4), V(x, .7, z), async () => { rw.flammen(an); if (an) w.funkeln(V(x, .9, z), 60, 2.6); await warte(.9); }, () => an ? E.lagerfeuer : E.lagerfeuerAus)(); }); }
  // Der Echofelsen wirft die Rede zurück
  { const { x, y: z } = RW.echo; ziel('echofelsen', x, z + 3.4, '🗣️ Den Felsen rufen', 2.8, 1.6, 1.4, () => l.erleben(async () => { w.steuerbar = false; w.halt(); const s = w.spieler.position; w.spieler.rotation.y = Math.atan2(x - s.x, z - s.z); await w.kameraFahrt(V(x + 1.6, 2.6, z + 8.6), V(x, 1.9, z + 1), 1.2); w.spieler.jubel = 1; for (const [i, t] of (E.echorufe as string[]).entries()) { const p = i ? V(x + (i - 2) * 1.7, 4.4 - Math.abs(i - 2) * .7, z - .1) : s.clone().setY(s.y + 2.1); ruf(t, p, 2.6 - i * .2); if (i === 1) rw.fledermaeuse(); await warte(.75); } await warte(.8); await sprich(E.echofelsen, 'Aha!'); })); }
  // Beutehöhle
  { const { x, y: z } = RW.hoehle; ziel('beutehoehle', x, z + .9, '💰 In die Höhle schauen', 2.6, 1.2, .8, schau(V(x + .5, 1.9, z + 2.9), V(x, -.1, z + .1), async () => { w.funkeln(V(x, .9, z), 90, 3); await warte(1); }, () => E.beutehoehle, 1.2, true)); }
  // Ausguck: die Kamera klettert auf den Baum und blickt zum Räuberhaus
  { const { x, y: z } = RW.ausguck; ziel('ausguck', x - .6, z - 1.2, '🪜 Auf den Ausguck klettern', 2.6, 1.3, 1.4, () => l.erleben(async () => { w.steuerbar = false; w.halt(); w.spieler.visible = false; await w.kameraFahrt(V(x - 2.8, 1.8, z - 3), V(x, 3, z), .9); await w.kameraFahrt(V(x - 1.4, 7.9, z - 1.3), V(x - 3.2, 7.2, z - 4.2), 1.8); await w.kameraFahrt(V(x - 1.6, 8.3, z - 1.5), new THREE.Vector3(RW.haus.x, rw.hausBoden + 2.4, RW.haus.y + 2), 1.4); await sprich(E.ausguck, 'Aha!'); })); }
  ziel('bremen', RW.schild.x, RW.schild.y, '🪧 Wegweiser lesen', 2.6, .9, 1.5, schau(V(RW.schild.x - .5, 2, RW.schild.y + 3.6), V(RW.schild.x, 1.15, RW.schild.y), () => {}, () => E.bremen, 1.1, true));
  // Nach der Flucht: Der Geldbeutel, den die Räuber verloren haben
  { const { x, y: z } = RW.beutel, m = new THREE.Mesh(bauen([{ g: kugel(.24, 14, 10), f: '#a8583a', f2: '#6f3626', p: [0, .2, 0], s: [1.1, .85, 1] }, { g: kegel(.15, .22, 10), f: '#a8583a', p: [.16, .38, 0], r: [Math.PI, 0, .5] }, ...[0, 1, 2, 3, 4, 5].map(i => ({ g: walze(.075, .075, .025, 10), f: '#ffd45e', f2: '#d99a2e', p: [.4 + i * .11, .03, Math.sin(i * 2.4) * .16] as [number, number, number], r: [0, i, 0] as [number, number, number] }))]), farbMat()); m.position.set(x, h(x, z), z); m.castShadow = true; g.gruppe.add(m); let bald = 1; g.proBild.push(dt => { m.visible = bunt(); if (m.visible && (bald -= dt) < 0) { bald = 1.6; w.funkeln(V(x, .4, z), 4, .8); } }); m.visible = bunt(); ziel('geldbeutel', x, z, '👛 Geldbeutel ansehen', 2.2, .6, .3, schau(V(x - 1.2, 1.6, z + 2), V(x + .3, .1, z), () => {}, () => E.geldbeutel, 1.1, true), bunt); }
  erzaehlerAufstellen(g, l, 'esel', 9.5, 4.6, 3.03, bunt); waldtiere(g, l, [[-9, 9], [8, 8.5], [18, 6], [-15, -2], [9, -9]], bunt); g.proBild.push(() => rw.zauber(bunt())); g.physik.fertig();
}
export const raeuberwald: Bauplan = { bauen: bauenWald, beleben };
