// Der Wald am Knusperhaus: Station 4, der Teich, das Haus des Holzhackers und der Weg zu den Räubern.
import * as THREE from 'three';
import begegnungen from '../inhalte/begegnungen.yaml';
import { istFertig, spiel } from '../kern/spielstand';
import { BAUTEN } from '../stationen';
import { besuchen, buehneAnmelden, stationEnde } from '../stationen/ablauf';
import type { Knusperhaus3D } from '../stationen/knusperhaus-bild';
import { Gegend } from '../welt/gegend';
import { tiereLaden } from '../welt/tiere';
import { KNUSPERWEG, KW, knusperGelaende, knusperHoehe, knusperwaldBauen, type Knusperwald } from '../welt/knusperwald';
import { u } from '../welt/material';
import { ente } from '../welt/waldfiguren';
import { TIERMAERCHEN } from '../begegnungen/tiermaerchen';
import { fundstuecke } from './waldfunde';
import { erzaehlerAufstellen } from './taltiere';
import { waldtiere } from './waldtiere';
import { baumZiel, igelAufstellen, pferdZiel, zielBauer, type Bauplan, type Leitung } from './leitung';

async function bauen() {
  const [t] = await Promise.all([knusperwaldBauen(import.meta.env.BASE_URL), tiereLaden(import.meta.env.BASE_URL)]), g = new Gegend('knusperwald'), p = g.physik, b = knusperGelaende(); g.gruppe = t.gruppe; g.hoehe = knusperHoehe; g.weg = KNUSPERWEG; g.gruppe.userData.wald = t; const h = knusperHoehe;
  p.boden(b.p, new Uint32Array(b.i)); for (const q of t.hindernisse) p.saeule(q.x, h(q.x, q.z), q.z, q.r); for (const q of t.quader) p.kasten(q.x, h(q.x, q.z) + q.h / 2 - .5, q.z, q.hx, q.h / 2 + .5, q.hz, { d: q.d, art: q.haus ? 'haus' : 'wand' });
  for (let i = 0; i < 40; i++) { const w = i / 40 * Math.PI * 2, x = Math.cos(w) * KW.rand, z = Math.sin(w) * KW.rand; p.kasten(x, h(x, z), z, .5, 12, 2.4, { d: -w }); } p.kasten(-24.4, 2, 6, .5, 8, 9); p.kasten(25.9, 2, -1.5, .5, 8, 7); g.gruppe.userData.sperre = p.kasten(KW.raeuber.x - 1.1, 2, KW.raeuber.y, 3.1, 2.4, .75, { d: 1.5 }); p.fertig();
  g.eingaenge = { wald: { x: -13.2, z: 4, blick: 1.6 }, knusperhaus: { x: -7.4, z: 5, blick: 2.2 }, haus: { x: KW.haus.x - .1, z: KW.haus.y + 5.6, blick: -.3 }, weide: { x: -11.4, z: 5.6, blick: 1.7 }, raeuber: { x: 19.6, z: .2, blick: -1.4 } };
  g.aktualisieren = (k, dt) => t.aktualisieren(k, dt); g.dichte = n => t.dichte(n); g.farbe = v => { (t.himmel.material as THREE.ShaderMaterial).uniforms.uFarbe.value = v; }; return g;
}
function beleben(g: Gegend, l: Leitung) {
  const w = l.w, ziel = zielBauer(g, l), E = begegnungen.entdeckungen, bunt = () => istFertig('knusperhaus'), station = BAUTEN.find(s => s.id === 'knusperhaus')!, kw: Knusperwald = g.gruppe.userData.wald;
  // Abendlicht: kühler Mond, blauer Dunst. Beim Verlassen gilt wieder der Tag.
  const f = w.szene.fog as THREE.Fog, H = w.himmelslicht, S = w.sonne, alt = [f.near, f.far, f.color.getHex(), H.color.getHex(), H.groundColor.getHex(), S.color.getHex(), S.intensity, H.intensity] as const;
  f.near = 15; f.far = 66; f.color.set('#8a83a8'); H.color.set('#c3c8f2'); H.groundColor.set('#a98d8a'); H.intensity = 2.1; S.color.set('#e6d2ff'); S.intensity = 2;
  g.aufraeumer.push(() => { f.near = alt[0]; f.far = alt[1]; f.color.setHex(alt[2]); H.color.setHex(alt[3]); H.groundColor.setHex(alt[4]); S.color.setHex(alt[5]); S.intensity = alt[6]; H.intensity = alt[7]; });
  for (const x of u.uWellen.value) x.z = -50; g.farbe!(0); if (bunt()) void w.farbwelle(0, 2, 0, 90, true);
  const b = station.buehne(w, g) as Knusperhaus3D; g.aufraeumer.push(buehneAnmelden('knusperhaus', b)); g.fadenZiel = () => !bunt() ? KW.kinder : !spiel.stand.seiten.includes(10) ? new THREE.Vector2(KW.haus.x, KW.haus.y + 3.2) : KW.raeuber;
  igelAufstellen(g, l, [['knusperwald', -14.2, 6.7, 2.4], ['knusperende', 19.4, 2.4, -1.2]]); pferdZiel(g, l);
  const mitte = new THREE.Vector3(); g.ziele.push({ id: 'knusperhaus', text: () => bunt() ? '👧 Zu Gretel' : '👧 Mit den Geschwistern sprechen', radius: 1.5, naehe: 3.6, pos: () => mitte.copy(b.ort()).setY(b.ort().y + .9), aktiv: () => !l.beschaeftigt(), aktion: () => l.erleben(() => besuchen(station), () => stationEnde(station)) });
  ziel('zumWald', KW.tor.x + .8, KW.tor.y, '🚪 Zurück in den Tiefen Wald', 3, 2, 1.6, () => l.reisen('wald', 'tiefer'));
  ziel('zumRaeuber', KW.raeuber.x + .7, KW.raeuber.y - .2, '🚪 In den Räuberwald gehen', 3.2, 2, 1.6, () => l.reisen('raeuberwald', 'wald'), bunt); let offen: boolean | null = null; g.proBild.push(() => { if (offen === bunt()) return; offen = bunt(); kw.sperre.visible = !offen; g.physik.schalten(g.gruppe.userData.sperre, !offen); g.wege.leeren(); });
  const zu = l.entdeckung(() => E.knuspertuer); ziel('hexenhaus', KW.haus.x, KW.haus.y + 2.5, () => bunt() ? '🚪 Ins Knusperhaus gehen' : '🚪 An der Schokoladentür lauschen', 2.2, 1.1, 1.1, () => bunt() ? l.reisen('hexenhaus', 'tuer') : zu());
  for (const [id, o, text, r, y, n] of [['knusperschild', KW.schild, '🪧 Wegweiser lesen', 1, 1.5, 2.4], ['feuerstelle', KW.feuer, '🔥 Feuerstelle untersuchen', 1, .3, 2.6], ['holzhaus', new THREE.Vector2(KW.heim.x + 2.2, KW.heim.y - 1.6), '🏡 Ans Fenster klopfen', 1.6, 1.2, 2.6], ['lutscher', new THREE.Vector2(KW.haus.x + 4.6, KW.haus.y + 3), '🍭 Lutscherbeet ansehen', 1.2, 1.4, 3.8], ['zaun', new THREE.Vector2(KW.haus.x - 4, KW.haus.y + 4.8), '🍪 Lebkuchenzaun ansehen', 1.3, .7, 2.4], ['stuempfe', KW.stuempfe, '🪵 Baumstümpfe ansehen', 1.2, .7, 2.8]] as [string, THREE.Vector2, string, number, number, number][]) ziel(id, o.x, o.y, text, n, r, y, l.entdeckung(() => E[id]));
  // Die weiße Ente zieht ihre Kreise auf dem Teich.
  const q = g.figur(ente(), KW.teich.x, KW.teich.y, 0, knusperHoehe(KW.teich.x + 2.7, KW.teich.y) - .16, false), y = q.position.y; let a = 0; g.proBild.push(dt => { if (l.beschaeftigt()) return; a += dt * .22; q.position.set(KW.teich.x + Math.cos(a) * 1.3, y, KW.teich.y + Math.sin(a) * 1.1); q.rotation.y = -a; }); const schnabel = new THREE.Vector3(), ruft = l.entdeckung(() => E.ente), sicht = async (panel: boolean) => { w.steuerbar = false; w.halt(); w.versatzZiel = panel ? .47 : 0; const s = q.position; q.rotation.y = -2.3; await w.kameraFahrt(new THREE.Vector3(s.x - 2.9, y + 1.5, s.z - 1.6), new THREE.Vector3(s.x, y + .5, s.z), 1.1); }; g.ziele.push({ id: 'ente', text: TIERMAERCHEN.ente.knopf, radius: 1.3, naehe: 4.4, pos: () => schnabel.copy(q.position).setY(y + .6), aktiv: () => !l.beschaeftigt(), aktion: () => bunt() ? l.erleben(() => l.tier('ente', { sicht, freut: () => { q.jubel = 1.5; w.funkeln(schnabel.clone(), 24, 1.6); } })) : ruft() });
  // Der hohle Baum, der alte Baum, Waldtiere und die verlorenen Dinge
  ziel('hohlbaum', KW.hohl.x + .55, KW.hohl.y - .3, '🌳 Im hohlen Baum umsehen', 1.5, .7, 1.3, l.entdeckung(() => E.hohlbaum)); baumZiel(g, l, 'nachtbaum', KW.nachtbaum, .55, () => E.nachtbaum);
  erzaehlerAufstellen(g, l, 'fuchs', 3.9, 2.5, -2.58, bunt); waldtiere(g, l, [[-12, 9], [-5, 10], [5, 11], [13, 5], [-4, -12]], bunt); g.proBild.push(() => kw.zauber(bunt())); fundstuecke(g, l); g.physik.fertig();
}
export const knusperwald: Bauplan = { bauen, beleben };
