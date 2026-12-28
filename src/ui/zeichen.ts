// Gezeichnete Zeichen für die Knöpfe. Sie sehen auf jedem Gerät gleich aus, anders als Emojis.
export const bild = (inhalt: string) => `<svg class="zei" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="#4a2b17" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${inhalt}</svg>`;
const sohle = (x: number, y: number, d: number) => `<g transform="translate(${x} ${y}) rotate(${d})"><path d="M0-9c4 0 5.5 4 4.6 8-.4 2-.9 3-.9 4h-7.4c0-1-.5-2-.9-4C-5.5-5-4-9 0-9z" fill="#8a4b2a"/><path d="M-3.4 6h6.8c.4 3-1 5-3.4 5s-3.8-2-3.4-5z" fill="#8a4b2a"/></g>`;
export const ZEICHEN = {
  buch: bild('<path d="M24 13C19 8 11 8 5 10v27c6-2 14-2 19 3 5-5 13-5 19-3V10c-6-2-14-2-19 3z" fill="#fff6df"/><path d="M24 13v27"/><path d="M10 17c3-.7 6-.5 9 1M10 23c3-.7 6-.5 9 1M29 18c3-1.5 6-1.7 9-1M29 24c3-1.5 6-1.7 9-1" stroke="#b98526" stroke-width="2"/><path d="M33 9v-3h5v13l-2.5-2.5L33 19z" fill="#a53a34" stroke-width="1.8"/>'),
  hufeisen: bild('<path d="M12 41C5 33 5 8 24 7s19 26 12 34l-7-3c5-7 5-22-5-22s-10 15-5 22z" fill="#c9cdd6"/><g fill="#4a2b17" stroke="none"><circle cx="12.5" cy="29" r="1.7"/><circle cx="12.5" cy="21" r="1.7"/><circle cx="17" cy="14" r="1.7"/><circle cx="31" cy="14" r="1.7"/><circle cx="35.5" cy="21" r="1.7"/><circle cx="35.5" cy="29" r="1.7"/></g>'),
  spuren: bild(sohle(16, 28, -10) + sohle(33, 19, 10)),
  pause: bild('<rect x="13" y="10" width="8" height="28" rx="3" fill="#a53a34"/><rect x="27" y="10" width="8" height="28" rx="3" fill="#a53a34"/>'),
  zu: bild('<path d="M14 14l20 20M34 14L14 34" stroke="#8a2f2a" stroke-width="5.5"/>'),
  igel: bild('<path d="M7 34l-3-4 4-1-3-5 5 0-1-6 5 2 1-6 4 4 3-6 3 5 5-4 1 6 5-1-2 5 3 2-6 13z" fill="#7a4d2e"/><path d="M27 23c5-2 9 1 11 5l6 4c0 3-3 5-8 5H13c-3 0-4-3-1-4h11c0-4 1-8 4-10z" fill="#f3d9ae"/><circle cx="33" cy="29" r="2" fill="#4a2b17" stroke="none"/><circle cx="43" cy="32" r="2.8" fill="#4a2b17" stroke="none"/><circle cx="26" cy="24" r="2.6" fill="#e0b98a" stroke-width="1.8"/>'),
  karte: bild('<path d="M5 12l12-5 14 5 12-5v29l-12 5-14-5-12 5z" fill="#cfe0a0"/><path d="M17 7v29M31 12v29" stroke-width="2"/><path d="M10 30c5-9 9 1 14-6" stroke="#a53a34" stroke-dasharray="3 5"/><path d="M34 17l6 6M40 17l-6 6" stroke="#a53a34" stroke-width="3.2"/>'),
  seiten: bild('<path d="M11 8h25v27c0 4-3 6-6 6H12c4 0 5-3 5-6V14c0-4-2-6-6-6-4 0-5 3-5 6h11" fill="#fff6df"/><path d="M12 41c-4 0-6-2-6-6h11" fill="#fff6df"/><path d="M23 16h8M23 23h8M23 30h5" stroke="#b98526"/>'),
  schluessel: bild('<circle cx="15" cy="15" r="9" fill="#f0c65a"/><circle cx="15" cy="15" r="3.2" fill="#fff6df"/><path d="M20 24l4-4 18 18-1 4-5-1-1-4-4-1-1-4-4-1z" fill="#f0c65a"/>'),
  truhe: bild('<path d="M6 21C6 12 11 9 17 9h14c6 0 11 3 11 12z" fill="#b0683c"/><path d="M6 21h36v18H6z" fill="#8a4b2a"/><path d="M14 10v29M34 10v29" stroke="#f0c65a" stroke-width="3.4"/><path d="M20 18h8v9c0 2-2 3-4 3s-4-1-4-3z" fill="#f0c65a"/><path d="M24 22v3" />'),
  feder: bild('<path d="M12 36C10 20 22 6 42 5c0 14-7 27-24 28z" fill="#fff6df"/><path d="M6 43C14 30 22 20 34 12"/><path d="M21 25h9M26 19h9" stroke="#b98526" stroke-width="2"/>'),
  rad: bild('<path d="M37.5 20.4L43.2 20.7L43.2 27.3L37.5 27.6L36.1 31.0L39.9 35.3L35.3 39.9L31.0 36.1L27.6 37.5L27.3 43.2L20.7 43.2L20.4 37.5L17.0 36.1L12.7 39.9L8.1 35.3L11.9 31.0L10.5 27.6L4.8 27.3L4.8 20.7L10.5 20.4L11.9 17.0L8.1 12.7L12.7 8.1L17.0 11.9L20.4 10.5L20.7 4.8L27.3 4.8L27.6 10.5L31.0 11.9L35.3 8.1L39.9 12.7L36.1 17.0z" fill="#c9cdd6"/><circle cx="24" cy="24" r="5.5" fill="#fff6df"/>'),
};
/** Farbe des Namensbands: jedes Märchen hat seine eigene. */
const BAENDER: [RegExp, string][] = [[/Igel/, 'gruen'], [/Frosch|Prinzessin|^Prinz|Heinrich|Königssohn|Rapunzel/, 'blau'], [/Geiß|Wolf|Großmutter|Rotkäppchen|Hänsel|Gretel|Hexe/, 'rot'], [/Esel|Hund|Katze|Hahn|Räuber|Kater/, 'braun'], [/Weise|Königin|König|Rumpel|Fee|Rose/, 'violett']];
export const bandFarbe = (wer: string) => BAENDER.find(([m]) => m.test(wer))?.[1] ?? 'rot';
