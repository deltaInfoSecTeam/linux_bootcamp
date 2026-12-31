<div align="center">

<img src="docs/brand/readme-banner.svg" alt="Linux Bootcamp – deltaInfoSec Training" width="100%">

<br>

**Interaktive, KI-gestützte Lernplattform (PWA) für angehende Linux-Administratoren.**<br>
<sub>Kommandozeile, Konfiguration, Server-Grundlagen und Sicherheitsaudits. Mit XP, Rängen, Examen und geführten Audit-Räumen.</sub>

<br>

[`Features`](#01-features) · [`Audit-Räume`](#02-audit-räume) · [`Installation`](#03-installation--deployment) · [`Struktur`](#04-projektstruktur) · [`Sicherheit`](#05-sicherheit) · [`KI`](#07-ki-integration-einrichten)

</div>

<br>

<p align="center">
  <img src="docs/brand/screenshot-quiz.png" alt="Quiz-Ansicht im deltaInfoSec Corporate Design" width="100%">
</p>

---

## `01` Features

| Modul | Beschreibung |
|---|---|
| **Navigation** | Seitenleiste `$ path` im Terminal-Stil mit den Modi `quiz --lesson`, `learn --cards`, `exam --final` und `audit-rooms`, jeweils als Baum Modul → Kapitel. Je Modul und Kapitel zeigen Zähler `x/y` und ein schmaler Balken den Fortschritt (gelöste Fragen werden pro Konto auf dem Server gespeichert); die Audit-Räume sind nach `red-team`, `blue-team` und `sonstige` gruppiert, Aufklappen von `audit-rooms` zeigt die Raumübersicht. Die letzte Position (Modus und Lektion bzw. Raum) merkt sich das Gerät. Die Abschnitte sind in die Gruppen Lernen, Konto und Admin gegliedert; der offene Abschnitt ist grün markiert, der Admin-Abschnitt steht gelb am Ende. |
| **Quiz** | Fragen je Modul oder Kapitel in drei Schwierigkeitsstufen, Antwort als Freitext oder Kommando, mit Vertiefung und Deep Dive. |
| **Audit-Räume** | Geführte Sicherheitsaudits auf simulierten Hosts (Docker, Kubernetes, Debian, SUSE, Red Hat, BSD, EOL, Keycloak, Wazuh, Webanwendung, SSH, TLS, Backup, CI/CD, Einbruchsspuren), dazu ein Raum für das erste GitHub-Projekt und ein Live-Raum mit echtem Übungscontainer. Schritt für Schritt, geprüft auf dem Server, mit Badges. Siehe [Audit-Räume](#02-audit-räume). |
| **KI-Tutor** | Erklärt falsch beantwortete Fragen ausführlich im Ausbilder-Ton. Anbindung an Google Gemini, OpenAI, Groq oder ein lokales Ollama; ohne KI bewertet ein Offline-Stichwortprüfer. |
| **Examen** | Simuliert eine schriftliche Abschlussprüfung: 45 Minuten, bis zu 24 zufällige Fragen aus allen Lektionen oder nur aus dem gewählten Modul bzw. Kapitel, Note 1 bis 6. |
| **Lernkarten** | Lernkartei nach dem Leitner-System: Nach dem Aufdecken entscheidest du „Nochmal“, „Unsicher“ oder „Sitzt“. Das steuert nur, wann die Karte wiederkommt (gleich, morgen, in 3 bzw. 7 Tagen); fällige Karten kommen zuerst. Lernkarten bringen keine Punkte, zählen aber für die Tagesserie. |
| **Ränge** | XP für richtige Antworten, Streaks und Dienstgrade von *Schütze* bis *General* (angelehnt an die Bundeswehr). Punkte gibt es nur nach der geprüften Bewertung (KI oder Stichwortprüfung); die eigene Einschätzung kann nur nach unten korrigieren. |
| **PWA** | Installierbar auf Android, iOS und Desktop. Spielt auch offline: Programm und Fragenkatalog liegen im Gerät, zentral gepflegte Fragen werden bei jeder Verbindung zwischengespeichert. |
| **Management** | *Users:* Benutzer und Rechte verwalten, alle abgelegten Examen einsehen. *Content:* Fragen für alle pflegen, mit den Reitern Questions (Module/Kapitel entfernen oder wieder einblenden), Import / Export (JSON) und Generator (Fragen per KI aus PDF, Markdown oder Text). *System:* Programmstand und Update per Knopf. |
| **Anmeldung** | Lokale Konten mit Recovery-Token oder Single Sign-on per OpenID Connect (z. B. Keycloak). |
| **Docker** | Isoliertes Setup, das mit einem Skript auf jedem Linux-Server läuft. |

---

## `02` Audit-Räume

Ein Raum ist ein geführtes Audit auf einem simulierten Host. Eine kurze Lage beschreibt den Auftrag, danach arbeitest du die Aufgaben Schritt für Schritt ab: Kommandos ins Terminal eingeben, Rückfragen von Skripten beantworten, Ausgaben lesen, Befunde bewerten. Die Schritte kommen strikt der Reihe nach, geprüft und gewertet wird nur auf dem Server.

| Raum | Gruppe | Team | Umfang |
|---|---|---|---|
| Docker-Audit: Mission Webshop | `container/` | Blue | 6 Aufgaben, 18 Schritte, 10 Min. |
| Kubernetes-Audit: Mission Logistik | `container/` | Blue | 6 Aufgaben, 22 Schritte, 15 Min. |
| Live-Audit: Mission Werkbank | `container/` | Blue | 7 Aufgaben, 15 Schritte, 30 Min. |
| Debian-Audit: Mission Facettenauge | `os/` | Red | 7 Aufgaben, 18 Schritte, 10 Min. |
| SUSE-Audit: Mission Wabe | `os/` | Blue | 7 Aufgaben, 19 Schritte, 10 Min. |
| RedHat-Audit: Mission Königin | `os/` | Blue | 7 Aufgaben, 19 Schritte, 10 Min. |
| BSD-Audit: Mission Funkloch | `os/` | Red | 7 Aufgaben, 18 Schritte, 10 Min. |
| Einbruch-Audit: Mission Fremder Gast | `os/` | Blue | 4 Aufgaben, 11 Schritte, 15 Min. |
| EOL-Audit: Mission Altbestand | `eolstat/` | Blue | 9 Aufgaben, 18 Schritte, 40 Min. |
| Keycloak-Audit: Mission Generalschlüssel | `dienste/` | Blue | 6 Aufgaben, 22 Schritte, 12 Min. |
| Wazuh-Audit: Mission Nachtwache | `dienste/` | Blue | 6 Aufgaben, 18 Schritte, 12 Min. |
| Webapp-Audit: Mission Tagesgericht | `dienste/` | Blue | 6 Aufgaben, 22 Schritte, 15 Min. |
| SSH-Audit: Mission Sprungbrett | `dienste/` | Blue | 5 Aufgaben, 11 Schritte, 15 Min. |
| TLS-Audit: Mission Schlossprobe | `dienste/` | Blue | 5 Aufgaben, 12 Schritte, 15 Min. |
| Backup-Audit: Mission Ernstfall | `dienste/` | Blue | 5 Aufgaben, 11 Schritte, 15 Min. |
| CICD-Audit: Mission Fließband | `dienste/` | Blue | 5 Aufgaben, 10 Schritte, 15 Min. |
| GitHub-Projekt: Mission Erstflug | `dienste/` | ohne | 5 Aufgaben, 26 Schritte, 20 Min. |

- **Stufen:** *leicht* mit Auswahlantworten, *mittel* mit Freitext und Tipps, *schwer* mit Freitext ohne Tipps.
- **Hilfe:** Tipp 1, Tipp 2 und Musterlösung kosten Punkte (XP-Faktor 1 / 0,5 / 0,25 / 0). Die Musterlösung löst den Schritt, zählt aber nicht als richtig; erst danach öffnet sich der Deep Dive. Auf *schwer* gibt es nur die Musterlösung.
- **Abschluss:** einmalig Bonus-XP je Raum (leicht 100, mittel 200, schwer 300) und ein Badge. Die Wertung ist der erreichte XP-Anteil mal Stufenfaktor (0,7 / 0,85 / 1,0): Bronze, Silber ab 65, Gold ab 90 Punkten, Gold also nur auf *schwer*.
- **Zurücksetzen:** Jeder begonnene oder abgeschlossene Raum lässt sich in der Raumübersicht zurücksetzen und auf einer anderen Stufe neu spielen. Vor dem Abschluss werden die XP der gelösten Schritte wieder abgezogen. Nach dem Abschluss bleiben XP und Badge erhalten; dann zählt nur die Verbesserung, das Badge steigt höchstens auf.
- **Versionsprüfung:** Mit `EOLSTAT_URL` verlinken Befund-Schritte zum passenden Produkt in eolstat, ohne den Wert zeigen sie einen festen Auszug (siehe [Inhalte zentral pflegen](#inhalte-zentral-pflegen-management--content)). Der EOL-Raum bringt eigene, frei erfundene Demo-Daten mit.

### Live-Raum mit eigenem Container

Der Raum „Live-Audit: Mission Werkbank“ läuft nicht simuliert. Du startest auf deinem eigenen Rechner einen absichtlich unsicher eingerichteten Übungscontainer, behebst die Lücken darin und lässt sie mit `pruefe` kontrollieren. Für jede behobene Lücke zeigt `pruefe` einen Lösungscode, den du im Raum einträgst. Der Server startet dafür keine Container. Nötig ist Docker auf dem eigenen Rechner; der Container läuft ohne Netz und nur mit den nötigsten Rechten. Die Codes stehen im Quelltext, der Raum ist also zum Üben da und nicht als Prüfung gedacht.

Dateien dazu: `labs/werkbank/`. Ob sich alle Aufgaben lösen lassen, prüft `labs/werkbank/test.sh`. `node tools/check-rooms.js` prüft, ob die Freitext-Schritte aller Räume die richtige Antwort annehmen und die falschen ablehnen. Beides läuft bei jedem Pull Request automatisch.

Neue Räume sind einzelne Dateien in `server/rooms/` und werden beim Start automatisch geladen.

---

## `03` Installation & Deployment

### Voraussetzungen
- Ein Linux mit apt (Debian, Ubuntu, Raspberry Pi OS, Kali), `git` und `sudo`
- Docker wird vom Installationsskript bei Bedarf mitinstalliert

### Quickstart

Klone das Repo **als normaler Nutzer**, nicht mit `sudo`, und starte das Installationsskript:

```bash
git clone https://github.com/deltaInfoSecTeam/linux_bootcamp.git && cd linux_bootcamp && ./scripts/install.sh --admin <dein-username>
```

Das Skript
1. prüft, ob Docker und Docker Compose vorhanden sind, und installiert sie nach Rückfrage über apt,
2. korrigiert die Dateirechte (`data/` muss UID 1000 gehören, dem Nutzer im Container),
3. legt `.env` aus `.env.example` an,
4. baut und startet den Container und wartet auf den Healthcheck,
5. legt mit `--admin` den ersten Admin an. Passwort und Recovery-Token erscheinen **einmalig**. Ohne `--admin` zeigt es stattdessen einen Setup-Code für die Einrichtung im Browser (siehe unten).

Mehrfaches Ausführen schadet nicht, dasselbe Skript dient auch für Updates (`git pull && ./scripts/install.sh`). Weitere Optionen zeigt `./scripts/install.sh --help`.

Danach läuft die App unter `http://localhost:8000`. Standardmäßig ist sie **nur lokal** erreichbar (`127.0.0.1`).

### Manuelle Installation

Wer Docker selbst verwaltet (Compose v2 nötig):

```bash
cp .env.example .env && sudo chown -R 1000:1000 data && docker compose up -d --build
```

### Ersten Admin im Browser einrichten

Gibt es noch keinen Admin, erzeugt der Server bei jedem Start einen einmaligen **Setup-Code**. `install.sh` zeigt ihn am Ende an, außerdem steht er im Container-Log (`docker compose logs app`) und in `data/setup-code`. Beim ersten Aufruf der Seite öffnet sich automatisch der Dialog „Ersten Admin einrichten“: Setup-Code, Benutzername und Passwort eingeben, fertig.

- Ohne den Code kann niemand Admin werden, auch nicht, wer die Seite zufällig als Erster öffnet.
- Sobald ein Admin existiert, ist die Einrichtung dauerhaft geschlossen und der Code gelöscht.
- Der Endpunkt ist streng begrenzt (10 Versuche in 15 Minuten), der Code hat 60 Bit Zufall.

### Recovery-Token

Nach der Registrierung oder Einrichtung erscheint der Recovery-Token **einmalig** in einem Dialog. Dort lässt er sich als Textdatei herunterladen oder kopieren; weiter geht es erst nach der Bestätigung, dass er gespeichert ist. Auf dem Server liegt nur ein Hash, der Token selbst wird nirgends gespeichert. Mit ihm setzt man unter „Passwort vergessen?“ ein neues Passwort.

### Weitere Admins und Notfall-Reset

```bash
sudo docker compose exec app node scripts/create-admin.js <username>
```

Existiert der Nutzer schon, wird er zum Admin. Sonst wird er neu angelegt, und Passwort plus Recovery-Token werden **einmalig** ausgegeben.

Hat ein Nutzer Passwort und Recovery-Token verloren, setzt ein Admin mit Zugriff auf den Server beides neu. Alle Sitzungen des Nutzers werden dabei abgemeldet:

```bash
sudo docker compose exec app node scripts/create-admin.js <username> --reset
```

### Zugriff von außen (Server / LAN)

Öffne den Port nicht direkt, sondern setze einen Reverse Proxy mit HTTPS davor. Ein Beispiel mit Caddy, das das Zertifikat automatisch holt:

```
bootcamp.example.de {
    reverse_proxy 127.0.0.1:8000
}
```

Setze dazu in `.env` den Wert `TRUST_PROXY=1`. HTTPS ist für PWA-Funktionen auf Mobilgeräten ohnehin Pflicht.

### HTTPS im Heimnetz mit grünem Schloss (`--tls`)

Ohne öffentliche Domain gibt es kein Zertifikat von Let's Encrypt. Dafür bringt das Installationsskript eine eigene kleine Zertifizierungsstelle (CA) mit:

```bash
./scripts/install.sh --tls
```

Das Skript
1. erzeugt eine eigene CA (gemeinsam für alle deltaInfoSec-Apps des Servers, unter `/etc/deltainfosec/tls/ca`) und damit ein Zertifikat für `localhost`, den Hostnamen, `<hostname>.local` und die IP-Adressen des Rechners,
2. hinterlegt die CA als vertrauenswürdig im System (`curl`, `wget` …) sowie in Firefox und Chrome/Chromium des Nutzers, der das Skript startet (installiert dafür `libnss3-tools`),
3. trägt `TLS_CERT_PATH` und `TLS_KEY_PATH` in `.env` ein und startet den Container mit HTTPS.

Danach den Browser einmal neu starten. `https://localhost:8000` zeigt dann ein gültiges Zertifikat ohne Warnung.

**Sicherheit:** Die CA ist per *Name Constraints* auf lokale Namen (`localhost`, `.local`, `.lan`, `.home.arpa`, `.internal`, `.intern`, den Hostnamen) und private IP-Bereiche (`10/8`, `172.16/12`, `192.168/16`, `127/8`, `fc00::/7`) beschränkt. Selbst wenn ihr privater Schlüssel (`/etc/deltainfosec/tls/ca/ca.key`, nur für root lesbar) in falsche Hände gerät, lassen sich damit keine Zertifikate für fremde Websites fälschen.

**Weitere Hostnamen**, z. B. eine interne Domain: in `.env` eintragen und das Skript erneut ausführen. Öffentliche Domains werden bewusst nur so aufgenommen. Jeder Eintrag erlaubt der CA auch alle Subdomains, deshalb nur eigene, vollständige Namen eintragen (z. B. `schule.lan`, nicht `lan` oder `com`); ungültige Einträge lehnt das Skript ab.

```
TLS_HOSTNAMES=bootcamp.intern.example.org,schule.lan
```

**Erneuerung:** Das Serverzertifikat gilt 825 Tage. Jeder weitere Lauf von `./scripts/install.sh` prüft es und stellt es neu aus, wenn es bald abläuft oder sich IP-Adresse oder Hostname geändert haben.

**Andere Geräte** (Handy, Laptop) vertrauen der CA erst, wenn sie dort importiert ist. Der Server bietet das öffentliche CA-Zertifikat dafür unter `https://<server>/ca.crt` an. Das ist nur das Zertifikat, der private Schlüssel verlässt den Server nie. `./scripts/install.sh` zeigt am Ende den Fingerabdruck und einen fertigen Befehl für Linux-Rechner an.

**Linux-Rechner per Skript:** `scripts/trust-ca.sh` läuft auf dem Client:

```bash
curl -fsSL https://raw.githubusercontent.com/<owner>/<repo>/main/scripts/trust-ca.sh | bash -s -- --name "Linux Bootcamp" --slug linux-bootcamp --server <name> --fingerprint <SHA-256>
```

- lädt `ca.crt` vom Server und **bricht ab, wenn der Fingerabdruck nicht exakt passt**,
- installiert nur eine echte CA **mit kritischen Name Constraints**,
- trägt sie ins System ein (Debian/Ubuntu/Kali, Fedora/RHEL, Arch) und in **jedes Firefox-Profil** sowie **Chromium/Chrome**, jeweils als vertrauenswürdig für Webseiten (installiert dafür bei Bedarf `certutil`),
- `--ip <adresse>` legt einen `/etc/hosts`-Eintrag an, falls der Name nicht auflösbar ist, `--port` für einen anderen Port als 443,
- `--replace-old` entfernt ältere CAs des Bootcamps oder der gemeinsamen deltaInfoSec-CA (z. B. nach einem Neuaufsetzen des Servers), `--dry-run` zeigt nur an, `--uninstall` macht alles rückgängig.

**Andere Systeme manuell** (`https://<server>/ca.crt` laden, Fingerabdruck vergleichen):
- **Android:** Einstellungen → Sicherheit → Verschlüsselung & Anmeldedaten → Zertifikat installieren → CA-Zertifikat
- **iOS/iPadOS:** Datei öffnen, Profil installieren, dann unter Einstellungen → Allgemein → Info → Zertifikatsvertrauenseinstellungen aktivieren
- **Windows:** Datei doppelklicken → Zertifikat installieren → „Vertrauenswürdige Stammzertifizierungsstellen“
- **macOS:** Schlüsselbundverwaltung → System → Zertifikat öffnen → Vertrauen → „Immer vertrauen“
- **Firefox** (eigener Speicher): Einstellungen → Zertifikate anzeigen → Zertifizierungsstellen → Importieren → „Dieser CA vertrauen, um Websites zu identifizieren“ **anhaken**

**Ohne Portnummer (Port 443):** Ist Port 443 frei, in `.env` einfach `HOST_PORT=443` setzen und das Skript erneut ausführen. Läuft auf dem Rechner schon ein nginx auf 443, kann er Bootcamp anhand des Namens weiterreichen (SNI), mit demselben Zertifikat:

```
server {
    listen 443 ssl default_server;
    server_name _;
    ssl_certificate     /pfad/zu/linux_bootcamp/tls/server/server.crt;
    ssl_certificate_key /pfad/zu/linux_bootcamp/tls/server/server.key;
    location / {
        proxy_pass https://127.0.0.1:8000;
        proxy_ssl_verify on;
        proxy_ssl_trusted_certificate /pfad/zu/linux_bootcamp/tls/linux-bootcamp-ca.crt;
        proxy_ssl_name localhost;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Dazu `TRUST_PROXY=1` in `.env`. Wird das Zertifikat erneuert, lädt `tls.sh` nginx automatisch neu.

**Verwalten:**

```bash
./scripts/tls.sh status           # Zertifikate und Ablaufdaten anzeigen
sudo ./scripts/tls.sh untrust     # CA aus System und Browsern entfernen
sudo ./scripts/tls.sh release     # Bootcamp von der CA abmelden, die letzte App entfernt die CA
```

### Anmeldung per Single Sign-on (OIDC)

Das Bootcamp kann Nutzer über einen OpenID-Connect-Anbieter (z. B. Keycloak) anmelden. Beim ersten Login wird ein Konto mit dem Namen aus `preferred_username` angelegt und fest an die Kennung des Anbieters (`sub`) gebunden. Bestehende lokale Konten gleichen Namens werden bewusst nicht übernommen.

1. Beim Anbieter einen Client anlegen (Authorization Code mit PKCE S256), Redirect-URI `https://<host>/api/oidc/callback`, für Admin-Rechte einen Mapper, der die Gruppen als Claim `groups` ins ID-Token schreibt.
2. In `.env` die Werte `OIDC_*` setzen (siehe `.env.example`), Container neu starten.

| Variable | Wirkung |
|---|---|
| `OIDC_ADMIN_GROUP` | Mitglieder dieser Gruppe werden Admin, alle anderen verlieren die Rolle |
| `OIDC_AUTO_LOGIN=1` | Beim Öffnen still anmelden, wenn beim Anbieter schon eine Sitzung besteht |
| `OIDC_ONLY=1` | Lokale Registrierung, Anmeldung, Passwort-Reset und Erst-Einrichtung abschalten; ist die Anmeldung beim Öffnen abgelaufen, geht es direkt zum Anbieter |

### Inhalte zentral pflegen (Management / Content)

Wie eine Frage aufgebaut ist (Kapitel mit drei Schwierigkeitsstufen, Felder, Vertiefung mit tl;dr, Tux-Ansage, Deep Dive und Schaubild), steht in [docs/fragen-format.md](docs/fragen-format.md).

Eigene Fragen liegen in der Datenbank (`data/bootcamp.db`) und gelten für alle Lernenden. Nur Admins dürfen sie anlegen, importieren oder entfernen; der Server prüft das bei jeder Änderung. Lesen darf jeder (`GET /api/content`), damit das Quiz auch ohne Anmeldung funktioniert.

- **Import / Export:** JSON-Datei im Format des Exports (`{"format": "linux-bootcamp-content", "questions": [...]}`) oder ein reines Array von Fragen mit `category`, `question`, `answer`, optional `moreInfo`, `difficulty` (`leicht`, `mittel`, `schwer`), `validationType` (`concept` oder `command` mit `solutions`). Ungültige Fragen werden übersprungen.
- **Entfernen** gilt für alle: Eigene Fragen eines Moduls oder Kapitels werden gelöscht, eingebaute ausgeblendet. „Alle wieder einblenden“ unter Import / Export macht das Ausblenden rückgängig.
- **Offline:** Die App speichert die zentralen Fragen bei jeder Verbindung im Gerät. Ohne Verbindung spielt sie mit diesem Stand weiter; beim nächsten Online-Start wird er aktualisiert.
- Fragen, die früher nur im Browser eines Admins lagen, übernimmt „Für alle übernehmen“ unter Import / Export einmalig in die Datenbank.
- **Versionsprüfung in Räumen:** Mit `EOLSTAT_URL` in `.env` (z. B. `https://eolstat.example.org`) verlinken Befund-Schritte zum passenden Produkt in eolstat. Ohne den Wert zeigen sie einen festen Auszug, die App bleibt eigenständig.

### Daten & Secrets

- Alles Persistente liegt in `./data/`: `bootcamp.db`, `.jwt_secret`, `.encryption_secret`.
- Die Secrets werden beim ersten Start zufällig erzeugt. Alternativ trägst du sie in `.env` ein.
- **Backup:** den Ordner `./data` sichern. Ohne `.encryption_secret` sind die gespeicherten API-Keys nicht mehr lesbar.
- Der Container läuft als Nutzer `node` (UID 1000). Gehört `./data` einem anderen Nutzer: `sudo chown -R 1000:1000 data`

### Aktualisieren per Knopf (Management / System)

Unter **Management / System** zeigt das Bootcamp den laufenden Programmstand, ob es im Repo neue Änderungen gibt, und bietet **„Jetzt aktualisieren“**.

Der Container aktualisiert sich dabei nicht selbst; dafür bräuchte er Zugriff auf Docker, und das wäre root auf dem ganzen Server. Stattdessen legt der Knopf nur einen Auftrag in `data/update/` ab. Ein kleiner **Update-Agent** auf dem Server führt ihn mit festen Befehlen aus (`git pull --ff-only`, dann `./scripts/install.sh --yes`) und meldet das Ergebnis zurück. `./scripts/install.sh` richtet den Agenten als letzten Schritt selbst ein; ist er schon aktiv, bleibt er unverändert. Klappt das nicht (etwa ohne systemd), steht der Befehl unter dem Kasten am Ende, im Projektordner auf dem Server:

```bash
sudo ./scripts/update-agent.sh install
```

- Der Agent sucht zusätzlich alle 6 Stunden nach neuen Versionen (systemd-Timer).
- Git läuft als Besitzer des Projektordners, nicht als root. Aus dem Auftrag wird nur der Benutzername fürs Protokoll gelesen.
- Höchstens ein Update je 10 Minuten. Gibt es im Projektordner lokale Änderungen, bricht das Update ab und der bisherige Stand läuft weiter.
- Während des Updates ist das Bootcamp etwa 1 bis 2 Minuten nicht erreichbar; die Seite verbindet sich danach selbst wieder.
- Bringt ein Update eine geänderte `scripts/update-agent.sh` mit, installiert sich der Agent danach selbst neu (Kopie und systemd-Units). Von Hand ist `sudo ./scripts/update-agent.sh install` nur nötig, wenn install.sh ihn nicht einrichten konnte. Entfernen: `sudo ./scripts/update-agent.sh uninstall`.

Ohne Agent geht es wie bisher von Hand: `git pull --ff-only && ./scripts/install.sh`.

### Unter einem App-Launcher oder Portal

- **App-Launcher:** `launcher.yml` beschreibt das Bootcamp für einen App-Launcher. Der Launcher setzt `LAUNCHER_MANAGED=1`; dann aktualisiert nur er, der Update-Agent wird nicht gebraucht. **Management / System** zeigt statt der Knöpfe einen Hinweis mit Link zum Launcher (`LAUNCHER_URL`).
- **Portal:** Mit `PORTAL_URL` in `.env` (`https://…`, `http://localhost…` oder ein Pfad `/…`) erscheint der Eintrag „Zurück zum Portal“. Leer bleibt die App eigenständig.

### Ältere Installationen

**Alter Update-Agent:** Der Agent heißt jetzt `linux-bootcamp-update-agent` (Units `linux-bootcamp-update.*`). Damit nicht zwei Agenten denselben Auftrag ausführen, richtet `./scripts/install.sh` den neuen nicht ein, solange der alte da ist, und zeigt stattdessen diesen Befehl, der den alten einmal entfernt und den neuen einrichtet:

```bash
sudo /usr/local/sbin/bootcamp-update-agent uninstall && sudo ./scripts/update-agent.sh install
```

**Docker-Dienst umbenannt:** Der Dienst heißt jetzt `app` statt `bootcamp` (Container-Name und `./data` bleiben). `install.sh` ersetzt den alten Container beim ersten Lauf einmalig.

**Update von v1.0.0:**

```bash
docker compose down && git pull && ./scripts/install.sh
```

Das Skript verschiebt eine vorhandene `bootcamp.db` automatisch nach `data/`. Beim ersten Start werden die alten Recovery-Codes gehasht und die API-Keys verschlüsselt. Alle Nutzer müssen sich einmal neu anmelden.

### Entfernen und Wiederherstellen

```bash
./scripts/uninstall.sh --backup        # sichern, dann Container, Units und Projektordner entfernen
./scripts/restore.sh                   # Sicherung zurückspielen (--help zeigt die Optionen)
```

`--full` meldet das Bootcamp zusätzlich von der gemeinsamen CA ab. `scripts/banners.sh` baut die Startbilder neu, falls sich das Kürzel in `app.conf` ändert.

### Entwicklung ohne Docker

```bash
npm ci
npm start
```

---

## `04` Projektstruktur

```
├── server/            Backend (Express)
│   ├── index.js       Einstiegspunkt, Middleware, Static-Hosting von public/, Demo-Routen
│   ├── config.js      Konfiguration aus Umgebungsvariablen, Secrets
│   ├── db.js          SQLite-Zugriff und Migrationen
│   ├── crypto.js      Recovery-Code-Hashing, Verschlüsselung der API-Keys
│   ├── validation.js  Eingabeprüfung
│   ├── setup.js       Setup-Code der Erst-Einrichtung
│   ├── middleware/    auth, rateLimit, security (CSP & Header)
│   ├── routes/        auth, oidc, admin, content, user, proxy, setup, portal, rooms
│   ├── rooms/         Audit-Räume, eine Datei je Raum (automatisch geladen)
│   └── demo/          fiktive Demo-Daten für den EOL-Raum
├── public/            Frontend – nur dieser Ordner wird ausgeliefert
│   ├── index.html  manifest.json  sw.js  BRAND_VERSION
│   ├── css/           brand.css (Designschicht), styles.css (App)
│   ├── fonts/         JetBrains Mono (selbst gehostet, SIL OFL)
│   ├── img/brand/     Wappen, App-Icons
│   ├── img/ranks/     Dienstgrad-Abzeichen
│   └── js/            theme, brand, boot, auth, core, nav, questions, quiz, rooms, llm, stats,
│                      flashcards, main, generator, content, portal
├── scripts/           install.sh, uninstall.sh, restore.sh, update-agent.sh, tls.sh, trust-ca.sh,
│                      banners.sh (+ banner.txt, banners/), open-setup.sh, lib/, create-admin.js, healthcheck.js
├── labs/              Übungscontainer für den Live-Raum (nicht im App-Image)
├── docs/              fragen-format.md (Aufbau der Fragen), brand/ (README-Banner, Screenshot)
├── tools/             check-rooms.js (Prüfung der Freitext-Schritte), content/ (Rohdaten für Fragen), nicht ausgeliefert
├── data/              Laufzeitdaten (gitignored)
├── Dockerfile  docker-compose.yml  .env.example  app.conf (App-Name und Kürzel)
├── launcher.yml   Eintrag für einen App-Launcher (optional, sonst ungenutzt)
```

---

## `05` Sicherheit

- Ausgeliefert wird nur `public/`. Datenbank, Secrets und Server-Code sind nicht über HTTP erreichbar.
- Passwörter werden mit bcrypt gehasht, Recovery-Codes mit HMAC. Gespeicherte LLM-API-Keys sind mit AES-256-GCM verschlüsselt.
- Nach Passwortwechsel, Sperre oder Rechteänderung werden alle JWTs des Nutzers ungültig.
- Eine strikte Content-Security-Policy (`script-src 'self'`, Schriften nur vom eigenen Server) verhindert Inline-Skripte und Fremdeinbindungen.
- Der LLM-Proxy erreicht nur Gemini, OpenAI, Groq und die in `OLLAMA_URL` eingetragene Adresse.
- Audit-Räume verlangen eine Anmeldung. Antworten prüft und XP vergibt nur der Server; Lösung und Ausgabe eines Schritts schickt er erst, wenn der Schritt gelöst ist.
- Ohne Anmeldung und mit CORS `*` erreichbar sind nur die Demo-Routen des EOL-Raums (`/demo/eolstat-flotte.txt`, `/demo-pruefserver/api/…`). Sie liefern ausschließlich frei erfundene Hosts, nur lesend.
- Adressen aus `.env` werden beim Start geprüft: `EOLSTAT_URL` und `LAUNCHER_URL` nur mit `https://` (eolstat auch `http://localhost`), sonst bleiben sie leer; ein ungültiger `PORTAL_URL` verhindert den Start.
- Der Container läuft ohne root, mit schreibgeschütztem Dateisystem und ohne Capabilities.

---

## `06` Technologie-Stack

- **Frontend:** Vanilla JavaScript, HTML5, CSS3, ohne Framework
- **Backend:** Node.js, Express
- **Datenbank:** SQLite (`bootcamp.db`, portabel und leichtgewichtig)
- **Authentifizierung:** JWT (JSON Web Tokens) & Bcrypt, optional OpenID Connect mit PKCE
- **Architektur:** Client-Server, PWA (Manifest & Service Worker)

---

## `07` KI-Integration einrichten

Solange keine KI eingerichtet ist, öffnet sich nach der ersten beantworteten Frage ein Hinweisfeld **KI-Tutor**. Es verlinkt auf die Groq-Konsole, wo man mit einem kostenlosen Groq-Cloud-Konto einen API-Schlüssel erstellt; der Schlüssel lässt sich direkt dort einfügen, wird gespeichert und sofort getestet. „Später“ blendet den Hinweis bis zum Neuladen aus, „Nicht mehr anzeigen“ dauerhaft.

Alle Anbieter stellst du in der Seitenleiste unter **`$ ai --key`** ein:
1. **Google Gemini (Empfohlen):** Füge deinen Gemini API Key ein.
2. **OpenAI:** Nutze `gpt-6-luna` oder ähnliche Modelle mit deinem OpenAI Key.
3. **Groq Cloud:** Kostenloser Zugang mit Rate-Limits, Schlüssel unter console.groq.com. Voreingestellt ist `openai/gpt-oss-120b`.
4. **Ollama:** Für den lokalen, komplett datenschutzkonformen Betrieb (z.B. Llama 3.1). Wähle `ollama` und gib die lokale URL deines Ollama-Servers an.
5. **Offline-Stichwortprüfer:** Ohne KI und ohne Internet; bewertet Antworten anhand hinterlegter Stichwörter.

---

## `08` Lizenz

Das Linux Bootcamp ist quelloffen und für **nicht-kommerzielle Zwecke frei**: Privatpersonen, Schulen, Hochschulen, Behörden und gemeinnützige Organisationen dürfen es nutzen, verändern und weitergeben. Kommerzielle Nutzung, etwa als bezahltes Angebot oder als Teil eines verkauften Produkts, ist nur mit gesonderter schriftlicher Erlaubnis möglich.

- Lizenz: [PolyForm Noncommercial 1.0.0](LICENSE)
- Ausgenommen ist die Marke deltaInfoSec: Name, Wappen, Logos, Icons, README-Banner und die Designschicht (`public/img/brand/`, `public/css/brand.css`, `public/js/brand.js`, `public/js/theme.js`, `docs/brand/`). Dafür gilt die geschlossene [Markenlizenz](public/img/brand/LICENSE-BRAND.md), alle Rechte vorbehalten. Wer eine veränderte Fassung weitergibt, muss diese Teile entfernen oder ersetzen.
- Ebenfalls ausgenommen sind Fremdbestandteile mit eigener Lizenz, z. B. die Schrift in `public/fonts/`.
- Sicherheitslücken bitte vertraulich melden, siehe [SECURITY.md](SECURITY.md).

<br>

<div align="center">
  <img src="public/img/brand/wappen.svg" alt="Wappen" width="44"><br>
  <sub><code>&gt; deltaInfoSec · Linux Bootcamp</code></sub>
</div>
