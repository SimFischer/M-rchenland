// Das Innere der Mühle: zwei Stockwerke, Treppe, Mahlwerk. Vorlage für alle Innenräume.
import * as THREE from 'three';
import begegnungen from '../inhalte/begegnungen.yaml';
import { katerAufstellen } from '../begegnungen/kater';
import { TIERMAERCHEN } from '../begegnungen/tiermaerchen';
import { bauen, drehform, kasten, kugel, ring, walze, type Teil } from '../welt/formen';
import { Gegend } from '../welt/gegend';
import { farbMat } from '../welt/material';
import { Moebel } from '../welt/moebel';
import { zielBauer, type Bauplan, type Leitung } from './leitung';

const BX = 4.5, BZ = 4, H = 3.3, OBEN = H; // halbe Breite, halbe Tiefe, Raumhöhe, Boden des Dachzimmers
const TX = -3.65, TU = 2.5, TO = -2.1, TB = .8; // Treppe: Mitte x, unten z, oben z, halbe Breite
async function bauenMuehle() {
  const mo = await Moebel.laden(import.meta.env.BASE_URL), g = new Gegend('muehle'), p = g.physik; g.innen = true; g.kamera = { abstand: 4.6, neigung: .3 }; g.eingaenge = { tuer: { x: 0, z: 1.7, y: 0, blick: Math.PI } };
  const putz = '#ead7b0', putz2 = '#c9ab7c', holz = '#8c5f38', holz2 = '#6a4427', diele = ['#b98a58', '#a97a4b', '#b08150'];
  const unten: Teil[] = [], decke: Teil[] = [], oben: Teil[] = [];
  const wand = (l: Teil[], y: number, h: number) => { for (const s of [-1, 1]) l.push({ g: kasten(BX * 2 + .4, h, .2), f: putz, f2: putz2, p: [0, y + h / 2, s * (BZ + .1)] }, { g: kasten(.2, h, BZ * 2), f: putz, f2: putz2, p: [s * (BX + .1), y + h / 2, 0] }); for (const x of [-BX, -1.5, 1.5, BX]) for (const s of [-1, 1]) l.push({ g: kasten(.2, h, .12), f: holz2, p: [x, y + h / 2, s * (BZ - .04)] }); for (const z of [-BZ, 0, BZ]) for (const s of [-1, 1]) l.push({ g: kasten(.12, h, .2), f: holz2, p: [s * (BX - .04), y + h / 2, z] }); for (const s of [-1, 1]) l.push({ g: kasten(BX * 2, .18, .12), f: holz, p: [0, y + 1, s * (BZ - .03)] }, { g: kasten(.12, .18, BZ * 2), f: holz, p: [s * (BX - .03), y + 1, 0] }); };
  wand(unten, 0, H); wand(oben, H, 2.6);
  for (let i = 0; i < 18; i++) unten.push({ g: kasten(.5, .1, BZ * 2), f: diele[i % 3], p: [-BX + .25 + i * .5, -.05, 0] });
  // Decke mit Treppenloch
  const loch = TX + TB + .05; for (let i = 0; i < 18; i++) { const x = -BX + .25 + i * .5; if (x > loch) decke.push({ g: kasten(.5, .1, BZ * 2), f: diele[(i + 1) % 3], p: [x, H - .05, 0] }); else decke.push({ g: kasten(.5, .1, TO + BZ), f: diele[(i + 1) % 3], p: [x, H - .05, (TO - BZ) / 2] }, { g: kasten(.5, .1, BZ - 3), f: diele[(i + 1) % 3], p: [x, H - .05, (BZ + 3) / 2] }); }
  for (const z of [-2.6, 0, 2.6]) decke.push({ g: kasten(BX - loch, .22, .2), f: holz2, p: [(BX + loch) / 2, H - .21, z] });
  // Treppe
  const n = 14, lang = TU - TO; for (let i = 0; i < n; i++) unten.push({ g: kasten(TB * 2, .08, lang / n + .06), f: diele[i % 3], p: [TX, (i + 1) * H / n - .04, TU - (i + .5) * lang / n] }, { g: kasten(TB * 2, H / n, .04), f: holz2, p: [TX, (i + .5) * H / n, TU - i * lang / n] });
  const neig = Math.atan2(H, lang), schraeg = Math.hypot(H, lang); for (const s of [-1, 1]) unten.push({ g: kasten(.1, .3, schraeg), f: holz, p: [TX + s * TB, H / 2 - .08, (TU + TO) / 2], r: [neig, 0, 0] }); unten.push({ g: kasten(.09, .09, schraeg), f: holz, p: [TX + TB, H / 2 + .9, (TU + TO) / 2], r: [neig, 0, 0] }); for (let i = 0; i <= 4; i++) unten.push({ g: walze(.045, .045, 1, 8), f: holz2, p: [TX + TB, i / 4 * H + .45, TU - i / 4 * lang] });
  // Geländer oben
  for (let i = 0; i <= 5; i++) oben.push({ g: walze(.045, .045, 1, 8), f: holz2, p: [loch, H + .5, TO + i * 1.02] }); oben.push({ g: kasten(.09, .09, 5.1), f: holz, p: [loch, H + 1, TO + 2.55] }, { g: kasten(1.7, .09, .09), f: holz, p: [TX, H + 1, 3] });
  // Dach
  for (const s of [-1, 1]) oben.push({ g: kasten(BX + .9, .14, BZ * 2 + .4), f: '#a87848', f2: '#8a5d36', p: [s * BX / 2, H + 3.9, 0], r: [0, 0, -s * .52] }); for (const s of [-1, 1]) oben.push({ g: new THREE.ShapeGeometry(new THREE.Shape([[-5.3, -1.35], [5.3, -1.35], [0, 1.35]].map(q => new THREE.Vector2(q[0], q[1])))), f: putz, f2: putz2, p: [0, H + 3.9, s * (BZ + .04)], r: [0, s > 0 ? Math.PI : 0, 0] });
  for (const z of [-2.6, 0, 2.6]) oben.push({ g: kasten(5, .2, .2), f: holz2, p: [0, H + 3.75, z] });
  // Fenster und Tür
  const licht: Teil[] = [], fenster = (l: Teil[], x: number, y: number, z: number, d: number) => { const r: [number, number, number] = [0, d, 0], v = new THREE.Vector3(0, 0, .08).applyAxisAngle(new THREE.Vector3(0, 1, 0), d); licht.push({ g: kasten(1.1, 1.1, .04), f: '#fff0bd', f2: '#ffdf98', p: [x + v.x * .4, y, z + v.z * .4], r }); l.push({ g: kasten(1.3, .12, .16), f: holz, p: [x + v.x, y + .6, z + v.z], r }, { g: kasten(1.4, .12, .24), f: holz, p: [x + v.x, y - .6, z + v.z], r }, { g: kasten(.07, 1.1, .1), f: holz, p: [x + v.x, y, z + v.z], r }, { g: kasten(1.1, .07, .1), f: holz, p: [x + v.x, y, z + v.z], r }); };
  fenster(unten, 0, 1.75, -BZ, 0); fenster(unten, 3, 1.75, -BZ, 0); fenster(unten, BX, 1.75, 2, -Math.PI / 2); fenster(oben, 0, H + 1.5, -BZ, 0); fenster(oben, BX, H + 1.5, 0, -Math.PI / 2);
  unten.push({ g: kasten(1.5, 2.35, .1), f: '#9a6a3f', f2: '#7a5030', p: [0, 1.17, BZ - .05] }, { g: kasten(1.8, .16, .18), f: holz2, p: [0, 2.42, BZ - .06] }, ...[-1, 1].map((s): Teil => ({ g: kasten(.16, 2.4, .18), f: holz2, p: [s * .83, 1.2, BZ - .06] })), ...[.5, 1.8].map((y): Teil => ({ g: kasten(1.4, .1, .06), f: '#5b5f66', p: [0, y, BZ - .12] })), { g: ring(.11, .025), f: '#e4b64c', p: [.5, 1.15, BZ - .13] }, { g: kasten(1.9, .03, 1.1), f: '#a8584a', p: [0, .015, 3.1] });
  // Mahlwerk: Bottich, Trichter, Welle
  const MX = 2.3, MZ = -1.6; unten.push({ g: walze(1.15, 1.2, .75, 24), f: '#a9794a', f2: '#7d5531', p: [MX, .37, MZ] }, { g: ring(1.17, .035), f: '#6b7078', p: [MX, .18, MZ], r: [Math.PI / 2, 0, 0] }, { g: ring(1.17, .035), f: '#6b7078', p: [MX, .6, MZ], r: [Math.PI / 2, 0, 0] }, { g: drehform([[.12, 0], [.16, .1], [.6, .85], [.64, .85], [.62, .78], [.1, .02]], 4), f: '#b98852', f2: '#8c5f38', p: [MX, 1.35, MZ], r: [0, .78, 0] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kasten(.1, 1.5, .1), f: holz2, p: [MX + s * .95, 1.3, MZ] }]), { g: kasten(2, .1, .1), f: holz2, p: [MX, 2.05, MZ] }, { g: walze(.09, .09, H - 2.1, 10), f: holz, p: [MX + .55, 2 + (H - 2.1) / 2, MZ - .5] });
  const stein = new THREE.Mesh(bauen([{ g: walze(1, 1, .22, 26), f: '#cfc6b6', f2: '#9d9484' }, ...Array.from({ length: 8 }, (_, i): Teil => ({ g: kasten(.86, .02, .05), f: '#8d8577', p: [Math.cos(i * .785) * .5, .115, Math.sin(i * .785) * .5], r: [0, -i * .785, 0] })), { g: walze(.13, .13, .26, 12), f: '#6b7078' }]), farbMat()); stein.position.set(MX, .86, MZ);
  // Säcke, Buch, Decke
  const sack = (l: Teil[], x: number, y: number, z: number, s = 1, d = 0) => l.push({ g: drehform([[.001, 0], [.33, .02], [.4, .3], [.34, .62], [.14, .78], [.2, .92], [.001, .86]], 12), f: '#e2cb9c', f2: '#b99a66', p: [x, y, z], s, r: [0, d, 0] }, { g: ring(.15 * s, .025), f: '#a8584a', p: [x, y + .78 * s, z], r: [Math.PI / 2, 0, 0] });
  sack(unten, 3.8, 0, 1.2, 1); sack(unten, 3.9, 0, .4, .9, 1); sack(unten, 3.2, 0, .75, .85, 2); sack(unten, -.35, 0, -3.55, .8); sack(oben, 3.8, H, -3.3, 1); sack(oben, 3, H, -3.4, .85, 1); sack(oben, 3.7, H, -2.5, .8, 2);
  // Aufgeschlagenes Buch auf dem Lesepult
  const NG = .8, blatt = (x: number, h: number): [number, number, number] => [x, H + 1.32 + h * Math.cos(NG), -3.24 + h * Math.sin(NG)];
  oben.push({ g: kasten(.6, .04, .4), f: '#a8584a', p: blatt(0, .03), r: [NG, 0, 0] }, ...[-1, 1].map((s): Teil => ({ g: kasten(.27, .05, .36), f: '#fff6df', f2: '#f0e0ba', p: blatt(s * .14, .06), r: [NG, 0, 0] })), ...[-1, 1].flatMap(s => [-1, 0, 1].map((i): Teil => ({ g: kasten(.18, .006, .018), f: '#8d8577', p: [s * .14, H + 1.32 + .088 * Math.cos(NG) - i * .08 * Math.sin(NG), -3.24 + .088 * Math.sin(NG) + i * .08 * Math.cos(NG)], r: [NG, 0, 0] }))));
  // Möbel unten: Werkbank mit Wandbrett, Vorräte, Esstisch, Laterne
  const licht3 = (x: number, y: number, z: number, d: number) => { mo.stelle('CandleStick', x, y, z, d, 1.3); mo.stelle('Candle_1', x, y + .16, z, d); };
  const V = Math.PI, RE = -Math.PI / 2; // Rücken zur Vorderwand, Rücken zur rechten Wand
  mo.stelle('Workbench', -1.75, 0, -3.42); mo.stelle('Bucket_Wooden_1', -2.35, .89, -3.45, .4); mo.stelle('Rope_1', -1.2, .92, -3.4, .5, .8); mo.stelle('Pot_1', -1.75, .91, -3.6, .3, .8);
  mo.stelle('Shelf_Simple', -1.75, 1.95, -3.95); mo.stelle('Vase_4', -2.1, 2.05, -3.77, 0, .8); mo.stelle('Mug', -1.75, 2.05, -3.75, .6, 1.2); mo.stelle('Pot_1', -1.4, 2.07, -3.77, 1, .6);
  mo.stelle('Barrel', 4, 0, -3.5); mo.stelle('Barrel_Apples', 3.2, 0, -3.55, .7);
  mo.stelle('FarmCrate_Carrot', -3.3, .02, -3.6, .1); mo.stelle('FarmCrate_Apple', -4.05, .02, -3.65, -.1); mo.stelle('Bag', -1.35, 0, 3.7, V);
  mo.stelle('Table_Large', 2.85, 0, 3.35, 0, .92); mo.stelle('Bench', 2.85, 0, 2.55, 0, .92); mo.stelle('Table_Plate', 2.3, .75, 3.15, 0, 1.1); mo.stelle('Table_Plate', 3.3, .75, 3.15, 0, 1.1); mo.stelle('Mug', 2.68, .75, 3.2, .8, 1.1); mo.stelle('Mug', 3.68, .75, 3.2, 2.4, 1.1); mo.stelle('Vase_4', 2.6, .75, 3.6, 0, .7); licht3(3.2, .75, 3.6, .5);
  mo.stelle('Crate_Wooden', 3.98, .05, -.55, .15); mo.stelle('Barrel', 4.08, 0, -1.5, 1); mo.stelle('Stool', 3.9, 0, 1.85, .3); // füllen Ecken, in denen man sonst hängen bliebe
  mo.stelle('Lantern_Wall', BX - .04, 1.55, -.35, RE, .8);
  // Möbel oben: Bett, Nachttisch, Truhe, Bücherregal, Lesepult, Anrichte, Kronleuchter
  mo.stelle('Bed_Twin1', 3.6, H, 2.9, V, .85); mo.stelle('Nightstand_Shelf', 2.4, H, 3.74, V, .9); licht3(2.45, H + 1.09, 3.72, V); mo.stelle('Book_5', 2.4, H + .66, 3.72, 1.4); mo.stelle('Chest_Wood', 3.6, H + .3, 1.35, V, .8);
  mo.stelle('Bookcase_2', -1.75, H, -3.74); for (const [n, x, y] of [['BookGroup_Medium_1', 0, 1.92], ['BookGroup_Medium_2', 0, 1.53], ['BookGroup_Small_1', -.45, 1.15], ['Book_Stack_1', 0, 1.15], ['BookGroup_Small_1', .5, 1.15], ['BookGroup_Medium_1', 0, .77]] as const) mo.stelle(n, -1.75 + x, H + y + .005, -3.71);
  mo.stelle('Scroll_1', -.75, H + .02, -3.7, .4, 1.4); mo.stelle('BookStand', 0, H, -3.2); mo.stelle('Chair_1', 1.25, H, -3.35, -.5);
  mo.stelle('Cabinet', BX - .26, H, -.75, RE); mo.stelle('Book_Stack_1', BX - .28, H + 1, -1.15, RE + .2); mo.stelle('Scroll_1', BX - .25, H + 1, -.7, 1.2, 1.3); mo.stelle('Pot_1', BX - .27, H + 1.02, -.3, 0, .7);
  mo.stelle('Chandelier', .8, H + 3.66, 0, 0, .72); g.gruppe.add(mo.fertig());
  const mesh = (l: Teil[], o = {}) => { const m = new THREE.Mesh(bauen(l), farbMat({}, o)); g.gruppe.add(m); return m; };
  mesh(unten, { side: THREE.DoubleSide }); mesh(decke); mesh(oben, { side: THREE.DoubleSide }); g.gruppe.add(stein); const hell = new THREE.Mesh(bauen(licht), farbMat({}, { emissive: '#ffdf98', emissiveIntensity: .75 })); g.gruppe.add(hell);
  // Feste Körper
  const boden = (x: number, y: number, z: number, hx: number, hz: number) => p.kasten(x, y - .1, z, hx, .1, hz, { art: 'decke' }); boden(0, 0, 0, BX + .5, BZ + .5); boden((loch + BX) / 2, OBEN, 0, (BX - loch) / 2, BZ); boden((loch - BX) / 2, OBEN, (TO - BZ) / 2, (loch + BX) / 2, (TO + BZ) / 2); boden((loch - BX) / 2, OBEN, (BZ + 3) / 2, (loch + BX) / 2, (BZ - 3) / 2);
  for (const s of [-1, 1]) { p.kasten(s * (BX + .5), 4, 0, .5, 5, BZ + 1, { art: 'haus' }); p.kasten(0, 4, s * (BZ + .5), BX + 1, 5, .5, { art: 'haus' }); }
  p.kasten(0, H + 3.7, 0, BX + 1, .1, BZ + 1, { art: 'decke' }); // Darunter bleibt die Kamera
  p.kasten(TX, H / 2 - .1 / Math.cos(neig), (TU + TO) / 2, TB, .1, schraeg / 2 + .1, { n: neig, art: 'boden' }); // Treppe als schräge Fläche
  p.kasten(TX + TB, H / 2 + .35, (TU + TO) / 2, .06, .75, schraeg / 2 - .1, { n: neig }); p.kasten(TX, .4, (TO + 1) / 2, TB, .4, (1 - TO) / 2); // Handlauf, Raum unter der Treppe
  p.kasten(loch, H + .7, TO + 2.55, .06, .7, 2.55); p.kasten(TX, H + .7, 3, TB + .1, .7, .06);
  p.saeule(MX, 0, MZ, 1.25, 2); p.saeule(3.8, 0, .85, .65, 1); p.saeule(3.2, 0, .75, .35, 1); p.kasten(-1.75, .5, -3.45, 1.03, .5, .53); p.kasten(-.35, .4, -3.55, .35, .4, .4); p.kasten(3.6, .5, -3.6, .8, .5, .4); p.kasten(-3.7, .25, -3.65, .8, .25, .35); p.saeule(-1.35, 0, 3.7, .3, .8); p.kasten(2.85, .5, 3.1, 1.33, .5, .82); p.kasten(3.95, .5, -1.05, .55, .5, 1); p.kasten(3.95, .4, 1.85, .55, .4, .4); p.kasten(3.5, H + .5, -3, .9, .5, .9); p.kasten(3.6, H + .4, 2.4, .85, .4, 1.6); p.kasten(2.4, H + .6, 3.75, .35, .6, .25); p.kasten(-1.75, H + 1.2, -3.75, .76, 1.2, .25); p.kasten(0, H + .7, -3.2, .3, .7, .3); p.kasten(1.25, H + .5, -3.35, .32, .5, .32); p.kasten(BX - .25, H + .5, -.75, .22, .5, .7); p.fertig();
  g.aktualisieren = (_k, dt) => { stein.rotation.y += dt * .7; }; return g;
}
function beleben(g: Gegend, l: Leitung) {
  const ziel = zielBauer(g, l), E = begegnungen.entdeckungen;
  ziel('hinaus', 0, 3.7, '🚪 Hinausgehen', 1.5, 1.1, 1.2, () => l.reisen('tal', 'muehle'), undefined, 0); ziel('mahlstein', 2.3, -1.6, '⚙️ Dem Mahlstein zuhören', 2.3, 1.2, 1, l.entdeckung(() => E.mahlstein), undefined, 0);
  const k = katerAufstellen(l.w, g); ziel('kater', .75, -.75, TIERMAERCHEN.kater.knopf, 2.4, .9, .7, () => l.erleben(() => l.kater(k), () => { k.bereit(); l.w.spieler.visible = true; l.w.kameraFolgen(); l.w.steuerbar = true; }), undefined, 0);
  ziel('kornsack', 3.6, .8, '🌾 Kornsack ansehen', 1.7, .8, .5, l.entdeckung(() => E.kornsack), undefined, 0); ziel('altesBuch', 0, -3.3, '📕 Im alten Buch lesen', 1.8, .9, .9, l.entdeckung(() => E.altesBuch), undefined, H);
}
export const muehle: Bauplan = { bauen: bauenMuehle, beleben };
