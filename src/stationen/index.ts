// Alle gebauten Stationen. Eine neue Station braucht: Inhaltsdatei, Bühne und einen Eintrag hier.
import { brunnen } from './brunnen';
import { ziegenhof } from './ziegenhof';
import type { Station } from './station';
export const BAUTEN: Station[] = [brunnen, ziegenhof];
