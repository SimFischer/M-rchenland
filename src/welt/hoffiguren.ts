// Figuren für das zweite Märchen im Stall: Schaf und Maus.
import { bauen, kapsel, kugel, walze, type Teil } from './formen';
import { auge, Figur } from './figuren';

export function schaf(): Figur {
  const f = new Figur(false, .5), l: Teil[] = Array.from({ length: 22 }, (_, i): Teil => { const y = 1 - (i + .5) / 22 * 2, a = i * 2.4, q = Math.sqrt(1 - y * y); return { g: kugel(.19, 9, 7), f: '#fff9ec', f2: '#ded3bf', p: [Math.cos(a) * q * .24, .58 + y * .2, Math.sin(a) * q * .4] }; });
  f.teil('koerper', bauen([{ g: kugel(.32, 14, 10), f: '#fff9ec', p: [0, .58, 0], s: [.9, .85, 1.35] }, ...l])); f.teil('kopf', bauen([{ g: kugel(.16, 14, 10), f: '#4a3a33', p: [0, 0, .06], s: [.85, 1.1, 1.15] }, { g: kugel(.13, 10, 8), f: '#fff9ec', p: [0, .13, -.02] }, ...[-1, 1].map((s): Teil => ({ g: kugel(.07, 8, 6), f: '#4a3a33', p: [s * .18, .05, -.02], s: [1.4, .5, .8], r: [0, 0, -s * .4] }))]), [0, .76, .5], 'koerper'); f.teil('augen', bauen([...auge(-.075, .04, .19, .035, '#c98f2c'), ...auge(.075, .04, .19, .035, '#c98f2c')]), [0, 0, 0], 'kopf', false);
  for (const [n, s] of [['L', -1], ['R', 1]] as const) f.teil('bein' + n, bauen([-.24, .24].map((z): Teil => ({ g: walze(.05, .045, .38, 7), f: '#4a3a33', p: [0, -.16, z] }))), [s * .16, .36, 0]); f.hoehe = 1; return f;
}
export function maus(): Figur {
  const f = new Figur(false, .2); f.teil('koerper', bauen([{ g: kugel(.13, 14, 10), f: '#a59a94', f2: '#7f756f', p: [0, .15, 0], s: [.9, 1.05, 1.1] }, { g: kugel(.09, 12, 8), f: '#efe6da', p: [0, .13, .07] }, { g: kapsel(.012, .3), f: '#d9a08e', p: [.05, .06, -.24], r: [1.3, .3, 0] }]));
  f.teil('kopf', bauen([{ g: kugel(.095, 14, 10), f: '#a59a94', s: [1, .95, 1.15] }, { g: kugel(.024), f: '#e58aa5', p: [0, -.005, .125] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(.065, 12, 8), f: '#8d827c', p: [s * .085, .085, -.02], s: [1, 1, .35] }, { g: kugel(.045, 10, 8), f: '#e9b7a8', p: [s * .085, .085, .005], s: [1, 1, .3] }, { g: kugel(.018), f: '#1d1310', p: [s * .045, .03, .09] }])]), [0, .32, .05], 'koerper'); f.hoehe = .5; return f;
}
