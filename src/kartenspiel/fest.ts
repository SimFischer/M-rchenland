// Der Schauplatz nach der Partie: ein Festbaum mit Bändern und Wimpeln nach dem Sieg, ein Lagerfeuer nach der Niederlage.
import * as THREE from 'three';
import { stoff } from '../welt/figuren';
import { bauen, drehform, kasten, kegel, kugel, ring, walze, type Teil } from '../welt/formen';
import { ROSENFARBEN, rosenTeile } from '../welt/rosen';
import { rundTextur } from '../welt/tal';

const pi = Math.PI, BUNT = ['#e2607e', '#f0c65a', '#5f9ac4', '#8fbf5a', '#a97cc8'], BODEN = -.32;
export function festplatz(sieg: boolean) {
  const g = new THREE.Group() as THREE.Group & { sieg: boolean; schritt: (dt: number) => void; weg: () => void }, netz = (l: Teil[]) => { const m = new THREE.Mesh(bauen(l), stoff(true)); g.add(m); return m; }; g.sieg = sieg; let t = 0; g.schritt = () => {};
  if (sieg) {
    // Festbaum: Stamm, Blumenkranz, acht Bänder, die sich im Wind drehen, und Wimpelketten zu beiden Seiten
    netz([{ g: walze(.07, .1, 3.6, 10), f: '#c98a5a', f2: '#8a5a34', p: [0, BODEN + 1.8, -2.1] }, ...Array.from({ length: 7 }, (_, i): Teil => ({ g: ring(.1, .028, pi * 2, 14), f: i % 2 ? '#fff6df' : '#e2607e', p: [0, BODEN + .4 + i * .46, -2.1], r: [pi / 2 + .25, 0, 0] })), { g: kugel(.17, 14, 10), f: '#ffd75a', f2: '#c98a1e', p: [0, BODEN + 3.7, -2.1] }]);
    const dreh = new THREE.Group(); dreh.position.set(0, BODEN + 3.15, -2.1); g.add(dreh); dreh.add(new THREE.Mesh(bauen([{ g: ring(.72, .1, pi * 2, 26), f: '#6f9a4c', f2: '#4f7a3c', r: [pi / 2, 0, 0] }, ...Array.from({ length: 10 }, (_, i) => rosenTeile([Math.cos(i * .628) * .72, .06, Math.sin(i * .628) * .72], [0, 1, 0], .2, ROSENFARBEN[i % 3], { fein: false })).flat(), ...Array.from({ length: 10 }, (_, i): Teil => { const a = i * .628, l = 1.5; return { g: kasten(.13, l, .02), f: BUNT[i % 5], p: [Math.cos(a) * 1.02, -l / 2 + .04, Math.sin(a) * 1.02], r: [0, -a + pi / 2, 0] }; })]), stoff(true)));
    const kette = (x0: number, x1: number, h0: number, h1: number, z: number) => Array.from({ length: 13 }, (_, i): Teil => { const q = i / 12; return { g: kegel(.17, .34, 3), f: BUNT[i % 5], p: [x0 + (x1 - x0) * q, h0 + (h1 - h0) * q - Math.sin(q * pi) * .55, z], r: [pi, 0, 0], s: [1, 1, .12] }; });
    netz([...kette(.1, 5.9, BODEN + 3.5, BODEN + 2.9, -2.3), ...kette(-.1, -5.9, BODEN + 3.5, BODEN + 2.9, -2.3), ...[-1, 1].map((s): Teil => ({ g: walze(.05, .07, 3.1, 8), f: '#a8744a', p: [s * 5.95, BODEN + 1.55, -2.3] }))]);
    g.schritt = dt => { t += dt; dreh.rotation.y = t * .35; dreh.rotation.z = Math.sin(t * 1.3) * .03; };
  } else {
    // Lagerfeuer mit Steinkreis und Baumstämmen
    netz([...Array.from({ length: 11 }, (_, i): Teil => ({ g: new THREE.IcosahedronGeometry(.17, 0), f: '#b3a59c', f2: '#7a6d70', p: [Math.cos(i * .571) * .74, BODEN + .06, .9 + Math.sin(i * .571) * .6], r: [i, i * 2, 0] })), ...Array.from({ length: 5 }, (_, i): Teil => ({ g: walze(.07, .08, .95, 8), f: '#8a5a38', f2: '#4a2f22', p: [Math.cos(i * 1.257) * .17, BODEN + .27, .9 + Math.sin(i * 1.257) * .15], r: [Math.sin(i * 1.257) * -.75, 0, Math.cos(i * 1.257) * .75] })), ...[-1, 1].flatMap((s): Teil[] => [{ g: walze(.2, .2, 1.5, 12), f: '#9a6a44', f2: '#5f4030', p: [s * 2.5, BODEN + .18, 1.5], r: [0, s * .5, pi / 2] }])]);
    let reihe = 0; const flamme = (gross: number, farbe: string) => { const m = new THREE.Mesh(drehform([[.001, 0], [.2, .12], [.23, .3], [.13, .62], [.001, 1]], 12), new THREE.MeshBasicMaterial({ color: farbe, transparent: true, opacity: .8, depthWrite: false })); m.renderOrder = 4 + reihe++; m.position.set(0, BODEN + .14, .9); m.scale.setScalar(gross); g.add(m); return m; }, fl = [flamme(1.25, '#ff8a2a'), flamme(.9, '#ffc23a'), flamme(.52, '#fff0a8')];
    const schein = new THREE.Sprite(new THREE.SpriteMaterial({ map: rundTextur(), color: '#ff9a3a', transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); schein.position.set(0, .3, .7); schein.scale.setScalar(7.5); schein.renderOrder = 3; const licht = new THREE.PointLight('#ffae5a', 26, 14, 1.6); licht.position.set(0, 1.1, 1.3); g.add(schein, licht);
    g.schritt = dt => { t += dt; fl.forEach((m, i) => { m.scale.y = [1.25, .9, .52][i] * (1 + Math.sin(t * (7 + i * 2.3)) * .12); m.rotation.y = t * (1 + i); m.rotation.z = Math.sin(t * 5 + i) * .07; }); licht.intensity = 26 + Math.sin(t * 9) * 3; schein.material.opacity = .3 + Math.sin(t * 6) * .04; };
  }
  g.weg = () => g.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); if (m.material !== stoff(true)) (m.material as THREE.Material).dispose(); } });
  return g;
}
