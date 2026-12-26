// Station 3: Auf dem Waldweg (Rotkäppchen). Texte und Ablauf stehen in inhalte/station3-waldweg.yaml.
import inhalt from '../inhalte/station3-waldweg.yaml';
import type { Station } from './station';
import { Waldweg3D } from './waldweg-bild';
export const waldweg: Station = { id: 'waldweg', inhalt, gegend: 'wald', ankunft: { x: .2, z: 6.7, blick: 2.6 }, karte: { x: .17, y: .36, text: '🧺 Auf dem Waldweg' }, buehne: (w, g) => new Waldweg3D(w, g) };
