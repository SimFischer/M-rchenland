// Einband und Buchseiten des Märchenbuchs, gemalt. Startseite und Wunderbuch im Märchenwettstreit benutzen dieselben Bilder.
import * as THREE from 'three';
import { buchbild } from './buchbilder';

export const malflaeche = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; f(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { t, g, c }; };
let saat = 3; export const z = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
export function einband(vorn: boolean, leder = ['#8b3229', '#481512']) {
  return malflaeche(768, 1050, g => {
    const v = g.createRadialGradient(384, 500, 60, 384, 525, 720); v.addColorStop(0, leder[0]); v.addColorStop(1, leder[1]); g.fillStyle = v; g.fillRect(0, 0, 768, 1050);
    for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${z() < .5 ? '20,0,0' : '255,170,120'},${z() * .07})`; g.beginPath(); g.ellipse(z() * 768, z() * 1050, 2 + z() * 7, 1 + z() * 4, z() * 3, 0, 7); g.fill(); }
    const gold = g.createLinearGradient(0, 0, 768, 1050); gold.addColorStop(0, '#ffe9a0'); gold.addColorStop(.35, '#d49b34'); gold.addColorStop(.6, '#fbdc86'); gold.addColorStop(1, '#b67a22'); g.strokeStyle = g.fillStyle = gold;
    g.lineWidth = 12; g.strokeRect(42, 42, 684, 966); g.lineWidth = 4; g.strokeRect(64, 64, 640, 922);
    for (const [x, y, sx, sy] of [[64, 64, 1, 1], [704, 64, -1, 1], [64, 986, 1, -1], [704, 986, -1, -1]]) { g.save(); g.translate(x, y); g.scale(sx, sy); g.lineWidth = 6; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(14 + k * 24, 170 - k * 34); g.bezierCurveTo(10 + k * 20, 60, 60, 10 + k * 20, 170 - k * 34, 14 + k * 24); g.stroke(); } g.beginPath(); g.arc(44, 44, 13, 0, 7); g.fill(); for (const a of [.35, .8, 1.25]) { g.beginPath(); g.ellipse(44 + Math.cos(a) * 118, 44 + Math.sin(a) * 118, 17, 8, a, 0, 7); g.fill(); } g.restore(); }
    if (!vorn) return; g.textAlign = 'center'; g.font = '700 58px Almendra'; g.fillText('Das verzauberte', 384, 262); g.font = '700 98px Almendra'; g.fillText('Märchenbuch', 384, 360);
    g.save(); g.translate(384, 640); g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 178, 0, 7); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 160, 0, 7); g.stroke(); for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * 6.283); g.beginPath(); g.ellipse(0, -197, 6, 13, 0, 0, 7); g.fill(); g.restore(); }
    const turm = (x: number, w: number, h: number) => { g.fillRect(x - w / 2, 90 - h, w, h); g.beginPath(); g.moveTo(x - w * .75, 90 - h); g.lineTo(x, 90 - h - w * 1.5); g.lineTo(x + w * .75, 90 - h); g.fill(); }; g.fillRect(-92, 34, 184, 56); turm(0, 40, 142); turm(-48, 30, 98); turm(48, 30, 98); turm(-88, 26, 66); turm(88, 26, 66); g.fillStyle = leder[1]; g.beginPath(); g.arc(0, 66, 15, Math.PI, 0); g.fillRect(-15, 66, 30, 24); g.fill(); g.restore();
  }).t;
}
export function pergament(links: boolean, art: number, motiv = '', by = 0, bh = 0) {
  return malflaeche(720, 984, g => {
    const v = g.createLinearGradient(links ? 720 : 0, 0, links ? 0 : 720, 0); v.addColorStop(0, '#c7a871'); v.addColorStop(.09, '#efdcb1'); v.addColorStop(.5, '#faefd0'); v.addColorStop(1, '#ecd7a6'); g.fillStyle = v; g.fillRect(0, 0, 720, 984);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(150,105,50,${z() * .05})`; g.beginPath(); g.arc(z() * 720, z() * 984, 1 + z() * 13, 0, 7); g.fill(); }
    if (art === 2) return; g.strokeStyle = '#b98a3a'; g.lineWidth = 3; g.strokeRect(54, 54, 612, 876); if (art === 1) { g.fillStyle = '#8a2f2a'; g.fillRect(86, 92, 128, 128); g.strokeRect(86, 92, 128, 128); g.fillStyle = '#ffdf92'; g.font = '700 124px Almendra'; g.textAlign = 'center'; g.fillText('E', 150, 200); g.textAlign = 'left'; }
    g.strokeStyle = '#6b4c30aa'; g.lineWidth = 3; if (motiv) buchbild(g, motiv, 72, by, 576, bh); for (let y = 116; y < 900; y += 34) { if (motiv && y > by - 14 && y < by + bh + 18) continue; let x = art === 1 && y < 240 ? 240 : 88; while (x < 610) { const w = 24 + z() * 62; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < w; k += 7) g.lineTo(x + k, y + (z() - .5) * 9); g.stroke(); x += w + 13; } }
  }).t;
}
/** Um 180 Grad gedreht: für Flächen, die umgeklappt werden. */
export const gedreht = (t: THREE.Texture) => { t.center.set(.5, .5); t.rotation = Math.PI; return t; };
