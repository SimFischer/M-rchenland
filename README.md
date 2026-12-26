# Das verzauberte Märchenbuch

Ein stummes 3D-Lernspiel zu Märchen für die 5. Klasse, gedacht für das iPad im Querformat.
Stand: Prototyp mit Station 1 (Der Froschkönig, Präteritum).

- Keine Anmeldung, keine Namen, keine Datensammlung. Der Spielstand bleibt auf dem Gerät.
- Weiterspielen auf einem anderen Gerät geht mit dem Zauberspruch aus vier Wörtern.
- Nach dem ersten Laden läuft das Spiel auch ohne Internet.
- Ohne 3D-Grafik startet eine gemalte Karte mit denselben Aufgaben (`?flach` erzwingt sie).

## Inhalte ändern
Alle Texte und Aufgaben stehen in `src/inhalte/*.yaml`, jeweils mit Erklärung am Anfang der Datei.
`zauberwoerter.yaml` nicht umsortieren, sonst gelten alte Zaubersprüche nicht mehr.

## Bauen
`npm install`, dann `npm run dev` (Entwicklung), `npm run build` (fertige Fassung in `dist`), `npm run pruefen` (Speichercode testen).

Quellen und Lizenzen: siehe [CREDITS.md](CREDITS.md).
