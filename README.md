# Tastenregen

Klavier lernen mit fallenden Noten, als Windows-App.

- **Fallende Noten** wie bei Synthesia: Blau ist die rechte Hand, Orange die linke. Helle Balken gehören zu weissen Tasten, dunkle zu schwarzen.
- **Notenblatt** für die Stücke aus der Bibliothek, in denselben Farben.
- **Eigene Lieder** als MIDI-Datei öffnen (z. B. von musescore.com) oder ins Fenster ziehen.
- **Üben:** Tempo 25–150 %, eine Hand allein üben, Stelle A–B in Schleife.
- **Warte-Modus:** Die App hält an, bis du die richtigen Töne spielst. Das geht über
  - **Mikrofon** mit einem echten Klavier,
  - ein **MIDI-Keyboard** über USB,
  - die **Laptop-Tastatur** (A–K = C4–C5) oder per Klick auf die Tasten.
- **Automatische Updates** über GitHub Releases.

## Einmalig einrichten

1. Öffne **GitHub Desktop** → *File → Add local repository* → wähle diesen Ordner `Tastenregen`.
   Wenn GitHub Desktop fragt, ob es ein Repository erstellen soll: *create a repository* anklicken, dann *Create repository*.
2. Klick auf **Publish repository**. Name: `Tastenregen`.
   **Entferne den Haken bei «Keep this code private»**, sonst findet die App ihre Updates nicht.
3. Geh auf github.com zu deinem Repository → **Actions** → **Release** → **Run workflow**.
   Nach etwa 5–10 Minuten liegt unter **Releases** die Datei `Tastenregen-Setup-1.0.0.exe`.
4. Installier sie. Beim ersten Mal zeigt Windows vielleicht «Der Computer wurde durch Windows geschützt»,
   weil die App nicht signiert ist: *Weitere Informationen → Trotzdem ausführen*.

## Neue Version veröffentlichen

1. In `package.json` die Versionsnummer erhöhen, z. B. `"version": "1.1.0"`.
2. In `NEUES.md` aufschreiben, was neu ist.
3. In GitHub Desktop **Commit** und **Push**, dann auf github.com **Actions → Release → Run workflow**.

Alle, die Tastenregen installiert haben, bekommen das Update automatisch.
Die App lädt es im Hintergrund und zeigt oben «Tastenregen 1.1.0 ist bereit» mit einem Knopf zum Neustarten.

## Mikrofon-Tipps

- Windows muss das Mikrofon erlauben: *Einstellungen → Datenschutz und Sicherheit → Mikrofon → Desktop-Apps Zugriff erlauben*.
- Leg den Laptop nah ans Klavier, Deckel des Klaviers offen.
- Verwende **Kopfhörer**, wenn die App die andere Hand mitspielt, sonst hört das Mikrofon auch die App.
- **Empfindlichkeit**: Erkennt die App deine Töne nicht, schieb den Regler nach rechts.
  Geht es weiter, obwohl du falsch spielst, schieb ihn nach links.
- Am zuverlässigsten sind einzelne Töne und einfache Akkorde. Schnelle Läufe und sehr volle Akkorde
  sind für das Mikrofon schwieriger. Dafür ist ein MIDI-Keyboard genauer.

## Selbst starten (für Entwickler)

```
npm install
npm start
```

Den Mikrofon-Test laufen lassen: `npm run test:mic`
