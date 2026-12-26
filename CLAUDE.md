# Workout-Planer für Intervals.icu und Wahoo

Früher „Trainings-Baukasten“, auf GitHub am 26.12.2026 umbenannt. Der Ordner „Trainings-Baukasten“ in Intervals.icu
und die Kennung `baukasten-` behalten den alten Namen, sonst gehen gespeicherte Trainings verloren.

Web-App zum Zusammenstellen von Radtrainings für den Smarttrainer. Trainings gehen in den
Intervals.icu-Kalender und von dort zum Wahoo ROAM. Schritte und Entscheidungen: `PLAN.md`.

## Zusammenarbeit

- Der Nutzer ist Anfänger: auf Deutsch antworten, einfach erklären, Fachbegriffe kurz erläutern.
- Schritte aus `PLAN.md` der Reihe nach umsetzen.
- Nach jedem funktionierenden Schritt einen Commit machen. Vorher testen.
- Commit-Nachrichten auf Deutsch, kurz und verständlich.
- Oberfläche der App auf Deutsch.

## Technik

- Reines HTML, CSS und JavaScript (ES-Module). Kein Framework, kein Build-Schritt, kein Server.
- Muss am PC und am Handy funktionieren.
- Rechenlogik (Trainingsmodell, TSS, Kohlenhydrate) von der Oberfläche trennen und testen.

Aufbau: `js/model.js` (Training, Prüfung, Textformat), `js/edit.js` (Bearbeiten, Zonen, Texte),
`js/templates.js` (Vorlagen), `js/builder.js` und `js/profile.js` (Oberfläche, Grafik), `js/plan.js` und `js/calendar.js` (Kalender),
`js/library.js` und `js/library-ui.js` (Eigene Trainings, Ordner „Trainings-Baukasten“ in Intervals.icu),
`js/carbs.js` und `js/carbs-ui.js` (Kohlenhydrate), `js/app.js` (Verbindung), `js/theme.js` (Design und Ansicht hell/dunkel), `js/shell.js` (untere Leiste
am Handy, Installation), `js/install.js` (merkt sich das Installationsangebot des Browsers früh genug), `sw.js` (Start ohne Internet; neue Dateien dort in `FILES` eintragen, ein Test prüft das). Jedes Training hat eine `uid`, über die Kalendereinträge wiedererkannt werden.
Zwei Designs, wählbar unter „Mehr“: „Klassisch“ (`css/style.css`, Grundlage für beide) und „Glas“
(`css/glass.css`, nur Ergänzungen unter `[data-design=glass]`, Standard). Beide bei Änderungen prüfen.
Herkunft von Fotos und Schrift: `LIZENZEN.md`. Copyright der App (keine offene Lizenz, Wunsch des Nutzers): `COPYRIGHT.md`.
Farben in `css/style.css` entsprechen Intervals.icu (Wunsch des Nutzers). Zone 1 und 2 sind sich ähnlich,
deshalb die Zone immer auch als Text zeigen.

## Gemeinsamer Editor mit dem Workout-Cockpit

- Das Workout-Cockpit (Nachbarordner `Workout-Cockpit`) benutzt den Editor aus diesem Projekt mit.
  Er wird nur hier gepflegt.
- Betroffen sind `js/model.js`, `js/edit.js`, `js/templates.js`, `js/profile.js`, `js/builder.js`,
  `css/style.css` und `css/glass.css`.
- Nach Änderungen an diesen Dateien den Nutzer daran erinnern, dass das Cockpit einen Abgleich braucht:
  im Ordner `Workout-Cockpit` `node scripts/planer.mjs` ausführen, dann dort testen und committen.
  Das macht am besten der Cockpit-Chat.
- Neue oder umbenannte Knöpfe und Felder im Abschnitt `builder` von `index.html` werden nicht
  automatisch übernommen. Sie müssen im Cockpit von Hand ergänzt werden, deshalb ausdrücklich erwähnen.

## Sicherheit

- Den Intervals.icu-Schlüssel nie in Code, Commits, Logs oder URLs schreiben. Er liegt nur
  im `localStorage` des Browsers, und der Nutzer gibt ihn selbst ein.
- Das Repository ist öffentlich: keine persönlichen Daten einchecken.

## Fachliche Regeln

- Intervals.icu-API: Basic Auth, Benutzername `API_KEY`, Passwort ist der Schlüssel.
- Ein Training hat genau eine Zielart, Watt oder Puls. Wahoo erlaubt keine Mischung.
- Trittfrequenz ist als Zusatzziel erlaubt.
- Rampen als kleine Stufen ausgeben, da Wahoo sie offenbar nicht unterstützt.

## Befehle

- App starten: Doppelklick auf `start.bat` oder `node scripts/server.mjs`, dann http://localhost:5173
- Tests: `node --test`
- Veröffentlichen: `git push`. GitHub Pages stellt `main` nach etwa einer Minute online:
  https://schorsch3210.github.io/workout-planer/
