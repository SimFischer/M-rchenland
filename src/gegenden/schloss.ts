// Der große Saal im Schloss (Station 8): Märchenweberei, drei Kammern, das Finale und viele Dinge zum Entdecken.
import * as THREE from 'three';
import { planGross } from '../buch/schreibplan';
import begegnungen from '../inhalte/begegnungen.yaml';
import { istFertig, sichern, spiel } from '../kern/spielstand';
import { BAUTEN } from '../stationen';
import { besuchen, buehneAnmelden, stationEnde } from '../stationen/ablauf';
import { V } from '../stationen/buehne3d';
import type { Schloss3D } from '../stationen/schloss-bild';
import { sprich, warte } from '../ui/ui';
import { Gegend } from '../welt/gegend';
import { u } from '../welt/material';
import { figurenLaden } from '../welt/modellfigur';
import { saalBauen, SI } from '../welt/schlossinnen';
import { tiereLaden } from '../welt/tiere';
import { igelAufstellen, zielBauer, type Bauplan, type Leitung } from './leitung';

const pi = Math.PI;
async function bauenSaal() {
  const [s] = await Promise.all([saalBauen(import.meta.env.BASE_URL), tiereLaden(import.meta.env.BASE_URL), figurenLaden(import.meta.env.BASE_URL)]), g = new Gegend('schloss'), p = g.physik, { x: X, nord: N, sued: S } = SI, mz = (N + S) / 2, t = (S - N) / 2;
  g.innen = true; g.gruppe = s.gruppe; g.gruppe.userData.saal = s; g.kamera = { abstand: 5.6, neigung: .27 }; g.eingaenge = { tor: { x: 0, z: 6.4, y: 0, blick: pi }, schloss: { x: 0, z: -2.6, y: 0, blick: pi } };
  p.kasten(0, -.1, mz, X + 1, .1, t + 1, { art: 'decke' }); p.kasten(0, 8.9, mz, X + 1, .1, t + 1, { art: 'decke' }); for (const q of [-1, 1]) { p.kasten(q * (X + .25), 4.5, mz, .3, 4.5, t + 1, { art: 'haus' }); p.kasten(q * (X - 1.2), 7.7, mz, 1.6, .15, t, { d: 0, art: 'decke' }); } p.kasten(0, 4.5, N - .25, X + 1, 4.5, .3, { art: 'haus' }); p.kasten(0, 4.5, S + .25, X + 1, 4.5, .3, { art: 'haus' });
  p.kasten(-.5, .1, -7.2, 2.1, .2, 2.1, {}); p.kasten(-4.7, 1.8, -7.4, 2.3, 1.8, .75, { d: .3 }); p.kasten(SI.wiege.x, .5, SI.wiege.z, .6, .6, .4); p.saeule(SI.loch.x, 0, SI.loch.z, 1, .6); p.kasten(SI.truhe.x, .4, SI.truhe.z, .5, .4, .7); p.kasten(SI.regal.x, 1, SI.regal.z, .9, 1.2, .4); p.kasten(SI.regal.x + 1.7, .6, SI.regal.z + .7, .35, .7, .35); p.kasten(SI.tafel.x, .5, SI.tafel.z, 1.5, .55, 2.4); p.saeule(8, 0, .8, .45, 1); p.saeule(7.75, 0, -6.95, .35, .9); p.saeule(-7.9, 0, -5.9, .4, 1); p.saeule(7.9, 0, 10.9, .4, 1);
  for (const [x, z] of [[-2.1, 9.6], [2.1, 9.6], [-2.1, 4.8], [2.1, 4.8], [2.9, -8.8]]) p.saeule(x, 0, z, .3, 1.6); for (const z of [9.8, 5.25, .75, -5.2]) for (const q of [-1, 1]) p.saeule(q * (X - .35), 0, z, .45, 4); p.fertig(); g.hoehe = () => 0; g.aktualisieren = (_, dt) => s.aktualisieren(dt); return g;
}
function beleben(g: Gegend, l: Leitung) {
  const w = l.w, ziel = zielBauer(g, l), E = begegnungen.entdeckungen, station = BAUTEN.find(s => s.id === 'schloss')!, fertig = () => istFertig('schloss');
  const f = w.szene.fog as THREE.Fog, H = w.himmelslicht, L = w.sonne, alt = [f.near, f.far, H.color.getHex(), H.groundColor.getHex(), H.intensity, L.color.getHex(), L.intensity] as const; g.aufraeumer.push(() => { f.near = alt[0]; f.far = alt[1]; H.color.setHex(alt[2]); H.groundColor.setHex(alt[3]); H.intensity = alt[4]; L.color.setHex(alt[5]); L.intensity = alt[6]; });
  f.near = 60; f.far = 200; H.color.set('#ffe9cf'); H.groundColor.set('#b98a78'); H.intensity = 2.55; L.color.set('#ffdca8'); L.intensity = 1.7;
  for (const x of u.uWellen.value) x.z = -50; if (fertig()) void w.farbwelle(2, 0, 0, 60, true);
  const b = station.buehne(w, g) as Schloss3D; g.aufraeumer.push(buehneAnmelden('schloss', b)); g.fadenZiel = () => new THREE.Vector2(0, -4.3); igelAufstellen(g, l, [['saal', 2.6, 2.2, -.6]]);
  const mitte = V(.9, 1.1, -5.2); g.ziele.push({ id: 'schloss', text: () => fertig() ? '🧵 Mit Rumpelstilzchen sprechen' : (spiel.stand.teil.schloss ?? 0) > 0 ? '🧵 In der Märchenweberei weiterarbeiten' : '🧵 Zum Spinnrad gehen', radius: 1.9, naehe: 3.4, pos: () => mitte, aktiv: () => !l.beschaeftigt(), aktion: () => l.erleben(() => besuchen(station), () => stationEnde(station)) });
  const schau = (k: THREE.Vector3, z: THREE.Vector3, zeile: () => any, tun: () => Promise<void> | void = () => {}) => () => l.erleben(async () => { w.steuerbar = false; w.halt(); w.spieler.visible = false; await w.kameraFahrt(k, z, 1.2); await tun(); await sprich(zeile(), 'Aha!'); });
  ziel('hinaus', 0, 11.3, '🚪 In den Schlosshof gehen', 1.9, 1.2, 1.6, () => l.reisen('schlosshof', 'schlosstuer'));
  ziel('webstuhl', -4.1, -5.2, '🖼️ Den Wandteppich ansehen', 2.4, 1.6, 1.8, () => l.erleben(async () => { w.steuerbar = false; w.halt(); w.spieler.visible = false; await w.kameraFahrt(V(-3.35, 2.1, -3.2), V(-4.7, 1.98, -7.5), 1.3); await warte(1.6); if (Object.keys(spiel.stand.plan.faeden).length) await planGross(); else await sprich(E.webstuhl, 'Aha!'); }));
  SI.kammern.forEach((k, i) => ziel('kammer' + (i + 1), -8.1, k.z, `🌾 In die ${i + 1}. Kammer schauen`, 2.1, 1.3, 1.4, schau(V(-4.2, 2, k.z + .9), V(-10.6, k.h * .42, k.z), () => fertig() || spiel.stand.kammern > i ? E.kammerGold : E['kammer' + (i + 1)], () => { if (fertig() || spiel.stand.kammern > i) w.funkeln(V(-9.4, k.h * .6, k.z), 50, 2); })));
  ziel('wiege', SI.wiege.x, SI.wiege.z + 1, '👶 In die Wiege schauen', 2, .9, .9, schau(V(6.3, 1.85, -6), V(4.55, .7, -7.3), () => E.wiege)); ziel('loch', SI.loch.x, SI.loch.z + 1, '🕳️ In das Loch im Boden schauen', 2.1, 1.1, .5, schau(V(3.4, 2.4, -.2), V(5, .1, -2.7), () => E.loch));
  ziel('schmuck', SI.truhe.x - 1, SI.truhe.z - .7, '💍 Den Schmuck ansehen', 1.9, .9, .8, schau(V(6.25, 1.75, -6), V(7.75, .8, -6.85), () => E.schmuck, () => w.funkeln(V(7.7, 1.1, -6.9), 18, 1.3))); ziel('maerchenregal', SI.regal.x, SI.regal.z + 1, '📚 Das Märchenregal ansehen', 2, 1, 1.3, schau(V(5.4, 1.9, -6.4), V(6.6, 1.3, -9.4), () => fertig() ? E.maerchenregalVoll : E.maerchenregal));
  ziel('festtafel', SI.tafel.x - 1.6, SI.tafel.z, '🍰 Die Festtafel ansehen', 2, 1.3, 1, schau(V(3, 2.4, 6.2), V(6, .9, 4.1), () => fertig() ? E.festtafelFertig : E.festtafel)); ziel('nachtfenster', 7.9, 7.6, '🌟 Aus dem Fenster schauen', 2.1, 1.2, 2.4, schau(V(5, 2.2, 7.1), V(9, 3.2, 7.6), () => E.nachtfenster, () => w.funkeln(V(8.3, 3.6, 7.6), 40, 1.4)));
  // Das Bonusspiel an der Festtafel. Es liegt am Ende der Tafel, damit der Igel nicht im Weg steht, und fragt selbst nach dem Zauberwort der Lehrkraft (inhalte/kartenspiel.yaml).
  ziel('wettstreit', SI.tafel.x - 1.6, SI.tafel.z + 2.2, '🎴 Zum Märchenwettstreit', 2.2, 1.3, 1.1, () => { sichern(); location.href = `${import.meta.env.BASE_URL}kartenspiel.html?platz=${spiel.platz}`; }, fertig);
  void b; g.physik.fertig();
}
export const schloss: Bauplan = { bauen: bauenSaal, beleben };
