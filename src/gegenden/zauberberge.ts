// Die Zauberberge in der Abendsonne: Station 6, die sieben Zwerge und viele Entdeckungen. Hinter dem Dornentor beginnt der Weg zu Dornröschens Schloss.
import * as THREE from 'three';
import { ZWERGE } from '../begegnungen/zwerge';
import begegnungen from '../inhalte/begegnungen.yaml';
import { gerettet, istFertig, spiel, STATIONEN } from '../kern/spielstand';
import { BAUTEN } from '../stationen';
import { besuchen, buehneAnmelden, stationEnde } from '../stationen/ablauf';
import type { Turm3D } from '../stationen/turm-bild';
import { fuellen, sprich, warte } from '../ui/ui';
import { frauHolle, hansImGlueck, zwerg } from '../welt/grimmfiguren';
import { Gegend } from '../welt/gegend';
import { tiereLaden } from '../welt/tiere';
import { u } from '../welt/material';
import { BERGWEG, bergGelaende, bergHoehe, ZB, zauberbergeBauen, type Zauberberge } from '../welt/zauberberge';
import { igelAufstellen, pferdZiel, zielBauer, type Bauplan, type Leitung } from './leitung';
import { erzaehlerAufstellen } from './taltiere';
import { waldtiere } from './waldtiere';

async function bauenBerge() {
  const [t] = await Promise.all([zauberbergeBauen(import.meta.env.BASE_URL), tiereLaden(import.meta.env.BASE_URL)]), g = new Gegend('zauberberge'), p = g.physik, b = bergGelaende(), h = bergHoehe; g.gruppe = t.gruppe; g.hoehe = h; g.weg = BERGWEG; g.gruppe.userData.berge = t;
  p.boden(b.p, new Uint32Array(b.i)); for (const q of t.hindernisse) p.saeule(q.x, h(q.x, q.z), q.z, q.r); for (const q of t.quader) p.kasten(q.x, h(q.x, q.z) + q.h / 2 - .5, q.z, q.hx, q.h / 2 + .5, q.hz, { d: q.d, art: q.haus ? 'haus' : 'wand' });
  for (let i = 0; i < 40; i++) { const w = i / 40 * Math.PI * 2, x = Math.cos(w) * ZB.rand, z = Math.sin(w) * ZB.rand; if (z > -20) p.kasten(x, h(x, z), z, .5, 12, 2.4, { d: -w }); } p.kasten(-24.4, 2, 9, .5, 8, 9); p.kasten(24.6, 2, 0, .5, 8, 9); g.gruppe.userData.dornenkoerper = p.kasten(ZB.ende.x + .3, h(ZB.ende.x, ZB.ende.y) + 1.5, ZB.ende.y, 1.2, 2, 2.4); p.fertig();
  g.kamera = { abstand: 5.4, neigung: .1 }; g.eingaenge = { raeuber: { x: -18.4, z: 9.4, blick: 2.05 }, turm: { x: 4.7, z: 1.3, blick: 2.6 }, zopf: { x: 2.4, z: -.6, blick: .3 }, weide: { x: -17.6, z: 7.2, blick: 1.7 }, schloss: { x: 19.6, z: .8, blick: -1.6 } };
  g.aktualisieren = (k, dt) => t.aktualisieren(k, dt); g.dichte = n => t.dichte(n); g.farbe = v => { (t.himmel.material as THREE.ShaderMaterial).uniforms.uFarbe.value = v; }; return g;
}
/** Der Spiegel zählt ehrlich auf, was schon gelingt und was noch offen ist. */
function spiegelText() {
  const S = begegnungen.zauberspiegel, da = STATIONEN.filter(s => gerettet(s.id)), stern = BAUTEN.filter(s => gerettet(s.id) && s.inhalt.zusatz && !spiel.stand.sterne.includes(s.id)), name = (id: string) => STATIONEN.find(s => s.id === id)!;
  return [{ wer: S.wer, text: S.gruss }, { wer: S.wer, text: fuellen(da.length ? S.kann : S.kannNichts, { liste: da.map(s => S.koennen[s.id]).join(', ').replace(/, ([^,]*)$/, ' und $1') }) }, { wer: S.wer, text: stern.length ? fuellen(S.offen, { ort: name(stern[0].id).titel }) : S.alles }];
}
function beleben(g: Gegend, l: Leitung) {
  const w = l.w, ziel = zielBauer(g, l), E = begegnungen.entdeckungen, bunt = () => istFertig('turm'), station = BAUTEN.find(s => s.id === 'turm')!, zb: Zauberberge = g.gruppe.userData.berge, h = bergHoehe;
  // Klare Abendsonne mit weiter Sicht. Beim Verlassen gilt wieder das alte Licht.
  const f = w.szene.fog as THREE.Fog, H = w.himmelslicht, S = w.sonne, alt = [f.near, f.far, f.color.getHex(), H.color.getHex(), H.groundColor.getHex(), S.color.getHex(), S.intensity, H.intensity] as const;
  f.near = 90; f.far = 420; f.color.set('#f3cdb4'); H.color.set('#ffe6d6'); H.groundColor.set('#c9a596'); H.intensity = 2.1; S.color.set('#ffd9a0'); S.intensity = 2.5;
  g.aufraeumer.push(() => { f.near = alt[0]; f.far = alt[1]; f.color.setHex(alt[2]); H.color.setHex(alt[3]); H.groundColor.setHex(alt[4]); S.color.setHex(alt[5]); S.intensity = alt[6]; H.intensity = alt[7]; });
  for (const x of u.uWellen.value) x.z = -50; g.farbe!(0); if (bunt()) void w.farbwelle(0, ZB.turm.x, 0, 128, true); for (const s of STATIONEN) zb.land.zeige(s.id, istFertig(s.id));
  const b = station.buehne(w, g) as Turm3D; g.aufraeumer.push(buehneAnmelden('turm', b)); g.fadenZiel = () => !bunt() ? new THREE.Vector2(5.4, 1) : !spiel.stand.gesehen.includes('detektiv') ? new THREE.Vector2(ZB.turm.x, ZB.turm.y + 4.6) : ZB.ende;
  igelAufstellen(g, l, [['zauberberge', -18.6, 12.4, 1.9], ['bergende', 19.8, 2.9, -2]]); pferdZiel(g, l);
  const mitte = new THREE.Vector3(); g.ziele.push({ id: 'turm', text: () => bunt() ? '👑 Mit dem Königssohn sprechen' : '👑 Dem Königssohn helfen', radius: 1.4, naehe: 4.4, pos: () => mitte.copy(b.ort()).setY(b.ort().y + 1), aktiv: () => !l.beschaeftigt(), aktion: () => l.erleben(() => besuchen(station), () => stationEnde(station)) });
  ziel('zumRaeuberwald', ZB.tor.x + .8, ZB.tor.y, '🚪 Zurück in den Räuberwald', 3, 2, 1.6, () => l.reisen('raeuberwald', 'berge'));
  ziel('turmzimmer', ZB.turm.x, ZB.turm.y + 3.4, '🧗 Am Zopf ins Turmzimmer klettern', 2.4, 1.4, 1.6, () => l.reisen('turmzimmer', 'fenster'), bunt);
  /** Kamerafahrt, danach geschieht etwas, danach spricht jemand. */
  const schau = (k: THREE.Vector3, z: THREE.Vector3, tun: () => Promise<void> | void, zeile: () => any, d = 1.2, ohneKind = false) => () => l.erleben(async () => { w.steuerbar = false; w.halt(); if (ohneKind) w.spieler.visible = false; await w.kameraFahrt(k, z, d); await tun(); await sprich(zeile(), 'Aha!'); });
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, h(x, z) + y, z);
  // Bergwerk: Der Älteste stellt Zahlenrätsel
  { const { x, y: z } = ZB.mine, zx = x + 1.7, zz = z + 4.6, q = g.figur(zwerg(), zx, zz, .5), sicht = async (panel: boolean) => { w.steuerbar = false; w.halt(); w.spieler.visible = false; w.versatzZiel = panel ? .47 : 0; await w.kameraFahrt(V(zx + 1.3, 1.5, zz + 3.5), V(zx - .5, .95, zz - .8), 1.1); }; q.userData.starr = true;
    ziel('zwerge', zx, zz, ZWERGE.knopf, 2.8, .8, .9, () => l.erleben(async () => { q.redet = 3; if (!istFertig('raeuberhaus')) { await sprich({ wer: ZWERGE.wer, text: ZWERGE.grau }); return; } await l.zwerge({ sicht, freut: () => { q.jubel = 1.4; zb.hacken(false); setTimeout(() => zb.hacken(true), 1500); w.funkeln(V(x, 1.4, z + 2.9), 30, 2); } }); }));
    ziel('edelsteine', x - .2, z + 3.6, '💎 In den Wagen schauen', 1.7, .6, 1, schau(V(x + 1.9, 2.2, z + 5.4), V(x, .7, z + 2.6), async () => { w.funkeln(V(x, 1.5, z + 2.9), 60, 2); await warte(.8); }, () => E.edelsteine, 1.2, true)); }
  // Frau Holle schüttelt die Betten, dann schneit es
  { const { x, y: z } = ZB.holle, d = ZB.holleBlick, s = Math.sin(d), c = Math.cos(d), y = h(x, z), q = g.figur(frauHolle(), x + s * .62, z + c * .62, d, y + .92, false), ort = (vor: number, seit: number, hoch: number) => { const a = x + s * vor + c * seit, b = z + c * vor - s * seit; return new THREE.Vector3(a, Math.max(h(a, b) + 1.4, y + hoch), b); }; q.userData.starr = true;
    ziel('frauholle', x + s * 1.6, z + c * 1.6, '🛏️ Frau Holle beim Bettenmachen helfen', 3.6, 1.6, 1.9, () => l.erleben(async () => { w.steuerbar = false; w.halt(); const k = w.spieler; const p = ort(2.7, -1.7, 0); k.position.set(p.x, h(p.x, p.z), p.z); k.rotation.y = d + Math.PI - .7; await w.kameraFahrt(ort(6.6, 1.5, 2.5), new THREE.Vector3(x + s * 1.2 - c * .35, y + 1.25, z + c * 1.2 + s * .35), 1.2); q.redet = 3; await sprich(E.frauholle[0], 'Kräftig schütteln!'); zb.schneien(); q.jubel = 3.4; k.jubel = 3.4; w.funkeln(new THREE.Vector3(x + s * 1.4, y + 1.9, z + c * 1.4), 60, 2.6); await warte(3.4); q.redet = 4; await sprich(E.frauholle[1], 'Aha!'); })); }
  // Der Zauberspiegel antwortet ehrlich
  { const { x, y: z } = ZB.spiegel; ziel('zauberspiegel', x, z - .5, '🪞 Den Zauberspiegel fragen', 2.8, 1.3, 1.6, () => l.erleben(async () => { w.steuerbar = false; w.halt(); w.spieler.visible = false; await w.kameraFahrt(V(x + .9, 1.9, z - 4.4), V(x, 1.5, z), 1.2); zb.spiegelt(1); w.funkeln(V(x, 1.6, z - .3), 50, 2.2); await warte(.7); zb.spiegelt(1); await sprich(spiegelText(), 'Danke, Spiegel!'); })); }
  { const { x, y: z } = ZB.hans, q = g.figur(hansImGlueck(), x, z - .5, 2.6); q.userData.starr = true; ziel('hans', x, z - .5, '🍀 Mit Hans im Glück sprechen', 2.7, .9, 1.1, schau(V(x + 1.8, 1.8, z - 4.4), V(x - .2, .95, z - .3), () => { q.redet = 5; }, () => E.hansimglueck, 1.1, true)); }
  ziel('rapunzelbeet', ZB.beet.x, ZB.beet.y + 1.5, '🥬 In den Garten schauen', 2.6, 1, .5, schau(V(ZB.beet.x - 1.6, 2.4, ZB.beet.y + 4.4), V(ZB.beet.x, .1, ZB.beet.y - .2), () => {}, () => E.rapunzelbeet, 1.2, true));
  ziel('turmtuer', ZB.turm.x, ZB.turm.y - 3.1, '🧱 Die Rückseite des Turms ansehen', 2.4, 1, 1.2, schau(V(ZB.turm.x + 2.2, 2, ZB.turm.y - 7), V(ZB.turm.x, 1.3, ZB.turm.y - 2), () => {}, () => E.turmtuer, 1.2, true));
  ziel('aussicht', ZB.aussicht.x, ZB.aussicht.y - 1, '🔭 Über das Land schauen', 2.6, 1.4, 1.2, () => l.erleben(async () => { w.steuerbar = false; w.halt(); w.spieler.visible = false; const p = ZB.aussicht, y = h(p.x, p.y); await w.kameraFahrt(new THREE.Vector3(p.x, y + 3.4, p.y - .6), new THREE.Vector3(4, y - 12, -95), 1.6); await warte(.6); await w.kameraFahrt(new THREE.Vector3(p.x, y + 4, p.y - 1.4), new THREE.Vector3(8, y - 6, -190), 2.2); await sprich(bunt() ? E.aussichtBunt : E.aussicht, 'Aha!'); }));
  const offen = STATIONEN.every(s => s.nummer > 6 || !s.an || istFertig(s.id)); zb.dornen.visible = !offen; g.physik.schalten(g.gruppe.userData.dornenkoerper, !offen); ziel('zumSchloss', ZB.ende.x - .6, ZB.ende.y, '🌹 Zum Schloss hinter der Hecke', 3, 1.8, 1.4, () => l.reisen('schlosshof', 'berge'), () => STATIONEN.every(s => s.nummer > 6 || !s.an || istFertig(s.id)));
  g.proBild.push(() => { if (zb.dornen.visible && !l.beschaeftigt() && STATIONEN.every(s => s.nummer > 6 || !s.an || istFertig(s.id))) { zb.dornen.visible = false; g.physik.schalten(g.gruppe.userData.dornenkoerper, false); g.wege.leeren(); w.funkeln(V(ZB.ende.x, 1.6, ZB.ende.y), 60, 3); } });
  ziel('dornen', ZB.ende.x - 1.2, ZB.ende.y, '🥀 Die Dornenhecke ansehen', 2.8, 1.6, 1.4, schau(V(ZB.ende.x - 7.6, 2.7, ZB.ende.y + 2.6), V(ZB.ende.x, 1.4, ZB.ende.y), () => {}, () => bunt() ? E.dornenBunt : E.dornen, 1.2, true), () => zb.dornen.visible);
  erzaehlerAufstellen(g, l, 'baer', -.3, 4.6, -2.71, bunt); waldtiere(g, l, [[-6, 10], [9, 8.5], [18, 6], [-16, 2], [15, -5]], bunt); g.proBild.push(() => zb.zauber(bunt())); g.physik.fertig();
}
export const zauberberge: Bauplan = { bauen: bauenBerge, beleben };
