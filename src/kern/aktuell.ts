// Hält das Spiel aktuell. Es startet immer aus dem Speicher des Geräts (auch ohne Netz) und sucht dabei nach einer neuen Fassung.
// Ist sie geladen, solange die Startseite noch offen ist, lädt die Seite von selbst neu. Mitten im Spiel wird niemand unterbrochen.
import { el } from '../ui/ui';
declare const __FASSUNG__: string;
export const FASSUNG = __FASSUNG__;
const aufStart = () => !!document.querySelector('.start') && !document.querySelector('.overlay');
export function aktuellHalten() {
  const sw = navigator.serviceWorker; if (!sw?.controller) return; // Beim allerersten Besuch ist ohnehin alles neu.
  let neu = false;
  sw.addEventListener('controllerchange', () => { if (neu) return; neu = true; if (aufStart()) location.reload(); });
  void sw.ready.then(r => {
    const melden = () => { const n = r.installing; if (!n) return; const s = document.querySelector('.start'); if (!s || s.querySelector('.neuefassung')) return; const p = el('p', 'neuefassung papier', 'Eine neue Fassung wird geladen. Bitte warte einen Augenblick …', s as HTMLElement); p.setAttribute('role', 'status'); n.addEventListener('statechange', () => { if (n.state === 'redundant') p.remove(); }); };
    r.addEventListener('updatefound', melden); melden();
    // Auf dem iPad bleibt das Spiel oft tagelang offen: beim Zurückkehren wieder nachsehen.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
  });
}
