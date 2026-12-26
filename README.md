# Das verzauberte Märchenbuch

Ein stummes 3D-Lernspiel zu Märchen für die 5. Klasse, gedacht für das iPad im Querformat.
Stand: Prototyp mit Station 1 (Der Froschkönig, Präteritum), den Talwiesen und der begehbaren Mühle.
Zu Beginn wählt man Mädchen oder Junge. Kleider und Hüte bekommt man als Geschenk für gelöste Rätsel.

- Keine Anmeldung, keine Namen, keine Datensammlung. Der Spielstand bleibt auf dem Gerät.
- Weiterspielen auf einem anderen Gerät geht mit dem Zauberspruch aus vier Wörtern.
- Nach dem ersten Laden läuft das Spiel auch ohne Internet.
- Ohne 3D-Grafik startet eine gemalte Karte mit denselben Aufgaben (`?flach` erzwingt sie).

## Inhalte ändern
Alle Texte und Aufgaben stehen in `src/inhalte/*.yaml`, jeweils mit Erklärung am Anfang der Datei.
`zauberwoerter.yaml` nicht umsortieren, sonst gelten alte Zaubersprüche nicht mehr.

## Aufbau
- `src/gegenden/`: Orte zum Herumlaufen (Landschaft oder Innenraum). Es ist immer nur einer geladen, beim Verlassen wird er vollständig freigegeben. Vorlage für Innenräume: `muehle.ts`.
- `src/stationen/`: Lernstationen. Eine neue Station besteht aus einer Inhaltsdatei mit `ablauf`, einer Bühne (was man sieht) und einem Eintrag in `index.ts`. Die Aufgabenarten stehen in `bausteine.ts`. Auf der 2D-Karte läuft sie ohne eigene Bühne.
- `src/kern/spielstand.ts`: der einzige Ort, an dem sich der Spielstand ändert (`merken`).
- `src/welt/physik.ts` und `wege.ts`: feste Körper mit Rapier und die Wegsuche.

## Bauen
`npm install`, dann `npm run dev` (Entwicklung), `npm run build` (fertige Fassung in `dist`), `npm run pruefen` (Speichercode testen).

Quellen und Lizenzen: siehe [CREDITS.md](CREDITS.md).
