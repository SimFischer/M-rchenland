// Die Bremer Stadtmusikanten. Der Esel kommt aus tiere.ts.
import * as THREE from 'three';
import { auge, Figur } from './figuren';
import { bauen, drehform, kapsel, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
import { Tier } from './tiere';

const pi = Math.PI, GOLD = '#e4b64c'; type P = [number, number, number];
/** Höhe des Rückens in Metern. So hoch steht, wer daraufklettert. */
export const RUECKEN = { esel: 1.2, hund: .7, katze: .43 };
export const esel = () => { const f = new Tier('esel', false, '', .46); f.grast = false; return f; };
/** Jagdhund mit Schlappohren. Das Skelett stammt vom Wolf, dessen spitze Ohren verschwinden. */
export function hund(): Figur {
  const f = new Tier('wolf', false, 'hund', .33); f.grast = false; f.bewegung = () => { for (const n of ['Ear1L', 'Ear1R']) f.knochen[n]?.scale.setScalar(.12); for (const n of ['Tail2', 'Tail5']) f.knochen[n]?.scale.set(.72, 1, .72); if (f.tempo < .1 && f.knochen.Tail1) f.knochen.Tail1.rotation.z += Math.sin(f.zeit * 9) * .22; }; f.hoehe = 1; return f;
}
export function katze(): Figur {
  const f = new Figur(false, .3), F = '#d18a45', F2 = '#a6632b', S = '#8a4b20', W = '#fbf3e4';
  f.teil('koerper', bauen([{ g: kapsel(.115, .3), f: F, f2: F2, p: [0, .32, -.02], r: [pi / 2, 0, 0] }, { g: kugel(.1, 12, 9), f: W, p: [0, .29, .15], s: [.85, 1, .8] }, { g: kugel(.12, 12, 9), f: F, f2: F2, p: [0, .31, -.18] }, ...[-.2, -.1, 0, .1].map((z): Teil => ({ g: ring(.118, .014, pi, 12), f: S, p: [0, .325, z] })), { g: ring(.09, .02, pi * 2, 16), f: '#3f7fb0', p: [0, .4, .2], r: [.9, 0, 0] }, { g: kugel(.025, 8, 6), f: GOLD, p: [0, .33, .28] }]));
  f.teil('kopf', bauen([{ g: kugel(.125, 18, 14), f: F, f2: F2, s: [1.08, .94, .96] }, { g: kugel(.062, 12, 8), f: W, p: [0, -.04, .088], s: [1.2, .75, .8] }, { g: kugel(.015, 8, 6), f: '#d98a86', p: [0, -.012, .142], s: [1.3, .8, .7] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kegel(.05, .115, 9), f: F2, p: [s * .078, .125, 0], r: [0, 0, -s * .25] }, { g: kegel(.03, .075, 8), f: '#e3aca0', p: [s * .078, .118, .02], r: [0, 0, -s * .25] }, { g: kapsel(.008, .045), f: S, p: [s * .035, .1, .072], r: [-.7, 0, s * .2] }, ...[-1, 0, 1].map((i): Teil => ({ g: walze(.003, .003, .13, 4), f: W, p: [s * .11, -.035 + i * .017, .1], r: [0, s * .35, pi / 2 + s * i * .2] }))])]), [0, .5, .27], 'koerper');
  f.teil('augen', bauen([...auge(-.048, .024, .103, .031, '#8fc23a'), ...auge(.048, .024, .103, .031, '#8fc23a')]), [0, 0, 0], 'kopf', false);
  for (const [n, x, z] of [['vl', -.06, .15], ['vr', .06, .15], ['hl', -.065, -.18], ['hr', .065, -.18]] as const) f.teil(n, bauen([{ g: kapsel(.034, .16), f: F, f2: F2, p: [0, -.12, 0] }, { g: kugel(.04, 9, 7), f: W, p: [0, -.235, .015], s: [.95, .62, 1.3] }]), [x, .27, z], 'koerper');
  f.teil('schwanz', bauen(Array.from({ length: 9 }, (_, i): Teil => { const t = i / 8; return { g: kugel(.038 - t * .012, 9, 7), f: i % 3 === 2 ? S : i === 8 ? W : F, p: [Math.sin(t * 3) * .03, t * t * .36 + t * .06, -t * (1.15 - t * .7) * .3] }; })), [0, .36, -.28], 'koerper');
  const g = new THREE.Group(), stoff = new THREE.MeshBasicMaterial({ color: '#ffd24a', fog: false }); for (const s of [-1, 1]) { const m = new THREE.Mesh(kugel(.032, 12, 10), stoff); m.position.set(s * .048, .024, .122); m.scale.z = .5; g.add(m); } f.teile.kopf.add(g); f.teile.glut = g; g.visible = false;
  f.bewegung = q => { const p = q.teile, s = Math.sin(q.zeit * 11) * q.ruhe * .7; p.vl.rotation.x = p.hr.rotation.x = s; p.vr.rotation.x = p.hl.rotation.x = -s; p.schwanz.rotation.y = Math.sin(q.zeit * 1.6) * .5; p.schwanz.rotation.x = Math.sin(q.zeit * 1.1) * .12; }; f.hoehe = .75; f.scale.setScalar(1.15); return f;
}
export function hahn(): Figur {
  const f = new Figur(false, .24), R = '#b8482a', R2 = '#7d2a1c', G = '#f0b23e', G2 = '#c97a24', rot = '#d8303a';
  f.teil('koerper', bauen([{ g: kugel(.14, 16, 12), f: R, f2: R2, p: [0, .3, 0], s: [.9, .95, 1.2] }, { g: drehform([[.001, 0], [.13, .02], [.1, .12], [.06, .22], [.001, .24]], 14), f: G, f2: G2, p: [0, .33, .09], r: [.35, 0, 0] }, ...Array.from({ length: 9 }, (_, i): Teil => { const s = (i % 3) - 1, r = Math.floor(i / 3); return { g: new THREE.TorusGeometry(.13 + r * .035, .022 - r * .003, 6, 12, pi * .85), f: ['#1f6a58', '#2c4f7a', '#3f8a5a'][(i + r) % 3], f2: '#173a3a', p: [s * .035, .36 + r * .02, -.2 - r * .02], r: [0, pi / 2 + s * .22, .35] }; }), ...[-1, 1].flatMap((s): Teil[] => [{ g: walze(.011, .011, .17, 6), f: '#e8b03e', p: [s * .05, .1, .01] }, ...[-.5, 0, .5].map((w): Teil => ({ g: walze(.009, .006, .08, 5), f: '#e8b03e', p: [s * .05 + Math.sin(w) * .03, .015, .01 + Math.cos(w) * .035], r: [pi / 2, 0, -w] }))])]));
  f.teil('kopf', bauen([{ g: kugel(.07, 14, 10), f: G }, { g: kegel(.024, .075, 8), f: '#e8a03a', p: [0, 0, .095], r: [pi / 2, 0, 0] }, ...[-.045, 0, .045].map((z, i): Teil => ({ g: kugel(.032, 9, 7), f: rot, p: [0, .085 + (i === 1 ? .015 : 0), z], s: [.45, 1.25, .9] })), ...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(.024, 8, 6), f: rot, p: [s * .017, -.055, .066], s: [.6, 1.5, .8] }, { g: kugel(.017, 8, 6), f: '#fffaf0', p: [s * .057, .015, .03] }, { g: kugel(.01, 8, 6), f: '#1d1310', p: [s * .068, .015, .035] }])]), [0, .6, .17], 'koerper');
  for (const [n, x] of [['L', -1], ['R', 1]] as const) f.teil('fluegel' + n, bauen([{ g: kugel(.13, 12, 8), f: '#9a3a22', f2: '#5a2418', p: [x * .015, -.04, -.05], s: [.2, .62, 1.05] }, { g: kugel(.1, 10, 8), f: G2, p: [x * .025, -.09, -.1], s: [.16, .4, 1] }]), [x * .12, .36, .02], 'koerper');
  f.userData.flug = 0; f.bewegung = g => { const fl = g.userData.flug || (g.jubel > 0 ? .7 : 0), s = Math.sin(g.zeit * 24) * fl; g.teile.fluegelL.rotation.z = -fl * 1.25 + s; g.teile.fluegelR.rotation.z = fl * 1.25 - s; if (g.redet > 0) g.teile.kopf.rotation.x = -.45 + Math.sin(g.zeit * 8) * .12; }; f.hoehe = .8; f.scale.setScalar(1.1); return f;
}
/** Eine Musiknote, denn das Konzert ist zu sehen und nicht zu hören. */
export const note = (i: number) => bauen([{ g: kugel(.13, 12, 8), f: '#fff', s: [1.25, .85, .5], r: [0, 0, .4] }, { g: kasten(.04, .52, .04), f: '#fff', p: [.13, .28, 0] }, ...(i % 2 ? [{ g: kugel(.13, 12, 8), f: '#fff', p: [.46, .06, 0] as P, s: [1.25, .85, .5] as P, r: [0, 0, .4] as P }, { g: kasten(.04, .52, .04), f: '#fff', p: [.59, .34, 0] as P }, { g: kasten(.5, .1, .04), f: '#fff', p: [.36, .57, 0] as P, r: [0, 0, .13] as P }] : [{ g: kasten(.2, .07, .04), f: '#fff', p: [.21, .47, 0] as P, r: [0, 0, -.6] as P }])]);
