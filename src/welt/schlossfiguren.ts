// Das Sterntaler-Mädchen im Schloss. Nach den Brüdern Grimm. Königin und Rumpelstilzchen: maerchenfiguren.ts
import * as THREE from 'three';
import { mensch, type Figur } from './figuren';
import { drehform, kugel, ring, type Teil } from './formen';
const pi = Math.PI;
/** Das Sterntaler-Mädchen im neuen Hemdchen aus feinstem Leinen, barfuß. */
export function sterntaler(): Figur {
  const r = .3, H = '#c98f3e', H2 = '#8f5f26';
  return mensch({ r, haar: H2, iris: '#4f7fb0', aermel: '#fbf6ea', bein: '#f0c19c', schuh: '#f0c19c', kopfY: 1.26, armY: .95, armX: .2,
    koerper: [{ g: drehform([[.001, .2], [.4, .2], [.36, .4], [.26, .7], [.2, .9], [.14, 1.02], [.001, 1.05]], 24), f: '#fffdf6', f2: '#cfd2ea' }, ...Array.from({ length: 8 }, (_, i): Teil => ({ g: new THREE.OctahedronGeometry(.04, 0), f: '#ffe38a', p: [Math.sin(i * .785) * .37, .3 + (i % 2) * .08, Math.cos(i * .785) * .37] })), { g: ring(.14, .035), f: '#fffaf0', p: [0, 1.0, 0], r: [pi / 2, 0, 0] }],
    kopfTeile: [{ g: new THREE.SphereGeometry(r * 1.13, 24, 14, 0, pi * 2, 0, pi * .56), f: H, f2: H2, p: [0, r * .06, -r * .2], r: [-.42, 0, 0] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(r * .5, 14, 10), f: H, f2: H2, p: [s * r * .44, r * .7, r * .48], s: [1.05, .42, .7], r: [.2, 0, -s * .55] }, ...Array.from({ length: 5 }, (_, i): Teil => ({ g: kugel(.08 - i * .006, 9, 7), f: i % 2 ? H : '#dba552', f2: H2, p: [s * (.27 + Math.sin(i) * .01), -.1 - i * .09, 0], s: [1, .85, 1] }))]), ...Array.from({ length: 7 }, (_, i): Teil => { const w = (i - 3) * .45; return { g: new THREE.OctahedronGeometry(i === 3 ? .06 : .04, 0), f: '#ffe38a', f2: '#f0b83c', p: [Math.sin(w) * .33, .22 - Math.abs(w) * .05, Math.cos(w) * .31 - .02] }; })] });
}
