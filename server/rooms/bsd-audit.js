// Geführter Raum "BSD-Audit: Mission Funkloch".
// Fiktiver Host, fiktives System, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
//
// Aufbau: tasks[] mit steps[] in fester Reihenfolge. Zwei Schritt-Arten:
//   cmd     – das passende Kommando eintippen. commands: RegExp-Liste, geprüft ohne führendes "sudo".
//             near: plausible, aber nicht gesuchte Kommandos mit echter Ausgabe und Hinweis.
//             root: Ausgabe – Kommando braucht root-Rechte. Ohne kommt nur diese Ausgabe als Fehler.
//   finding – "Was ist hier das Problem?". Stufe leicht: choices + correct (Index),
//             mittel/schwer: Freitext, jede Gruppe in keywords braucht mindestens einen Treffer,
//             reject (optional): Aussagen, die eine Antwort falsch machen.
// finding.level: BEFUND | PRÜFEN | OK – Härtung immer als Abweichung vom Standardwert beschreiben.

const OUT = {
    sudoL: String.raw`User wartung may run the following commands on hornet-gw:
    (ALL) ALL`,

    version: '13.2-RELEASE-p4',

    pkgAudit: String.raw`vulnxml file up-to-date
mysql80-server-8.0.33 is vulnerable:
  MySQL -- Multiple vulnerabilities in server components
sudo-1.9.13p3 is vulnerable:
  sudo -- Privilege escalation via crafted arguments
nginx-1.24.0_2,3 is vulnerable:
  nginx -- Memory corruption in HTTP/2 handling

3 problem(s) in 3 installed package(s) found.`,

    eol: String.raw`eolstat · FreeBSD

ZWEIG   STATUS           SUPPORT BIS
15      Voller Support   31.12.2029
14      Voller Support   30.11.2028
13      Kein Support     30.04.2026
13.2    Kein Support     30.06.2024

Kein Support: keine Sicherheitskorrekturen mehr, weder für Kernel noch Basissystem.`,

    sockstat: String.raw`USER     COMMAND    PID   FD PROTO  LOCAL ADDRESS         FOREIGN ADDRESS
root     sshd       812   4  tcp4   *:22                  *:*
www      nginx      905   6  tcp4   *:443                 *:*
mysql    mysqld     870   21 tcp46  *:3306                *:*
funkgw   funk-gw    944   5  tcp4   127.0.0.1:7700        *:*
root     syslogd    650   7  udp4   *:514                 *:*`,

    netstat: String.raw`Active Internet connections (including servers)
Proto Recv-Q Send-Q Local Address          Foreign Address        (state)
tcp4       0      0 *.22                   *.*                    LISTEN
tcp4       0      0 *.443                  *.*                    LISTEN
tcp46      0      0 *.3306                 *.*                    LISTEN
tcp4       0      0 127.0.0.1.7700         *.*                    LISTEN
udp4       0      0 *.514                  *.*`,

    pfInfo: String.raw`Status: Disabled                              Debug: Urgent

State Table                          Total             Rate
  current entries                        0
  searches                               0            0.0/s
  inserts                                0            0.0/s
  removals                               0            0.0/s
Counters
  match                                  0            0.0/s`,

    sshdConfig: String.raw`#	$OpenBSD: sshd_config,v 1.104 2021/07/02 05:11:21 dtucker Exp $

# The strategy used for options in the default sshd_config shipped with
# OpenSSH is to specify options with their default value where
# possible, but leave them commented.  Uncommented options override the
# default value.

#Port 22
#ListenAddress 0.0.0.0

# Authentication:
#LoginGraceTime 2m
PermitRootLogin yes
#MaxAuthTries 6

# Change to yes to enable built-in password authentication.
#PasswordAuthentication no
#PermitEmptyPasswords no

# Change to no to disable PAM authentication
#KbdInteractiveAuthentication yes

#UsePAM yes
#X11Forwarding no
Subsystem	sftp	/usr/libexec/sftp-server`,

    groupWheel: 'wheel:*:0:root,johndoe,funkgw',

    masterLs: '-rw-r--r--  1 root  wheel  1923 Dec 10 17:44 /etc/master.passwd'
};

module.exports = {
    id: 'bsd-audit',
    title: 'BSD-Audit: Mission Funkloch',
    summary: 'Manöver STAHLREGEN, Tag 3: Das Red Team hat einen vergessenen Wartungszugang zum Funk-Gateway des Drohnenabwehrsystems HORNISSE. Um 06:00 rotiert der Betreiber die Schlüssel. Du hast zehn Minuten, um herauszufinden, ob das Red Team trotzdem bleiben kann.',
    group: 'os',
    team: 'red',
    nav: 'bsd',
    mission: 'funkloch',
    difficulty: 'Einsteiger',
    timeLimitMin: 10,
    host: 'hornet-gw',
    user: 'wartung',
    // ASCII-Banner für Raumliste und Einsatzbeschreibung, höchstens 60 Zeichen breit
    banner: String.raw`
██████╗ ███████╗██████╗
██╔══██╗██╔════╝██╔══██╗
██████╔╝███████╗██║  ██║
██╔══██╗╚════██║██║  ██║
██████╔╝███████║██████╔╝
╚═════╝ ╚══════╝╚═════╝

╔═════════════════════════════════════════════════╗
║  RED TEAM // AUFTRAG R-02           [ GEHEIM ]  ║
╠═════════════════════════════════════════════════╣
║  Von       Varga, Red Team                      ║
║  Betreff   Zugang Funk-Gateway                  ║
║  Host      hornet-gw                            ║
║  Fenster   bis 06:00 (Schlüsselrotation)        ║
║  Auftrag   AUFKLÄRUNG // MISSION FUNKLOCH       ║
╚═════════════════════════════════════════════════╝`,
    // Abschluss: Badge und Schluss-Banner, gespiegelt zum Banner am Anfang
    finale: {
        badge: 'Funkloch-Finder',
        banner: String.raw`
██████╗ ███████╗██████╗
██╔══██╗██╔════╝██╔══██╗
██████╔╝███████╗██║  ██║
██╔══██╗╚════██║██║  ██║
██████╔╝███████║██████╔╝
╚═════╝ ╚══════╝╚═════╝

╔═════════════════════════════════════════════════╗
║  RED TEAM // AUFTRAG R-02         [ ERLEDIGT ]  ║
╠═════════════════════════════════════════════════╣
║  An        Varga, Red Team                      ║
║  Betreff   Aufklärung Funk-Gateway              ║
║  Host      hornet-gw                            ║
║  Status    Bericht an Manöverleitung            ║
║  Auftrag   MISSION FUNKLOCH // ERFÜLLT          ║
║  Badge     FUNKLOCH-FINDER                      ║
╚═════════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Mittwoch, 05:48 Uhr. Manöver STAHLREGEN, Tag drei. Das Blue Team hat Lagebild und Leitstand gehalten. Varga vom Red Team weckt dich mit einem Becher Kaffee und einem Grinsen.',
            'Über einen vergessenen Wartungszugang sind wir auf dem Funk-Gateway, diesmal FreeBSD. Es verbindet die Drohnen mit dem Lagebild. Fällt es aus, fliegt HORNISSE blind. Laut Betriebsdoku ist es „gehärtet“.',
            'Das Wartungskonto hat sudo-Rechte. Um 06:00 rotiert der Betreiber die Schlüssel, dann ist der Zugang weg. Bis dahin will Varga wissen: Können wir uns auf diesem Host festsetzen, ohne dass es jemand merkt?'
        ],
        mission: 'Klär auf, ob das Funk-Gateway wirklich gehärtet ist. Finde die kritischsten Abweichungen vom sicheren Zustand und sag am Ende, wie sich das Red Team unbemerkt festsetzen könnte.',
        rules: [
            'Manöverregel: nur aufklären. Nichts installieren, nichts ändern, nichts ausnutzen, keine Dienste neu starten.',
            'Jede Beobachtung wird am Standardwert von FreeBSD gemessen. Ein Befund ist eine Abweichung zum Schlechteren, Härtung eine Abweichung zum Besseren.',
            'Die Schritte schalten sich der Reihe nach frei. Erst orientieren, dann bewerten.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Ankommen',
            intro: 'Du bist eingeloggt. FreeBSD ist kein Linux, auch wenn vieles vertraut aussieht. Die ersten drei Fragen bleiben trotzdem dieselben: Was darfst du, welches System ist das, und wie aktuell ist es?',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Was darf dein Konto eigentlich? Lass dir deine sudo-Rechte anzeigen.',
                    commands: [/^sudo (-l|--list|-ll)$/i, /^(-l|--list|-ll)$/i],
                    hint: 'sudo hat eine Option, die nur auflistet und nichts ausführt. Sie steht für „list“.',
                    hint2: 'Schreib sudo, ein Leerzeichen, einen Bindestrich und ein kleines L.',
                    deepDive: `### 1. tl;dr
\`sudo -l\` listet, was dein Konto per sudo ausführen darf. Auf FreeBSD gehört sudo nicht zum Basissystem. Es kommt als Paket, und seine Konfiguration liegt unter \`/usr/local/etc\`.
---
> **Tux-Ansage:** Ich bin hier nur zu Besuch. Der Hausherr ist ein Teufelchen.
---
### 2. Deep Dive
FreeBSD trennt streng:

- **Basissystem:** Kernel und Werkzeuge unter \`/bin\`, \`/sbin\`, \`/usr/bin\`, Konfiguration unter \`/etc\`.
- **Pakete:** alles, was mit \`pkg\` installiert wird, unter \`/usr/local\`, Konfiguration unter \`/usr/local/etc\`.

sudo ist ein Paket. Die Regeln stehen also hier:

\`\`\`
/usr/local/etc/sudoers
/usr/local/etc/sudoers.d/
\`\`\`

Im Basissystem ist der Weg zu root \`su\`. Wer \`su\` benutzen darf, regelt die Gruppe wheel. Merk dir das für später.`,
                    display: 'sudo -l',
                    output: OUT.sudoL,
                    note: '(ALL) ALL: jeder Befehl als jeder Benutzer. Die Regel kommt aus /usr/local/etc/sudoers.'
                },
                {
                    id: 's2', type: 'cmd', xp: 25,
                    prompt: 'Welche FreeBSD-Version läuft auf dem Host? FreeBSD hat dafür ein eigenes Werkzeug.',
                    commands: [/^freebsd-version( -u)?$/i],
                    near: [
                        { match: /^freebsd-version (-[kru]+ ?)+$/i, output: '13.2-RELEASE-p2\n13.2-RELEASE-p2\n13.2-RELEASE-p4', note: 'Kernel installiert, Kernel laufend, Userland. Der Kernel steht auf p2, das Userland auf p4. Gesucht ist erst einmal nur die Version des Userlands.' },
                        { match: /^uname( -[a-z]+)?$/i, output: 'FreeBSD hornet-gw 13.2-RELEASE-p2 FreeBSD 13.2-RELEASE-p2 GENERIC amd64', note: 'Das ist der laufende Kernel. Auf FreeBSD kann das Userland neuer sein. Frag das Werkzeug, das beides kennt.' },
                        { match: /^(cat|less|more|head) \/etc\/os-release$/i, output: 'NAME=FreeBSD\nVERSION="13.2-RELEASE-p4"\nVERSION_ID="13.2"\nID=freebsd\nANSI_COLOR="0;31"\nPRETTY_NAME="FreeBSD 13.2-RELEASE-p4"\nCPE_NAME="cpe:/o:freebsd:freebsd:13.2"\nHOME_URL="https://FreeBSD.org/"\nBUG_REPORT_URL="https://bugs.FreeBSD.org/"', note: 'Richtig gelesen. Diese Datei erzeugt FreeBSD beim Booten aus einem anderen Werkzeug. Frag das Werkzeug direkt.' }
                    ],
                    hint: 'Das Werkzeug heißt wie das System, mit einem Bindestrich und dem Wort für Version.',
                    hint2: 'freebsd-version.',
                    deepDive: `### 1. tl;dr
\`freebsd-version\` zeigt die Version des Userlands, also des Basissystems ohne Kernel. Mit \`-kru\` zeigt es auch den installierten und den laufenden Kernel.
---
> **Tux-Ansage:** Bei FreeBSD haben Kernel und Userland jeder ihr eigenes Geburtsdatum.
---
### 2. Deep Dive
Der Name \`13.2-RELEASE-p4\` hat drei Teile:

- **13.2:** Hauptzweig 13, Minor-Release 2.
- **RELEASE:** eine veröffentlichte Version, kein Entwicklungsstand.
- **p4:** vierter Sicherheits-Patch für dieses Release.

Die Optionen:

- **-k:** installierter Kernel.
- **-r:** laufender Kernel.
- **-u:** Userland.

Auf hornet-gw ist der Kernel bei p2, das Userland bei p4. \`freebsd-update\` patcht nicht jedes Mal den Kernel, nur wenn eine Lücke ihn betrifft. Steht der installierte Kernel aber höher als der laufende, fehlt ein Neustart.`,
                    display: 'freebsd-version',
                    output: OUT.version,
                    note: 'FreeBSD 13.2, Patch-Stand p4.'
                },
                {
                    id: 's3', type: 'cmd', xp: 25,
                    prompt: 'Sind die installierten Pakete frei von bekannten Lücken? pkg kann sie gegen die Schwachstellen-Datenbank von FreeBSD prüfen.',
                    commands: [/^pkg audit( -F| -Fq| -q)?$/i],
                    near: [
                        { match: /^pkg version( -[a-z]+)*( ['"]?<['"]?)?$/i, output: 'mysql80-server-8.0.33              <\nnginx-1.24.0_2,3                   <\nsudo-1.9.13p3                      <', note: 'Das zeigt veraltete Pakete. Ob eine Lücke dahintersteht, sagt ein anderer Unterbefehl von pkg.' },
                        { match: /^freebsd-update (fetch|install|upgrade|cron)( .*)?$/i, output: 'Abgebrochen: Dieser Befehl verändert das System.', note: 'Nur lesen. Und freebsd-update ist für das Basissystem. Gesucht ist die Prüfung der Pakete.' },
                        { match: /^pkg (upgrade|install|update|delete|remove)( .*)?$/i, output: 'Abgebrochen: Dieser Befehl verändert das System.', note: 'Nur lesen. Gesucht ist ein Unterbefehl, der nur prüft.' }
                    ],
                    hint: 'pkg hat einen Unterbefehl, der wie eine Prüfung heißt, auf Englisch.',
                    hint2: 'pkg audit.',
                    deepDive: `### 1. tl;dr
\`pkg audit\` vergleicht die installierten Pakete mit VuXML, der Schwachstellen-Datenbank von FreeBSD. Jede Zeile „is vulnerable“ ist eine bekannte Lücke.
---
> **Tux-Ansage:** Der Beipackzettel warnt. Lesen muss man ihn selbst.
---
### 2. Deep Dive
Zwei Optionen sind wichtig:

- **-F:** lädt vorher die aktuelle Datenbank herunter.
- **-q:** zeigt nur die Namen der betroffenen Pakete.

Wichtig: \`pkg audit\` prüft nur Pakete aus \`/usr/local\`. Für das Basissystem gibt es Security Advisories, eingespielt mit \`freebsd-update\`.

Im Standard prüft FreeBSD das jede Nacht selbst. Das Ergebnis steht in der täglichen Sicherheitsmail an root:

\`\`\`
/etc/periodic/security/410.pkg-audit
\`\`\`

Liest niemand die Mails von root, bleibt die Warnung ungelesen.`,
                    display: 'pkg audit -F',
                    output: OUT.pkgAudit,
                    note: 'Drei Pakete mit bekannten Lücken: mysql80-server, sudo und nginx.'
                }
            ]
        },
        {
            id: 't2',
            title: 'Erste Befunde',
            intro: 'Version und Pakete liegen vor. Jetzt bewertest du, was das für den Angriff bedeutet.',
            steps: [
                {
                    id: 's4', type: 'finding', xp: 50, ref: 's2',
                    prompt: 'Prüfe in eolstat, wie lange FreeBSD 13.2 unterstützt wird. Was ist hier das Problem?',
                    eolstat: { path: '#os/freebsd', label: 'FreeBSD', excerpt: OUT.eol },
                    choices: [
                        'FreeBSD 13.2 wird noch bis 2028 unterstützt.',
                        'Kein Problem, solange das Userland auf p4 steht.',
                        'Ohne Neustart gilt der Support nicht.',
                        'FreeBSD 13.2 bekommt seit dem 30.06.2024 keine Sicherheitskorrekturen mehr, der ganze 13er-Zweig seit dem 30.04.2026.'
                    ],
                    correct: 3,
                    keywords: [['eol', 'end of life', 'ende', 'abgekündigt', 'abgekuendigt', 'nicht mehr', 'keine', 'veraltet', '2024', '2026', 'kein support', 'ohne support', 'ausgelaufen', 'abgelaufen']],
                    hint: 'Such in eolstat die Zeilen 13 und 13.2. Was steht in der Spalte Status?',
                    hint2: 'Kein Support heißt: Neue Lücken werden nicht mehr geschlossen, auch nicht im Kernel.',
                    deepDive: `### 1. tl;dr
Auf FreeBSD wird jedes Minor-Release nur kurz gepflegt, etwa drei Monate nach dem nächsten. 13.2 ist seit 30.06.2024 ohne Support, der ganze 13er-Zweig seit 30.04.2026. Neue Lücken im Basissystem bleiben offen.
---
> **Tux-Ansage:** Bei FreeBSD läuft die Garantie pro Ausgabe ab, nicht pro Familie.
---
### 2. Deep Dive
FreeBSD pflegt auf zwei Ebenen:

- **Zweig (stable):** etwa vier bis fünf Jahre. 13 endete am 30.04.2026.
- **Minor-Release:** endet drei Monate nach dem Erscheinen des nächsten. 13.2 endete am 30.06.2024.

Wer auf 13.2 stehen bleibt, bekommt also schon seit 2024 nichts mehr. Das \`p4\` ist der letzte Patch, den es für 13.2 je gab.

Standard für einen gepflegten Host: das jüngste Minor-Release eines unterstützten Zweigs, heute 14 oder 15. Den Wechsel macht:

\`\`\`
freebsd-update -r 14.3-RELEASE upgrade
\`\`\`

Im Audit nur empfehlen, nicht ausführen.`,
                    finding: { level: 'BEFUND', text: 'FreeBSD 13.2 ist seit 30.06.2024 ohne Support, der 13er-Zweig seit 30.04.2026. Lücken in Kernel und Basissystem werden nicht mehr geschlossen. Upgrade auf FreeBSD 14 oder 15.' }
                },
                {
                    id: 's5', type: 'finding', xp: 50, ref: 's3',
                    prompt: 'pkg audit meldet drei Pakete. Was ist hier das Problem?',
                    choices: [
                        'Drei installierte Pakete haben bekannte Lücken: die Datenbank, sudo und der Webserver. Korrekturen gibt es, eingespielt sind sie nicht.',
                        'pkg audit prüft nur das Basissystem, die Pakete sind nicht betroffen.',
                        'Die Datenbank von pkg ist veraltet, die Meldung ist ein Fehlalarm.',
                        'Pakete unter /usr/local werden nie angegriffen.'
                    ],
                    correct: 0,
                    keywords: [['mysql', 'sudo', 'nginx', 'paket', 'package'], ['lücke', 'luecke', 'vulnerab', 'verwundbar', 'schwachstelle', 'veraltet', 'update', 'patch', 'aktualis']],
                    hint: 'Was heißt „is vulnerable“, und welche Rolle spielen die drei Pakete auf dem Host?',
                    hint2: 'Eine Datenbank im Netz, das Werkzeug für root-Rechte und der Webserver. Alle drei mit bekannten Lücken.',
                    deepDive: `### 1. tl;dr
Drei Pakete haben bekannte Lücken: MySQL, sudo und nginx. Besonders sudo zählt, denn eine Lücke dort macht aus jedem Konto root. Korrekturen stehen in den Paketquellen bereit.
---
> **Tux-Ansage:** Drei Türen mit bekanntem Fehler im Schloss. Die Ersatzschlösser liegen schon im Keller.
---
### 2. Deep Dive
Bewertung nach Rolle:

- **sudo:** Rechteausweitung. Wer ein Konto hat, kann root werden.
- **nginx:** aus dem Netz erreichbar, erster Einstieg.
- **mysql80-server:** Datenbank, gleich prüfst du, ob sie aus dem Netz erreichbar ist.

Standard auf FreeBSD: Updates spielt der Admin selbst ein, mit:

\`\`\`
pkg upgrade
\`\`\`

Die nächtliche Prüfung \`410.pkg-audit\` meldet Lücken an root. Gehärtet heißt, jemand liest diese Mails und handelt.`,
                    finding: { level: 'BEFUND', text: 'pkg audit meldet bekannte Lücken in mysql80-server, sudo und nginx. Korrekturen sind verfügbar, aber nicht eingespielt. Mit pkg upgrade aktualisieren, Sicherheitsmails an root auswerten.' }
                }
            ]
        },
        {
            id: 't3',
            title: 'Erreichbarkeit',
            intro: 'Was nicht erreichbar ist, kann nicht angegriffen werden. Auf FreeBSD gibt es kein ss. Dafür gibt es ein eigenes Werkzeug, das Sockets und Prozesse zusammen zeigt.',
            steps: [
                {
                    id: 's6', type: 'cmd', xp: 25,
                    prompt: 'Welche Dienste lauschen auf IPv4, und welche Prozesse gehören dazu?',
                    commands: [/^sockstat( -[a-z0-9]+)* -[a-z0-9]*l[a-z0-9]*( -[a-z0-9]+)*$/i],
                    near: [
                        { match: /^ss( .*)?$/i, output: 'sh: ss: not found', note: 'ss gibt es nur auf Linux. FreeBSD hat ein eigenes Werkzeug, dessen Name mit Socket anfängt.' },
                        { match: /^netstat( -[a-z]+)+$/i, output: OUT.netstat, note: 'Die Ports sind da, aber nicht, welcher Prozess sie hält. Das eigene Werkzeug von FreeBSD zeigt beides.' },
                        { match: /^sockstat( -[a-z0-9]+)*$/i, output: OUT.sockstat + '\nwartung  sshd       1311  4  tcp4   192.0.2.20:22         192.0.2.77:52144', note: 'Da sind auch bestehende Verbindungen dabei. Es fehlt die Option, die nur lauschende Sockets zeigt.' }
                    ],
                    hint: 'Das Werkzeug heißt sockstat. Du brauchst eine Option für lauschende Sockets, wie bei ss.',
                    hint2: 'sockstat -4l.',
                    deepDive: `### 1. tl;dr
\`sockstat -4l\` zeigt alle lauschenden IPv4-Sockets mit Benutzer, Prozess und Adresse. Anders als ss zeigt es den Besitzer auch ohne root.
---
> **Tux-Ansage:** Anderes Werkzeug, gleiche Frage: Wer hört zu?
---
### 2. Deep Dive
Die Optionen:

- **-4 / -6:** nur IPv4 oder IPv6.
- **-l:** nur lauschende Sockets.
- **-c:** nur verbundene Sockets.

Die Spalte PROTO:

- **tcp4 / udp4:** nur IPv4.
- **tcp46:** ein Socket für IPv4 und IPv6.

Die Dienste auf hornet-gw:

- **sshd :22:** Fernwartung.
- **nginx :443:** Webserver.
- **mysqld :3306:** Datenbank, auf allen Adressen.
- **funk-gw :7700:** die Funkbrücke zu den Drohnen, nur lokal.
- **syslogd :514:** Systemlog. Im Standard läuft er mit \`-s\` und nimmt nichts aus dem Netz an. Prüfen mit \`sysrc syslogd_flags\`.`,
                    display: 'sockstat -4l',
                    output: OUT.sockstat,
                    note: 'Die Datenbank lauscht auf *:3306, also auf allen Adressen, für IPv4 und IPv6.'
                },
                {
                    id: 's7', type: 'finding', xp: 50, ref: 's6',
                    prompt: 'Einer der Dienste ist weiter erreichbar, als er sein müsste. Was ist hier das Problem?',
                    choices: [
                        'funk-gw lauscht nur lokal und erreicht deshalb keine Drohnen.',
                        'MySQL lauscht auf allen Adressen. Die Datenbank ist aus dem Netz erreichbar, obwohl sie nur lokal gebraucht wird.',
                        'sshd sollte auf einem anderen Port als 22 lauschen.',
                        'nginx läuft als Benutzer www und nicht als root.'
                    ],
                    correct: 1,
                    keywords: [['mysql', 'mysqld', '3306', 'datenbank'], ['alle', 'netz', 'erreichbar', 'extern', '\\*', 'offen', 'lokal', '127.0.0.1', 'bind']],
                    hint: 'Welcher Dienst wird nur von Programmen auf diesem Host gebraucht, lauscht aber trotzdem auf allen Adressen?',
                    hint2: 'Die Datenbank auf 3306. Ihre Anwendung läuft auf demselben Host.',
                    deepDive: `### 1. tl;dr
MySQL lauscht auf \`*:3306\`, für IPv4 und IPv6. Die Datenbank ist damit aus dem Netz erreichbar, mit einer bekannten Lücke aus \`pkg audit\`. Das Paket von FreeBSD bindet im Standard nur an 127.0.0.1.
---
> **Tux-Ansage:** Den Aktenschrank stellt man nicht in den Hausflur, nur weil die Tür zum Büro klemmt.
---
### 2. Deep Dive
Die Einstellung steht in der Konfiguration des Pakets:

\`\`\`
/usr/local/etc/mysql/my.cnf
\`\`\`

Standard im Paket mysql80-server:

\`\`\`
bind-address        = 127.0.0.1
mysqlx-bind-address = 127.0.0.1
\`\`\`

Typischer Grund für die Abweichung: Während der Inbetriebnahme wollte jemand von außen auf die Datenbank schauen.

Ebenfalls prüfen: **syslogd auf 514/udp.** Das ist im Standard so, weil syslogd den Socket auch zum Senden braucht. Mit \`syslogd_flags="-s"\` verwirft er aber alles, was aus dem Netz kommt.`,
                    finding: { level: 'BEFUND', text: 'mysqld lauscht auf *:3306 (tcp46), aus dem Netz erreichbar und mit bekannter Lücke. Standard im FreeBSD-Paket: bind-address 127.0.0.1. Auf localhost beschränken.' }
                },
                {
                    id: 's8', type: 'cmd', xp: 25,
                    prompt: 'FreeBSD bringt die Firewall pf mit. Ist sie aktiv? Frag pf nach seinem Status.',
                    commands: [/^pfctl -s ?(info|i)$/i],
                    root: 'pfctl: /dev/pf: Permission denied',
                    near: [
                        { match: /^sysrc pf_enable$/i, output: 'pf_enable: NO', note: 'pf startet nicht beim Booten. Gesucht ist aber, ob pf gerade läuft.' },
                        { match: /^sysrc pflog_enable$/i, output: 'pflog_enable: YES', note: 'Das Protokoll von pf ist eingeschaltet. Interessant. Gesucht ist aber der Zustand von pf selbst.' },
                        { match: /^pfctl -s ?(rules|r)$/i, output: '', note: 'Keine Regeln geladen. Ob pf überhaupt läuft, zeigt der Status.' },
                        { match: /^(service pf status|\/etc\/rc\.d\/pf status)$/i, output: OUT.pfInfo, note: 'Richtig gelesen. Gesucht ist die Frage direkt an pfctl.' },
                        { match: /^pfctl -[ed]( .*)?$/i, output: 'Abgebrochen: Dieser Befehl verändert das System.', note: 'Nur lesen. -e und -d schalten pf ein und aus.' }
                    ],
                    hint: 'pf wird mit pfctl gesteuert. Die Option -s zeigt etwas an, und du willst die Info.',
                    hint2: 'sudo pfctl -s info.',
                    deepDive: `### 1. tl;dr
\`pfctl -s info\` zeigt, ob pf aktiv ist, und Zähler zu Zuständen und Treffern. Hier: \`Status: Disabled\`. Keine Regel filtert irgendetwas.
---
> **Tux-Ansage:** Der Türsteher hat ein Notizbuch, aber steht nicht an der Tür.
---
### 2. Deep Dive
Ob pf beim Booten startet, regelt \`/etc/rc.conf\`. Lesen ohne Ändern:

\`\`\`
sysrc pf_enable pflog_enable
\`\`\`

Hier steht \`pf_enable: NO\`, aber \`pflog_enable: YES\`. Jemand hat das Protokoll eingerichtet, die Firewall selbst aber nicht. In der Betriebsdoku steht vermutlich „pf eingerichtet“.

Die Regeln stehen in \`/etc/pf.conf\`. Ob die Datei gültig ist, prüft ohne zu laden:

\`\`\`
pfctl -nf /etc/pf.conf
\`\`\``,
                    display: 'sudo pfctl -s info',
                    output: OUT.pfInfo,
                    note: 'Status: Disabled. pf ist geladen, aber filtert nichts.'
                },
                {
                    id: 's9', type: 'finding', xp: 50, ref: 's8',
                    prompt: 'pf steht auf Disabled, pflog auf YES. Was ist hier das Problem?',
                    choices: [
                        'pflog filtert stattdessen, das reicht.',
                        'pf ist auf FreeBSD im Standard immer an, das System ist kaputt.',
                        'Disabled heißt, pf wartet auf den ersten Angriff.',
                        'pf ist aus. Die Firewall wurde dokumentiert, ihr Protokoll eingeschaltet, aber sie selbst filtert nichts. Alle Dienste sind ungefiltert erreichbar.'
                    ],
                    correct: 3,
                    keywords: [['pf', 'firewall', 'filter'], ['aus', 'disabled', 'deaktiv', 'nicht aktiv', 'inaktiv', 'keine', 'ungefiltert', 'offen', 'no']],
                    reject: ['wartet'],
                    hint: 'Was tut pflog, und was tut pf? Und was davon läuft?',
                    hint2: 'pflog schreibt nur mit, was pf tut. Tut pf nichts, gibt es nichts zu schreiben.',
                    deepDive: `### 1. tl;dr
pf ist aus. Im FreeBSD-Standard ist das zwar auch so, aber dieser Host gilt laut Doku als gehärtet, und \`pflog_enable=YES\` zeigt, dass eine Firewall geplant war. Gehärtet heißt: pf an, Standardrichtlinie block, nur benötigte Dienste frei.
---
> **Tux-Ansage:** Die Kamera filmt eine Schranke, die nie runtergeht.
---
### 2. Deep Dive
Hier hilft die Regel des Raums: Härtung ist eine Abweichung vom Standard. FreeBSD liefert keine aktive Firewall aus. Ein Host ohne pf ist also nicht verschlechtert, aber auch nicht gehärtet, so wie es die Doku behauptet.

Gehärtet:

\`\`\`
# /etc/rc.conf
pf_enable="YES"
pflog_enable="YES"
\`\`\`

dazu in \`/etc/pf.conf\` mindestens:

\`\`\`
block in all
pass in proto tcp to port { 22 443 }
pass out all keep state
\`\`\`

SSH sollte zusätzlich auf ein Verwaltungsnetz beschränkt sein, zum Beispiel \`192.0.2.0/24\`.`,
                    finding: { level: 'BEFUND', text: 'pf ist deaktiviert (pf_enable=NO), obwohl pflog eingeschaltet ist und die Doku den Host als gehärtet ausweist. FreeBSD-Standard ist ohne Firewall, gehärtet ist pf mit Standardrichtlinie block. Alle Dienste, auch MySQL, sind ungefiltert erreichbar.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'SSH',
            intro: 'Der wichtigste Zugang von außen ist SSH. FreeBSD liefert sshd mit strengen Standardwerten aus. Du prüfst, ob jemand daran gedreht hat.',
            steps: [
                {
                    id: 's10', type: 'cmd', xp: 25,
                    prompt: 'Lies die Konfiguration des SSH-Servers.',
                    commands: [/^(cat|less|more) \/etc\/ssh\/sshd_config$/i, /^grep (-[a-z]+ )*['"]?permitrootlogin['"]? \/etc\/ssh\/sshd_config$/i],
                    near: [
                        { match: /^sshd -T( .*)?$/i, output: 'Abgebrochen: sshd -T braucht root und gibt die ganze wirksame Konfiguration aus. Für den Anfang reicht die Datei.', note: 'Lies erst die Datei, die der Betreiber bearbeitet hat.' },
                        { match: /^(cat|less|more) \/usr\/local\/etc\/ssh\/sshd_config$/i, output: 'cat: /usr/local/etc/ssh/sshd_config: No such file or directory', note: 'sshd gehört zum Basissystem, nicht zu den Paketen. Die Datei liegt unter /etc.' }
                    ],
                    hint: 'sshd ist auf FreeBSD Teil des Basissystems. Die Konfiguration liegt also unter /etc.',
                    hint2: 'cat /etc/ssh/sshd_config.',
                    deepDive: `### 1. tl;dr
\`/etc/ssh/sshd_config\` enthält die Einstellungen des SSH-Servers. Zeilen mit \`#\` zeigen nur den Standardwert. Jede Zeile ohne \`#\` weicht absichtlich davon ab.
---
> **Tux-Ansage:** Auskommentiert heißt: Hier gilt die Werkseinstellung. Alles andere hat jemand angefasst.
---
### 2. Deep Dive
OpenSSH schreibt die Standardwerte als Kommentar in die Datei. Das macht das Audit leicht: Gesucht sind Zeilen ohne \`#\`.

\`\`\`
grep -v '^#' /etc/ssh/sshd_config | grep .
\`\`\`

Auf hornet-gw bleiben zwei übrig:

- **PermitRootLogin yes:** root darf sich direkt anmelden.
- **Subsystem sftp:** Standard, unverändert.

FreeBSD hat eine Besonderheit: \`PasswordAuthentication\` ist im Standard \`no\`. Passwörter funktionieren trotzdem, weil \`KbdInteractiveAuthentication\` über PAM sie abfragt.`,
                    display: 'cat /etc/ssh/sshd_config',
                    output: OUT.sshdConfig,
                    note: 'Eine Zeile ohne # fällt auf: PermitRootLogin yes.'
                },
                {
                    id: 's11', type: 'finding', xp: 50, ref: 's10',
                    prompt: 'In der Konfiguration steht PermitRootLogin yes. Was ist hier das Problem?',
                    choices: [
                        'root darf sich direkt per SSH anmelden, auch mit Passwort. Standard auf FreeBSD ist no.',
                        'PermitRootLogin yes ist der Standard auf FreeBSD.',
                        'Die Option gilt nur für SFTP.',
                        'root kann sich trotzdem nicht anmelden, weil PasswordAuthentication auskommentiert ist.'
                    ],
                    correct: 0,
                    keywords: [['root', 'permitrootlogin'], ['ssh', 'anmeld', 'login', 'direkt', 'passwort', 'brute', 'erraten', 'no', 'standard']],
                    reject: ['yes ist der standard', 'yes ist standard', 'kann sich nicht anmelden', 'kann sich trotzdem nicht'],
                    hint: 'Was ist der Standard auf FreeBSD, und warum ist ein direkter Login als root gefährlich?',
                    hint2: 'Standard ist no. Mit yes kann jeder aus dem Netz das root-Passwort durchprobieren, und kein Log zeigt, welcher Mensch dahinter war.',
                    deepDive: `### 1. tl;dr
Mit \`PermitRootLogin yes\` reicht das root-Passwort für vollen Zugriff aus dem Netz. Weil pf aus ist, kann jeder es durchprobieren. Standard auf FreeBSD ist \`no\`.
---
> **Tux-Ansage:** Der Generalschlüssel passt jetzt auch an der Haustür.
---
### 2. Deep Dive
Zwei Probleme auf einmal:

- **Angriffsfläche:** Den Namen root kennt jeder. Ein Angreifer muss nur das Passwort erraten.
- **Nachvollziehbarkeit:** Im Log steht nur root. Welcher Mensch das war, ist nicht mehr zu sehen.

Dass \`PasswordAuthentication\` auskommentiert ist, schützt hier nicht. FreeBSD fragt Passwörter über \`KbdInteractiveAuthentication\` und PAM ab.

Standard auf FreeBSD:

\`\`\`
#PermitRootLogin no
\`\`\`

Gehärtet: \`PermitRootLogin no\`, Anmeldung nur mit Schlüssel, root nur über \`su\` oder sudo nach persönlichem Login.

Wer es versucht hat, zeigt:

\`\`\`
grep 'root' /var/log/auth.log | tail
\`\`\``,
                    finding: { level: 'BEFUND', text: 'PermitRootLogin yes in /etc/ssh/sshd_config (Standard auf FreeBSD: no). root kann sich direkt per SSH mit Passwort anmelden, über PAM trotz auskommentierter PasswordAuthentication. Auf no setzen, Anmeldung nur mit Schlüssel.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Konten und Rechte',
            intro: 'Auf FreeBSD regelt die Gruppe wheel, wer mit su zu root werden darf. Du prüfst, wer dort steht, und wer die Passwort-Hashes lesen kann.',
            steps: [
                {
                    id: 's12', type: 'cmd', xp: 25,
                    prompt: 'Wer ist Mitglied der Gruppe wheel?',
                    commands: [/^pw groupshow wheel$/i, /^getent group wheel$/i, /^grep (-[a-z]+ )?['"]?\^?wheel:?['"]? \/etc\/group$/i],
                    near: [
                        { match: /^(cat|less|more) \/etc\/group$/i, output: 'wheel:*:0:root,johndoe,funkgw\ndaemon:*:1:\n...', note: 'Steht ganz oben, aber gezielter geht es mit dem Werkzeug von FreeBSD für Benutzer und Gruppen.' },
                        { match: /^(id|groups)$/i, output: 'uid=1003(wartung) gid=1003(wartung) groups=1003(wartung)', note: 'Das bist du. Gefragt ist, wer sonst in wheel steht.' }
                    ],
                    hint: 'Benutzer und Gruppen verwaltet FreeBSD mit pw. Der Unterbefehl zum Anzeigen einer Gruppe heißt groupshow.',
                    hint2: 'pw groupshow wheel.',
                    deepDive: `### 1. tl;dr
\`pw groupshow wheel\` zeigt die Gruppe wheel mit ihren Mitgliedern. Auf FreeBSD darf nur, wer in wheel ist, mit \`su\` zu root werden.
---
> **Tux-Ansage:** wheel ist hier die Gästeliste für den Fahrstuhl in den obersten Stock.
---
### 2. Deep Dive
\`pw\` ist das Werkzeug von FreeBSD für Benutzer und Gruppen. Nur lesend:

\`\`\`
pw groupshow wheel
pw usershow funkgw
\`\`\`

Aufbau der Zeile:

- **wheel:** Name.
- **\\*:** Passwortfeld, ungenutzt.
- **0:** Gruppen-ID. Auf FreeBSD hat wheel die 0.
- **root,johndoe,funkgw:** Mitglieder.

Standard auf FreeBSD: nur root. Die Regel steht in \`/etc/pam.d/su\`:

\`\`\`
auth  requisite  pam_group.so  no_warn group=wheel root_only fail_safe ruser
\`\`\``,
                    display: 'pw groupshow wheel',
                    output: OUT.groupWheel,
                    note: 'Drei Mitglieder: root, johndoe und funkgw. Der Name funkgw passt zum Prozess funk-gw.'
                },
                {
                    id: 's13', type: 'finding', xp: 50, ref: 's12',
                    prompt: 'Schau dir die Mitglieder von wheel an. Was ist hier das Problem?',
                    choices: [
                        'root sollte nicht in wheel sein.',
                        'Das Dienstkonto funkgw ist in wheel. Wer den Dienst übernimmt, darf mit su root werden, sobald er das root-Passwort kennt.',
                        'wheel hat die Gruppen-ID 0, das ist ein Fehler.',
                        'johndoe ist ein Beispielkonto und muss gelöscht werden.'
                    ],
                    correct: 1,
                    keywords: [['funkgw', 'funk-gw', 'dienst'], ['wheel', 'su', 'root', 'rechte', 'entfern']],
                    hint: 'Welches Mitglied ist kein Mensch, sondern ein Dienst?',
                    hint2: 'funkgw gehört zum Prozess funk-gw aus sockstat. Ein Dienst braucht kein su.',
                    deepDive: `### 1. tl;dr
\`funkgw\` ist das Konto des Dienstes funk-gw. Ein Dienst braucht keinen Weg zu root. Steht er in wheel, fehlt einem Angreifer, der den Dienst übernimmt, nur noch das root-Passwort.
---
> **Tux-Ansage:** Der Lieferwagen hat einen Parkausweis für die Chefetage.
---
### 2. Deep Dive
Dienstkonten sollen so wenig wie möglich dürfen. Gute Dienstkonten haben:

- **keine Login-Shell:** \`/usr/sbin/nologin\`.
- **kein Passwort:** \`*\` im Hashfeld.
- **keine Gruppen mit Rechten:** schon gar nicht wheel.

Prüfen ohne Änderung:

\`\`\`
pw usershow funkgw
\`\`\`

Standard auf FreeBSD: wheel enthält nur root. Gehärtet: nur benannte Admins in wheel. Typischer Grund für die Abweichung: Beim Einrichten musste der Dienst etwas als root tun, und \`pw groupmod wheel -m funkgw\` war schneller als eine saubere Lösung.`,
                    finding: { level: 'BEFUND', text: 'Das Dienstkonto `funkgw` ist Mitglied in `wheel` (Standard auf FreeBSD: nur root). Wer den Dienst übernimmt und das root-Passwort kennt, darf mit su root werden. Aus wheel entfernen, Login-Shell nologin.' }
                },
                {
                    id: 's14', type: 'cmd', xp: 25,
                    prompt: 'Auf FreeBSD stehen die Passwort-Hashes in /etc/master.passwd. Wer darf die Datei lesen?',
                    commands: [/^ls (-[a-z]+ )*-[a-z]*l[a-z]*( -[a-z]+)* \/etc\/master\.passwd$/i],
                    near: [
                        { match: /^(cat|less|more|head|tail) \/etc\/master\.passwd$/i, output: 'Abgebrochen: Im Audit liest du keine Passwort-Hashes aus.', note: 'Für das Audit reichen die Rechte der Datei. Wer sie lesen darf, sagt ls.' },
                        { match: /^ls (-[a-z]+ )*-[a-z]*l[a-z]*( -[a-z]+)* \/etc\/shadow$/i, output: 'ls: /etc/shadow: No such file or directory', note: 'shadow gibt es auf Linux. FreeBSD hat eine eigene Datei für die Hashes.' },
                        { match: /^ls (-[a-z]+ )*-[a-z]*l[a-z]*( -[a-z]+)* \/etc\/passwd$/i, output: '-rw-r--r--  1 root  wheel  1561 Dec 10 17:44 /etc/passwd', note: 'Für passwd ist 644 richtig, dort stehen keine Hashes. Gefragt ist die andere Datei.' }
                    ],
                    hint: 'ls zeigt mit einer Option für das lange Format Rechte, Besitzer und Gruppe an.',
                    hint2: 'ls -l /etc/master.passwd.',
                    deepDive: `### 1. tl;dr
\`ls -l /etc/master.passwd\` zeigt Rechte, Besitzer und Gruppe. Hier steht \`-rw-r--r--\`: Jeder darf die Hashes lesen. Standard ist 600 root:wheel.
---
> **Tux-Ansage:** Andere Adresse, gleiches Tresorbuch. Und wieder liegt es im Flur.
---
### 2. Deep Dive
FreeBSD verteilt Benutzerdaten auf vier Dateien:

- **/etc/master.passwd:** alles, auch die Hashes. Standard 600.
- **/etc/passwd:** ohne Hashes, für alle lesbar. Standard 644.
- **/etc/spwd.db:** Datenbank mit Hashes. Standard 600.
- **/etc/pwd.db:** Datenbank ohne Hashes. Standard 644.

Die beiden Datenbanken erzeugt \`pwd_mkdb\` aus master.passwd. Alle vier zusammen prüfen:

\`\`\`
ls -l /etc/master.passwd /etc/passwd /etc/spwd.db /etc/pwd.db
\`\`\`

Die nächtliche Prüfung \`/etc/periodic/security/\` meldet geänderte Rechte nicht von selbst. Dafür gibt es \`mtree\`.`,
                    display: 'ls -l /etc/master.passwd',
                    output: OUT.masterLs,
                    note: '644: Jeder darf lesen.'
                },
                {
                    id: 's15', type: 'finding', xp: 50, ref: 's14',
                    prompt: '/etc/master.passwd hat die Rechte -rw-r--r--. Was ist hier das Problem?',
                    choices: [
                        'Kein Problem, die Hashes stehen in spwd.db und nicht in master.passwd.',
                        'Die Gruppe sollte root heißen und nicht wheel.',
                        'Jeder Benutzer und jeder Dienst kann die Passwort-Hashes lesen und offline knacken, auch den von root. Standard ist 600 root:wheel.',
                        'master.passwd wird beim Booten neu erzeugt, die Rechte sind egal.'
                    ],
                    correct: 2,
                    keywords: [['master.passwd', 'master', 'hash', 'passwort', 'kennwort'], ['lesbar', 'lesen', 'jeder', 'alle', '644', 'world', 'other', 'knack', 'crack', 'offline', '600']],
                    hint: 'Wer steckt hinter der dritten Rechtegruppe r--, und wessen Hash steht ganz oben in der Datei?',
                    hint2: 'Alle anderen dürfen lesen. Ganz oben steht root, und root darf per SSH direkt rein.',
                    deepDive: `### 1. tl;dr
Mit 644 kann jeder Prozess die Hashes lesen, auch den von root. Wer etwa nginx übernimmt, kopiert die Datei, knackt das root-Passwort offline und meldet sich dank \`PermitRootLogin yes\` direkt als root an.
---
> **Tux-Ansage:** Erst das Tresorbuch, dann die Haustür. Zwei kleine Fehler, ein großer Weg.
---
### 2. Deep Dive
Welches Verfahren die Hashes nutzen, steht in \`/etc/login.conf\`:

\`\`\`
grep passwd_format /etc/login.conf
\`\`\`

Standard auf FreeBSD 13: \`passwd_format=sha512\`. Ein Hash beginnt dann mit \`$6$\`. Das bremst, hält aber schwache Passwörter nicht auf.

Gehärtet heißt: master.passwd und spwd.db auf 600 root:wheel. Ändern im Audit nicht, nur empfehlen:

\`\`\`
chmod 600 /etc/master.passwd
\`\`\`

Danach betroffene Passwörter ändern, allen voran root.`,
                    finding: { level: 'BEFUND', text: '/etc/master.passwd hat die Rechte 644 (Standard auf FreeBSD: 600 root:wheel). Jedes Konto und jeder Dienst kann alle Passwort-Hashes lesen, auch den von root. Rechte zurücksetzen, root-Passwort ändern.' }
                }
            ]
        },
        {
            id: 't6',
            title: 'Härtung',
            intro: 'FreeBSD hat eine Schutzstufe, die selbst root einschränkt: den securelevel des Kernels. Einmal erhöht, kann er im Betrieb nicht mehr gesenkt werden. Du prüfst, ob er genutzt wird.',
            steps: [
                {
                    id: 's16', type: 'cmd', xp: 25,
                    prompt: 'Auf welchem securelevel läuft der Kernel? Lies den Wert aus.',
                    commands: [/^sysctl kern\.securelevel$/i, /^sysctl -n kern\.securelevel$/i],
                    near: [
                        { match: /^sysrc kern_securelevel_enable$/i, output: 'kern_securelevel_enable: NO', note: 'Beim Booten wird der securelevel nicht erhöht. Was gerade gilt, zeigt der Kernel selbst.' },
                        { match: /^sysrc kern_securelevel$/i, output: 'kern_securelevel: -1', note: 'Das ist der Wert, den rc.conf beim Booten setzen würde. Was gerade gilt, zeigt der Kernel selbst.' },
                        { match: /^sysctl kern\.securelevel=.*$/i, output: 'Abgebrochen: Dieser Befehl verändert das System.', note: 'Nur lesen. Lass das = weg.' }
                    ],
                    hint: 'Kernel-Werte liest sysctl. Der Name beginnt mit kern.',
                    hint2: 'sysctl kern.securelevel.',
                    deepDive: `### 1. tl;dr
\`sysctl kern.securelevel\` zeigt die Schutzstufe des Kernels. \`-1\` heißt: keine Einschränkung, root darf alles, auch den Kernel verändern.
---
> **Tux-Ansage:** Ein Riegel, den nicht einmal der Hausherr wieder aufmachen kann. Wenn man ihn vorlegt.
---
### 2. Deep Dive
Die Stufen:

- **-1:** permanent unsicher. Standard.
- **0:** unsicher, nur beim Booten.
- **1:** sicher. Unveränderliche Dateiflags wie \`schg\` und \`sappnd\` lassen sich nicht entfernen, keine Kernel-Module laden, kein Schreiben auf \`/dev/mem\`.
- **2:** hoch sicher. Zusätzlich keine Schreibzugriffe auf eingehängte Platten am Dateisystem vorbei.
- **3:** Netzwerk sicher. Zusätzlich lassen sich pf-Regeln nicht mehr ändern.

Der Wert lässt sich im Betrieb nur erhöhen, nie senken. Senken geht nur mit einem Neustart, und der fällt auf.`,
                    display: 'sysctl kern.securelevel',
                    output: 'kern.securelevel: -1',
                    note: 'securelevel -1: Der Kernel schränkt root in nichts ein.'
                },
                {
                    id: 's17', type: 'finding', xp: 50, ref: 's16',
                    prompt: 'Der securelevel steht auf -1. Wie bewertest du das für ein Gateway, das sich im Betrieb nicht verändern soll?',
                    choices: [
                        '-1 ist die höchste Stufe, besser geht es nicht.',
                        'securelevel gibt es nur auf OpenBSD, die Zeile ist bedeutungslos.',
                        'Kein Befund, der Wert gilt nur bis zum nächsten Neustart.',
                        'Bei -1 darf root alles: Kernel-Module laden, Schutzflags an Logs und Programmen entfernen. Ein Gateway, das sich nicht verändern soll, braucht mindestens 1, bei pf sogar 3.'
                    ],
                    correct: 3,
                    keywords: [['securelevel', 'secure level', '-1'], ['modul', 'kld', 'kernel', 'schg', 'sappnd', 'flag', 'log', 'rootkit', 'manipul', '2', '3', 'erhöh', 'erhoeh', 'mindestens 1', 'auf 1', 'zu niedrig', 'darf root alles', 'root darf alles']],
                    reject: ['höchste stufe'],
                    hint: 'Was darf root bei -1, was bei 1 nicht mehr? Und was soll ein unveränderliches Gateway verhindern?',
                    hint2: 'Ab 1 kann root keine Kernel-Module laden und keine Schutzflags an Dateien entfernen. Das ist genau das, was ein unveränderliches Gateway braucht.',
                    deepDive: `### 1. tl;dr
Standard ist \`-1\`, und für einen gewöhnlichen Server ist das kein Fehler. Ein Funk-Gateway soll sich im Einsatz aber nicht mehr verändern. Dafür braucht er mindestens securelevel 1. Mit pf als Firewall sogar 3, damit niemand die Regeln ändert.
---
> **Tux-Ansage:** Ein Schutz, den root ohne Spuren wieder abschalten kann, ist kein Schutz.
---
### 2. Deep Dive
Was ein Angreifer mit root bei -1 tun kann, bei 1 nicht:

- **Kernel-Modul laden:** ein Rootkit, das Prozesse und Dateien versteckt.
- **sappnd an Logs entfernen:** Ist ein Log nur anhängbar, kann selbst root nichts löschen. Bei -1 nimmt er das Flag einfach weg.
- **schg an Programmen entfernen:** Ist \`/sbin\` unveränderlich, kann niemand \`login\` oder \`sshd\` austauschen. Bei -1 schon.

Gehärtet für ein unveränderliches Gateway:

\`\`\`
# /etc/rc.conf
kern_securelevel_enable="YES"
kern_securelevel="2"
\`\`\`

dazu Flags auf die wichtigen Dateien:

\`\`\`
ls -lo /var/log/auth.log /sbin/init
\`\`\`

Die Spalte nach der Gruppe zeigt \`sappnd\` oder \`schg\`. Ein \`-\` heißt: kein Schutz.`,
                    finding: { level: 'BEFUND', text: 'kern.securelevel ist -1 (FreeBSD-Standard: -1). Für ein Gateway, das sich nicht verändern soll, fehlt die Härtung: root kann Kernel-Module laden und Schutzflags an Logs und Programmen entfernen. Mindestens securelevel 1, mit pf 3, dazu schg und sappnd auf kritische Dateien.' }
                }
            ]
        },
        {
            id: 't7',
            title: 'Bewertung',
            intro: '05:59 Uhr. In einer Minute rotiert der Betreiber die Schlüssel. Varga will nur eine Antwort: Können wir uns auf hornet-gw festsetzen, ohne dass es jemand merkt?',
            steps: [
                {
                    id: 's18', type: 'finding', xp: 100,
                    prompt: 'Wie würde sich das Red Team nach der Schlüsselrotation auf hornet-gw festsetzen, ohne dass es auffällt?',
                    choices: [
                        'Über die Datenbank auf 3306, indem es die Funkbefehle ändert.',
                        'Es wird root über SSH mit dem geknackten oder erratenen root-Passwort, und weil der securelevel -1 ist, lädt es ein Rootkit als Kernel-Modul und löscht seine Spuren aus den Logs.',
                        'Über das nicht mehr unterstützte FreeBSD 13.2.',
                        'Über das Konto johndoe in wheel.'
                    ],
                    correct: 1,
                    keywords: [['securelevel', 'kernel', 'modul', 'rootkit', 'log', 'spur', 'flag'], ['root', 'ssh', 'permitrootlogin', 'master.passwd', 'passwort']],
                    hint: 'Zwei Fragen: Wie wird man root? Und was hindert root sonst daran, sich unsichtbar zu machen?',
                    hint2: 'root kommt per SSH direkt rein, das Passwort lässt sich aus master.passwd knacken. securelevel -1 lässt root Module laden und Log-Flags entfernen.',
                    deepDive: `### 1. tl;dr
Der Weg: Hash aus der lesbaren master.passwd oder Passwort raten, als root per SSH rein, weil pf aus ist und \`PermitRootLogin yes\` gilt. Danach erlaubt securelevel -1 alles, was ein Rootkit braucht. Die Spuren verschwinden, und das Gateway sieht unberührt aus.
---
> **Tux-Ansage:** Rein kommen ist ein Befund. Unsichtbar bleiben ist der Albtraum.
---
### 2. Deep Dive
Varga fragt nicht, wie das Red Team reinkommt, sondern ob es bleiben kann, ohne aufzufallen. Die Schlüsselrotation um 06:00 nimmt nur den Zugang, nicht ein Rootkit. Für den Bericht zählen deshalb zwei Fragen:

- **Erreichbarkeit:** Wie kommt jemand zu root?
- **Dauerhaftigkeit:** Was hindert root daran, sich zu verstecken?

So ordnen sich die Befunde ein:

- **securelevel -1:** nichts hindert root am Verstecken. Priorität 1 für den Bericht.
- **PermitRootLogin yes und pf aus:** root ist von überall per Passwort erreichbar.
- **master.passwd lesbar:** liefert den root-Hash zum Offline-Knacken.
- **funkgw in wheel, MySQL im Netz, Pakete mit Lücken:** weitere Wege zu einem ersten Konto.
- **FreeBSD 13.2 ohne Support:** jede neue Lücke im Kernel bleibt offen.

Was das Blue Team am schnellsten schließen sollte: PermitRootLogin no, pf mit block-Regel aktivieren, master.passwd auf 600, root-Passwort ändern, securelevel auf 2 beim nächsten Start. Das Upgrade auf 14 oder 15 gehört als Auflage in den Bericht an die Manöverleitung.
---
### 3. Schaubild
\`\`\`
Netz --> :22 sshd (pf aus, PermitRootLogin yes)
            ^
            | root-Passwort
master.passwd (644) --> Hash offline knacken
            |
            v
         root --> securelevel -1
                  --> kldload rootkit
                  --> sappnd von Logs entfernen
                  --> Spuren gelöscht, Gateway unauffällig
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Festsetzen ohne Spuren: root per SSH (PermitRootLogin yes, pf aus), Passwort aus der lesbaren master.passwd geknackt. securelevel -1 erlaubt dann Rootkit als Kernel-Modul und das Entfernen von Log-Schutzflags. Priorität 1: PermitRootLogin no, pf an, master.passwd 600, root-Passwort ändern, securelevel 2.' }
                }
            ]
        }
    ]
};
