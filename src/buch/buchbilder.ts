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
  geissMutter(g) {
    himmel(g, '#9cc7dc', '#f3e6b4'); for (const [x, h] of [[100, 62], [114, 74], [124, 58]]) tanne(g, '#4b7a4d', x, 74, h); boden(g, '#8fb45c', 72); eck(g, '#ecd8a4', 40, 96, 76, 96, 100, 73, 94, 72);
    g.fillStyle = '#f0dcb8'; g.fillRect(4, 40, 40, 36); eck(g, '#b5523f', 0, 42, 48, 42, 24, 14); g.fillStyle = '#7a4a2e'; g.fillRect(18, 52, 13, 24); g.fillStyle = '#ffd98a'; g.fillRect(34, 50, 7, 8);
    const ziege = (x: number, y: number, s: number, f: string) => { kreis(g, f, x, y, 9 * s, 5.5 * s); g.fillStyle = f; for (const q of [-6, -3, 3, 6]) g.fillRect(x + q * s - s * .8, y + 2 * s, 1.7 * s, 9 * s); eck(g, f, x + 5 * s, y - s, x + 9 * s, y + 2 * s, x + 11 * s, y - 8 * s, x + 7 * s, y - 9 * s); kreis(g, f, x + 11.5 * s, y - 9 * s, 4 * s, 2.7 * s, .4); g.strokeStyle = '#8a7358'; g.lineWidth = 1.5 * s; g.beginPath(); g.moveTo(x + 9.5 * s, y - 11 * s); g.quadraticCurveTo(x + 8 * s, y - 17 * s, x + 4 * s, y - 16 * s); g.stroke(); kreis(g, '#2b2320', x + 12.5 * s, y - 9.6 * s, .8 * s); };
    ziege(76, 66, 1.35, '#fbf6ea'); for (let i = 0; i < 5; i++) ziege(38 + i * 7, 84 + (i % 2) * 5, .5, ['#fbf6ea', '#e9d3ae', '#cdb290'][i % 3]); kreis(g, '#c98d4c', 93, 66, 4, 3);
  },
  wolfKreide(g) {
    himmel(g, '#e7c58e', '#f7e6b8'); g.fillStyle = '#a8733f'; g.fillRect(0, 62, BW, 34); g.fillStyle = '#8a5a30'; g.fillRect(0, 60, BW, 5); for (const y of [16, 34]) { g.fillStyle = '#8a5a30'; g.fillRect(6, y + 10, 50, 3); for (let i = 0; i < 5; i++) { g.fillStyle = ['#c9574a', '#5f8fae', '#e6c065', '#7fa65a', '#b98fc0'][(i + y) % 5]; g.fillRect(9 + i * 9, y, 6, 10); } }
    kreis(g, '#6d6872', 92, 80, 21, 24); eck(g, '#6d6872', 80, 34, 84, 18, 91, 31); eck(g, '#6d6872', 94, 31, 102, 18, 105, 35); kreis(g, '#7b7681', 93, 41, 15, 13); eck(g, '#8d8892', 84, 40, 84, 53, 62, 49, 63, 44); kreis(g, '#2b2320', 63, 45.5, 2.8, 2.2); kreis(g, '#fff6df', 87, 38, 3); kreis(g, '#2b2320', 86, 38, 1.5); eck(g, '#5a5560', 80, 33, 91, 36, 90, 33.5);
    g.strokeStyle = '#4a4550'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(65, 50); g.lineTo(82, 51); g.stroke(); g.strokeStyle = '#6d6872'; g.lineWidth = 7; g.beginPath(); g.moveTo(80, 74); g.lineTo(60, 62); g.stroke(); g.fillStyle = '#ffffff'; g.fillRect(49, 54, 14, 6); g.fillStyle = '#d9dfe6'; g.fillRect(49, 58.5, 14, 1.8); for (let i = 0; i < 7; i++) kreis(g, '#ffffff', 46 - i * 2.4, 62 + (i * 5 % 7), 1.2);
  },
  weissePfote(g) {
    himmel(g, '#f1d59a', '#e2b876'); g.fillStyle = '#7a4a2e'; g.fillRect(34, 8, 88, 76); g.fillStyle = '#9ec4dd'; g.fillRect(40, 14, 76, 64); g.fillStyle = '#c4dcea'; g.fillRect(40, 14, 76, 20); g.fillStyle = '#7a4a2e'; g.fillRect(76, 14, 4, 64); g.fillRect(28, 80, 100, 8); g.fillStyle = '#c8443c'; g.fillRect(34, 8, 10, 60); g.fillRect(112, 8, 10, 60);
    kreis(g, '#5c5762', 104, 60, 15, 8, -.35); kreis(g, '#fffdf6', 88, 64, 14, 9, -.2); for (let i = 0; i < 4; i++) kreis(g, '#ffffff', 74 + i * 4.6, 71 - Math.abs(i - 1.5) * -1.4, 3.9, 4.6); g.strokeStyle = '#d8cfbf'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(76.5 + i * 4.6, 69); g.lineTo(76.5 + i * 4.6, 74); g.stroke(); } for (let i = 0; i < 12; i++) kreis(g, '#ffffff', 68 + (i * 7 % 36), 80 + (i * 5 % 9), 1.1);
    for (const [x, y, f] of [[12, 74, '#fbf6ea'], [30, 82, '#e9d3ae'], [50, 86, '#fbf6ea']] as [number, number, string][]) { kreis(g, f, x, y + 9, 9, 8); kreis(g, f, x, y - 2, 6, 7); for (const s of [-1, 1]) { eck(g, '#8a7358', x + s * 2, y - 7, x + s * 4, y - 7, x + s * 5, y - 14); kreis(g, f, x + s * 7, y - 3, 3.4, 1.8, s * .5); kreis(g, '#2b2320', x + s * 2.4, y - 3, 1); } }
  },
  wolfTuer(g) {
    himmel(g, '#9cc7dc', '#f3e6b4'); boden(g, '#8fb45c', 78, 3); g.fillStyle = '#f0dcb8'; g.fillRect(0, 14, 66, 68); eck(g, '#b5523f', 0, 0, 40, 0, 74, 18, 0, 18); g.fillStyle = '#5f3a24'; g.fillRect(28, 32, 30, 50); g.fillStyle = '#8a5a3a'; g.fillRect(31, 35, 24, 47); for (const x of [39, 47]) { g.fillStyle = '#74492e'; g.fillRect(x, 35, 1.2, 47); } kreis(g, '#e6c065', 51, 60, 1.8);
    g.fillStyle = '#7a4a2e'; g.fillRect(4, 38, 19, 20); g.fillStyle = '#ffe3a0'; g.fillRect(6, 40, 15, 16); kreis(g, '#fbf6ea', 11, 53, 3.4, 4); kreis(g, '#e9d3ae', 17.5, 54, 3, 3.6); for (const x of [9.8, 12.2, 16.5, 18.7]) kreis(g, '#2b2320', x, 52.5, .6);
    kreis(g, '#5f5a65', 92, 68, 12, 17); g.fillStyle = '#5f5a65'; g.fillRect(82, 76, 6, 14); g.fillRect(95, 76, 6, 14); eck(g, '#5f5a65', 100, 74, 118, 88, 121, 80, 104, 64); eck(g, '#6d6872', 86, 36, 88, 22, 94, 33); eck(g, '#6d6872', 96, 33, 102, 22, 104, 37); kreis(g, '#6d6872', 94, 43, 11, 9.5); eck(g, '#8d8892', 87, 42, 87, 51, 73, 48, 74, 44); kreis(g, '#2b2320', 74, 45, 2, 1.7); kreis(g, '#fff6df', 90, 41, 2.2); kreis(g, '#2b2320', 89.4, 41, 1.1);
    g.strokeStyle = '#5f5a65'; g.lineWidth = 5.5; g.beginPath(); g.moveTo(86, 62); g.lineTo(66, 54); g.stroke(); kreis(g, '#3a3539', 63, 53, 4, 3.6); g.strokeStyle = '#fff6df'; g.lineWidth = 1.4; for (const [x, y] of [[59, 45], [64, 43], [57, 51]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 3, y - 3.5); g.stroke(); }
  },
  uhrenkasten(g) {
    himmel(g, '#e9cf9c', '#d9b67c'); g.fillStyle = '#a8733f'; g.fillRect(0, 76, BW, 20); g.fillStyle = '#6a4427'; g.fillRect(48, 12, 34, 72); eck(g, '#7d5231', 44, 14, 86, 14, 65, 2); g.fillStyle = '#8a5a3a'; g.fillRect(51, 16, 28, 26); kreis(g, '#fff6df', 65, 29, 10.5); g.strokeStyle = '#3a2a20'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(65, 29); g.lineTo(65, 21.5); g.moveTo(65, 29); g.lineTo(70, 32); g.stroke(); for (let i = 0; i < 12; i++) kreis(g, '#6a4427', 65 + Math.sin(i * .5236) * 9, 29 + Math.cos(i * .5236) * 9, .7);
    g.fillStyle = '#2b1c14'; g.fillRect(52, 46, 26, 34); g.fillStyle = '#e6c065'; g.fillRect(56, 46, 1.4, 13); kreis(g, '#e6c065', 56.7, 61, 3.4); kreis(g, '#fbf6ea', 67, 76, 7, 7); kreis(g, '#fbf6ea', 67, 63, 5.6, 6.4); for (const s of [-1, 1]) { eck(g, '#8a7358', 67 + s * 2, 58, 67 + s * 4, 58, 67 + s * 4.6, 51.5); kreis(g, '#fbf6ea', 67 + s * 6.4, 62, 3, 1.7, s * .5); kreis(g, '#2b2320', 67 + s * 2.3, 62, 1.2); } kreis(g, '#eda98a', 67, 66.5, 1.4, 1); eck(g, '#8a5a3a', 78, 46, 92, 43, 92, 84, 78, 80);
    g.fillStyle = '#8a5a30'; g.fillRect(4, 58, 34, 4); g.fillRect(8, 62, 3.5, 22); g.fillRect(31, 62, 3.5, 22); eck(g, '#c8443c', 4, 58, 38, 58, 34, 68, 28, 60, 20, 69, 12, 60, 8, 67); kreis(g, '#5f8fae', 112, 70, 7, 5); g.fillStyle = '#7a4a2e'; g.fillRect(98, 72, 30, 14); eck(g, '#7fa6c9', 100, 70, 128, 66, 128, 80, 100, 80);
  },
  wolfSteine(g) {
    himmel(g, '#9cc7dc', '#f3e6b4'); kreis(g, '#5d8f58', 20, 24, 30, 20); kreis(g, '#6f9f5c', 44, 18, 22, 15); g.fillStyle = '#74543a'; g.fillRect(22, 30, 9, 46); boden(g, '#8fb45c', 72, 4);
    kreis(g, '#6d6872', 62, 74, 30, 13); kreis(g, '#a39da8', 62, 72, 21, 10); eck(g, '#5f5a65', 90, 76, 114, 86, 116, 80, 92, 68); kreis(g, '#7b7681', 30, 76, 11, 8.5); eck(g, '#6d6872', 26, 70, 33, 58, 37, 70); eck(g, '#8d8892', 24, 73, 24, 82, 9, 82, 10, 77); kreis(g, '#2b2320', 10, 78.5, 2, 1.7); g.strokeStyle = '#2b2320'; g.lineWidth = 1.1; g.beginPath(); g.arc(26, 74, 2.4, .2, 2.9); g.stroke();
    for (const [x, y, r] of [[52, 65, 5], [61, 62, 5.6], [70, 65, 5], [100, 90, 4.5], [109, 92, 3.6]]) { kreis(g, '#8f8679', x, y, r, r * .85); kreis(g, '#b8ac9a', x - r * .2, y - r * .25, r * .65, r * .45); } g.strokeStyle = '#fff6df'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(47 + i * 7, 74); g.lineTo(50 + i * 7, 79); g.stroke(); }
    const kl = (x: number, y: number, f: string, s: number) => { kreis(g, f, x, y, 5.5 * s, 3.6 * s); g.fillStyle = f; for (const q of [-4, -1.5, 1.5, 4]) g.fillRect(x + (q - .6) * s, y, 1.3 * s, 8 * s); kreis(g, f, x - 6 * s, y - 5 * s, 3 * s, 2.4 * s); eck(g, f, x - 3 * s, y, x - 6 * s, y, x - 7 * s, y - 5 * s, x - 4.5 * s, y - 5 * s); eck(g, '#8a7358', x - 4.6 * s, y - 7 * s, x - 6 * s, y - 7 * s, x - 4 * s, y - 11 * s); kreis(g, '#2b2320', x - 6.6 * s, y - 5.4 * s, .7 * s); }; kl(104, 52, '#fbf6ea', 2); kl(84, 86, '#e9d3ae', .9); kl(80, 50, '#cdb290', .9); kreis(g, '#8f8679', 72.5, 45, 3, 2.6);
    g.fillStyle = '#4a5f8f'; g.font = '700 9px Almendra, serif'; g.fillText('Zzz', 6, 62);
  },
  wolfBrunnen(g) {
    himmel(g, '#8fc3dc', '#f6e7b0'); kreis(g, '#fff0b8', 106, 18, 9); kreis(g, '#6fa05c', 16, 60, 22, 18); boden(g, '#8fb45c', 72); g.fillStyle = '#7a4a2e'; g.fillRect(56, 30, 4, 34); g.fillRect(96, 30, 4, 34); eck(g, '#b5523f', 48, 34, 108, 34, 78, 16); kreis(g, '#4d8fa8', 78, 60, 23, 6); g.fillStyle = '#b8ab96'; g.fillRect(55, 61, 46, 22); kreis(g, '#a4967f', 78, 83, 23, 5); for (let i = 0; i < 10; i++) kreis(g, i % 2 ? '#cfc2ab' : '#94866f', 59 + i * 4.3, 66 + (i % 3) * 6, 3, 2.2);
    for (const [x, y] of [[66, 50], [74, 43], [84, 44], [91, 51], [79, 37]]) kreis(g, '#d6eef8', x, y, 2.4, 3.6); eck(g, '#6d6872', 73, 60, 82, 60, 86, 47, 81, 45); 
    const klein = (x: number, y: number, f: string) => { kreis(g, f, x, y, 5.5, 3.6); g.fillStyle = f; for (const q of [-4, -1.5, 1.5, 4]) g.fillRect(x + q - .6, y, 1.3, 8); kreis(g, f, x + 6, y - 5, 3, 2.4); eck(g, f, x + 3, y, x + 6, y, x + 7, y - 5, x + 4.5, y - 5); eck(g, '#8a7358', x + 4.6, y - 7, x + 6, y - 7, x + 4, y - 11); }; for (const [x, y, i] of [[14, 82, 0], [30, 74, 1], [40, 86, 2], [110, 76, 0], [118, 87, 1], [100, 90, 2]]) klein(x, y, ['#fbf6ea', '#e9d3ae', '#cdb290'][i]);
  },
};
import { RUMPEL } from './rumpelbilder';
Object.assign(MOTIVE, RUMPEL({ kreis, eck, himmel, boden }));
/** Ein Motiv als weich vergrößertes Bild für eine Leseseite. */
export function motivBild(motiv: string) { const c = document.createElement('canvas'); c.width = BW * 4; c.height = BH * 4; const g = c.getContext('2d')!; g.scale(4, 4); MOTIVE[motiv](g); return c; }
/** Malt ein Motiv weich in das Feld (x, y, w, h). Die Ränder laufen ins Pergament aus. */
export function buchbild(g: G, motiv: string, x: number, y: number, w: number, h: number) {
  const c = document.createElement('canvas'); c.width = BW; c.height = BH; const k = c.getContext('2d')!; MOTIVE[motiv](k); k.globalCompositeOperation = 'destination-in';
  for (const [x1, y1] of [[BW, 0], [0, BH]]) { const v = k.createLinearGradient(0, 0, x1, y1); v.addColorStop(0, 'transparent'); v.addColorStop(.1, '#000'); v.addColorStop(.9, '#000'); v.addColorStop(1, 'transparent'); k.fillStyle = v; k.fillRect(0, 0, BW, BH); }
  g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.globalAlpha = .4; for (const [a, b] of [[-5, 3], [5, -3]]) g.drawImage(c, x + a, y + b, w, h); g.globalAlpha = .72; g.drawImage(c, x, y, w, h); g.restore();
}
