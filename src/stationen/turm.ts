// Station 6: Am Turm (Rapunzel). Texte und Ablauf stehen in inhalte/station6-turm.yaml.
import inhalt from '../inhalte/station6-turm.yaml';
import { Turm3D } from './turm-bild';
import type { Station } from './station';
export const turm: Station = { id: 'turm', inhalt, gegend: 'zauberberge', ankunft: { x: 3.8, z: .8, blick: 2.6 }, karte: { x: .88, y: .13, text: '🏰 Am Turm' }, buehne: (w, g) => new Turm3D(w, g) };
