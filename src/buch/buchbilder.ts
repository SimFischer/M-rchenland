// Gemalte Bilder für die Buchseiten im Vorspann. Sie sind klein gemalt und werden vergrößert: So wirken sie weich wie verlaufene Wasserfarbe.
type G = CanvasRenderingContext2D;
const BW = 128, BH = 96, TAU = Math.PI * 2;
const kreis = (g: G, f: string, x: number, y: number, r: number, ry = r, w = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, r, ry, w, 0, TAU); g.fill(); };
const eck = (g: G, f: string, ...p: number[]) => { g.fillStyle = f; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.fill(); };
const himmel = (g: G, o: string, u: string) => { const v = g.createLinearGradient(0, 0, 0, BH); v.addColorStop(0, o); v.addColorStop(1, u); g.fillStyle = v; g.fillRect(0, 0, BW, BH); };
const boden = (g: G, f: string, y: number, h = 6) => { g.fillStyle = f; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(BW * .3, y - h, BW * .55, y); g.quadraticCurveTo(BW * .8, y + h * .7, BW, y - h * .4); g.lineTo(BW, BH); g.lineTo(0, BH); g.fill(); };
const tanne = (g: G, f: string, x: number, y: number, h: number) => { g.fillStyle = '#5b3d28'; g.fillRect(x - 1.5, y - 4, 3, 6); for (let i = 0; i < 3; i++) eck(g, f, x - h * (.3 - i * .06), y - 3 - i * h * .25, x + h * (.3 - i * .06), y - 3 - i * h * .25, x, y - h * (.5 + i * .25)); };

export const MOTIVE: Record<string, (g: G) => void> = {
  schloss(g) {
    himmel(g, '#6f9fc8', '#f7d9a4'); kreis(g, '#fff2c0', 100, 24, 11); boden(g, '#8fae68', 74, 14); boden(g, '#6b9550', 86, 5);
    const turm = (x: number, w: number, h: number, fahne = false) => { const y = 74 - h; g.fillStyle = '#f7ead2'; g.fillRect(x - w / 2, y, w, h); g.fillStyle = '#d9c2a4'; g.fillRect(x + w * .12, y, w * .38, h); g.fillStyle = '#e9d5b5'; g.fillRect(x - w * .64, y - 1.5, w * 1.28, 3); eck(g, '#4f6fae', x - w * .75, y - 1, x + w * .75, y - 1, x, y - w * 2.1); eck(g, '#38528c', x + w * .1, y - 1, x + w * .75, y - 1, x, y - w * 2.1); for (let q = y + 6; q < 66; q += 11) kreis(g, '#ffc94f', x - w * .1, q, 1.3, 2.3); if (fahne) { g.fillStyle = '#6b4a3a'; g.fillRect(x - .4, y - w * 2.1 - 5, .8, 6); eck(g, '#d8434f', x, y - w * 2.1 - 5, x + 7, y - w * 2.1 - 3.2, x, y - w * 2.1 - 1.4); } };
    turm(68, 7, 53, true); turm(55, 9, 46, true); turm(42, 7, 36); turm(80, 7, 34); g.fillStyle = '#f2e1c2'; g.fillRect(34, 54, 54, 21); eck(g, '#4f6fae', 32, 55, 90, 55, 82, 48, 40, 48); turm(33, 8, 26); turm(89, 8, 26); eck(g, '#f7ead2', 51, 56, 71, 56, 61, 43); g.fillStyle = '#f7ead2'; g.fillRect(51, 55, 20, 20); kreis(g, '#ffc94f', 61, 55, 3.6); kreis(g, '#7a4a30', 61, 71, 4, 7);
    for (let q = 0; q < 16; q++) { const s = q % 2 ? 1 : -1, x = 61 + s * (12 + q * 1.1), y = 74 - Math.sin(q * 1.3) * 3 - q * .8; kreis(g, '#5f8f48', x, y, 3, 2.4); kreis(g, q % 3 ? '#e2566f' : '#ffd3dc', x + 1, y - 1, 1.2); } eck(g, '#f0dba8', 58, 78, 64, 78, 76, 96, 50, 96);
  },
  rotkaeppchen(g) {
    himmel(g, '#b9cf9a', '#f0e6ae'); boden(g, '#7d9a55', 72); for (const [x, h] of [[8, 58], [24, 70], [104, 72], [120, 56]]) tanne(g, '#3f6b48', x, 76, h); eck(g, '#e2cd98', 52, 96, 84, 96, 68, 70, 63, 70);
    eck(g, '#b8302b', 46, 82, 66, 82, 56, 54); kreis(g, '#c43a33', 56, 54, 7); kreis(g, '#f0c9a4', 57.5, 55, 4); kreis(g, '#9a6a3a', 68, 76, 4.5, 3.5);
    kreis(g, '#5a5560', 94, 72, 11, 6.5); kreis(g, '#5a5560', 84, 64, 5.5, 5); eck(g, '#5a5560', 81, 61, 84, 54, 87, 61); eck(g, '#5a5560', 80, 63, 72, 67, 82, 69); g.fillStyle = '#4a4550'; g.fillRect(87, 74, 3, 10); g.fillRect(99, 74, 3, 10);
  },
  froschkoenig(g) {
    himmel(g, '#8ec0c4', '#dcecc0'); kreis(g, '#5d8f58', 22, 26, 26, 20); kreis(g, '#6f9f5c', 108, 22, 24, 18); g.fillStyle = '#74543a'; g.fillRect(18, 38, 7, 36); boden(g, '#86ad5c', 72);
    kreis(g, '#4d8fa8', 64, 56, 25, 7); g.fillStyle = '#b4a690'; g.fillRect(39, 57, 50, 21); kreis(g, '#a19480', 64, 78, 25, 6); for (let i = 0; i < 9; i++) kreis(g, i % 2 ? '#cabda6' : '#8f8371', 43 + i * 5.3, 62 + (i % 3) * 6, 3, 2.2); kreis(g, '#4d8fa8', 64, 55, 21, 4.5);
    kreis(g, '#5f9a3c', 76, 48, 8, 6); kreis(g, '#6fae46', 73, 42, 6, 4.5); kreis(g, '#f6f0c0', 70, 38.5, 2); kreis(g, '#f6f0c0', 76, 38.5, 2); eck(g, '#f0c040', 69, 37, 78, 37, 79, 31, 76, 34, 73.5, 30, 71, 34, 68, 31); kreis(g, '#f2bd3a', 36, 84, 6); kreis(g, '#fff0b0', 34, 82, 2);
  },
  lebkuchenhaus(g) {
    himmel(g, '#7c86a8', '#f0c796'); for (const [x, h] of [[8, 64], [26, 50], [102, 54], [118, 68]]) tanne(g, '#3a5c4c', x, 78, h); boden(g, '#7f9658', 76);
    g.fillStyle = '#b06f3c'; g.fillRect(42, 48, 44, 32); eck(g, '#7d4526', 35, 50, 93, 50, 64, 20); for (let i = 0; i < 8; i++) kreis(g, ['#f3efe2', '#d8524c', '#f1c04a'][i % 3], 41 + i * 6.6, 50, 3.2); for (const [x, y] of [[56, 40], [64, 31], [72, 40]]) kreis(g, '#f3dfe0', x, y, 2.6); kreis(g, '#5b3220', 64, 78, 6, 13); for (const x of [51, 77]) { kreis(g, '#ffe28a', x, 62, 4.5); }
    kreis(g, '#3d6a96', 26, 82, 5, 7); kreis(g, '#f0cba6', 26, 72, 4); kreis(g, '#b34a44', 36, 83, 5, 6.5); kreis(g, '#f0cba6', 36, 74, 4);
  },
  rapunzel(g) {
    himmel(g, '#e8b48c', '#f8e6bc'); boden(g, '#7f9e5a', 78, 8); for (const x of [14, 30, 112]) tanne(g, '#4f7a52', x, 82, 40); g.fillStyle = '#c9b89e'; g.fillRect(60, 26, 24, 58); g.fillStyle = '#ac9a80'; g.fillRect(75, 26, 9, 58); eck(g, '#7a4f86', 54, 28, 90, 28, 72, 3);
    kreis(g, '#5a4034', 70, 38, 6, 8); kreis(g, '#f0cba6', 70, 38, 4); g.strokeStyle = '#eec04c'; g.lineWidth = 4.5; g.beginPath(); g.moveTo(67, 38); g.quadraticCurveTo(54, 54, 60, 82); g.stroke(); for (let i = 0; i < 7; i++) kreis(g, i % 2 ? '#d86a72' : '#5f8a4c', 62 + i * 4, 82 - (i % 3) * 5, 3.2);
  },
  sterntaler(g) {
    himmel(g, '#2f3f6e', '#8f8fb8'); kreis(g, '#fff0c0', 24, 20, 9); kreis(g, '#4a5788', 28, 18, 8); boden(g, '#55704f', 78); for (const [x, y, r] of [[48, 12, 2.4], [64, 22, 3], [84, 10, 2.6], [98, 28, 3], [78, 36, 2.4], [52, 40, 2.6], [108, 52, 2.6], [38, 54, 2.2], [90, 62, 2.6]]) { kreis(g, '#f5cf68', x, y, r + 1.6); kreis(g, '#fff5c4', x, y, r); }
    eck(g, '#f4ead4', 56, 86, 80, 86, 68, 58); kreis(g, '#c98d4c', 68, 55, 6.5); kreis(g, '#f2cfa8', 68, 56.5, 4.6); g.strokeStyle = '#f2cfa8'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(63, 68); g.lineTo(52, 60); g.moveTo(73, 68); g.lineTo(84, 60); g.stroke();
  },
};
/** Malt ein Motiv weich in das Feld (x, y, w, h). Die Ränder laufen ins Pergament aus. */
export function buchbild(g: G, motiv: string, x: number, y: number, w: number, h: number) {
  const c = document.createElement('canvas'); c.width = BW; c.height = BH; const k = c.getContext('2d')!; MOTIVE[motiv](k); k.globalCompositeOperation = 'destination-in';
  for (const [x1, y1] of [[BW, 0], [0, BH]]) { const v = k.createLinearGradient(0, 0, x1, y1); v.addColorStop(0, 'transparent'); v.addColorStop(.1, '#000'); v.addColorStop(.9, '#000'); v.addColorStop(1, 'transparent'); k.fillStyle = v; k.fillRect(0, 0, BW, BH); }
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalAlpha = .4; for (const [a, b] of [[-5, 3], [5, -3]]) g.drawImage(c, x + a, y + b, w, h); g.globalAlpha = .72; g.drawImage(c, x, y, w, h); g.restore();
}
