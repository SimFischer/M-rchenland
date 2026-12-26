// Ersatz ohne 3D: eine gemalte 2D-Karte. Die Aufgaben sind dieselben.
import { el, knopf, wurzel } from '../ui/ui';
export class Flach {
  e = document.createElement('div'); private bunt = false;
  constructor(public orte: { id: string; text: string; x: number; y: number; tun: () => void }[]) { this.e.className = 'flach'; document.body.insertBefore(this.e, wurzel); this.malen(); }
  malen() {
    const f = this.bunt ? '' : 'filter:grayscale(1) sepia(.18) brightness(1.08)', baum = (x: number, y: number, s: number) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 0V-40H6V0Z" fill="#8a6443"/><circle cy="-62" r="34" fill="#93bd4e"/><circle cx="-22" cy="-48" r="22" fill="#7fab42"/><circle cx="22" cy="-50" r="22" fill="#a5cb58"/></g>`;
    this.e.style.cssText = f; this.e.innerHTML = `<svg viewBox="0 0 1180 820" preserveAspectRatio="xMidYMid slice"><path d="M0 330Q300 210 620 320T1180 280V820H0Z" fill="#b6cf72"/><path d="M0 470Q360 380 700 470T1180 430V820H0Z" fill="#9cc258"/><g transform="translate(760 262)"><path d="M-70 40V-30H70V40ZM-16 -30V-110H16V-30ZM-62 -30V-76H-38V-30ZM38 -30V-76H62V-30Z" fill="#f0dfb8"/><path d="M-22 -110L0 -156L22 -110ZM-68 -76L-50 -110L-32 -76ZM32 -76L50 -110L68 -76Z" fill="#5d73a0"/></g><path d="M60 820Q240 660 420 640T760 560T980 380" fill="none" stroke="#ecca90" stroke-width="38" stroke-linecap="round"/><path d="M0 560Q300 500 600 545T1180 500" fill="none" stroke="#6fb4c4" stroke-width="26" opacity=".85"/><g transform="translate(965 430)"><path d="M-55 0V-80H55V0Z" fill="#f3e3c3"/><path d="M-72 -76L0 -150L72 -76Z" fill="#c0583f"/><path d="M-14 0V-36H14V0Z" fill="#8c5f38"/><circle cx="70" cy="-20" r="38" fill="none" stroke="#8c5f38" stroke-width="9"/></g><ellipse cx="300" cy="640" rx="185" ry="82" fill="#b9ac98"/><ellipse cx="300" cy="628" rx="158" ry="62" fill="#5fa9ba"/>${baum(110, 560, 1.5)}${baum(560, 460, 1)}${baum(1100, 640, 1.6)}${baum(640, 760, 1.4)}</svg>`; document.querySelectorAll('.ort').forEach(x => x.remove());
    for (const o of this.orte) { const b = knopf(o.text, 'schild ort gross', o.tun, wurzel); b.dataset.ort = o.id; b.style.left = o.x * 100 + '%'; b.style.top = o.y * 100 + '%'; b.style.transform = 'translate(-50%,-50%)'; } void el;
  }
  eng(an: boolean) { document.querySelectorAll<HTMLElement>('.ort').forEach(o => (o.style.display = an ? 'none' : '')); }
  retten(_id: string) { this.bunt = true; this.malen(); }
}
