// Figuren im Schloss: Rumpelstilzchen, die Königin (früher Müllerstochter) und das Sterntaler-Mädchen. Nach den Brüdern Grimm.
import * as THREE from 'three';
import { mensch, type Figur } from './figuren';
import { drehform, kapsel, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
const pi = Math.PI;
/** Ein winziger alter Mann mit langem Bart, Hakennase und einer Mütze, die ihm zu groß ist. */
export function rumpelstilzchen(): Figur {
  const r = .34, bart = '#f4efe4', bart2 = '#cfc6b4';
  const f = mensch({ r, haar: '#d9d2c4', iris: '#7a5a1e', aermel: '#3f6f4a', bein: '#8a5a34', schuh: '#5a2f20', kopfY: 1.06, armY: .78, armX: .27, beinY: .28,
    koerper: [{ g: drehform([[.001, .22], [.3, .22], [.35, .3], [.31, .5], [.22, .76], [.15, .86], [.001, .88]], 22), f: '#4f8a58', f2: '#2f5a3c' }, { g: ring(.32, .035), f: '#5a3420', p: [0, .46, 0], r: [pi / 2, 0, 0] }, { g: kasten(.13, .11, .04), f: '#ffd45e', f2: '#b98526', p: [0, .46, .33] }, { g: kasten(.2, .2, .02), f: '#c98a3e', f2: '#94602a', p: [.17, .34, .29], r: [-.1, .5, .06] }, ...[-1, 1].map((s): Teil => ({ g: kegel(.075, .17, 8), f: '#5a2f20', p: [s * .11, .07, .2], r: [1.1, 0, 0] }))],
    kopfTeile: [
      // Mütze: hoch, nach hinten geknickt, mit Goldfaden
      { g: drehform([[.37, 0], [.35, .1], [.25, .3], [.14, .48], [.08, .56]], 20), f: '#c0432f', f2: '#8a2a22', p: [0, .1, -.04], r: [-.28, 0, 0] }, { g: kapsel(.075, .2), f: '#c0432f', f2: '#a03626', p: [.07, .62, -.27], r: [-1, 0, -.6] }, { g: kugel(.075, 10, 8), f: '#ffd45e', p: [.17, .58, -.4] }, { g: ring(.355, .045), f: '#e8b84a', f2: '#b98526', p: [0, .13, -.03], r: [pi / 2 - .28, 0, 0] },
      // Hakennase, buschige Brauen, große Ohren
      { g: kugel(.085, 12, 9), f: '#e8a07c', p: [0, -.05, .37], s: [.85, 1, 1.25] }, { g: kugel(.05, 9, 7), f: '#dd8f6c', p: [0, -.1, .43] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kapsel(.034, .1), f: bart, p: [s * .13, .13, .3], r: [0, 0, pi / 2 + s * .35] }, { g: kegel(.075, .24, 8), f: '#eab08a', p: [s * .37, .02, -.02], r: [0, 0, -s * 1.15], s: [1, 1, .5] }]),
      // Bart bis zum Gürtel
      ...[-1, 1].map((s): Teil => ({ g: kugel(.1, 9, 7), f: bart, p: [s * .1, -.13, .31], s: [1.3, .55, .7], r: [0, 0, -s * .4] })), { g: drehform([[.26, 0], [.25, -.12], [.17, -.36], [.07, -.56], [.001, -.64]].reverse() as [number, number][], 16), f: bart, f2: bart2, p: [0, -.12, .12], s: [1, 1, .72], r: [-.12, 0, 0] }, ...Array.from({ length: 10 }, (_, i): Teil => ({ g: kapsel(.03, .24), f: i % 2 ? '#fffaf0' : '#ded5c4', p: [((i % 5) - 2) * .085, -.3 - Math.floor(i / 5) * .2, .3 - Math.abs((i % 5) - 2) * .035 + Math.floor(i / 5) * .0], r: [-.1, 0, ((i % 5) - 2) * .12] }))] });
  f.scale.setScalar(.72); f.hoehe = 1.25; return f;
}
/** Die Königin trägt noch die Schürze der Müllerstochter und eine kleine Krone. */
export function muellerkoenigin(): Figur {
  const r = .285, H = '#d9a34a', H2 = '#a8702a';
  const f = mensch({ r, haar: H2, iris: '#4b7a94', aermel: '#8a6ab0', bein: '#7a5a9c', schuh: '#5a3a5c', kopfY: 1.38, armY: 1.07, armX: .195,
    koerper: [{ g: drehform([[.001, .05], [.5, .05], [.5, .1], [.38, .44], [.23, .77], [.175, .88], [.205, 1.02], [.15, 1.13], [.001, 1.17]], 28), f: '#8a6ab0', f2: '#553a78' }, { g: ring(.49, .03), f: '#ffd45e', f2: '#b98526', p: [0, .1, 0], r: [pi / 2, 0, 0] }, { g: kasten(.26, .66, .02), f: '#fffaf0', f2: '#e6dcc8', p: [0, .5, .35], r: [-.3, 0, 0] }, { g: ring(.185, .025), f: '#ffd45e', p: [0, .87, 0], r: [pi / 2, 0, 0] }, { g: ring(.155, .045), f: '#fffaf0', p: [0, 1.11, 0], r: [pi / 2, 0, 0] }],
    kopfTeile: [{ g: new THREE.SphereGeometry(r * 1.13, 24, 14, 0, pi * 2, 0, pi * .56), f: H, f2: H2, p: [0, r * .06, -r * .2], r: [-.42, 0, 0] }, ...[-1, 1].map((s): Teil => ({ g: kugel(r * .5, 14, 10), f: H, f2: H2, p: [s * r * .44, r * .7, r * .48], s: [1.05, .42, .7], r: [.2, 0, -s * .55] })), ...Array.from({ length: 7 }, (_, i): Teil => ({ g: kugel(.095 - i * .007, 10, 8), f: i % 2 ? H : '#e8b860', f2: H2, p: [.2 + Math.sin(i * .5) * .03, -.12 - i * .1, .02 + i * .012], s: [1, .85, 1] })), { g: kugel(.05, 8, 6), f: '#c8443c', p: [.23, -.78, .1] },
      { g: walze(.2, .185, .1, 18), f: '#ffd45e', f2: '#c98a1e', p: [0, .31, -.03] }, ...Array.from({ length: 7 }, (_, i): Teil => ({ g: kegel(.045, .13, 6), f: '#ffd45e', p: [Math.sin(i * .898) * .175, .4, Math.cos(i * .898) * .175 - .03] })), ...Array.from({ length: 7 }, (_, i): Teil => ({ g: kugel(.022, 7, 5), f: i % 2 ? '#d8434f' : '#6fc0e0', p: [Math.sin(i * .898) * .2, .31, Math.cos(i * .898) * .2 - .03] }))] });
  f.teile.beinL.visible = f.teile.beinR.visible = false; return f;
}
/** Das Sterntaler-Mädchen im neuen Hemdchen aus feinstem Leinen, barfuß. */
export function sterntaler(): Figur {
  const r = .3, H = '#c98f3e', H2 = '#8f5f26';
  return mensch({ r, haar: H2, iris: '#4f7fb0', aermel: '#fbf6ea', bein: '#f0c19c', schuh: '#f0c19c', kopfY: 1.26, armY: .95, armX: .2,
    koerper: [{ g: drehform([[.001, .2], [.4, .2], [.36, .4], [.26, .7], [.2, .9], [.14, 1.02], [.001, 1.05]], 24), f: '#fffdf6', f2: '#cfd2ea' }, ...Array.from({ length: 8 }, (_, i): Teil => ({ g: new THREE.OctahedronGeometry(.04, 0), f: '#ffe38a', p: [Math.sin(i * .785) * .37, .3 + (i % 2) * .08, Math.cos(i * .785) * .37] })), { g: ring(.14, .035), f: '#fffaf0', p: [0, 1.0, 0], r: [pi / 2, 0, 0] }],
    kopfTeile: [{ g: new THREE.SphereGeometry(r * 1.13, 24, 14, 0, pi * 2, 0, pi * .56), f: H, f2: H2, p: [0, r * .06, -r * .2], r: [-.42, 0, 0] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(r * .5, 14, 10), f: H, f2: H2, p: [s * r * .44, r * .7, r * .48], s: [1.05, .42, .7], r: [.2, 0, -s * .55] }, ...Array.from({ length: 5 }, (_, i): Teil => ({ g: kugel(.08 - i * .006, 9, 7), f: i % 2 ? H : '#dba552', f2: H2, p: [s * (.27 + Math.sin(i) * .01), -.1 - i * .09, 0], s: [1, .85, 1] }))]), ...Array.from({ length: 7 }, (_, i): Teil => { const w = (i - 3) * .45; return { g: new THREE.OctahedronGeometry(i === 3 ? .06 : .04, 0), f: '#ffe38a', f2: '#f0b83c', p: [Math.sin(w) * .33, .22 - Math.abs(w) * .05, Math.cos(w) * .31 - .02] }; })] });
}
