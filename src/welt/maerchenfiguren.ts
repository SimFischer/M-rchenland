// Baupläne der Märchenfiguren aus dem Baukasten. Gestalt nach den Brüdern Grimm.
import * as THREE from 'three';
import { drehform, kapsel, kegel, kugel, ring, walze, type Teil } from './formen';
import type { Bauplan, Wahl } from './modellfigur';
const pi = Math.PI, GOLD = '#ffd45e', GOLD2 = '#c98a1e';

/** Rock mit weichen Falten. unten/oben = Höhe, weit = Radius am Saum. */
export function rockForm(oben: number, unten: number, eng: number, weit: number, falten: number, tiefe: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(1, 1, 1, falten * 6, 9, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = .5 - p.getY(i), w = Math.atan2(p.getX(i), p.getZ(i)), r = (eng + (weit - eng) * Math.pow(t, .72)) * (1 + Math.cos(w * falten) * tiefe * t); p.setXYZ(i, Math.sin(w) * r, oben + (unten - oben) * t, Math.cos(w) * r * .94); }
  g.computeVertexNormals(); return g;
}
/** Freundliche Augenbrauen statt der strengen aus dem Modell. */
export const brauen = (f: string, y = 1.79): Teil[] => [-1, 1].map((s): Teil => ({ g: kapsel(.022, .11), f, p: [s * .21, y, .425], r: [-.12, s * .45, pi / 2 - s * .07] }));
export const gesicht = (wange = '#f29a86'): Teil[] => [...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(.085, 12, 8), f: wange, p: [s * .285, 1.475, .355], s: [1, .62, .3], r: [0, s * .62, 0] }, { g: kugel(.022, 8, 6), f: '#ffffff', p: [s * .195 + .022, 1.655, .431] }]), { g: new THREE.TorusGeometry(.07, .012, 6, 14, pi * .7), f: '#a8463a', p: [0, 1.455, .462], r: [-.05, 0, pi * 1.15] }];
const kopfFrau = (haar: string): Wahl => ({ nimm: 'frau', ohne: [4, 5, 11, 12], glatt: [8, 9, 10], farben: { '#0': haar, '#1': haar, '#2': haar } });
const robe = (kleid: string, saum: string, guertel: string): Wahl[] => [{ nimm: 'robe', ohne: [], farben: { lila: kleid, grau: saum, braun: guertel, gruen: guertel, '#1': GOLD, '#2': GOLD } }, ...['L', 'R'].map((s): Wahl => ({ nimm: 'robe' + s, farben: { lila: kleid, grau: saum } }))];
export const kronenTeile = (y: number, r = .27, stein = ['#e0405a', '#58b0e0']): Teil[] => [{ g: walze(r * 1.06, r, .13, 24), f: GOLD, f2: GOLD2, p: [0, y, -.04], r: [-.1, 0, 0] }, { g: ring(r * 1.03, .022), f: '#ffe89a', p: [0, y - .06, -.035], r: [pi / 2 - .1, 0, 0] }, ...Array.from({ length: 8 }, (_, i) => i * pi / 4).flatMap((w, i): Teil[] => [{ g: kegel(.062, .19, 8), f: '#ffe07a', f2: GOLD, p: [Math.sin(w) * r, y + .13, Math.cos(w) * r - .05] }, { g: kugel(.032, 10, 8), f: '#fff3c0', p: [Math.sin(w) * r, y + .235, Math.cos(w) * r - .055] }, { g: new THREE.OctahedronGeometry(.036, 0), f: stein[i % 2], p: [Math.sin(w) * r * 1.07, y - .005, Math.cos(w) * r * 1.07 - .04] }])];

/** Die Königin trägt noch die Schürze der Müllerstochter. */
const [, armL, armR] = robe('#8d5fc0', '#fff4d6', '#e8b84a');
export const KOENIGIN: Bauplan = { name: 'koenigin', mass: .69, teile: [kopfFrau('#e0a53c'), armL, armR], anbau: [
  { an: 'hips', rock: true, teile: [{ g: rockForm(.68, .03, .25, .66, 11, .075), f: '#9a6ccc', f2: '#6a3f9c' }, { g: rockForm(.1, .035, .655, .675, 11, .075), f: GOLD, f2: GOLD2 }] },
  { an: 'hips', rock: true, teile: [{ g: new THREE.CylinderGeometry(.29, .625, .5, 14, 5, true, -.62, 1.24), f: '#fffdf6', f2: '#e9dfcb', p: [0, .4, .03], s: [1, 1, .97] }] },
  { an: 'hips', rock: true, ohneKontur: true, teile: Array.from({ length: 7 }, (_, i): Teil => ({ g: kugel(.05, 10, 7), f: '#ffffff', f2: '#efe6d4', p: [Math.sin((i - 3) * .2) * .625, .15, Math.cos((i - 3) * .2) * .605 + .03], s: [1.25, .8, .6] })) },
  { an: 'chest', teile: [{ g: drehform([[.27, .62], [.255, .7], [.29, .86], [.335, 1.0], [.32, 1.12], [.22, 1.22], [.001, 1.25]], 24), f: '#a578d6', f2: '#7a4bb0', s: [1, 1, .88] }, ...[-1, 1].map((s): Teil => ({ g: kugel(.15, 14, 10), f: '#a578d6', f2: '#7a4bb0', p: [s * .32, 1.12, 0], s: [1.05, .95, 1] }))] },
  { an: 'chest', ohneKontur: true, teile: [{ g: ring(.21, .045, pi * 2, 24), f: '#fffaf0', f2: '#e9dcc4', p: [0, 1.21, .02], r: [pi / 2 - .14, 0, 0] }, { g: ring(.265, .035, pi * 2, 24), f: GOLD, f2: GOLD2, p: [0, .68, 0], r: [pi / 2, 0, 0], s: [1, .9, 1] }, { g: new THREE.OctahedronGeometry(.055, 0), f: '#58b0e0', p: [0, 1.13, .285] }, ...[0, 1, 2].map((i): Teil => ({ g: kugel(.024, 8, 6), f: '#fff0b8', p: [0, 1.0 - i * .1, .292 - i * .018] }))] },
  { an: 'head', teile: kronenTeile(2.2) }, { an: 'head', ohneKontur: true, teile: [...brauen('#a8701e'), ...gesicht()] }] };

/** Rumpelstilzchen: winziger alter Mann mit langem Bart, Hakennase und zu großer Mütze. */
export function bartForm(): THREE.BufferGeometry { const g = drehform([[.001, -.8], [.05, -.76], [.12, -.6], [.2, -.4], [.28, -.18], [.33, .02], [.27, .12], [.001, .15]], 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), w = Math.atan2(x, z), q = 1 + Math.cos(w * 10 + y * 3) * .075 * Math.min(1, Math.max(0, .1 - y) * 4); p.setXYZ(i, x * q + Math.sin(y * 5) * .025, y, z * q); } g.computeVertexNormals(); return g; }
export const RUMPELSTILZCHEN: Bauplan = { name: 'rumpelstilzchen', mass: .52, kopf: 1.14, teile: [{ nimm: 'alter', ohne: [1, 2, 5], glatt: [6, 7], farben: { grau: '#fffdf6' } }, ...robe('#b4532f', '#e8b84a', '#6a3d22'), { nimm: 'stiefelL', farben: { braun: '#7a4a2c' } }, { nimm: 'stiefelR', farben: { braun: '#7a4a2c' } }], anbau: [
  { an: 'head', teile: [{ g: bartForm(), f: '#fffdf6', f2: '#c9bea8', p: [0, 1.42, .27], s: [1, 1, .62], r: [-.16, 0, 0] }, { g: kugel(.1, 14, 10), f: '#ef9f7c', p: [0, 1.58, .5], s: [.8, .95, 1.3] }, { g: kugel(.06, 10, 8), f: '#e5886a', p: [0, 1.5, .61] },
    { g: drehform([[.53, 0], [.525, .1], [.45, .34], [.33, .58], [.22, .76], [.001, .84]], 24), f: '#6f9a48', f2: '#456b35', p: [0, 1.82, -.04], r: [-.2, 0, 0] }, { g: kapsel(.15, .26), f: '#6f9a48', f2: '#5a8440', p: [.13, 2.6, -.28], r: [-.5, 0, -.95] }, { g: kegel(.13, .42, 12), f: '#5a8440', f2: '#6f9a48', p: [.42, 2.55, -.44], r: [-.4, 0, -2.0] },
    { g: drehform([[.5, .02], [.68, -.03], [.7, 0], [.52, .08]], 26), f: '#5a8440', f2: '#3f6632', p: [0, 1.85, -.04], r: [-.2, 0, 0] }, { g: ring(.525, .035, pi * 2, 30), f: '#8a4a2c', p: [0, 1.93, -.055], r: [pi / 2 - .2, 0, 0] }, { g: kugel(.06, 10, 8), f: '#e2593f', f2: '#a83226', p: [-.5, 2.2, .16], s: [.5, 4.2, 1.1], r: [-.35, 0, .3] }] },
  { an: 'head', ohneKontur: true, teile: [...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(.13, 12, 9), f: '#ffffff', f2: '#ddd4c4', p: [s * .13, 1.42, .44], s: [1.35, .55, .55], r: [0, 0, -s * .35] }, { g: kapsel(.042, .13), f: '#fffaf0', p: [s * .21, 1.79, .43], r: [0, s * .4, pi / 2 + s * .12] }, { g: kugel(.02, 8, 6), f: '#ffffff', p: [s * .195 + .022, 1.635, .452] }, { g: kugel(.075, 10, 8), f: '#f0a088', p: [s * .3, 1.5, .37], s: [1, .7, .3], r: [0, s * .6, 0] }])] }] };
