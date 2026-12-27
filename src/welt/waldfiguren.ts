// Figuren im Tiefen Wald: der verkleidete Wolf, die Eule und die Ente. Menschen: grimmfiguren.ts
import * as THREE from 'three';
import { bauen, drehform, kapsel, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
import { auge, Figur } from './figuren';

const pi = Math.PI;


/** Stücke der Verkleidung in der Reihenfolge, in der sie fallen. */
export const VERKLEIDUNG = ['brille', 'tuch', 'haube', 'nachthemd'];
/** Der Wolf auf zwei Beinen. teile.brille, tuch, haube und nachthemd sind seine Verkleidung. */
export function verkleideterWolf(): Figur {
  const f = new Figur(false, .62), g = '#77737a', g2 = '#504c55', hell = '#c9c1b4';
  f.teil('koerper', bauen([{ g: drehform([[.001, 0], [.27, .02], [.33, .28], [.31, .58], [.22, .86], [.001, .92]], 20), f: g, f2: g2 }, { g: kugel(.25, 16, 12), f: hell, p: [0, .42, .15], s: [.9, 1.5, .75] }, ...Array.from({ length: 9 }, (_, i): Teil => ({ g: kegel(.07, .18, 5), f: g2, p: [Math.sin((i - 4) * .55 + pi) * .24, .84, Math.cos((i - 4) * .55 + pi) * .2], r: [-.7 * Math.cos((i - 4) * .55), 0, .7 * Math.sin((i - 4) * .55)] }))]), [0, .62, 0]);
  f.teil('kopf', bauen([{ g: kugel(.25, 20, 16), f: g, f2: g2, s: [1.02, .95, 1] }, { g: kugel(.15, 16, 12), f: g, f2: hell, p: [0, -.06, .3], s: [.85, .72, 1.6] }, { g: kugel(.12, 14, 10), f: hell, p: [0, -.13, .27], s: [.8, .45, 1.6] }, { g: kugel(.05, 10, 8), f: '#1d1a1c', p: [0, -.01, .54], s: [1.2, .9, .8] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kegel(.11, .5, 8), f: g2, p: [s * .2, .36, -.02], r: [-.05, 0, -s * .42], s: [1, 1, .6] }, { g: kegel(.07, .38, 8), f: '#b98a82', p: [s * .2, .35, .025], r: [-.05, 0, -s * .42], s: [1, 1, .5] }, { g: kegel(.09, .2, 6), f: hell, p: [s * .22, -.08, .04], r: [0, 0, s * 2.2] }, { g: kapsel(.014, .09), f: g2, p: [s * .1, .13, .21], r: [0, 0, pi / 2 - s * .5] }, { g: kegel(.018, .06, 6), f: '#fffaf0', p: [s * .065, -.15, .46], r: [pi, 0, 0] }])]), [0, 1.03, .06], 'koerper');
  f.teil('augen', bauen([...auge(-.1, .05, .19, .052, '#e0a92c'), ...auge(.1, .05, .19, .052, '#e0a92c')]), [0, 0, 0], 'kopf', false);
  for (const [n, s] of [['L', -1], ['R', 1]] as const) {
    f.teil('arm' + n, bauen([{ g: kapsel(.08, .42), f: g, f2: g2, p: [s * .05, -.24, 0], r: [0, 0, s * .14] }, { g: kugel(.1, 12, 8), f: g2, p: [s * .1, -.52, .02] }, ...[-1, 0, 1].map((i): Teil => ({ g: kegel(.018, .07, 5), f: '#f3ead6', p: [s * .1 + i * .05, -.6, .06], r: [pi, 0, 0] }))]), [s * .27, .74, .02], 'koerper');
    f.teil('bein' + n, bauen([{ g: kapsel(.11, .3), f: g, f2: g2, p: [0, -.22, 0] }, { g: kapsel(.075, .16), f: g2, p: [0, -.46, -.03] }, { g: kugel(.11, 12, 8), f: g2, p: [0, -.6, .08], s: [.9, .55, 1.5] }]), [s * .16, .68, 0]);
  }
  f.teil('schwanz', bauen([0, 1, 2, 3, 4].map((i): Teil => ({ g: kugel(.1 + Math.sin(i * .75) * .05, 10, 8), f: i > 3 ? hell : g, f2: g2, p: [0, -.02 - i * .05, -i * .13] }))), [0, .2, -.26], 'koerper');
  f.teil('nachthemd', bauen([{ g: drehform([[.48, -.5], [.46, -.44], [.4, .1], [.37, .5], [.27, .86], [.17, .93]], 26), f: '#f4f1e6', f2: '#c9d2dc' }, ...Array.from({ length: 22 }, (_, i): Teil => ({ g: kugel(.055, 7, 5), f: '#ffffff', p: [Math.sin(i * .2856) * .48, -.5, Math.cos(i * .2856) * .48] })), ...[0, 1, 2, 3].map((i): Teil => ({ g: kugel(.024, 8, 6), f: '#8fa9c9', p: [0, .72 - i * .15, .35 + i * .015] })), ...[-1, 1].map((s): Teil => ({ g: kugel(.15, 12, 8), f: '#f4f1e6', f2: '#d5dbe2', p: [s * .3, .7, .02], s: [1, 1.2, 1] }))]), [0, 0, 0], 'koerper');
  f.teil('tuch', bauen([{ g: drehform([[.42, .5], [.37, .68], [.24, .9]], 24), f: '#b04a55', f2: '#7a2f3c' }, ...Array.from({ length: 16 }, (_, i): Teil => ({ g: kegel(.035, .12, 5), f: '#e9b45a', p: [Math.sin(i * .3927) * .42, .46, Math.cos(i * .3927) * .42], r: [pi, 0, 0] })), { g: kugel(.07, 10, 8), f: '#b04a55', p: [0, .74, .34] }, ...[-1, 1].map((s): Teil => ({ g: kegel(.06, .22, 6), f: '#b04a55', f2: '#7a2f3c', p: [s * .07, .63, .39], r: [.1, 0, s * .4] }))]), [0, 0, 0], 'koerper');
  f.teil('haube', bauen([{ g: new THREE.SphereGeometry(.34, 22, 14, 0, pi * 2, 0, pi * .55), f: '#fffaf0', f2: '#dcd3c2', p: [0, .08, -.06], r: [-.45, 0, 0] }, ...Array.from({ length: 17 }, (_, i): Teil => { const a = (i - 8) * .235; return { g: kugel(.055, 7, 5), f: '#ffffff', f2: '#e9d9dc', p: [Math.sin(a) * .33, .25 - Math.abs(a) * .1, Math.cos(a) * .25 + .0] }; }), ...[-1, 1].map((s): Teil => ({ g: kugel(.07, 8, 6), f: '#e58aa5', p: [s * .07, .37, .2], s: [1.3, .8, .5], r: [0, 0, s * .3] })), { g: kugel(.035, 8, 6), f: '#c8607d', p: [0, .37, .225] }]), [0, 0, 0], 'kopf');
  f.teil('brille', bauen([...[-1, 1].map((s): Teil => ({ g: ring(.095, .014, pi * 2, 20), f: '#d8a63c', p: [s * .108, .03, .275] })), { g: kasten(.05, .015, .015), f: '#d8a63c', p: [0, .045, .285] }, ...[-1, 1].map((s): Teil => ({ g: walze(.008, .008, .26, 5), f: '#d8a63c', p: [s * .215, .05, .16], r: [pi / 2, 0, s * .1] }))]), [0, 0, 0], 'kopf', false);
  f.teile.kopf.scale.setScalar(1.28); f.teile.kopf.position.y = 1.08; f.bewegung = q => { q.teile.schwanz.rotation.y = Math.sin(q.zeit * 1.9) * .35; }; f.hoehe = 2.05; return f;
}
/** Die Eule auf dem Baumstumpf. schlaeft hält ihre Augen zu. */
export function eule(): Figur {
  const f = new Figur(false, .3), b = '#9a7550', b2 = '#6a4c34', h = '#ecd9b4';
  f.teil('koerper', bauen([{ g: kugel(.26, 20, 16), f: b, f2: b2, p: [0, .3, 0], s: [1, 1.25, .95] }, { g: kugel(.2, 16, 12), f: h, p: [0, .27, .1], s: [.95, 1.25, .8] }, ...Array.from({ length: 12 }, (_, i): Teil => ({ g: kugel(.03, 6, 4), f: '#b98f5e', p: [((i % 4) - 1.5) * .085 + (i > 3 && i < 8 ? .04 : 0), .4 - Math.floor(i / 4) * .1, .255 - Math.abs((i % 4) - 1.5) * .02], s: [1, 1.2, .4] })), ...[-1, 1].flatMap((s): Teil[] => [0, 1, 2].map((i): Teil => ({ g: kugel(.035, 7, 5), f: '#e0a431', p: [s * .1 + (i - 1) * .045, .0, .13], s: [.7, .6, 1.4] })))]));
  f.teil('kopf', bauen([{ g: kugel(.235, 20, 16), f: b, f2: b2, s: [1.12, .92, .95] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(.125, 16, 10), f: h, p: [s * .1, .01, .165], s: [1, 1.05, .4] }, { g: kegel(.06, .17, 6), f: b2, p: [s * .17, .21, .02], r: [0, 0, -s * .5] }]), { g: kegel(.035, .1, 6), f: '#e0a431', p: [0, -.04, .25], r: [2.6, 0, 0] }]), [0, .66, .03], 'koerper');
  f.teil('augen', bauen([...auge(-.1, .015, .2, .075, '#e8a020'), ...auge(.1, .015, .2, .075, '#e8a020')]), [0, 0, 0], 'kopf', false); f.teil('lider', bauen([-1, 1].map((s): Teil => ({ g: ring(.06, .013, pi, 12), f: b2, p: [s * .1, .02, .23], r: [0, 0, pi] }))), [0, 0, 0], 'kopf', false); f.teile.lider.visible = false;
  for (const [n, s] of [['L', -1], ['R', 1]] as const) f.teil('fluegel' + n, bauen([{ g: kugel(.16, 12, 10), f: b2, f2: '#523a28', p: [0, -.16, 0], s: [.45, 1.5, .95] }, ...[0, 1, 2].map((i): Teil => ({ g: kugel(.07, 8, 6), f: b, p: [s * .045, -.08 - i * .1, .03 - i * .03], s: [.5, 1, 1] }))]), [s * .25, .48, -.02], 'koerper');
  f.bewegung = q => { const j = q.jubel > 0 ? Math.abs(Math.sin(q.zeit * 14)) * 1.3 : 0; q.teile.fluegelL.rotation.z = -j; q.teile.fluegelR.rotation.z = j; }; f.hoehe = .9; f.scale.setScalar(1.15); return f;
}
export const euleSchlaeft = (f: Figur, zu: boolean) => { f.teile.augen.visible = !zu; f.teile.lider.visible = zu; };
/** Die weiße Ente vom Teich. Im Märchen trägt sie die Kinder übers Wasser. */
export function ente(): Figur {
  const f = new Figur(false, .34), w = '#fdfaf2', w2 = '#d3d9e2'; f.teil('koerper', bauen([{ g: kugel(.3, 18, 14), f: w, f2: w2, p: [0, .2, 0], s: [.85, .7, 1.25] }, { g: kegel(.13, .3, 8), f: w, f2: w2, p: [0, .33, -.38], r: [-.95, 0, 0], s: [1, 1, .6] }, { g: kapsel(.085, .18), f: w, p: [0, .42, .27], r: [.2, 0, 0] }, ...[-1, 1].flatMap((s): Teil[] => [0, 1, 2].map((i): Teil => ({ g: kugel(.14, 10, 8), f: i ? '#eceff4' : w, f2: w2, p: [s * (.21 + i * .01), .27 - i * .02, .04 - i * .11], s: [.4, .75 - i * .1, 1.3] })))]));
  f.teil('kopf', bauen([{ g: kugel(.14, 16, 12), f: w }, { g: kugel(.075, 12, 8), f: '#f0a83a', p: [0, -.03, .17], s: [1, .35, 1.3] }, ...[-1, 1].map((s): Teil => ({ g: kugel(.022, 8, 6), f: '#1d1310', p: [s * .095, .035, .09] }))]), [0, .62, .31], 'koerper'); f.bewegung = q => { q.teile.kopf.rotation.y = Math.sin(q.zeit * .6) * .5; q.teile.koerper.rotation.z = Math.sin(q.zeit * 1.3) * .04; }; f.hoehe = .75; f.scale.setScalar(1.15); return f;
}
