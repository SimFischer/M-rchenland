// Die Joysticks auf dem Bildschirm. Haupt- und Bonusspiel benutzen dieselben.
import { el, wurzel } from './ui';
/** Ein Joystick für den Daumen. Schreibt seine Auslenkung (-1 bis 1) nach wert. */
export function joystick(seite: string, name: string, wert: { x: number; y: number }) {
  const s = el('div', `stick ${seite}`, `<i></i><small>${name}</small>`, wurzel), i = s.firstElementChild as HTMLElement; let id = -1; s.setAttribute('aria-hidden', 'true');
  const b = (e: PointerEvent) => { const r = s.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; wert.x = x; wert.y = y; i.style.transform = `translate(${x * 46}px,${y * 46}px)`; };
  const aus = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; wert.x = wert.y = 0; i.style.transform = ''; };
  s.addEventListener('pointerdown', e => { if (id !== -1) return; id = e.pointerId; s.setPointerCapture(id); b(e); }); s.addEventListener('pointermove', e => { if (e.pointerId === id) b(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) s.addEventListener(n, aus); return s;
}
