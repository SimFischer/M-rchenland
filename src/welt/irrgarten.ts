// Der Irrgarten: Aus einer Zufallszahl entsteht ein Plan mit Gabelungen, daraus werden Hecken, Rosen und Wege.
// Hauptspiel (feste Zahl) und Bonusspiel (jedes Mal eine andere) benutzen denselben Baukasten.
import * as THREE from 'three';
import { bauen, drehform, kegel, kugel, walze, type Teil } from './formen';
import { Gegend } from './gegend';
import { farbMat, pinselTextur, u } from './material';
import { ROSENFARBEN, rosenTeile } from './rosen';
import { grasbueschel, himmelBauen, rausch, schlossBauen } from './tal';
import { rosenbogen } from './talzauber';

/** Feldgröße in Metern. Richtungen: 0 = weg vom Eingang (-z), 1 = rechts, 2 = zurück, 3 = links. */
export const FELD = 5; const NICHTS = new THREE.Vector3(1e-4, 1e-4, 1e-4), DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0], pi = Math.PI, MITTE = -8;
type Z2 = [number, number];
export interface Ausgang { d: number; ok: boolean; zellen: Z2[] }
export interface Gabel { zelle: Z2; d: number; ausgaenge: Ausgang[] }
export interface Plan { b: number; h: number; start: Z2; gabeln: Gabel[]; ziel: Z2; zellen: Set<string>; offen: Set<string> }
export const wort = (z: Z2) => z.join();
export const zufallAus = (saat: number) => { let s = saat % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
interface Stand { zellen: Set<string>; offen: Set<string>; gabeln: Gabel[]; ort: Z2; d: number }
/** Baut vom Stand s aus ein Stück weiter: einen Gang und die nächste Gabelung oder am Ende den Platz. null = kein Platz mehr. */
function stueck(s: Stand, n: number, b: number, h: number, z: () => number): { stand: Stand; ziel?: Z2 } | null {
  const zellen = new Set(s.zellen), offen = new Set(s.offen), gabeln = [...s.gabeln], i = gabeln.length, frei = (x: number, y: number) => x >= 0 && y >= 0 && x < b && y < h && !zellen.has(x + ',' + y), geh = (a: Z2, d: number): Z2 => [a[0] + DX[d], a[1] + DZ[d]], nimm = (a: Z2) => zellen.add(wort(a)), oeffne = (a: Z2, d: number) => { offen.add(wort(a) + ',' + d); offen.add(wort(geh(a, d)) + ',' + (d + 2) % 4); };
  let { ort, d } = s;
  const schritt = () => { const l = [d, d, (d + 1) % 4, (d + 3) % 4].filter(q => frei(...geh(ort, q))); if (!l.length) return false; d = l[Math.floor(z() * l.length)]; oeffne(ort, d); ort = geh(ort, d); nimm(ort); return true; };
  {
    for (let k = i ? 1 + Math.floor(z() * 3) : 1; k--;) if (!schritt()) return null;
    if (i < n) {
    // Eine Gabelung braucht links, geradeaus und rechts Platz.
    const seiten = [(d + 3) % 4, d, (d + 1) % 4]; if (!seiten.every(q => frei(...geh(ort, q)))) return null;
    for (const q of seiten) { oeffne(ort, q); nimm(geh(ort, q)); } const raum = (a: Z2) => { let s = 0; for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (frei(a[0] + x, a[1] + y)) s++; return s; }, gewichte = seiten.map(q => raum(geh(ort, q)) ** 1.5 + .01); let r = z() * (gewichte[0] + gewichte[1] + gewichte[2]), ok = 0; while (ok < 2 && (r -= gewichte[ok]) > 0) ok++;
    const g: Gabel = { zelle: ort, d, ausgaenge: [] }; for (let j = 0; j < 3; j++) { const e = geh(ort, seiten[j]); if (j === ok) { g.ausgaenge.push({ d: seiten[j], ok: true, zellen: [e] }); continue; } const l = [(seiten[j] + 1) % 4, (seiten[j] + 3) % 4, seiten[j]].filter(q => frei(...geh(e, q))); if (!l.length) return null; const q = l[Math.floor(z() * l.length)], f = geh(e, q); oeffne(e, q); nimm(f); g.ausgaenge.push({ d: seiten[j], ok: false, zellen: [e, f] }); }
    gabeln.push(g); return { stand: { zellen, offen, gabeln, d: seiten[ok], ort: geh(ort, seiten[ok]) } }; }
  }
  // Am Ende öffnet sich ein Platz aus drei mal drei Feldern.
  const m = geh(geh(ort, d), d), platz: Z2[] = []; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) platz.push([m[0] + x, m[1] + y]); if (!platz.every(p => frei(...p))) return null; oeffne(ort, d); platz.forEach(nimm); for (const p of platz) for (const q of [1, 2]) { const e = geh(p, q); if (platz.some(x => wort(x) === wort(e))) oeffne(p, q); }
  return { stand: { zellen, offen, gabeln, ort, d }, ziel: m };
}
/** Findet immer einen Plan: Passt ein Stück nicht, geht es eine Gabelung zurück, nach vielen Fehlschlägen beginnt es neu. */
export function planen(n: number, b: number, h: number, saat: number): Plan {
  const z = zufallAus(saat), start: Z2 = [Math.floor(b / 2), h - 1];
  for (let neu = 0; neu < 4000; neu++) {
    let rest = 250; const weiter = (s: Stand): Plan | null => { for (let i = 0; i < 9 && rest-- > 0; i++) { const q = stueck(s, n, b, h, z); if (!q) continue; if (q.ziel) return { b, h, start, ziel: q.ziel, zellen: q.stand.zellen, offen: q.stand.offen, gabeln: q.stand.gabeln }; const p = weiter(q.stand); if (p) return p; } return null; };
    const p = weiter({ zellen: new Set([wort(start)]), offen: new Set(), gabeln: [], ort: start, d: 0 }); if (p) return p;
  } throw new Error('Irrgarten: kein Plan gefunden');
}
export const ortVon = (p: Plan, z: Z2) => new THREE.Vector3((z[0] - (p.b - 1) / 2) * FELD, 0, (z[1] - (p.h - 1) / 2) * FELD + MITTE);
export const zelleVon = (p: Plan, x: number, z: number): Z2 => [Math.round(x / FELD + (p.b - 1) / 2), Math.round((z - MITTE) / FELD + (p.h - 1) / 2)];
export const richtung = (d: number) => new THREE.Vector3(DX[d], 0, DZ[d]);
/** Blickwinkel einer Figur, die in Richtung d schaut. */
export const blickNach = (d: number) => Math.atan2(DX[d], DZ[d]);

/** Ein Stück Hecke, vier Fassungen gegen Wiederholung. */
function heckenstueck(k: number) {
  const g = new THREE.BoxGeometry(FELD + .9, 2.2, .9, 14, 5, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = rausch(x * 1.3 + k * 9 + 40, y * 1.4 + z * 2 + 40) - .5; p.setXYZ(i, x + n * .12, y + (y > 1 ? n * .34 : 0), z + Math.sign(z) * n * .34); } g.computeVertexNormals();
  const z = zufallAus(77 + k * 131), l: Teil[] = [{ g, f: '#6fa04c', f2: '#3c6a3a', p: [0, 1.1, 0] }]; for (let i = 0; i < 34; i++) { const oben = i % 3 === 0, x = (z() - .5) * (FELD + .6), s = z() < .5 ? -1 : 1; l.push({ g: new THREE.IcosahedronGeometry(.2 + z() * .16, 0), f: ['#86b757', '#79ab4f', '#93c062'][i % 3], f2: '#4c7f40', p: oben ? [x, 2.18, (z() - .5) * .7] : [x, .3 + z() * 1.8, s * .43], r: [i, i * 2, 0], s: [1.2, .8, .8] }); } return bauen(l);
}
const rosenGeo = () => bauen(rosenTeile([0, 0, .05], [0, .1, 1], .19, '#ffffff', { tief: '#a85068', fein: false, blatt: false }));
export interface Irrgarten { plan: Plan; bogen: THREE.Mesh[][]; /** Lässt die Rosen am richtigen Weg aufblühen. */ bluehen(gabel: number, sofort: boolean): void }
export function irrgartenBauen(id: string, plan: Plan, saat: number): Gegend {
  const g = new Gegend(id), G = g.gruppe, p = g.physik, z = zufallAus(saat + 5), breit = plan.b * FELD, tief = plan.h * FELD, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), O = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), hoch = new THREE.Vector3(0, 1, 0), F = (s: string) => new THREE.Color(s);
  g.hoehe = () => 0; g.kamera = { abstand: 6, neigung: .52 }; g.ohneReiten = true;
  const himmel = himmelBauen(); (himmel.material as THREE.ShaderMaterial).uniforms.uFarbe.value = 1; G.add(himmel); const burg = schlossBauen(); burg.position.set(18, 4, MITTE - tief / 2 - 95); burg.scale.multiplyScalar(.8); G.add(burg);
  // Boden: helle Kieswege, dazwischen Wiese
  const sx = breit + 90, sz = tief + 90, nx = Math.round(sx / 1.1), nz = Math.round(sz / 1.1), bg = new THREE.PlaneGeometry(sx, sz, nx, nz).rotateX(-pi / 2).translate(0, 0, MITTE), bp = bg.attributes.position, c = new Float32Array(bp.count * 3), q = new THREE.Color(), kies = F('#f0dcb4'), kies2 = F('#e2c596'), gras = F('#93bf5a'), gras2 = F('#6f9f52'); const aufWeg = (x: number, y: number) => plan.zellen.has(wort(zelleVon(plan, x, y)));
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getZ(i); q.copy(gras).lerp(gras2, rausch(x * .13 + 9, y * .13 + 5)); if (aufWeg(x, y)) q.copy(kies).lerp(kies2, rausch(x * .5 + 30, y * .5 + 70)); c.set([q.r, q.g, q.b], i * 3); const r = Math.max(Math.abs(x) - breit / 2, Math.abs(y - MITTE) - tief / 2); if (r > 6) bp.setY(i, Math.min(1, (r - 6) / 16) * (2 + rausch(x * .07 + 60, y * .07 + 90) * 7)); } bg.setAttribute('color', new THREE.BufferAttribute(c, 3)); bg.computeVertexNormals(); const pt = pinselTextur(); pt.repeat.set(sx / 7, sz / 7); const boden = new THREE.Mesh(bg, farbMat({}, { map: pt })); boden.receiveShadow = true; G.add(boden);
  { const a = sx / 2, b = sz / 2; p.boden(new Float32Array([-a, 0, MITTE - b, a, 0, MITTE - b, -a, 0, MITTE + b, a, 0, MITTE + b]), new Uint32Array([0, 2, 1, 1, 2, 3])); }
  // Hecken an jeder geschlossenen Kante, in Blöcken, damit nur Sichtbares gezeichnet wird
  const stuecke = new Map<string, { x: number; z: number; quer: boolean }[]>(), kanten = new Set<string>(); for (const w of plan.zellen) { const [x, y] = w.split(',').map(Number); for (let d = 0; d < 4; d++) { if (plan.offen.has(w + ',' + d)) continue; const o = ortVon(plan, [x, y]).addScaledVector(richtung(d), FELD / 2), k = `${o.x},${o.z}`; if (kanten.has(k)) continue; kanten.add(k); const quer = d % 2 === 0, b = `${Math.floor(x / 4)},${Math.floor(y / 4)}`; if (!stuecke.has(b)) stuecke.set(b, []); stuecke.get(b)!.push({ x: o.x, z: o.z, quer }); p.kasten(o.x, 1.4, o.z, quer ? FELD / 2 + .42 : .42, 1.6, quer ? .42 : FELD / 2 + .42); } }
  const geos = [0, 1, 2, 3].map(heckenstueck), heckenstoff = farbMat({ durchsicht: true }), rose = rosenGeo(), rosenstoff = farbMat({ durchsicht: true });
  for (const l of stuecke.values()) {
    geos.forEach((geo, k) => { const t = l.filter((_, i) => i % 4 === k); if (!t.length) return; const m = new THREE.InstancedMesh(geo, heckenstoff, t.length); t.forEach((s, i) => m.setMatrixAt(i, M.compose(O.set(s.x, 0, s.z), Q.setFromAxisAngle(hoch, (s.quer ? 0 : pi / 2) + (i % 2) * pi), S))); m.castShadow = m.receiveShadow = true; G.add(m); });
    const r = new THREE.InstancedMesh(rose, rosenstoff, l.length * 7); let n = 0; for (const s of l) for (let i = 0; i < 7; i++) { const seite = i % 2 ? 1 : -1, a = (z() - .5) * FELD, y = .5 + z() * 1.6, w = (s.quer ? 0 : pi / 2) + (seite < 0 ? pi : 0), v = .8 + z() * .6; M.compose(O.set(s.x + (s.quer ? a : seite * .56), y, s.z + (s.quer ? seite * .56 : a)), Q.setFromAxisAngle(hoch, w), new THREE.Vector3(v, v, v)); r.setMatrixAt(n, M); r.setColorAt(n++, F(['#ff7f9a', '#fff0ea', '#e2475f', '#ffb3c4'][Math.floor(z() * 4)])); } G.add(r);
  }
  // Beete zwischen den Hecken: Formbäume, Blumen, Laternen
  const beete: Teil[] = []; for (let y = -1; y <= plan.h; y++) for (let x = -1; x <= plan.b; x++) { if (plan.zellen.has(x + ',' + y)) continue; const o = ortVon(plan, [x, y]), a = Math.hypot(x - plan.start[0], y - plan.start[1]) < 2.5 ? 1 : z(), X = o.x + (z() - .5) * 1.4, Z = o.z + (z() - .5) * 1.4; if (a < .3) beete.push({ g: walze(.12, .16, 1.4, 7), f: '#8a6642', p: [X, .7, Z] }, ...[[1.9, .95], [3.2, .7], [4.15, .45]].map(([h, r]): Teil => ({ g: kugel(r, 12, 9), f: '#7fb052', f2: '#4c7f40', p: [X, h, Z] }))); else if (a < .5) beete.push({ g: kegel(1.15, 4.2, 12), f: '#7cae54', f2: '#3f6f3e', p: [X, 2.3, Z] }, { g: kugel(.24, 10, 8), f: '#ffd45e', f2: '#c98f2c', p: [X, 4.5, Z] }); else if (a < .62) beete.push({ g: walze(.09, .13, 3.2, 8), f: '#5d5a66', p: [X, 1.6, Z] }, { g: kugel(.36, 12, 9), f: '#fff3c0', f2: '#ffcf6a', p: [X, 3.4, Z] }, { g: kegel(.42, .35, 8), f: '#5d5a66', p: [X, 3.85, Z] }); else for (let i = 0; i < 7; i++) beete.push(...rosenTeile([X + (z() - .5) * 2.6, .7 + z() * .4, Z + (z() - .5) * 2.6], [0, 1, .3], .3, ROSENFARBEN[i % 3], { fein: false, blatt: false }), ...(i < 4 ? [{ g: new THREE.IcosahedronGeometry(.75, 0), f: '#86b757', f2: '#4c7f40', p: [X + (z() - .5) * 2.4, .35, Z + (z() - .5) * 2.4], r: [i, i, 0] } as Teil] : [])); }
  const beet = new THREE.Mesh(bauen(beete), farbMat({ wind: .004, durchsicht: true })); beet.castShadow = true; G.add(beet);
  const buesche = 900, gr = new THREE.InstancedMesh(grasbueschel(), farbMat({ wind: .12 }, { side: THREE.DoubleSide }), buesche); for (let i = 0; i < buesche; i++) { let x = 0, y = 0; for (let k = 0; k < 9; k++) { x = (z() - .5) * (breit + 20); y = MITTE + (z() - .5) * (tief + 20); if (!aufWeg(x, y)) break; } const v = .7 + z() * .7; M.compose(O.set(x, aufWeg(x, y) ? -3 : 0, y), Q.setFromAxisAngle(hoch, z() * 6), new THREE.Vector3(v, v, v)); gr.setMatrixAt(i, M); } gr.frustumCulled = false; G.add(gr); g.dichte = n => { gr.count = Math.round(buesche * n); };
  // Rosenbögen an jedem Ausgang. Am richtigen Weg blühen sie auf.
  const bogengeo = rosenbogen(), bogenstoff = farbMat({ durchsicht: true }), bogen = plan.gabeln.map(k => k.ausgaenge.map(a => { const m = new THREE.Mesh(bogengeo, bogenstoff), o = ortVon(plan, k.zelle).addScaledVector(richtung(a.d), FELD / 2); m.position.copy(o); m.rotation.y = blickNach(a.d); m.castShadow = true; G.add(m); return m; })), bluete: { m: THREE.Mesh; t: number }[] = [];
  // Die Mitte: ein Sockel mit der goldenen Rose
  const m = ortVon(plan, plan.ziel), sockel = new THREE.Mesh(bauen([{ g: drehform([[1.5, 0], [1.5, .22], [1.2, .26], [1.2, .5], [.55, .56], [.42, 1.3], [.6, 1.42], [.001, 1.44]], 28), f: '#fff6e6', f2: '#cdb9a6' }, ...Array.from({ length: 12 }, (_, i) => rosenTeile([Math.sin(i / 12 * pi * 2) * 1.35, .34, Math.cos(i / 12 * pi * 2) * 1.35], [Math.sin(i / 12 * pi * 2), .6, Math.cos(i / 12 * pi * 2)], .22, ROSENFARBEN[i % 3])).flat()]), farbMat()); sockel.position.copy(m); sockel.castShadow = true; G.add(sockel); p.saeule(m.x, 0, m.z, 1.35, 2);
  const gold = new THREE.Mesh(bauen(rosenTeile([0, 0, 0], [0, 1, 0], .55, '#ffe07a', { tief: '#c98f2c' })), farbMat({ immerBunt: true }, { emissive: '#8a5a10', emissiveIntensity: .6 })); gold.position.set(m.x, 1.95, m.z); G.add(gold); g.gruppe.userData.gold = gold;
  // Blütenblätter in der Luft
  const N = 90, blatt = new THREE.InstancedMesh(new THREE.CircleGeometry(.08, 5), new THREE.MeshBasicMaterial({ color: '#ffb3c4', side: THREE.DoubleSide }), N), daten = Array.from({ length: N }, () => [z() * 26 - 13, z() * 6, z() * 26 - 13, z() * 6]); blatt.frustumCulled = false; G.add(blatt); const E = new THREE.Euler();
  p.fertig(); const s0 = ortVon(plan, plan.start); g.eingaenge = { tor: { x: s0.x, z: s0.z + .6, blick: pi } }; g.gruppe.userData.irrgarten = { plan, bogen, bluehen(i, sofort) { const a = bogen[i][plan.gabeln[i].ausgaenge.findIndex(x => x.ok)]; if (sofort) a.scale.setScalar(1.12); else bluete.push({ m: a, t: 0 }); } } satisfies Irrgarten;
  g.aktualisieren = (k, dt) => {
    const t = u.uZeit.value, kx = k.position.x, kz = k.position.z; himmel.position.copy(k.position); gold.rotation.y = t * .8; gold.position.y = 1.95 + Math.sin(t * 1.7) * .1; for (const l of bogen) { const o = l[0].position, nah = (o.x - kx) ** 2 + (o.z - kz) ** 2 < 900; for (const b of l) b.visible = nah; }
    for (const b of [...bluete]) { b.t = Math.min(1, b.t + dt / 1.1); b.m.scale.setScalar(1 + Math.sin(b.t * pi) * .22 + b.t * .12); if (b.t >= 1) bluete.splice(bluete.indexOf(b), 1); }
    daten.forEach((d, i) => { d[1] -= dt * .45; if (d[1] < 0) d[1] += 6; const x = d[0] + Math.sin(t * .7 + d[3]) * .8; M.compose(O.set(kx + ((x - kx) % 26 + 39) % 26 - 13, d[1], kz + ((d[2] - kz) % 26 + 39) % 26 - 13), Q.setFromEuler(E.set(t + d[3], t * 1.3 + d[3], 0)), O.distanceToSquared(k.position) < 9 ? NICHTS : S); blatt.setMatrixAt(i, M); }); blatt.instanceMatrix.needsUpdate = true;
  }; return g;
}

