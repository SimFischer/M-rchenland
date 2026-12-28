// Flügel für das Flügelpferd. Ein eigenes Modell gibt es dafür nicht: Federn aus kleinen Formen, der Schlag ist gerechnet.
import * as THREE from 'three';
import { bauen, kapsel, kugel, type Teil } from './formen';
import { farbMat } from './material';

const pi = Math.PI, WURZEL = new THREE.Vector3(.42, 3.2, .72);
/** Eine Feder. a = Richtung (0 = nach hinten, pi/2 = nach außen), l = Länge. */
const feder = (x: number, z: number, y: number, a: number, l: number, b: number, f: string, f2: string): Teil => ({ g: kugel(1, 9, 6), f, f2, s: [b, .035, l / 2], p: [x + Math.sin(a) * l / 2, y, z - Math.cos(a) * l / 2], r: [.05, -a, .1] });
let geo: [THREE.BufferGeometry, THREE.BufferGeometry] | null = null;
const geos = () => geo ??= [
  bauen([{ g: kapsel(.13, 1.35), f: '#ffffff', f2: '#efe2ee', p: [.75, .02, 0], r: [0, 0, pi / 2] }, ...Array.from({ length: 8 }, (_, i) => feder(.05 + i * .2, .02, -.05, .04 + i * .035, 1.35 + i * .07, .17, '#f6d3df', '#e3a9c2')), ...Array.from({ length: 8 }, (_, i) => feder(.08 + i * .2, .06, .02, .05 + i * .03, .85, .16, '#fff2f5', '#f3cfdc')), ...Array.from({ length: 7 }, (_, i) => feder(.12 + i * .21, .1, .08, .05, .46, .14, '#ffffff', '#fbe7ee'))]),
  bauen([{ g: kapsel(.1, .95), f: '#ffffff', f2: '#efe2ee', p: [.5, .02, 0], r: [0, 0, pi / 2] }, ...Array.from({ length: 10 }, (_, i) => feder(.08 + i * .105, .02, -.05 + i * .004, .3 + i * .125, 1.75 + Math.sin(i / 9 * pi) * .5, .16, '#f6d3df', '#dc93b3')), ...Array.from({ length: 8 }, (_, i) => feder(.1 + i * .12, .05, .03, .28 + i * .14, 1, .15, '#fff2f5', '#f3cfdc')), ...Array.from({ length: 6 }, (_, i) => feder(.1 + i * .15, .08, .08, .25 + i * .15, .5, .12, '#ffffff', '#fbe7ee')), { g: kugel(.13, 10, 8), f: '#ffe07a', f2: '#d9a23a', p: [1.03, .03, .02] }]),
];
const stoffe: Record<string, THREE.Material> = {}, stoff = (bunt: boolean) => stoffe[String(bunt)] ??= Object.assign(farbMat({ immerBunt: bunt }, { side: THREE.DoubleSide }), { userData: { geteilt: true } });
export class Fluegel extends THREE.Group {
  private arme: { innen: THREE.Group; aussen: THREE.Group }[] = []; private offen = 0; private takt = 0; private ruhe = NaN;
  constructor(bunt: boolean, private ruecken: THREE.Object3D | undefined) {
    super(); for (const s of [1, -1]) { const halb = new THREE.Group(), innen = new THREE.Group(), aussen = new THREE.Group(); halb.scale.x = s; halb.position.set(WURZEL.x * s, WURZEL.y, WURZEL.z); innen.rotation.order = aussen.rotation.order = 'YZX'; aussen.position.set(1.48, .02, 0); const [a, b] = geos().map(g => { const m = new THREE.Mesh(g, stoff(bunt)); m.castShadow = true; return m; }); innen.add(a, aussen); aussen.add(b); halb.add(innen); this.add(halb); this.arme.push({ innen, aussen }); }
  }
  /** weit: 0 = angelegt, 1 = ausgebreitet. schnell: Schläge pro Sekunde. */
  aktualisieren(dt: number, weit: number, schnell: number) {
    this.offen += (weit - this.offen) * Math.min(1, dt * 4.5); this.takt += dt * schnell * pi * 2; const o = this.offen, z = 1 - o, schlag = Math.sin(this.takt) * o, nach = Math.sin(this.takt - .9) * o;
    for (const { innen, aussen } of this.arme) { innen.rotation.set(-1.25 * z + .08 * o, 1.3 * z - .12 * o, .3 * z + (.3 + schlag * .62) * o); aussen.rotation.set(0, .12 * z - .1 * o, -.18 * z + (.05 + nach * .55) * o); aussen.scale.setScalar(1 - .3 * z); }
    // Der Rücken wippt beim Laufen, die Flügel wippen mit.
    const r = this.ruecken; if (r && this.parent) { const y = this.parent.worldToLocal(r.getWorldPosition(v)).y; if (Number.isNaN(this.ruhe)) this.ruhe = y; this.position.y = y - this.ruhe; }
  }
}
const v = new THREE.Vector3();
