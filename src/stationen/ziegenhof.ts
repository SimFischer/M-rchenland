// Station 2: Auf dem Ziegenhof (Der Wolf und die sieben Geißlein). Texte und Ablauf stehen in inhalte/station2-ziegenhof.yaml.
import inhalt from '../inhalte/station2-ziegenhof.yaml';
import { Ziegenhof3D } from './ziegenhof-bild';
import type { Station } from './station';
// Verstecke und Forscherfragen benutzen dieselben Sätze wie die Aufgaben zum Ordnen.
inhalt.suchen.saetze = inhalt.ordnen.saetze; inhalt.vertiefung.forschen.saetze = inhalt.vertiefung.saetze;
export const ziegenhof: Station = { id: 'ziegenhof', inhalt, gegend: 'hof', ankunft: { x: 0, z: 9, blick: Math.PI }, karte: { x: .47, y: .41, text: '🐐 Auf dem Ziegenhof' }, buehne: (w, g) => new Ziegenhof3D(w, g) };
