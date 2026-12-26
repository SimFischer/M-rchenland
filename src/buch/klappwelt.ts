// Die kleine Welt, die im Vorspann aus dem Buch wächst: gemalte Landkarte, Schloss, Häuschen, Wald und Wolken.
// Dazu der Lichtwirbel und der Buchstabentunnel, durch die man in das Buch hineintaucht.
import * as THREE from 'three';
import { bauen, drehform, kasten, kegel, kugel, ring, walze, type Teil } from '../welt/formen';
import { schlossTeile } from '../welt/schloss';

type P3 = [number, number, number]; const pi = Math.PI;
/** 0 = bunt, 1 = vom Fluch entfärbt. Gilt für die ganze kleine Welt. */
export const uFluch = { value: 0 };
function stoff(mehr: THREE.MeshLambertMaterialParameters = {}) {
  const m = new THREE.MeshLambertMaterial(mehr);
  m.onBeforeCompile = s => { s.uniforms.uFluch = uFluch; s.fragmentShader = 'uniform float uFluch;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float fl = dot(diffuseColor.rgb, vec3(.3, .59, .11)) * .8 + .06; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(fl, fl * .97, fl * .93), uFluch);'); };
  return m;
}
const leinwand = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
export interface Schicht { g: THREE.Object3D; ab: number; hoch: number }

/** Breite 5,6 und Tiefe 3,8 passen auf die Doppelseite. x = 0 ist die Buchmitte, z zeigt zum Leser. */
export function klappweltBauen() {
  const G = new THREE.Group(), schichten: Schicht[] = [], bunt = stoff({ vertexColors: true });
  let saat = 11; const z = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
  const dazu = (l: Teil[], ab: number, x: number, zz: number, y = 0) => { const m = new THREE.Mesh(bauen(l), bunt); m.position.set(x, y, zz); m.castShadow = m.receiveShadow = true; G.add(m); schichten.push({ g: m, ab, hoch: 1 }); return m; };
  // Gemalte Landkarte mit Weg und Fluss
  const W = 1024, H = 700, X = (x: number) => (x / 5.6 + .5) * W, Y = (y: number) => (y / 3.8 + .5) * H;
  const karte = leinwand(W, H, g => {
    g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * pi * 2, r = 1 - .035 * (Math.sin(a * 7) + Math.sin(a * 11 + 1)) * .7, c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.abs(c) ** 5 + Math.abs(s) ** 5, -.2); g.lineTo(W / 2 + c * k * r * W * .47, H / 2 + s * k * r * H * .46); } g.closePath(); g.save(); g.clip();
    const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, '#5f9a5a'); v.addColorStop(.55, '#86b954'); v.addColorStop(1, '#a5c95f'); g.fillStyle = v; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${z() < .5 ? '60,120,60' : '225,230,120'},${.05 + z() * .1})`; g.beginPath(); g.ellipse(z() * W, z() * H, 14 + z() * 50, 8 + z() * 22, z() * 3, 0, 7); g.fill(); }
    const fluss = () => { g.beginPath(); g.moveTo(X(-2.9), Y(-.35)); g.bezierCurveTo(X(-1.5), Y(.35), X(-.9), Y(.05), X(-.2), Y(.42)); g.bezierCurveTo(X(.8), Y(1.0), X(1.6), Y(.55), X(2.9), Y(1.15)); }; g.lineCap = 'round'; g.strokeStyle = '#4f86b4'; g.lineWidth = 46; fluss(); g.stroke(); g.strokeStyle = '#79bfe0'; g.lineWidth = 32; fluss(); g.stroke(); g.strokeStyle = 'rgba(190,232,248,.55)'; g.lineWidth = 9; fluss(); g.stroke();
    const weg = () => { g.beginPath(); g.moveTo(X(.5), Y(2)); g.bezierCurveTo(X(-.7), Y(1.35), X(.75), Y(.75), X(.1), Y(.3)); g.bezierCurveTo(X(-.35), Y(0), X(.05), Y(-.2), X(0), Y(-.6)); }; g.strokeStyle = '#b98f55'; g.lineWidth = 44; weg(); g.stroke(); g.strokeStyle = '#f0d79c'; g.lineWidth = 33; weg(); g.stroke();
    for (let i = 0; i < 150; i++) { const x = z() * W, y = H * .3 + z() * H * .7; g.fillStyle = ['#ffffff', '#ff8aa0', '#ffd45e', '#8fb8ff'][i % 4]; g.beginPath(); g.arc(x, y, 2 + z() * 2.5, 0, 7); g.fill(); }
    g.restore(); g.strokeStyle = 'rgba(120,80,35,.55)'; g.lineWidth = 5; g.stroke();
  });
  const kStoff = stoff({ map: karte, transparent: true, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 }), k = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.8).rotateX(-pi / 2), kStoff); k.position.y = .012; k.receiveShadow = true; G.add(k);
  // Hügel, Regenbogen, Wolken
  const huegel = (x: number, zz: number, b: number, h: number, t: number, f: string, f2: string): Teil => ({ g: new THREE.SphereGeometry(1, 18, 8, 0, pi * 2, 0, pi / 2), f, f2, p: [x, 0, zz], s: [b, h, t] });
  dazu([huegel(-1.95, 0, .85, .95, .32, '#8fb7d6', '#6f9a8f'), huegel(1.9, .02, .9, 1.15, .32, '#9dbfdc', '#6f9a8f'), huegel(-.9, -.02, .8, 1.25, .26, '#a9c6e2', '#7fa6b0'), huegel(1, 0, .75, .95, .28, '#8fb7d6', '#6f9a8f')], 0, 0, -1.6);
  dazu(['#e8736c', '#f0a24e', '#f4d35e', '#7fbf6a', '#5f9fd6', '#9a7fd0'].map((f, i): Teil => ({ g: new THREE.TorusGeometry(2.45 - i * .075, .038, 6, 40, pi), f })), 1.35, 0, -1.82);
  // Schloss auf seinem Berg
  dazu([{ g: drehform([[1.85, 0], [1.62, .16], [1.42, .34], [.001, .36]], 26), f: '#8fbf5a', f2: '#5f8a48', s: [1, 1, .52] }, ...[0, 1, 2, 3, 4].map((i): Teil => ({ g: kasten(.34 + i * .05, .05, .16), f: '#f0d79c', f2: '#c9a468', p: [0, .33 - i * .072, .74 + i * .075] }))], .45, 0, -1.2);
  const s = schlossTeile(), S = .066, schloss = new THREE.Group(), stein = new THREE.Mesh(bauen(s.l), bunt), glas = stoff({ vertexColors: true, emissive: '#ffb648', emissiveIntensity: .9 }), licht = new THREE.Mesh(bauen(s.w), glas), tuer = new THREE.Mesh(bauen(s.t), bunt); tuer.position.z = -.05; stein.castShadow = stein.receiveShadow = true; schloss.add(stein, licht, tuer); schloss.scale.setScalar(S); schloss.position.set(0, .35, -.72); G.add(schloss); schichten.push({ g: schloss, ab: .8, hoch: S });
  // Wald, Häuschen, Turm, Brunnen
  const tanne = (x: number, zz: number, h: number): Teil[] => [{ g: walze(.03, .04, .2, 6), f: '#7a5535', p: [x, .08, zz] }, ...[0, 1, 2].map((i): Teil => ({ g: kegel((.25 - i * .06) * h, .36 * h, 9), f: ['#4f9a62', '#5aa86a', '#69b878'][i], f2: '#2f6a45', p: [x, (.3 + i * .2) * h, zz] }))];
  const baum = (x: number, zz: number, h: number, f: string): Teil[] => [{ g: walze(.03, .05, .4 * h, 6), f: '#8a6240', p: [x, .2 * h, zz] }, ...[[0, .56, 0, .24], [.15, .46, .06, .17], [-.15, .48, .03, .18], [.03, .74, -.02, .16]].map(([a, b, c, r]): Teil => ({ g: new THREE.IcosahedronGeometry(r * h, 1), f, f2: '#4f7f3f', p: [x + a * h, b * h, zz + c * h] }))];
  dazu([[-2.45, -.75, 1.2], [-2.1, -1.0, 1.4], [-1.85, -.55, 1], [-2.55, -.25, .9]].flatMap(q => tanne(...q as P3)), 1, 0, 0); dazu([[2.45, -.7, 1.3], [2.1, -1.0, 1.4], [1.8, -.6, 1.05], [2.6, -.2, .95], [2.2, -.35, .8]].flatMap(q => tanne(...q as P3)), 1.1, 0, 0);
  dazu([{ g: kasten(.62, .4, .46), f: '#fff3dc', f2: '#e0c29a', p: [0, .2, 0] }, { g: new THREE.CylinderGeometry(.42, .42, .72, 3).rotateZ(pi / 2).rotateX(pi / 2 * 3), f: '#d8604c', f2: '#a03c34', p: [0, .5, 0], s: [1, .72, .98] }, { g: kasten(.1, .3, .1), f: '#b98a70', p: [.18, .68, -.06] }, { g: kasten(.13, .24, .03), f: '#8a5a3a', p: [-.12, .12, .235] }, { g: kasten(.13, .12, .03), f: '#ffd98a', p: [.13, .22, .235] }, ...[-.24, -.02, .24].map((x, i): Teil => ({ g: kugel(.045, 7, 5), f: ['#ff7f9a', '#ffd45e', '#ffffff'][i], p: [x, .04, .28] }))], 1.35, 1.75, .12);
  dazu([{ g: walze(.13, .16, .85, 12), f: '#f0dcc0', f2: '#b8a08a', p: [0, .42, 0] }, { g: drehform([[.13, 0], [.2, .1], [.2, .2]], 12), f: '#fff3dc', p: [0, .8, 0] }, { g: kegel(.25, .42, 12), f: '#a06fc0', f2: '#6a4490', p: [0, 1.2, 0] }, { g: kasten(.08, .13, .04), f: '#ffd98a', p: [0, .92, .19] }, { g: walze(.022, .03, .78, 6), f: '#f4c84e', f2: '#d49b34', p: [0, .5, .2] }, { g: kugel(.04, 7, 5), f: '#ffd45e', p: [0, 1.43, 0] }], 1.25, -1.75, .3);
  dazu([{ g: drehform([[.2, 0], [.21, .15], [.16, .16], [.15, .06]], 14), f: '#d8cdbf', f2: '#9a8d80' }, { g: walze(.15, .15, .02, 14), f: '#79bfe0', p: [0, .11, 0] }, ...[-1, 1].map((q): Teil => ({ g: walze(.016, .016, .34, 6), f: '#8a6240', p: [q * .17, .25, 0] })), { g: kegel(.29, .17, 4), f: '#d8604c', f2: '#a03c34', p: [0, .48, 0], r: [0, pi / 4, 0], s: [1, 1, .8] }, { g: kugel(.035, 8, 6), f: '#ffd45e', p: [.27, .035, .1] }], 1.6, .95, .72);
  dazu([...baum(-2.35, .85, 1.05, '#8fc653'), ...baum(-1.1, .95, .75, '#a5cf5a'), ...baum(2.4, .95, 1, '#8fc653'), ...baum(-2.0, 1.4, .7, '#ff9fb4'), ...baum(1.7, 1.4, .72, '#ffb3c4')], 1.75, 0, 0);
  const wolke = (x: number, y: number, zz: number, g: number): Teil[] => [[0, 0, .2], [.2, -.03, .15], [-.2, -.03, .16], [.07, .1, .14], [-.1, .08, .13]].map(([a, b, r]): Teil => ({ g: new THREE.IcosahedronGeometry(r * g, 1), f: '#ffffff', f2: '#dfe6f4', p: [x + a * g, y + b * g, zz], s: [1.1, .8, .8] }));
  const wolken = dazu([...wolke(-1.85, 1.75, -1.2, 1.1), ...wolke(1.95, 2.05, -1.1, 1.2), ...wolke(-2.35, 1.35, -.6, .8), ...wolke(1.45, 1.3, -.35, .65)], 1.9, 0, 0);
  return { gruppe: G, schichten, karte: kStoff, glas, wolken };
}

/** Lichtwirbel auf der Buchseite, der sich zum Eintauchen öffnet. */
export function wirbelBauen() {
  const bild = (arme: number, f: string) => leinwand(512, 512, g => { g.translate(256, 256); const v = g.createRadialGradient(0, 0, 0, 0, 0, 250); v.addColorStop(0, 'rgba(255,250,225,1)'); v.addColorStop(.13, 'rgba(255,232,160,.6)'); v.addColorStop(.6, f + '55'); v.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = v; g.fillRect(-256, -256, 512, 512); for (let a = 0; a < arme; a++) for (let i = 0; i < 90; i++) { const t = i / 90, w = a / arme * pi * 2 + t * 4.6, r = 18 + t * 215; g.fillStyle = i % 3 ? f : '#fff6d0'; g.globalAlpha = (1 - t * .8) * .6; g.beginPath(); g.arc(Math.cos(w) * r, Math.sin(w) * r, 13 * (1 - t) + 3, 0, 7); g.fill(); } });
  const G = new THREE.Group(), l = [bild(5, '#ffc85a'), bild(3, '#c79bff')].map((map, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-pi / 2), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: i > 0, fog: false })); m.position.y = i * .05; m.renderOrder = 5 + i; G.add(m); return m; });
  G.visible = false; return { gruppe: G, setzen(auf: number, t: number) { G.visible = auf > .001; l.forEach((m, i) => { m.scale.setScalar(Math.max(.001, auf * (i ? 2.7 : 3.6))); m.rotation.y = t * (i ? -1.7 : 2.4); (m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, auf * 1.3); }); } };
}

/** Der Weg durch das Buch: ein Tunnel aus wirbelnden Märchenwörtern. */
export function tunnelBauen(woerter: string[]) {
  const map = leinwand(1024, 1024, g => { const v = g.createLinearGradient(0, 0, 0, 1024); v.addColorStop(0, '#3a2160'); v.addColorStop(.5, '#6b3f86'); v.addColorStop(1, '#3a2160'); g.fillStyle = v; g.fillRect(0, 0, 1024, 1024); g.textBaseline = 'middle'; for (let r = 0; r < 8; r++) { g.font = `700 ${58 + (r * 37) % 34}px Almendra`; g.fillStyle = ['#ffe08a', '#fff3cf', '#ffb9cb', '#bfe0ff'][r % 4]; g.globalAlpha = .75 + (r % 2) * .25; const y = 64 + r * 128; const zeile: string[] = []; let breit = 0; for (let i = r * 2; i < r * 2 + woerter.length; i++) { const w = woerter[i % woerter.length], b = g.measureText(w).width; if (breit + b + 40 * (zeile.length + 1) <= 1024) { zeile.push(w); breit += b; } } const luecke = (1024 - breit) / zeile.length; let x = luecke / 2; for (const w of zeile) { g.fillText(w, x, y); x += g.measureText(w).width + luecke; } } // nur ganze Wörter: An der Naht wird keines zerschnitten
     g.globalAlpha = 1; for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#fff6d0' : '#ffd45e'; g.beginPath(); g.arc((i * 377) % 1024, (i * 619) % 1024, 1.5 + i % 4, 0, 7); g.fill(); } });
  map.wrapS = map.wrapT = THREE.RepeatWrapping; map.repeat.set(-2, 5); // von innen gesehen, sonst stünden die Wörter spiegelverkehrt
  const G = new THREE.Group(), m = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 1.5, 34, 40, 1, true), new THREE.MeshBasicMaterial({ map, side: THREE.BackSide, fog: false })); m.position.y = -17; G.add(m);
  const schein = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40).rotateX(-pi / 2), new THREE.MeshBasicMaterial({ color: '#fff6dc', fog: false })); schein.position.y = -33.9; G.add(schein);
  const hof = leinwand(128, 128, g => { const v = g.createRadialGradient(64, 64, 4, 64, 64, 64); v.addColorStop(0, 'rgba(255,248,225,1)'); v.addColorStop(.35, 'rgba(255,236,180,.75)'); v.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = v; g.fillRect(0, 0, 128, 128); }), h = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-pi / 2), new THREE.MeshBasicMaterial({ map: hof, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fog: false })); G.add(h); G.position.set(0, -50, 0); G.visible = false;
  return { gruppe: G, setzen(t: number, kamera: THREE.PerspectiveCamera) { G.visible = true; const y = -t * t * 24; kamera.position.set(Math.sin(t * 5) * .22, -50 + y, Math.cos(t * 4) * .22); kamera.lookAt(0, -50 + y - 9, -.4); kamera.rotateZ(t * 1.1); map.offset.set(t * .16, t * .5); h.position.y = y - 5; h.scale.setScalar(1.4 + t * t * 5); } };
}
