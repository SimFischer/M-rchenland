// Station 7: An der Dornenhecke (Dornröschen). Texte und Ablauf stehen in inhalte/station7-hecke.yaml.
import inhalt from '../inhalte/station7-hecke.yaml';
import { Hecke3D } from './hecke-bild';
import type { Station } from './station';
export const hecke: Station = { id: 'hecke', inhalt, gegend: 'schlosshof', ankunft: { x: -.6, z: 15.4, blick: Math.PI }, karte: { x: .588, y: .2, text: '🌹 An der Dornenhecke' }, buehne: (w, g) => new Hecke3D(w, g) };
