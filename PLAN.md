# Plan: Workout-Planer (früher Trainings-Baukasten) für Intervals.icu und Wahoo

Stand: 23.12.2026. Schritt 1: Übertragung zum Wahoo klappt, Fahrt auf dem Kickr noch offen.
Schritt 2: Trainingsmodell gebaut. Schritt 3: Baukasten gebaut.
Schritt 4: Vorlagen gebaut. Schritt 5: Kalender gebaut, echter Test noch offen.
Schritt 6: Eigene Trainings gebaut, echter Test noch offen. Schritt 7: Kohlenhydrate gebaut.
Schritt 8: Online unter https://schorsch3210.github.io/trainings-baukasten/, am Handy verbunden.
Danach: als App installierbar, mit unterer Leiste am Handy und Start ohne Internet.
Zwei Designs unter „Mehr“: „Glas“ (Standard) und „Klassisch“.

## Ziel

Trainings für den Kickr einfach zusammenstellen, in den Intervals.icu-Kalender
speichern und von dort automatisch auf den Wahoo ROAM bekommen.

```
App (PC/Handy)  ->  Intervals.icu-Kalender  ->  Wahoo  ->  ROAM  ->  Kickr
```

Die App spricht nur mit Intervals.icu. Den Rest übernimmt die bestehende Verbindung.

## Entscheidungen

| Thema | Entscheidung |
|---|---|
| Geräte | PC und Handy/Tablet, bereitgestellt über GitHub Pages |
| Nutzer | Nur eine Person, mit eigenem Intervals.icu-Schlüssel |
| Bedienung | Vorlage wählen, dann im Baukasten anpassen |
| Steuerung | Pro Training entweder Watt oder Puls |
| Extras | Eigene Bibliothek, Belastung (TSS), Trittfrequenz |
| Kohlenhydrate | Gramm pro Stunde und Zeitplan |
| Später | Kalenderansicht, eigene Verpflegungsprodukte |

## Technik

- Reines HTML, CSS und JavaScript, ohne Framework und ohne eigenen Server.
- Geprüft: Intervals.icu erlaubt Aufrufe direkt aus dem Browser (CORS).
- Node.js wird nur auf dem PC gebraucht, für Tests und den lokalen Start.
- Der Schlüssel steht nie im Code, sondern nur im Browser des jeweiligen Geräts.
  Auf jedem Gerät wird er einmal eingegeben.

## Schritte

Jeder Schritt endet mit einem Test und einem Commit.

1. **Übertragung beweisen.** Node.js installieren und die Einstellungen in Intervals.icu
   prüfen (FTP, Schwellenpuls, Zonen, "Upload planned workouts" für Wahoo).
   Minimale Seite: Schlüssel eingeben, FTP anzeigen, ein kurzes Testtraining senden.
   *Fertig, wenn:* das Testtraining auf dem ROAM erscheint und der Kickr die Watt hält.
2. **Trainingsmodell.** Blöcke, Wiederholungen, Watt- und Pulsziele, Trittfrequenz und
   die Übersetzung in das Textformat von Intervals.icu.
   *Fertig, wenn:* die automatischen Tests bestehen.
3. **Baukasten.** Blöcke hinzufügen, ändern, kopieren, verschieben und wiederholen.
   Profilgrafik in Zonenfarben, dazu Dauer, TSS und Intensität.
   *Fertig, wenn:* ein komplexes Training am PC und am Handy gebaut werden kann.
4. **Vorlagen.** Erholung, Grundlage, Tempo, Sweet Spot, Schwelle, VO2max,
   30/30 und Sprints.
   *Fertig, wenn:* ein Training in wenigen Klicks steht.
5. **Kalender.** Datum wählen, senden, geplantes Training ändern oder löschen.
   *Fertig, wenn:* nichts doppelt angelegt wird und Fehler verständlich gemeldet werden.
6. **Bibliothek.** Selbst gebaute oder abgeänderte Trainings speichern und wiederverwenden.
   Sie erscheinen unter „Vorlage wählen“ ganz oben als „Eigene Trainings“ und lassen sich laden,
   ändern, unter neuem Namen speichern und löschen. Fertige Vorlagen bleiben unverändert. Bevorzugt in der
   Bibliothek von Intervals.icu, damit PC und Handy dieselben Trainings sehen.
   *Fertig, wenn:* ein am PC gespeichertes Training am Handy erscheint.
7. **Kohlenhydrate.** Empfehlung pro Stunde, Gesamtmenge und Zeitplan, auf Wunsch auch
   im Beschreibungstext des Trainings.
   *Fertig, wenn:* die Werte für kurze, lange, lockere und harte Trainings plausibel sind.
8. **Veröffentlichen.** GitHub Pages einrichten und auf dem Handy testen.
   Vorher prüfen: kein Schlüssel und keine private E-Mail-Adresse im Verlauf.

## Später testen (durch den Nutzer)

- [ ] **Kickr mit Watt-Training:** Stellt er die Watt bei jedem Block von selbst ein?
- [ ] **Kickr mit Puls-Training:** Wie verhält er sich ohne Wattziel?
- [ ] **Beispieltraining (21 min) auf dem ROAM:** Stimmen Stufen, Wiederholungen und Trittfrequenz?
- [ ] **Kalender mit echtem Konto:** Senden, ändern, verschieben und löschen. Kommt die Änderung auch auf dem ROAM an?
- [ ] **Eigene Trainings mit echtem Konto:** Speichern, laden, ändern, umbenennen und löschen. In Intervals.icu
  liegen sie im Ordner „Trainings-Baukasten“ (nicht umbenennen, sonst findet die App ihn nicht).
  Ob sie am Handy erscheinen, zeigt sich nach Schritt 8. Bleibt ein eigener Kohlenhydrat-Wert erhalten,
  und verschwindet er wieder, wenn man ihn löscht?
- [ ] **Zeitplan in der Beschreibung:** Einmal mit Häkchen senden. Stimmen Blöcke und Dauer in
  Intervals.icu weiterhin, und ist der Text dort oder auf dem ROAM lesbar?

- [x] **App am Handy:** Verbinden klappt (laut Nutzer).
- [ ] **App am Handy:** Installieren, eigenes Training vom PC laden, Training senden.
- [ ] **Garmin (Test durch einen Radfreund):** Zeigt „Mehr“ die Verbindung an, und kommt ein kurzes Training auf dem Gerät an?
  Die App erkennt Garmin an den Feldern `icu_garmin_training`, `icu_garmin_health` und `icu_garmin_upload_workouts`.

## Mögliche Erweiterungen (erst prüfen, ob sinnvoll)

- **FTP und Schwellenpuls aus der App ändern:** Bisher liest die App die Werte nur aus
  Intervals.icu. Zu bedenken: Die Werte wirken dort auf Zonen und Belastung aller Auswertungen.

- **Richtige App für andere Personen:** Der Nutzer findet die App sehr hilfreich und möchte
  prüfen, ob sie auch für andere angeboten werden soll. Zu klären:
  - Anmeldung über Intervals.icu (OAuth) statt eigenem Schlüssel. Der Zugang muss dort beantragt
    werden. Braucht es dafür einen Server?
  - Webseite, installierbare Web-App oder App im App Store bzw. Play Store?
  - Andere Radcomputer als Wahoo, weitere Sprachen
  - Datenschutz, Nutzungsbedingungen von Intervals.icu, Kosten und Betreuung

## Kohlenhydrate: Startwerte

| Dauer | locker (65 %) | mittel (77 %) | hart (ab 87 %) |
|---|---|---|---|
| unter 60 min | nicht nötig | nicht nötig | nicht nötig |
| 60 min | 20 g/h | 30 g/h | 40 g/h |
| 90 min | 25 g/h | 40 g/h | 50 g/h |
| 2 h | 30 g/h | 45 g/h | 60 g/h |
| 3 h | 45 g/h | 60 g/h | 75 g/h |
| ab 4 h | 60 g/h | 75 g/h | 90 g/h |

Dazwischen steigen die Werte gleichmässig an und werden auf 5 g gerundet.
Die Prozentzahl ist die Intensität aus dem Baukasten. Reine Erholung unter 90 min: nichts.
Über 60 g/h nur mit Glukose und Fruktose, hohe Mengen langsam steigern.
Das sind allgemeine Richtwerte und keine medizinische Beratung.

## Offene Punkte und Risiken

Quelle für die Wahoo-Punkte ist das Intervals.icu-Forum, daher selbst testen.

- **Per App erstellte Trainings:** Erledigt. Ein Testtraining kam laut Nutzer an.
- **Training für heute:** Laut einem Nutzer kam es nicht an, für morgen schon.
- **Rampen:** Werden von Wahoo offenbar nicht unterstützt. Die App baut sie als
  kleine Stufen.
- **Puls-Trainings:** Unklar, wie sich der Kickr verhält, wenn es kein Wattziel gibt.
  Eventuell muss der Widerstand dann von Hand geregelt werden.
- **Gemischte Ziele:** Watt und Puls im selben Training gehen nicht.
- **GitHub Pages:** Kostenlos nur mit öffentlichem Code. Trainingsdaten und Schlüssel
  sind darin nicht enthalten.
