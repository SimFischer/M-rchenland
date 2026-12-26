// Ankunft in der Märchenwelt: Nach dem Sturz durch das Buch fällt man aus den Wolken und landet hinter der eigenen Figur.
import * as THREE from 'three';
import { u } from '../welt/material';
import type { Welt } from '../welt/welt';

export async function ausDenWolken(w: Welt, kamera: THREE.Vector3, ziel: THREE.Vector3, D = 6.6) {
  const G = new THREE.Group(), l: { s: THREE.Sprite; a: number }[] = []; let saat = 7; const z = () => (saat = (saat * 16807) % 2147483647) / 2147483647;
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d')!; // eine bauschige Wolke mit zartem Schatten
  for (const [f, dy] of [['#b9c3da', 9], ['#e9edf7', 3], ['#ffffff', -5]] as [string, number][]) { g.fillStyle = f; g.filter = 'blur(5px)'; for (const [x, y, r] of [[70, 96, 34], [108, 72, 42], [152, 78, 40], [188, 98, 32], [128, 104, 40]]) { g.beginPath(); g.arc(x, y + dy, r - (dy < 0 ? 5 : 0), 0, 7); g.fill(); } }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  for (let i = 0; i < 30; i++) { const b = i * 2.4, r = 9 + z() * 40, s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, fog: false })), q = 15 + z() * 15; s.position.set(ziel.x + Math.cos(b) * r, 36 + z() * 42, ziel.z + 8 + Math.sin(b) * r); s.scale.set(q * 1.6, q, 1); G.add(s); l.push({ s, a: .75 + z() * .25 }); }
  w.szene.add(G); w.kamera.position.set(ziel.x, 104, ziel.z + 16);
  const hinten = kamera.clone().sub(ziel).setY(0).normalize(), ueber = kamera.clone().addScaledVector(hinten, 15).setY(kamera.y + 5);
  await Promise.all([w.kameraFahrt(kamera, ziel, D, ueber), w.verlauf(D, t => {
    u.uPapier.value = 1 - THREE.MathUtils.smoothstep(t, .02, .42); const y = w.kamera.position.y;
    for (const { s, a } of l) s.material.opacity = a * THREE.MathUtils.smoothstep(Math.abs(y - s.position.y), 1, 14) * THREE.MathUtils.smoothstep(y, 22, 40);
  })]);
  w.szene.remove(G); map.dispose(); for (const { s } of l) s.material.dispose();
}
