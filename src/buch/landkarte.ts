// Die Karte im Buch: das ganze Märchenland als kleines Modell auf Pergament. Die eigene Figur läuft darauf herum.
// Alles beginnt grau. Um jeden geretteten Ort herum kehrt die Farbe zurück.
import * as THREE from 'three';
import { klasse } from '../kern/klasse';
import { istFertig, merken, spiel, STATIONEN } from '../kern/spielstand';
import texte from '../inhalte/buch.yaml';
import { el, knopf } from '../ui/ui';
import { baum, haus, kranz, ORTE, rund } from '../welt/fernland';
import type { Figur } from '../welt/figuren';
import { bauen, kasten, kegel, kugel, ring, walze, type Teil } from '../welt/formen';
import { u } from '../welt/material';
import { ROSENFARBEN, rosenTeile } from '../welt/rosen';
import { spielfigur } from '../welt/spielfigur';
import { rausch, schlossBauen, stufe } from '../welt/tal';
import type { Welt } from '../welt/welt';

const pi = Math.PI, G = .78;
/** Orte auf der Karte: Mitte und Platz, den die Gebäude brauchen. */
const PLATZ: Record<string, { x: number; z: number; r: number; hoch: number }> = {
  brunnen: { x: -55, z: 24, r: 8, hoch: 8 }, ziegenhof: { x: -47, z: -14, r: 8, hoch: 9 }, waldweg: { x: -15, z: -6, r: 8, hoch: 9 }, knusperhaus: { x: -20, z: 30, r: 7, hoch: 11 }, raeuberhaus: { x: 17, z: 29, r: 7, hoch: 10 }, turm: { x: 55, z: 21, r: 7, hoch: 21 }, hecke: { x: 52, z: -17, r: 8, hoch: 9 }, schloss: { x: 10, z: -36, r: 10, hoch: 21 }, labyrinth: { x: 34, z: -39, r: 7, hoch: 6 },
};
/** Hier steht die Figur: rechts neben dem Gebäude, damit das Schild sie nicht verdeckt. */
const stehplatz = (n: string) => new THREE.Vector2(PLATZ[n].x + PLATZ[n].r + 3, PLATZ[n].z + PLATZ[n].r * .35);
const NAMEN = Object.keys(PLATZ), WEG = STATIONEN.map(s => PLATZ[s.id]).filter(Boolean);
/** Wo steht die Figur, wenn man die Karte in dieser Gegend aufschlägt? */
const HIER: Record<string, string> = { tal: 'brunnen', muehle: 'brunnen', hof: 'ziegenhof', geissenhaus: 'ziegenhof', wald: 'waldweg', grossmutterhaus: 'waldweg', knusperwald: 'knusperhaus', hexenhaus: 'knusperhaus', raeuberwald: 'raeuberhaus', raeuberstube: 'raeuberhaus', zauberberge: 'turm', turmzimmer: 'turm', schlosshof: 'hecke', labyrinth: 'labyrinth', schloss: 'schloss' };

const roh = (x: number, z: number) => {
  const rand = Math.min(1 - Math.abs(x) / 84, 1 - Math.abs(z) / 57) + (rausch(x * .055 + 20, z * .055 + 7) - .5) * .3, land = stufe(.02, .16, rand); // 0 = Meer, 1 = Land
  const berg = (a: number, b: number, w: number, h: number) => h * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (w * w));
  return -1.6 + land * (3.2 + rausch(x * .07 + 3, z * .07 + 50) * 2.6 + berg(66, 4, 13, 12) + berg(72, 34, 9, 8) + berg(38, 6, 8, 5) + berg(-66, -34, 12, 7) + berg(-16, -46, 9, 5));
};
export function landHoehe(x: number, z: number) { let h = roh(x, z); for (const n of NAMEN) { const p = PLATZ[n], d = Math.hypot(p.x - x, p.z - z), a = 1 - stufe(p.r * .9, p.r * 1.9, d); if (a > 0) h += (roh(p.x, p.z) - h) * a; } return h; }
const strecke = new THREE.CatmullRomCurve3(WEG.map(p => new THREE.Vector3(p.x, 0, p.z + p.r * .9)), false, 'centripetal').getSpacedPoints(190), bach = new THREE.CatmullRomCurve3([[-70, -30], [-60, -8], [-68, 8], [-42, 6], [-36, 24], [-38, 46], [-36, 60]].map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(90);
const nah = (l: THREE.Vector3[], x: number, z: number) => { let d = 1e9; for (const b of l) d = Math.min(d, (b.x - x) ** 2 + (b.z - z) ** 2); return Math.sqrt(d); };

const turm = (): Teil[] => [{ g: new THREE.IcosahedronGeometry(9, 1), f: '#cfae92', f2: '#9a7f78', s: [1, .42, .9], p: [0, -.6, 0] }, ...[[-7, 3, 3], [6, -3, 4], [5, 5, 2.4]].map(([x, z, g]): Teil => ({ g: new THREE.IcosahedronGeometry(g, 0), f: '#bfa394', f2: '#8b7480', p: [x, .6, z] })), { g: walze(2.1, 2.6, 13, 14), f: '#f1e2c8', f2: '#cbb39a', p: [0, 8.5, 0] }, { g: walze(3, 2.2, 1.6, 14), f: '#e2cfae', p: [0, 15, 0] }, { g: walze(2.8, 2.8, 2.6, 14), f: '#f7ecd6', p: [0, 17, 0] }, { g: kegel(4, 5.4, 14), f: '#c0583f', f2: '#8d3a2e', p: [0, 21, 0] }, { g: kasten(1.3, 1.9, .3), f: '#5f4350', p: [0, 17, 2.75] }, ...Array.from({ length: 15 }, (_, i): Teil => ({ g: kugel(.52, 8, 6), f: i % 2 ? '#ffd45e' : '#e7ad3e', p: [.5 + Math.sin(i * .5) * .25, 15.6 - i * .84, 3.25 - Math.max(0, i - 11) * -.3] })), ...kranz(9, 10, 14, (x, z, i) => z > 5 ? [] : baum(x, z, 1.1, ['#7a9a5c', '#8fae62'][i % 2]))];
const hecke = (): Teil[] => [...Array.from({ length: 34 }, (_, i): Teil[] => { const a = i / 34 * pi * 2, x = Math.sin(a) * 9, z = Math.cos(a) * 7.4, h = 3 + (i * 7 % 5) * .6; if (z > 6.2 && Math.abs(x) < 3) return []; return [{ g: new THREE.IcosahedronGeometry(1.7, 0), f: ['#5f8a4c', '#4f7a48', '#6f9a4c'][i % 3], f2: '#34573a', p: [x, h * .5, z], s: [1, h / 2.6, 1], r: [i, i * 2, 0] }, ...rosenTeile([x * 1.12, h * .75, z + 1.35], [x * .1, .4, 1], .72, ROSENFARBEN[i % 3], { fein: false, blatt: false }), ...(i % 2 ? [{ g: kegel(.16, 1.6, 4), f: '#b59a7c', p: [x, h * .98 + .6, z], r: [.3, i, .35] } as Teil] : [])]; }).flat(), { g: ring(3, .6, pi, 16), f: '#7fae4f', f2: '#4f7a48', p: [0, 1.6, 7.2] }, ...Array.from({ length: 7 }, (_, i): Teil[] => { const a = (i + .5) / 7 * pi; return rosenTeile([Math.cos(a) * 3, 1.6 + Math.sin(a) * 3, 7.8], [0, .2, 1], .66, ROSENFARBEN[i % 3], { fein: false, blatt: false }); }).flat(), { g: walze(1.6, 1.9, 1, 14), f: '#fff3e2', f2: '#c9b0a0', p: [0, .5, 0] }, { g: walze(.4, .5, 2.4, 10), f: '#fff3e2', p: [0, 1.6, 0] }, { g: walze(1, .4, .5, 12), f: '#8fd0ea', p: [0, 2.8, 0] }, ...haus(-3.2, -3.4, 1, '#fbeedb', '#7f93d8', .3)];
const labyrinth = (): Teil[] => { const l: Teil[] = [{ g: kasten(14, .3, 12), f: '#e8cfa8', p: [0, .1, 0] }], w = (x: number, z: number, b: number, t: number) => l.push({ g: kasten(b, 1.7, t), f: '#6f9a4c', f2: '#3f6b3a', p: [x, 1, z] }); w(-4.2, 6, 6.6, .9); w(4.2, 6, 6.6, .9); w(0, -6, 15, .9); w(-7, 0, .9, 12); w(7, 0, .9, 12); w(-1.4, 3.4, 8, .8); w(4.6, 1, .8, 5); w(-4.4, .4, .8, 6); w(.6, .8, 5, .8); w(1.4, -2.8, 8, .8); w(-1.6, -.8, .8, 3.6); for (let i = 0; i < 22; i++) l.push(...rosenTeile([-7 + (i * 5.3 % 14), 1.95, [6, -6, 3.4, -2.8][i % 4] + .1], [0, 1, .5], .5, ROSENFARBEN[i % 3], { fein: false, blatt: false })); return l; };

/** Grau, bis die Farbe da ist. uOrte: Mitte und Radius der Farbinseln. */
const uOrte = { value: NAMEN.map(n => new THREE.Vector4(PLATZ[n].x, PLATZ[n].z, 0, 0)) };
function stoff() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.onBeforeCompile = s => {
    s.uniforms.uOrte = uOrte; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOrt;').replace('#include <project_vertex>', '#include <project_vertex>\nvOrt = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vOrt; uniform vec4 uOrte[${NAMEN.length}]; float lh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float lr(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(lh(i),lh(i+vec2(1,0)),f.x), mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x), f.y); }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n{ float n = lr(vOrt.xz * .22) * 7. + lr(vOrt.xz * .9) * 1.6, frei = 0., saum = 0.; for (int i = 0; i < ${NAMEN.length}; i++) { float a = uOrte[i].z - distance(vOrt.xz, uOrte[i].xy) - n; frei = max(frei, smoothstep(0., 3., a)); saum = max(saum, exp(-abs(a - 1.) * .5) * uOrte[i].w); }
        float l = dot(gl_FragColor.rgb, vec3(.3, .59, .11)); vec3 tinte = mix(vec3(.30, .27, .26), vec3(.84, .80, .73), smoothstep(.03, .8, l)); gl_FragColor.rgb = mix(tinte, gl_FragColor.rgb, frei) + vec3(1., .74, .26) * saum; }`);
  }; m.customProgramCacheKey = () => 'landkarte'; return m;
}
function pergament() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d')!; const v = g.createRadialGradient(512, 512, 200, 512, 512, 740); v.addColorStop(0, '#f6e6c0'); v.addColorStop(.7, '#ecd5a0'); v.addColorStop(1, '#b98f52'); g.fillStyle = v; g.fillRect(0, 0, 1024, 1024); let s = 7; const z = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(140,95,45,${z() * .05})`; g.beginPath(); g.arc(z() * 1024, z() * 1024, 2 + z() * 20, 0, 7); g.fill(); }
  g.strokeStyle = '#7fa3ad99'; g.lineWidth = 3; g.lineCap = 'round'; for (let i = 0; i < 130; i++) { const x = z() * 1000, y = z() * 1000; g.beginPath(); for (const k of [0, 1, 2]) g.arc(x + k * 17, y, 8.5, pi, 0); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
class Land {
  szene = new THREE.Scene(); kamera = new THREE.PerspectiveCamera(34, 1, 1, 420); boden: THREE.Mesh; private wolken = new THREE.Group(); private stern: THREE.Mesh; private pfeil: THREE.Mesh; private t = 0;
  constructor() {
    const s = this.szene; s.background = new THREE.Color('#5a3a22'); s.add(new THREE.HemisphereLight('#f3f1ff', '#c4a66c', 2.1)); const l = new THREE.DirectionalLight('#ffe2b0', 2.7); l.position.set(-60, 75, 40); l.castShadow = true; l.shadow.mapSize.set(2048, 2048); const k = l.shadow.camera; k.left = k.bottom = -95; k.right = k.top = 95; k.far = 260; l.shadow.bias = -.002; l.shadow.normalBias = .3; l.shadow.intensity = .6; s.add(l, l.target);
    const papier = new THREE.Mesh(new THREE.PlaneGeometry(330, 250).rotateX(-pi / 2), new THREE.MeshBasicMaterial({ map: pergament() })); s.add(papier); const m = stoff();
    const g = new THREE.PlaneGeometry(190, 132, 150, 104).rotateX(-pi / 2), p = g.attributes.position, c = new Float32Array(p.count * 3), F = (x: string) => new THREE.Color(x), wiese = F('#a9c95c'), hell = F('#cfd873'), wald = F('#648f58'), sand = F('#efd9a4'), fels = F('#c9ab98'), wasser = F('#69bdd6'), weg = F('#f0d6a0'), gold = F('#d9b27c'), q = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), b = nah(bach, x, z); let h = landHoehe(x, z); h -= (1 - stufe(1, 3.2, b)) * 1.1 * stufe(0, 2, h); p.setY(i, h); q.copy(wiese).lerp(hell, rausch(x * .08 + 5, z * .08)); q.lerp(wald, stufe(30, 10, Math.hypot(x + 2, z - 12) - rausch(x * .1, z * .1) * 14) * .85); q.lerp(gold, stufe(26, 8, Math.hypot(x - 56, z - 2)) * .75); q.lerp(fels, stufe(7, 12, h)); q.lerp(weg, (1 - stufe(1, 2.3, nah(strecke, x, z))) * .95); q.lerp(sand, 1 - stufe(.5, 1.7, h)); q.lerp(wasser, (1 - stufe(1.1, 2.1, b)) * stufe(.2, 1, h)); c.set([q.r, q.g, q.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); this.boden = new THREE.Mesh(g, m); this.boden.receiveShadow = true; s.add(this.boden);
    const setze = (geo: THREE.BufferGeometry, n: string, g = G) => { const e = new THREE.Mesh(geo, m), o = PLATZ[n]; e.position.set(o.x, landHoehe(o.x, o.z), o.z); e.scale.setScalar(g); e.castShadow = e.receiveShadow = true; s.add(e); }; for (const [n, f] of Object.entries({ ...ORTE, turm, hecke, labyrinth })) setze(bauen(f()), n);
    const burg = schlossBauen().geometry; burg.computeBoundingBox(); const kiste = burg.boundingBox!, hoch = 25 / (kiste.max.y - kiste.min.y); burg.translate(-(kiste.max.x + kiste.min.x) / 2, -kiste.min.y - .02 * (kiste.max.y - kiste.min.y), -(kiste.max.z + kiste.min.z) / 2); setze(burg, 'schloss', hoch);
    // Wald, Wiesenbäume und Felsen dazwischen
    let saat = 91; const zf = () => (saat = (saat * 16807) % 2147483647) / 2147483647, wuchs: Teil[] = []; for (let i = 0, n = 0; i < 2600 && n < 230; i++) { const x = (zf() - .5) * 160, z = (zf() - .5) * 110, h = landHoehe(x, z); if (h < 1.7 || nah(strecke, x, z) < 3.4 || nah(bach, x, z) < 3 || NAMEN.some(n => Math.hypot(PLATZ[n].x - x, PLATZ[n].z - z) < PLATZ[n].r * 1.65)) continue; n++; const g = .75 + zf() * .5, dicht = Math.hypot(x + 2, z - 12) < 34, teile = h > 8 ? [{ g: new THREE.IcosahedronGeometry(1.4 * g, 0), f: '#d3bba8', f2: '#93818a', p: [x, .4, z], r: [i, i, 0] } as Teil] : dicht || zf() < .3 ? baum(x, z, g, ['#5f8f58', '#4f7f52', '#79a860'][i % 3]) : rund(x, z, g * .9, ['#9cc456', '#86b44c', '#e58aa5'][i % 9 === 0 ? 2 : i % 2]); for (const t of teile) wuchs.push({ ...t, p: [t.p![0], t.p![1] + h - .2, t.p![2]] }); }
    const w = new THREE.Mesh(bauen(wuchs), m); w.castShadow = true; s.add(w);
    // Wolken am Rand, Goldstern über dem nächsten Ort, Pfeil unter dem Ziel
    const wolke = bauen([[0, 0, 0, 4], [4.5, -.6, .6, 3], [-4.4, -.5, .4, 3.2], [1.4, 1.2, -1, 3.2]].map(([x, y, z, r]): Teil => ({ g: kugel(r, 14, 10), f: '#ffffff', f2: '#dfd6ee', p: [x, y, z], s: [1.15, .62, .9] }))), wm = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .93 }); for (const [x, y, z, g] of [[-86, 11, -46, 1.5], [-93, 8, 14, 1.2], [88, 13, -48, 1.7], [95, 9, 30, 1.3], [-30, 12, -62, 1.2], [42, 12, -64, 1.4]]) { const e = new THREE.Mesh(wolke, wm); e.position.set(x, y, z); e.scale.setScalar(g); this.wolken.add(e); } s.add(this.wolken);
    this.stern = new THREE.Mesh(bauen([{ g: new THREE.OctahedronGeometry(1.5, 0), f: '#fff3b0', f2: '#f0b429', s: [.8, 1.35, .8] }]), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#c98a1e', emissiveIntensity: .7 })); this.stern.visible = false; this.pfeil = new THREE.Mesh(new THREE.RingGeometry(1, 1.5, 26).rotateX(-pi / 2), new THREE.MeshBasicMaterial({ color: '#ffd45e', transparent: true, depthTest: false })); this.pfeil.visible = false; s.add(this.stern, this.pfeil);
  }
  markieren(n: string | null) { this.stern.visible = !!n; if (n) this.stern.userData.ort = n; }
  zielZeigen(p: THREE.Vector2 | null) { this.pfeil.visible = !!p; if (p) this.pfeil.position.set(p.x, landHoehe(p.x, p.y) + .25, p.y); }
  aktualisieren(dt: number) { this.t += dt; this.wolken.children.forEach((w, i) => { w.position.y += Math.sin(this.t * .5 + i) * dt * .5; w.position.x += Math.sin(this.t * .13 + i * 2) * dt * .8; }); if (this.stern.visible) { const p = PLATZ[this.stern.userData.ort]; this.stern.position.set(p.x, landHoehe(p.x, p.z) + p.hoch + 4.5 + Math.sin(this.t * 2.4) * .8, p.z); this.stern.rotation.y = this.t * 1.6; } }
}
let land: Land | null = null;
export interface KartenUmgebung { welt: Welt; reisen: (id: string) => void }
/** Zeigt die Karte auf der großen Leinwand. Liefert eine Funktion, die sie wieder wegräumt. */
export function landkarteZeigen(m: KartenUmgebung, platz: HTMLElement): () => void {
  const w = m.welt, L = land ??= new Land(), k = L.kamera, T = texte.karte, kamAlt = u.uKam.value.clone(), papierAlt = u.uPapier.value, f: Figur = spielfigur(spiel.stand.figur), e = el('div', 'landkarte', '', platz), orte = STATIONEN.filter(s => s.an);
  const bunt = (n: string) => n === 'labyrinth' ? istFertig('hecke') : istFertig(n), kannHin = (n: string) => n === 'labyrinth' ? bunt(n) : klasse.offen || istFertig(n) || (spiel.stand.teil[n] ?? 0) > 0, naechster = orte.find(s => !istFertig(s.id))?.id ?? null;
  // Farbe: Was neu dazugekommen ist, breitet sich vor den Augen der Kinder aus.
  const alle = orte.every(s => istFertig(s.id)), WEIT = alle ? 78 : 31, neu = NAMEN.filter(n => bunt(n) && !spiel.stand.gesehen.includes('karte:' + n)); uOrte.value.forEach((v, i) => { v.z = bunt(NAMEN[i]) && !neu.includes(NAMEN[i]) ? WEIT : 0; v.w = 0; }); for (const n of neu) merken.gesehen('karte:' + n);
  f.scale.setScalar(3.3); const hier = HIER[w.gegend.id] ?? 'brunnen', ort = stehplatz(hier); f.rotation.y = 0; L.szene.add(f); L.markieren(naechster); w.r.shadowMap.needsUpdate = true;
  let ziel: THREE.Vector2 | null = null, weit = true, steht = 0, abstand = 0, zeit = 0, karte: HTMLElement | null = null; const blick = new THREE.Vector3(), tasten = new Set<string>();
  const schilder = NAMEN.filter(n => n === 'labyrinth' || orte.some(s => s.id === n)).map(n => { const s = STATIONEN.find(s => s.id === n), fertig = bunt(n), b = knopf(`<i>${n === 'labyrinth' ? '🌹' : fertig ? '✓' : s!.nummer}</i>${s?.titel ?? T.labyrinth}`, `kartenort ${fertig ? 'bunt' : ''} ${n === naechster ? 'dran' : ''}`, () => hin(n), e); b.dataset.kartenort = n; return { n, b }; });
  const hinweis = el('p', 'kartenhinweis papier', alle ? T.alle : T.hinweis, e), lupe = knopf(T.nah, 'klein lupe', () => { weit = !weit; lupe.textContent = weit ? T.nah : T.weit; }, e); lupe.dataset.lupe = '';
  function hin(n: string) {
    const s = STATIONEN.find(s => s.id === n); ziel = stehplatz(n); steht = 0; L.zielZeigen(ziel); hinweis.remove(); karte?.remove(); const q = karte = el('div', 'ortskarte papier', `<h3>${s?.titel ?? T.labyrinth}</h3><p>${s ? `${s.maerchen}: ${s.thema}` : T.labyrinthText}</p><p class="zustand">${bunt(n) ? (s ? T.gerettet : '') : n === naechster ? T.naechster : T.grau}${spiel.stand.sterne.includes(n) ? ' ⭐' : ''}</p>`, e); q.setAttribute('role', 'status');
    const r = el('div', 'knoepfe', '', q); if (kannHin(n)) knopf(T.reisen, 'haupt', () => m.reisen(n), r).dataset.reisen = n; knopf(T.zu, 'klein', () => q.remove(), r);
  }
  const strahl = new THREE.Raycaster(), tipp = (x: PointerEvent) => {
    strahl.setFromCamera(new THREE.Vector2(x.clientX / innerWidth * 2 - 1, 1 - x.clientY / innerHeight * 2), k); const treffer = NAMEN.map(n => { const p = PLATZ[n], o = new THREE.Vector3(p.x, landHoehe(p.x, p.z) + p.hoch * .4, p.z); return { n, d: strahl.ray.distanceToPoint(o) / (p.r * .85) }; }).filter(t => t.d < 1 && schilder.some(s => s.n === t.n)).sort((a, b) => a.d - b.d)[0]; if (treffer) return hin(treffer.n);
    const t = strahl.intersectObject(L.boden)[0]; if (!t || t.point.y < .4) return; ziel = new THREE.Vector2(t.point.x, t.point.z); steht = 0; L.zielZeigen(ziel); karte?.remove(); hinweis.remove(); };
  e.addEventListener('pointerdown', x => { if (x.target === e) tipp(x); });
  const RICHTUNG: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }, runter = (x: KeyboardEvent) => { if (RICHTUNG[x.code]) { tasten.add(x.code); x.preventDefault(); } }, hoch = (x: KeyboardEvent) => { tasten.delete(x.code); }; addEventListener('keydown', runter); addEventListener('keyup', hoch);
  function laufen(dt: number) {
    let x = 0, z = 0; for (const t of tasten) { x += RICHTUNG[t][0]; z += RICHTUNG[t][1]; } if (x || z) { ziel = null; L.zielZeigen(null); hinweis.remove(); } else if (ziel) { x = ziel.x - ort.x; z = ziel.y - ort.y; } const l = Math.hypot(x, z); if (l < .3) { f.tempo = 0; if (ziel) { ziel = null; L.zielZeigen(null); } return; }
    const v = Math.min(l / dt, 19), a = ort.clone(); let nx = ort.x + x / l * v * dt, nz = ort.y + z / l * v * dt; for (const n of NAMEN) { const p = PLATZ[n], dx = nx - p.x, dz = nz - p.z, d = Math.hypot(dx, dz) || .01; if (d < p.r) { const s = (Math.sign(z * dx - x * dz) || 1) * v * dt * .8; nx = p.x + dx / d * p.r - dz / d * s; nz = p.z + dz / d * p.r + dx / d * s; } }
    if (landHoehe(nx, nz) < .5) { nx = a.x; nz = a.y; } ort.set(nx, nz); const weg = Math.hypot(nx - a.x, nz - a.y); steht = weg < v * dt * .2 ? steht + dt : 0; if (steht > .5) { ziel = null; L.zielZeigen(null); } if (weg > .001) { const d = Math.atan2(nx - a.x, nz - a.y) - f.rotation.y; f.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 10); } f.tempo = 4.4;
  }
  w.statt = dt => {
    zeit += dt; laufen(dt); f.position.set(ort.x, landHoehe(ort.x, ort.y), ort.y); f.aktualisieren(dt); L.aktualisieren(dt); for (const n of neu) { const v = uOrte.value[NAMEN.indexOf(n)], t = Math.min(1, Math.max(0, (zeit - .7) / 3.2)); v.z = WEIT * t * t * (3 - 2 * t); v.w = Math.min(1, t * 6) * (1 - t); }
    // Ganzes Land: alles passt ins Bild. Nah: Die Kamera läuft mit.
    const breit = innerWidth / innerHeight, d = weit ? Math.max(168, 262 / breit) : 74, c = weit ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(THREE.MathUtils.clamp(ort.x, -50, 50), 2, THREE.MathUtils.clamp(ort.y - 3, -34, 30)), q = abstand ? 1 - Math.exp(-dt * 3.4) : 1; abstand += (d - abstand) * q; blick.lerp(c, q); k.aspect = breit; k.updateProjectionMatrix(); k.position.set(blick.x, blick.y + abstand * .76, blick.z + abstand * .65); k.lookAt(blick); k.updateMatrixWorld(); u.uKam.value.copy(k.matrixWorld); u.uBlick.value.copy(blick); u.uPapier.value = 0;
    w.r.render(L.szene, k); for (const { n, b } of schilder) { const p = PLATZ[n], v = new THREE.Vector3(p.x, landHoehe(p.x, p.z) - 1, p.z + p.r * .75).project(k); b.style.transform = `translate(-50%,0) translate(${((v.x + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - v.y) / 2 * innerHeight).toFixed(1)}px)`; }
  };
  return () => { w.statt = null; u.uKam.value.copy(kamAlt); u.uPapier.value = papierAlt; removeEventListener('keydown', runter); removeEventListener('keyup', hoch); L.szene.remove(f); (f as unknown as { aufraeumen(): void }).aufraeumen(); e.remove(); };
}
