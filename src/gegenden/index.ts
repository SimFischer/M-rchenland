// Alle Gegenden. Eine neue Gegend oder ein neuer Innenraum bekommt eine eigene Datei und einen Eintrag hier.
import type { Bauplan } from './leitung';
import { muehle } from './muehle';
import { talwiesen } from './talwiesen';
export const GEGENDEN: Record<string, Bauplan> = { tal: talwiesen, muehle };
