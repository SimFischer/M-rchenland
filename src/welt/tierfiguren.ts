// Igel, Kater und Froschkönig im Stil der Märchenfiguren. Igel und Kater nutzen Skelett, Augen und Bewegungen aus dem Figurenbaukasten.
import * as THREE from 'three';
import { Figur, stoff } from './figuren';
import { bauen, drehform, kapsel, kasten, kegel, kugel, ring, walze, type Teil } from './formen';
import { ModellFigur, type Bauplan, type Wahl } from './modellfigur';
import { konturStoff } from './tiere';

type P = [number, number, number];
const pi = Math.PI, GOLD = '#ffcf4a', GOLD2 = '#c98a1e';
const glieder = (fell: string, pfote: string, fuss: string): Wahl[] => ['L', 'R'].flatMap((s): Wahl[] => [{ nimm: 'wams' + s, farben: { haut: pfote, lila: fell, grau: fell, braun: fell, gruen: fell, rot: fell, schwarz: fell } }, { nimm: 'stiefel' + s, farben: { braun: fuss, grau: fuss, schwarz: fuss } }]);
/** Große glänzende Augen. b = Breite der Pupille. */
const augen = (b = 1): Teil[] => [-1, 1].flatMap((s): Teil[] => [{ g: kugel(.083, 18, 14), f: '#231815', p: [s * .195, 1.655, .432], s: [b, 1.2, .5], r: [-.02, s * .3, 0] }, { g: kugel(.026, 9, 7), f: '#ffffff', p: [s * .195 + .026, 1.695, .468] }, { g: kugel(.013, 7, 5), f: '#ffffff', p: [s * .195 - .024, 1.625, .47] }]);
const wangen = (f: string, y = 1.5): Teil[] => [-1, 1].map((s): Teil => ({ g: kugel(.08, 12, 8), f, p: [s * .31, y, .37], s: [1, .68, .3], r: [0, s * .66, 0] }));

/** Ein Stachel: dunkler Schaft, helle Spitze. */
function stachel(p: THREE.Vector3, n: THREE.Vector3, l: number, d: number, k: number): Teil[] {
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)), r: P = [e.x, e.y, e.z], q = (s: number): P => [p.x + n.x * s, p.y + n.y * s, p.z + n.z * s];
  return [{ g: new THREE.CylinderGeometry(d * .6, d, l * .6, 5, 1, true), f: ['#5a3823', '#6d4629', '#4a2e1c'][k % 3], p: q(l * .3), r }, { g: new THREE.ConeGeometry(d * .6, l * .44, 5, 1, true), f: '#f8e6b8', p: q(l * .82), r }];
}
function stachelkleid(anzahl: number, mitte: P, weit: P, kamm: P, lang: number, frei: (n: THREE.Vector3) => boolean): Teil[] {
  const l: Teil[] = []; for (let i = 0; i < anzahl; i++) {
    const y = 1 - (i + .5) / anzahl * 2, a = i * 2.39996, q = Math.sqrt(1 - y * y), n = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q); if (frei(n)) continue;
    l.push(...stachel(new THREE.Vector3(mitte[0] + n.x * weit[0], mitte[1] + n.y * weit[1], mitte[2] + n.z * weit[2]), n.clone().add(new THREE.Vector3(...kamm)).normalize(), lang * (1 + (i % 4) * .07), .058, i));
  } return l;
}
let igelPlan: Bauplan | null = null;
/** Der Begleiter, bleibt immer farbig. Der Igel und seine Frau sehen wie im Märchen genau gleich aus. */
export function igel(): Figur {
  igelPlan ??= { name: 'igel', mass: .52, kopf: 1.06, lid: '#e9c796', teile: [...glieder('#a87b50', '#f3d9ab', '#b98a5c')], anbau: [
    { an: 'spine', rock: true, teile: [{ g: drehform([[.001, .2], [.27, .22], [.41, .4], [.43, .62], [.37, .9], [.26, 1.12], [.001, 1.25]], 26), f: '#6b4529', f2: '#4f321f', p: [0, 0, -.03] }, { g: kugel(.39, 22, 16), f: '#fbe8c2', f2: '#ecd09a', p: [0, .68, .11], s: [.86, 1.12, .84] }] },
    { an: 'chest', teile: stachelkleid(165, [0, .7, -.05], [.38, .46, .36], [0, .3, -.15], .25, n => n.z > .12 || n.y < -.72 || n.y > .8) },
    { an: 'chest', teile: [{ g: ring(.28, .085, pi * 2, 24), f: '#dc4a3e', f2: '#b23a33', p: [0, 1.17, .02], r: [pi / 2 - .12, 0, 0] }, { g: kasten(.17, .36, .05), f: '#dc4a3e', f2: '#a8332f', p: [.15, .96, .4], r: [-.12, .2, .14] }, { g: kugel(.085, 12, 8), f: '#e65f50', p: [.12, 1.13, .36] }] },
    { an: 'head', teile: [{ g: kugel(.5, 28, 20), f: '#fbe8c2', f2: '#efd4a0', p: [0, 1.64, -.02], s: [1, .97, .95] }, { g: kugel(.53, 26, 18), f: '#6b4529', f2: '#4f321f', p: [0, 1.7, -.1] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(.125, 14, 10), f: '#a87b50', p: [s * .4, 1.98, .15], s: [1, 1, .5], r: [0, s * .5, 0] }, { g: kugel(.08, 12, 8), f: '#f0b69a', p: [s * .415, 1.975, .19], s: [1, 1, .4], r: [0, s * .5, 0] }]),
      { g: drehform([[.001, 0], [.18, .01], [.155, .1], [.1, .2], [.06, .27], [.001, .29]], 20), f: '#f7ddb0', f2: '#f0cf98', p: [0, 1.5, .39], r: [pi / 2 - .06, 0, 0] }, { g: kugel(.075, 14, 10), f: '#2b1a14', p: [0, 1.53, .69], s: [1.1, .9, .9] }] },
    { an: 'head', teile: stachelkleid(185, [0, 1.7, -.1], [.49, .49, .49], [0, .22, -.22], .27, n => n.z > (n.y > .5 ? .56 : .3) || n.y < -.42 || (n.z > 0 && n.y < .1)) },
    { an: 'head', ohneKontur: true, teile: [...augen(), ...wangen('#f29a86', 1.47), { g: kugel(.02, 8, 6), f: '#ffffff', p: [.025, 1.56, .745] }, { g: new THREE.TorusGeometry(.085, .013, 6, 14, pi * .8), f: '#8a3f30', p: [0, 1.385, .455], r: [.25, 0, pi * 1.1] }, ...[-1, 1].map((s): Teil => ({ g: kapsel(.02, .09), f: '#7a5233', p: [s * .2, 1.815, .43], r: [-.12, s * .4, pi / 2 - s * .12] }))] }] };
  return new ModellFigur(igelPlan, true);
}
let kugelNetz: [THREE.BufferGeometry, THREE.BufferGeometry] | null = null;
/** Ein Igel rollt sich zur Stachelkugel ein: Er beugt sich vor, macht sich klein und dreht sich ein. Ab und zu lugen Augen und Nase heraus. */
export class Igelkugel extends THREE.Group {
  private rolle = new THREE.Group(); private guck = new THREE.Group(); private zeit = 0; /** 0 = steht, 1 = ganz eingerollt. */ anteil = 0; /** Laufende Bewegung, damit eine neue die alte ablöst. */ lauf = 0;
  constructor(private f: ModellFigur) {
    super(); kugelNetz ??= [bauen([{ g: kugel(.36, 22, 16), f: '#6b4529', f2: '#4f321f' }, ...stachelkleid(210, [0, 0, 0], [.34, .34, .34], [0, .12, -.12], .19, n => n.z > .86)]), bauen([{ g: kugel(.2, 16, 12), f: '#fbe8c2', f2: '#efd4a0', s: [1, .85, .7] }, { g: kegel(.075, .17, 12), f: '#f7ddb0', p: [0, -.03, .17], r: [pi / 2, 0, 0] }, { g: kugel(.04, 10, 8), f: '#2b1a14', p: [0, -.03, .26] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(.036, 10, 8), f: '#231815', p: [s * .085, .055, .125], s: [1, 1.25, .7] }, { g: kugel(.012, 6, 5), f: '#ffffff', p: [s * .085 + .012, .072, .15] }])])];
    for (const [g, z] of [[kugelNetz[0], this.rolle], [kugelNetz[1], this.guck]] as const) { const m = new THREE.Mesh(g, stoff(true)), k = new THREE.Mesh(g, konturStoff(true, .008)); m.castShadow = true; k.userData.kontur = true; z.add(m, k); }
    this.rolle.add(this.guck); this.add(this.rolle); this.visible = false; f.add(this); f.bewegung = (_, dt) => this.wackeln(dt);
  }
  setzen(t: number) {
    const st = THREE.MathUtils.smoothstep; this.anteil = t; const f = this.f, klein = st(t, .1, .6); f.buckel = 1.25 * st(t, 0, .5); f.leib.scale.setScalar(f.mass * (1 - .5 * klein)); f.leib.position.y = .1 * klein; f.leib.visible = t < .58; f.augenZu = t > .15; this.visible = t > .42;
    this.scale.setScalar(.62 + .38 * st(t, .42, .8)); this.position.y = .4 * this.scale.x + Math.sin(st(t, .45, 1) * pi) * .16; this.rolle.rotation.x = (1 - st(t, .42, 1)) * -pi * 1.6; if (t < 1) this.guck.position.z = .1;
  }
  private wackeln(dt: number) { if (this.anteil < 1) return; this.zeit += dt; const u = this.zeit % 2.4, raus = THREE.MathUtils.smoothstep(u, .7, .95) * (1 - THREE.MathUtils.smoothstep(u, 1.8, 2)); this.guck.position.z = .1 + .2 * raus; this.rolle.rotation.z = u < .5 ? Math.sin(u * 38) * .07 : Math.sin(u * 9) * .05 * raus; }
}

/** Schaft und Schuh getrennt, denn der Schuh folgt dem Fuß. */
const schaft = (x: number): Teil[] => [{ g: drehform([[.001, .06], [.165, .07], [.16, .2], [.18, .34], [.195, .41], [.15, .415]], 20), f: '#b5442f', f2: '#7e281c', p: [x, 0, 0] }, { g: ring(.19, .034, pi * 2, 22), f: GOLD, f2: GOLD2, p: [x, .405, 0], r: [pi / 2, 0, 0] }];
const schuh = (x: number): Teil[] => [{ g: kugel(.19, 18, 12), f: '#b5442f', f2: '#7e281c', p: [x, .11, .1], s: [.95, .74, 1.62] }, { g: kugel(.18, 16, 8), f: '#4a2a1c', p: [x, .035, .1], s: [1.02, .22, 1.72] }, { g: kasten(.1, .08, .03), f: GOLD, f2: GOLD2, p: [x, .232, .2], r: [-.6, 0, 0] }];
export const stiefelpaar = () => bauen([-.17, .17].flatMap(x => [...schaft(x), ...schuh(x)])).scale(.62, .62, .62);
const bogen = new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new THREE.Vector3(Math.sin(t * 4.2) * .16, t * t * .92, -.02 - Math.sin(t * 1.9) * .42); }));
const schwanzTeile = (f: string, f2: string, s: string, h: string): Teil[] => [{ g: new THREE.TubeGeometry(bogen, 22, .085, 10), f, f2 }, ...[.3, .48, .66].map((t): Teil => { const p = bogen.getPoint(t), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), bogen.getTangent(t))); return { g: walze(.089, .089, .07, 12), f: s, p: [p.x, p.y, p.z], r: [e.x, e.y, e.z] }; }), ...[.86, .93, 1].map((t): Teil => { const p = bogen.getPoint(t); return { g: kugel(.1, 12, 9), f: h, p: [p.x, p.y, p.z] }; })];
let katerPlan: Bauplan | null = null;
/** Der Kater aus der Mühle. Die Stiefel bekommt er erst nach dem Rätsel: teile.stiefelL und teile.stiefelR. */
export function kater(): Figur {
  const F = '#8b90a3', F2 = '#666b80', S = '#535769', H = '#fbf5ea';
  katerPlan ??= { name: 'kater', mass: .6, lid: '#7f8498', teile: [...glieder(F, H, H)], anbau: [
    { an: 'spine', rock: true, teile: [{ g: drehform([[.001, .32], [.2, .33], [.31, .45], [.335, .62], [.31, .85], [.31, 1.02], [.24, 1.16], [.001, 1.25]], 26), f: F, f2: F2, s: [1, 1, .9] }, { g: kugel(.3, 20, 14), f: H, f2: '#e6dccb', p: [0, .7, .115], s: [.82, 1.2, .82] }, ...[.5, .68, .86].map((y): Teil => ({ g: ring(.325, .024, pi * .9, 20), f: S, p: [0, y, -.005], r: [pi / 2, 0, pi * 1.05], s: [1, .92, 1] }))] },
    { an: 'chest', teile: [{ g: ring(.25, .062, pi * 2, 24), f: '#c43f36', f2: '#96292a', p: [0, 1.19, .02], r: [pi / 2 - .12, 0, 0] }, { g: kegel(.2, .3, 4), f: '#c43f36', f2: '#96292a', p: [0, 1.03, .29], r: [pi + .16, 0, 0], s: [1, 1, .25] }, { g: kugel(.06, 12, 9), f: GOLD, f2: GOLD2, p: [0, 1.14, .34] }] },
    { an: 'head', teile: [{ g: kugel(.5, 28, 20), f: F, f2: F2, p: [0, 1.65, -.02], s: [1.06, .95, .98] }, ...[-1, 1].flatMap((s): Teil[] => [{ g: kegel(.21, .42, 14), f: F, f2: F2, p: [s * .31, 2.14, -.02], r: [-.05, 0, -s * .28], s: [1, 1, .62] }, { g: kegel(.13, .29, 12), f: '#efb3a6', p: [s * .31, 2.11, .075], r: [-.05, 0, -s * .28], s: [1, 1, .4] }, { g: kegel(.09, .24, 8), f: F, f2: F2, p: [s * .53, 1.5, .04], r: [0, 0, -s * 1.75], s: [1, 1, .6] }, { g: kugel(.125, 16, 11), f: H, p: [s * .085, 1.475, .43], s: [1, .8, .7] }]), { g: kugel(.09, 12, 8), f: H, p: [0, 1.37, .4], s: [1, .75, .7] }, { g: kugel(.052, 12, 8), f: '#e88f8a', p: [0, 1.555, .515], s: [1.3, .85, .8] }] },
    { an: 'head', ohneKontur: true, teile: [...augen(.72), ...[-1, 1].flatMap((s): Teil[] => [{ g: kugel(.12, 18, 14), f: '#a8cf55', f2: '#7fa93a', p: [s * .195, 1.655, .39], s: [1, 1.1, .5], r: [0, s * .35, 0] }, ...[-1, 0, 1].map((i): Teil => ({ g: walze(.007, .004, .36, 4), f: '#fffaf0', p: [s * .34, 1.47 + i * .055, .46], r: [0, s * .35, pi / 2 + s * i * .16] })), { g: new THREE.TorusGeometry(.055, .012, 6, 12, pi * .9), f: '#6b4148', p: [s * .053, 1.45, .525], r: [.1, 0, pi * 1.05] }, { g: kapsel(.024, .13), f: S, p: [s * .13, 2.0, .3], r: [-.75, 0, s * .16] }, { g: kapsel(.022, .12), f: S, p: [s * .47, 1.66, .2], r: [0, 0, pi / 2] }, { g: kapsel(.022, .1), f: S, p: [s * .455, 1.78, .19], r: [0, 0, pi / 2 + s * .2] }]), { g: kapsel(.026, .17), f: S, p: [0, 2.03, .3], r: [-.75, 0, 0] }] }] };
  const f = new ModellFigur(katerPlan);
  const an = { l: [] as THREE.Object3D[], r: [] as THREE.Object3D[] }; for (const [s, x] of [['l', .17], ['r', -.17]] as const) an[s].push(f.anhaften('lowerleg.' + s, schaft(x)), f.anhaften('foot.' + s, schuh(x)));
  f.teile.stiefelL = an.l[0]; f.teile.stiefelR = an.r[0];
  const schwanz = f.anhaften('hips', schwanzTeile(F, F2, S, H), [0, .42, -.26]);
  f.bewegung = g => { an.l[1].visible = an.l[0].visible; an.r[1].visible = an.r[0].visible; schwanz.rotation.y = Math.sin(g.zeit * 1.6) * .45; schwanz.rotation.z = Math.sin(g.zeit * 1.6 - .8) * .12; }; return f;
}

/** Der Froschkönig: großer Kopf mit Kugelaugen, breites Maul, kleine goldene Krone. */
export function frosch(): Figur {
  const f = new Figur(false, .46), G = '#86c150', G2 = '#5a9438', B = '#f6f0b6';
  f.teil('koerper', bauen([
    { g: drehform([[.001, .03], [.24, .04], [.325, .15], [.31, .3], [.23, .46], [.14, .56], [.001, .6]], 26), f: G, f2: G2, s: [1, 1, .95] }, { g: kugel(.235, 20, 14), f: B, f2: '#e2d98e', p: [0, .26, .115], s: [.92, 1.02, .86] },
    ...[-1, 1].flatMap((x): Teil[] => [{ g: kugel(.17, 18, 12), f: G, f2: G2, p: [x * .3, .17, -.02], s: [.72, .95, 1.3], r: [-.25, x * .3, 0] }, { g: kapsel(.052, .2), f: G, f2: G2, p: [x * .235, .21, .2], r: [.28, 0, x * .3] },
      ...[-1, 0, 1].flatMap((i): Teil[] => [{ g: kapsel(.03, .1), f: G2, p: [x * .285 + i * .05, .03, .3 - Math.abs(i) * .02], r: [pi / 2, 0, -i * .55] }, { g: kugel(.036, 9, 7), f: G, p: [x * .285 + i * .08, .032, .365 - Math.abs(i) * .025] }, { g: kapsel(.034, .16), f: G2, p: [x * .375 + i * .04, .03, .15 - Math.abs(i) * .015], r: [pi / 2, 0, -i * .4 - x * .25] }, { g: kugel(.042, 9, 7), f: G, p: [x * .4 + i * .075, .034, .25 - Math.abs(i) * .025] }])]),
    ...([[.11, .47, -.13], [-.13, .42, -.18], [.02, .33, -.28], [.2, .3, -.22], [-.21, .25, -.22]] as P[]).map((p): Teil => ({ g: kugel(.046, 9, 7), f: '#6fab44', p }))]));
  f.teil('kopf', bauen([
    { g: kugel(.3, 28, 20), f: '#92cd5a', f2: G, s: [1.2, .78, 1] }, { g: kugel(.27, 22, 14), f: B, f2: '#e9e29c', p: [0, -.065, .035], s: [1.14, .62, .98] }, ...[-1, 1].map((x): Teil => ({ g: kugel(.135, 18, 14), f: '#92cd5a', f2: G, p: [x * .185, .195, .06] })),
    { g: walze(.115, .105, .065, 20), f: GOLD, f2: GOLD2, p: [0, .245, -.07], r: [-.12, 0, 0] }, ...Array.from({ length: 6 }, (_, i): Teil[] => { const a = i * pi / 3, x = Math.sin(a) * .105, z = Math.cos(a) * .105 - .078; return [{ g: kegel(.034, .095, 7), f: '#ffe07a', f2: GOLD, p: [x, .315, z] }, { g: kugel(.019, 8, 6), f: '#fff3c0', p: [x, .372, z] }]; }).flat()]), [0, .69, .07], 'koerper');
  f.teil('gesicht', bauen([{ g: new THREE.TorusGeometry(.2, .0105, 6, 26, pi * .82), f: '#4f7a2c', p: [0, .005, .235], r: [-.42, 0, pi * 1.09], s: [1.12, .52, 1] }, ...[-1, 1].flatMap((x): Teil[] => [{ g: kugel(.052, 12, 8), f: '#f29a86', p: [x * .245, -.005, .185], s: [1, .68, .35], r: [0, x * .75, 0] }, { g: kugel(.011, 6, 5), f: '#4f7a2c', p: [x * .035, .075, .288] }])]), [0, 0, 0], 'kopf', false);
  f.teil('augen', bauen([-1, 1].flatMap((x): Teil[] => [{ g: kugel(.098, 18, 13), f: '#fffdf4', p: [x * .19, .2, .115], s: [1, 1, .8] }, { g: kugel(.076, 16, 12), f: '#f0b43c', f2: '#c9862a', p: [x * .187, .2, .16], s: [1, 1.05, .55] }, { g: kugel(.056, 16, 12), f: '#241a18', p: [x * .185, .2, .182], s: [1, 1.15, .5] }, { g: kugel(.02, 8, 6), f: '#ffffff', p: [x * .185 + .02, .228, .207] }])), [0, 0, 0], 'kopf', false);
  f.teil('kehle', bauen([{ g: kugel(.13, 16, 11), f: '#fbf6c8', f2: B }]), [0, .5, .17], 'koerper', false);
  f.bewegung = g => { const q = 1 + Math.max(0, Math.sin(g.zeit * 2.2)) * .18 + (g.redet > 0 ? Math.abs(Math.sin(g.zeit * 11)) * .4 : 0); g.teile.kehle.scale.setScalar(q); };
  f.hoehe = 1.1; return f;
}
