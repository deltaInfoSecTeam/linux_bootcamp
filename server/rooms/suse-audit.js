// Geführter Raum "SUSE-Audit: Mission Wabe".
// Fiktiver Host, fiktives System, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
//
// Aufbau: tasks[] mit steps[] in fester Reihenfolge. Zwei Schritt-Arten:
//   cmd     – das passende Kommando eintippen. commands: RegExp-Liste, geprüft ohne führendes "sudo".
//             near: plausible, aber nicht gesuchte Kommandos mit echter Ausgabe und Hinweis.
//             root: Ausgabe – Kommando braucht root-Rechte. Ohne kommt nur diese Ausgabe als Fehler.
//   finding – "Was ist hier das Problem?". Stufe leicht: choices + correct (Index),
//             mittel/schwer: Freitext, jede Gruppe in keywords braucht mindestens einen Treffer.
// finding.level: BEFUND | PRÜFEN | OK – Härtung immer als Abweichung vom Standardwert beschreiben.

// Optionen von ss/netstat: t, l und p müssen vorkommen, einzeln, zusammengeschrieben oder lang
const ssOpt = (c, long) => `(?=(?: \\S+)* (?:-[a-z0-9]*${c}[a-z0-9]*|--(?:${long}))(?: |$))`;
const SS_ARGS = '(?: (?:-[a-z0-9]+|--[a-z-]+))+$';

const OUT = {
    sudoL: String.raw`Matching Defaults entries for pruefer on hornet-cop:
    always_set_home, env_reset, env_keep="LANG LC_ALL LANGUAGE LINGUAS",
    !insults, secure_path=/usr/sbin\:/usr/bin\:/sbin\:/bin, targetpw

User pruefer may run the following commands on hornet-cop:
    (ALL) ALL`,

    osRelease: String.raw`NAME="SLES"
VERSION="15-SP3"
VERSION_ID="15.3"
PRETTY_NAME="SUSE Linux Enterprise Server 15 SP3"
ID="sles"
ID_LIKE="suse"
ANSI_COLOR="0;32"
CPE_NAME="cpe:/o:suse:sles:15:sp3"
DOCUMENTATION_URL="https://documentation.suse.com/"`,

    patches: String.raw`Loading repository data...
Reading installed packages...

Repository         | Name                      | Category | Severity  | Interactive | Status | Summary
-------------------+---------------------------+----------+-----------+-------------+--------+-----------------------------
SLES15-SP3-Updates | SUSE-SLE-15-SP3-2025-1803 | security | important | ---         | needed | Security update for openssh
SLES15-SP3-Updates | SUSE-SLE-15-SP3-2025-2214 | security | important | ---         | needed | Security update for sudo
SLES15-SP3-Updates | SUSE-SLE-15-SP3-2025-3390 | security | important | reboot      | needed | Security update for the Linux Kernel
SLES15-SP3-Updates | SUSE-SLE-15-SP3-2025-4102 | security | moderate  | ---         | needed | Security update for glibc

Found 4 applicable patches:
4 patches needed (4 security patches)`,

    eol: String.raw`eolstat · SUSE Linux Enterprise Server

ZWEIG    STATUS                   SUPPORT BIS
15 SP7   Voller Support           31.07.2031
15 SP6   Nur erweiterter Support  31.12.2028
15 SP5   Nur erweiterter Support  31.12.2027
15 SP4   Nur erweiterter Support  31.12.2026
15 SP3   Kein Support             31.12.2025

Erweiterter Support: Patches nur über LTSS gegen Aufpreis.
Kein Support: keine Patches mehr, auch nicht gegen Vertrag.`,

    ss: String.raw`State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
LISTEN 0      128          0.0.0.0:22         0.0.0.0:*     users:(("sshd",pid=1187,fd=3))
LISTEN 0      511          0.0.0.0:443        0.0.0.0:*     users:(("nginx",pid=1402,fd=8))
LISTEN 0      244          0.0.0.0:5432       0.0.0.0:*     users:(("postgres",pid=1311,fd=6))
LISTEN 0      4096       127.0.0.1:7000       0.0.0.0:*     users:(("lagebild",pid=1520,fd=5))
LISTEN 0      100        127.0.0.1:25         0.0.0.0:*     users:(("master",pid=1288,fd=13))
LISTEN 0      128             [::]:22            [::]:*     users:(("sshd",pid=1187,fd=4))`,

    zones: String.raw`trusted
  interfaces: eth0`,

    publicZone: String.raw`public (active)
  target: default
  icmp-block-inversion: no
  interfaces:
  sources:
  services: dhcpv6-client ssh
  ports:
  protocols:
  masquerade: no
  forward-ports:
  source-ports:
  icmp-blocks:
  rich rules: `,

    sshdConfig: String.raw`#	$OpenBSD: sshd_config,v 1.103 2018/04/09 20:41:22 tj Exp $

Include /etc/ssh/sshd_config.d/*.conf

#Port 22
#AddressFamily any
#ListenAddress 0.0.0.0

# Authentication:
#LoginGraceTime 2m
PermitRootLogin no
#MaxAuthTries 6

#PubkeyAuthentication yes

PasswordAuthentication no
PermitEmptyPasswords no

ChallengeResponseAuthentication no
UsePAM yes

X11Forwarding no
Subsystem	sftp	/usr/lib/ssh/sftp-server`,

    dropIn: String.raw`# Inbetriebnahme Lagebild - temporaer, vor Abnahme entfernen
PasswordAuthentication yes
PermitEmptyPasswords yes`,

    sshdT: String.raw`port 22
addressfamily any
listenaddress [::]:22
listenaddress 0.0.0.0:22
permitrootlogin no
pubkeyauthentication yes
passwordauthentication yes
permitemptypasswords yes
challengeresponseauthentication no
usepam yes
maxauthtries 6
x11forwarding no
...`,

    groupWheel: 'wheel:x:497:johndoe,cop-ops',

    passwdS: 'cop-ops NP 11/28/2026 0 99999 7 -1',

    aa: String.raw`apparmor module is loaded.
10 profiles are loaded.
0 profiles are in enforce mode.
10 profiles are in complain mode.
   /usr/bin/ping
   /usr/lib/postfix/bin//master
   /usr/lib/postfix/bin//smtpd
   /usr/lib/postgresql13/bin/postgres
   /usr/sbin/avahi-daemon
   /usr/sbin/dnsmasq
   /usr/sbin/identd
   /usr/sbin/nginx
   /usr/sbin/nscd
   /usr/sbin/traceroute
3 processes have profiles defined.
0 processes are in enforce mode.
3 processes are in complain mode.
   /usr/lib/postfix/bin//master (1288)
   /usr/lib/postgresql13/bin/postgres (1311)
   /usr/sbin/nginx (1402)
0 processes are unconfined but have a profile defined.`
};

module.exports = {
    id: 'suse-audit',
    title: 'SUSE-Audit: Mission Wabe',
    summary: 'Manöver STAHLREGEN, Tag 2. Um 14:00 öffnet sich das Angriffsfenster des Red Teams, erstes Ziel ist das Lagebild des Drohnenabwehrsystems HORNISSE. Das Betriebsteam nennt den SUSE-Host „gehärtet“. Du hast zehn Minuten, um das zu prüfen.',
    group: 'os',
    team: 'blue',
    nav: 'suse',
    mission: 'wabe',
    difficulty: 'Einsteiger',
    timeLimitMin: 10,
    host: 'hornet-cop',
    user: 'pruefer',
    // ASCII-Banner für Raumliste und Einsatzbeschreibung, höchstens 60 Zeichen breit
    banner: String.raw`
███████╗██╗   ██╗███████╗███████╗
██╔════╝██║   ██║██╔════╝██╔════╝
███████╗██║   ██║███████╗█████╗
╚════██║██║   ██║╚════██║██╔══╝
███████║╚██████╔╝███████║███████╗
╚══════╝ ╚═════╝ ╚══════╝╚══════╝

╔═════════════════════════════════════════════════╗
║  BLUE TEAM // TICKET B-01         [ DRINGEND ]  ║
╠═════════════════════════════════════════════════╣
║  Von       Kessler, Manöverleitung              ║
║  Betreff   Lagebild vor 14:00 prüfen            ║
║  Host      hornet-cop                           ║
║  Doku      „gehärtet“ (laut Betrieb)            ║
║  Auftrag   AUDIT // MISSION WABE                ║
╚═════════════════════════════════════════════════╝`,
    // Abschluss: Badge und Schluss-Banner, gespiegelt zum Banner am Anfang
    finale: {
        badge: 'Wabenwächter',
        banner: String.raw`
███████╗██╗   ██╗███████╗███████╗
██╔════╝██║   ██║██╔════╝██╔════╝
███████╗██║   ██║███████╗█████╗
╚════██║██║   ██║╚════██║██╔══╝
███████║╚██████╔╝███████║███████╗
╚══════╝ ╚═════╝ ╚══════╝╚══════╝

╔═════════════════════════════════════════════════╗
║  BLUE TEAM // TICKET B-01         [ ERLEDIGT ]  ║
╠═════════════════════════════════════════════════╣
║  An        Kessler, Manöverleitung              ║
║  Betreff   Prüfbericht Lagebild                 ║
║  Host      hornet-cop                           ║
║  Status    Bericht vor 14:00 abgegeben          ║
║  Auftrag   MISSION WABE // ERFÜLLT              ║
║  Badge     WABENWÄCHTER                         ║
╚═════════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Dienstag, 13:48 Uhr, Manöver STAHLREGEN. Im Gefechtsstand von HORNISSE landet ein Ticket mit dem Vermerk „dringend“ bei dir im Blue Team.',
            'Kessler aus der Manöverleitung schreibt: Um 14:00 öffnet sich das Angriffsfenster des Red Teams. Erstes Ziel ist das Lagebild. Hier laufen die Meldungen aller Sensorknoten zusammen, und danach führt der Leitstand die Abfangdrohnen. Das Betriebsteam hat den Host laut Inbetriebnahmeprotokoll „gehärtet“, auf SUSE Linux Enterprise Server.',
            'Du bekommst ein Prüfkonto mit sudo-Rechten, gültig für zehn Minuten. Kessler will vor dem Angriffsfenster wissen: Hält die Härtung, oder steht das Lagebild offen?'
        ],
        mission: 'Prüfe, ob der SUSE-Host wirklich gehärtet ist. Finde die kritischsten Abweichungen vom sicheren Zustand und sag am Ende, wo ein Angreifer am schnellsten durchkäme.',
        rules: [
            'Nur lesen: nichts installieren, nichts ändern, keine Dienste neu starten.',
            'Jede Beobachtung wird am Standardwert von SLES gemessen. Ein Befund ist eine Abweichung zum Schlechteren, Härtung eine Abweichung zum Besseren.',
            'Die Schritte schalten sich der Reihe nach frei. Erst orientieren, dann bewerten.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Ankommen',
            intro: 'Du bist eingeloggt. Wie beim letzten Mal klärst du zuerst drei Dinge: Was darfst du, welches System ist das, und wie aktuell ist es?',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Was darf dein Konto eigentlich? Lass dir deine sudo-Rechte anzeigen.',
                    commands: [/^sudo (-l|--list|-ll)$/i, /^(-l|--list|-ll)$/i],
                    hint: 'sudo hat eine Option, die nur auflistet und nichts ausführt. Sie steht für „list“.',
                    hint2: 'Schreib sudo, ein Leerzeichen, einen Bindestrich und ein kleines L.',
                    deepDive: `### 1. tl;dr
\`sudo -l\` listet, was dein Konto per sudo ausführen darf. Auf SUSE fällt in den Defaults ein Wort auf: \`targetpw\`. sudo fragt dann nicht nach deinem Passwort, sondern nach dem des Zielkontos, meist also nach dem von root.
---
> **Tux-Ansage:** Gleiches Werkzeug, andere Familie, andere Hausregeln.
---
### 2. Deep Dive
SUSE liefert \`/etc/sudoers\` anders aus als Debian. Im Standard stehen dort:

\`\`\`
Defaults targetpw
ALL   ALL=(ALL) ALL
\`\`\`

Zusammen heißt das:

- **Jedes Konto** darf per sudo alles ausführen.
- **Aber nur mit dem root-Passwort.** sudo ist damit kaum mehr als ein bequemes \`su\`.

Für ein Audit ist das wichtig:

- Im Log steht zwar der Name des Kontos, aber alle Admins teilen sich ein Passwort.
- Wer das root-Passwort kennt, braucht keine Gruppe und keine eigene Regel.

Gehärtet ist ein SUSE-Host, auf dem diese beiden Zeilen auskommentiert sind und nur eine Gruppe wie \`wheel\` sudo bekommt, mit dem eigenen Passwort. Prüfen:

\`\`\`
sudo grep -v '^#' /etc/sudoers | grep -E 'targetpw|^ALL'
\`\`\``,
                    display: 'sudo -l',
                    output: OUT.sudoL,
                    note: '(ALL) ALL: jeder Befehl als jeder Benutzer. In den Defaults steht targetpw, eine SUSE-Besonderheit.'
                },
                {
                    id: 's2', type: 'cmd', xp: 25,
                    prompt: 'Welches Betriebssystem in welcher Version läuft auf dem Host? Lies die Datei, in der das steht.',
                    commands: [/^(cat|less|more|head) \/etc\/os-release$/i, /^(cat|less|more|head) \/usr\/lib\/os-release$/i],
                    near: [
                        { match: /^(cat|less|more) \/etc\/suse-release$/i, output: 'cat: /etc/SuSE-release: No such file or directory', note: 'Diese Datei gab es bis SLES 12. Seit SLES 15 steht die Version in derselben Datei wie auf jeder anderen modernen Distribution.' },
                        { match: /^hostnamectl( status)?$/i, output: '   Static hostname: hornet-cop\n         Icon name: computer-server\n           Chassis: server\n  Operating System: SUSE Linux Enterprise Server 15 SP3\n       CPE OS Name: cpe:/o:suse:sles:15:sp3\n            Kernel: Linux 5.3.18-59.37-default\n      Architecture: x86-64', note: 'Richtig gelesen, SLES 15 SP3. Gesucht ist aber die Datei, aus der hostnamectl das selbst liest.' }
                    ],
                    hint: 'Die Datei liegt unter /etc und ihr Name sagt, was drinsteht: Betriebssystem und Release.',
                    hint2: 'cat /etc/ und dahinter os-release.',
                    deepDive: `### 1. tl;dr
\`/etc/os-release\` nennt auch auf SUSE Name und Version. Wichtig ist das **Service Pack**: Bei SLES zählt nicht nur die 15, sondern das SP dahinter. Jedes SP hat sein eigenes Support-Ende.
---
> **Tux-Ansage:** Bei SUSE ist „15“ nur der Nachname. Der Vorname heißt SP.
---
### 2. Deep Dive
Die Felder auf SLES:

- **VERSION:** \`15-SP3\`, Hauptversion und Service Pack.
- **VERSION_ID:** \`15.3\`, dieselbe Angabe als Zahl.
- **ID:** \`sles\` für den Server, \`sled\` für den Desktop, \`opensuse-leap\` für die freie Variante.
- **CPE_NAME:** maschinenlesbare Kennung, nützlich für Schwachstellen-Scanner.

SUSE pflegt eine Hauptversion über viele Jahre und schiebt dabei Service Packs nach. Ein SP bekommt nur so lange Updates, bis das nächste erschienen ist und eine Übergangszeit vorbei ist. Danach gibt es Patches nur noch gegen Aufpreis.

Weitere Quellen auf SUSE:

\`\`\`
hostnamectl                  # Betriebssystem und Kernel
SUSEConnect --status-text    # Registrierung und gebuchte Module
\`\`\``,
                    display: 'cat /etc/os-release',
                    output: OUT.osRelease,
                    note: 'SLES 15 SP3. Inzwischen gibt es SP7 und SLES 16. Merk dir das Service Pack, gleich kommt der Abgleich.'
                },
                {
                    id: 's3', type: 'cmd', xp: 25,
                    prompt: 'Sind alle Sicherheitskorrekturen eingespielt? SUSE verteilt sie als Patches. Lass dir die Patches anzeigen, die noch fehlen.',
                    commands: [/^zypper (lp|list-patches)( (-g|--category) security)?$/i],
                    near: [
                        { match: /^zypper (lu|list-updates)$/i, output: 'Loading repository data...\nReading installed packages...\nS | Repository         | Name           | Current Version | Available Version   | Arch\n--+--------------------+----------------+-----------------+---------------------+-------\nv | SLES15-SP3-Updates | glibc          | 2.31-9.3.2      | 2.31-150300.95.1    | x86_64\nv | SLES15-SP3-Updates | kernel-default | 5.3.18-59.37.2  | 5.3.18-150300.59.198| x86_64\nv | SLES15-SP3-Updates | openssh        | 8.4p1-3.3.1     | 8.4p1-150300.3.48.1 | x86_64\nv | SLES15-SP3-Updates | sudo           | 1.9.5p2-1.3     | 1.9.5p2-150300.3.36 | x86_64', note: 'Das sind neuere Paketversionen. Ob es um Sicherheit geht, sagt diese Liste nicht. SUSE bündelt Korrekturen in Patches mit Kategorie und Schweregrad.' },
                        { match: /^zypper (pchk|patch-check)$/i, output: 'Loading repository data...\nReading installed packages...\n\n4 patches needed (4 security patches)', note: 'Die Zahl stimmt. Welche Patches das sind, zeigt die Liste.' },
                        { match: /^zypper (up|update|patch|dup|dist-upgrade|ref|refresh|in|install)( .*)?$/i, output: 'Abgebrochen: Dieser Befehl verändert das System.', note: 'Nur lesen. Gesucht ist ein Befehl, der die fehlenden Patches nur auflistet.' }
                    ],
                    hint: 'Das Paketwerkzeug auf SUSE heißt zypper. Es hat einen Befehl, der Patches auflistet, auf Englisch „list patches“.',
                    hint2: 'zypper lp oder ausgeschrieben zypper list-patches.',
                    deepDive: `### 1. tl;dr
\`zypper lp\` zeigt alle Patches, die für installierte Pakete fehlen. Spalte **Category** \`security\` und Status \`needed\` heißt: bekannte Lücke, Korrektur liegt bereit, nicht eingespielt.
---
> **Tux-Ansage:** Ein Patch im Regal schützt niemanden, auch nicht auf SUSE.
---
### 2. Deep Dive
SUSE unterscheidet zwei Sichten:

- **Pakete:** \`zypper lu\` zeigt neuere Versionen, ohne Grund.
- **Patches:** \`zypper lp\` zeigt Korrekturen mit Grund, Kategorie und Schweregrad. Ein Patch kann mehrere Pakete umfassen.

Die wichtigen Spalten:

- **Category:** \`security\`, \`recommended\`, \`optional\`.
- **Severity:** \`critical\`, \`important\`, \`moderate\`, \`low\`.
- **Interactive:** \`reboot\` heißt, der Patch wirkt erst nach einem Neustart.
- **Status:** \`needed\` fehlt, \`applied\` ist eingespielt.

Nur Sicherheitspatches:

\`\`\`
zypper lp -g security
\`\`\`

Standard auf SLES: Patches spielt der Admin selbst ein. Gehärtet ist ein Host, auf dem ein Zeitplan mindestens die Sicherheitspatches einspielt, zum Beispiel über SUSE Manager oder einen Timer mit \`zypper patch -g security\`.`,
                    display: 'zypper lp',
                    output: OUT.patches,
                    note: 'Vier Sicherheitspatches fehlen: openssh, sudo, Kernel und glibc. Alle aus 2025.'
                }
            ]
        },
        {
            id: 't2',
            title: 'Erste Befunde',
            intro: 'Version und Patchstand liegen vor. Jetzt bewertest du, was das für den Einsatz im Manöver bedeutet.',
            steps: [
                {
                    id: 's4', type: 'finding', xp: 50, ref: 's2',
                    prompt: 'Prüfe in eolstat, welchen Support SLES 15 SP3 heute noch hat. Was ist hier das Problem?',
                    eolstat: { path: '#os/sles', label: 'SUSE Linux Enterprise Server', excerpt: OUT.eol },
                    choices: [
                        'SLES 15 wird noch bis 2031 unterstützt, also ist auch SP3 sicher.',
                        'SP3 hat nur noch erweiterten Support, der Betrieb muss LTSS buchen.',
                        'SP3 hat seit dem 31.12.2025 gar keinen Support mehr, auch nicht gegen Aufpreis. Neue Lücken bleiben für immer offen.',
                        'Kein Problem, solange der Host nicht registriert ist.'
                    ],
                    correct: 2,
                    keywords: [['veralt', 'zu alt', 'alte version', 'eol', 'end of life', 'sicherheitsupdate', 'update', 'patch', '2025', 'nicht mehr', 'keine korrektur', 'kein support', 'keinen support', 'ohne support', 'gar kein', 'ausgelaufen', 'abgelaufen', 'beendet', 'endete', 'zu ende']],
                    reject: ['bis 2031', 'ltss buchen', 'nur noch erweitert'],
                    hint: 'Such in eolstat die Zeile 15 SP3. Was steht in der Spalte Status, und was heißt das laut Fußzeile?',
                    hint2: 'Der allgemeine Support für SP3 endete am 31.12.2022, LTSS am 31.12.2025. Danach gibt es nichts mehr.',
                    deepDive: `### 1. tl;dr
SLES 15 SP3 ist am Ende: General Support bis 31.12.2022, LTSS bis 31.12.2025. Seitdem gibt es für SP3 keine Patches mehr, auch nicht gegen Vertrag. Dass SLES 15 als Ganzes bis 2031 lebt, hilft nur, wenn man das Service Pack mitzieht.
---
> **Tux-Ansage:** Die Familie lebt noch. Dieses Familienmitglied nicht mehr.
---
### 2. Deep Dive
SUSE pflegt jedes Service Pack in zwei Phasen:

- **General Support:** bis etwa sechs Monate nach Erscheinen des nächsten SP. Patches für alle.
- **LTSS:** Long Term Service Pack Support, gegen Aufpreis, je nach SP mehrere Jahre.

Danach ist Schluss. Der Weg nach vorn:

- **Innerhalb von 15:** Upgrade auf SP7, voller Support bis 31.07.2031.
- **Nächste Hauptversion:** SLES 16 ist seit November 2025 verfügbar. Es bringt SELinux statt AppArmor und will gut geplant sein.

Ob LTSS je gebucht war, zeigt die Registrierung:

\`\`\`
SUSEConnect --status-text
zypper lr
\`\`\`

Für ein System im Einsatz zählt die Restlaufzeit. Ein Host ohne jeden Support gehört so nicht in den Einsatz.`,
                    finding: { level: 'BEFUND', text: 'SLES 15 SP3 hat keinen Support mehr: General Support bis 31.12.2022, LTSS bis 31.12.2025. Patches gibt es nicht einmal mehr gegen Vertrag. Vor dem nächsten Einsatz mindestens auf 15 SP7 heben, voller Support bis 31.07.2031.' }
                },
                {
                    id: 's5', type: 'finding', xp: 50, ref: 's3',
                    prompt: 'Schau dir die Liste der fehlenden Patches an. Was ist hier das Problem?',
                    choices: [
                        'Die Patches sind nur „recommended“ und können warten.',
                        'Vier Sicherheitspatches für openssh, sudo, Kernel und glibc sind nicht eingespielt, obwohl sie seit 2025 bereitliegen.',
                        'zypper zeigt fremde Repositories, die Quelle ist nicht vertrauenswürdig.',
                        'Der Status „needed“ heißt, dass die Patches schon installiert sind.'
                    ],
                    correct: 1,
                    keywords: [['security', 'sicherheit', 'patch', 'update', 'aktualis', 'eingespielt', 'veralt', 'nicht installiert', 'needed', 'ausstehend', 'offen']],
                    reject: ['können warten', 'schon installiert', 'bereits installiert'],
                    hint: 'Lies die Spalten Category und Status. Was bedeuten security und needed zusammen?',
                    hint2: 'Alle vier sind Sicherheitspatches mit Status needed: Die Korrektur liegt bereit, wurde aber nie eingespielt.',
                    deepDive: `### 1. tl;dr
Vier Sicherheitspatches fehlen, drei davon mit Schweregrad \`important\`. Betroffen sind SSH, sudo, der Kernel und glibc, auf der jedes Programm aufbaut. Weil SP3 keinen Support mehr hat, kommen auch keine neuen hinzu.
---
> **Tux-Ansage:** Erst nicht patchen, dann keine Patches mehr bekommen. Das ist die Reihenfolge, in der Systeme fallen.
---
### 2. Deep Dive
Was ein Patch behebt, zeigt zypper ohne etwas zu installieren:

\`\`\`
zypper patch-info SUSE-SLE-15-SP3-2025-1803
\`\`\`

Dort stehen die CVE-Nummern und eine Beschreibung.

Zwei Besonderheiten:

- **Kernel-Patch mit \`reboot\`:** wirkt erst nach einem Neustart. Ob der laufende Kernel aktuell ist, zeigt \`uname -r\` im Vergleich zu \`rpm -q kernel-default\`.
- **glibc:** fast jeder Prozess nutzt sie. Nach dem Patch müssen Dienste neu starten. \`zypper ps -s\` zeigt, welche noch alte Bibliotheken geladen haben.

Standard auf SLES: Patches spielt der Admin ein. Gehärtet heißt: Sicherheitspatches regelmäßig und nachweisbar, und ein Service Pack mit Support, damit überhaupt welche kommen.`,
                    finding: { level: 'BEFUND', text: 'Vier Sicherheitspatches aus 2025 sind nicht eingespielt: openssh, sudo, Kernel (braucht Neustart) und glibc. Da SP3 außerhalb des Supports liegt, kommen keine weiteren hinzu. Ein Patch-Prozess ist nicht erkennbar.' }
                }
            ]
        },
        {
            id: 't3',
            title: 'Erreichbarkeit',
            intro: 'Was nicht erreichbar ist, kann nicht angegriffen werden. Du prüfst, welche Dienste lauschen und ob firewalld davor filtert.',
            steps: [
                {
                    id: 's6', type: 'cmd', xp: 25,
                    prompt: 'Welche Dienste lauschen auf TCP-Ports, und welche Prozesse gehören dazu?',
                    commands: [new RegExp('^(ss|netstat)' + ssOpt('t', 'tcp') + ssOpt('l', 'listening') + ssOpt('p', 'processes|program') + SS_ARGS, 'i')],
                    root: OUT.ss.replace(/ +users:.*$/gm, ''),
                    rootPartial: true, // ss läuft ohne root, nur die Prozess-Spalte bleibt leer
                    near: [
                        { match: new RegExp('^(ss|netstat)' + ssOpt('t', 'tcp') + ssOpt('l', 'listening') + SS_ARGS, 'i'), output: OUT.ss.replace(/ +users:.*$/gm, '').replace(/ +Process$/m, ''), note: 'Die Ports sind da, aber wem gehören sie? Es fehlt die Option, die den Prozess anzeigt.' }
                    ],
                    hint: 'Das Werkzeug heißt ss, wie auf jedem aktuellen Linux. Du brauchst drei Optionen: TCP, lauschend und Prozess.',
                    hint2: 'sudo ss -tlpn.',
                    deepDive: `### 1. tl;dr
\`ss -tlpn\` zeigt alle lauschenden TCP-Ports mit Adresse und Prozess. \`0.0.0.0\` heißt alle Schnittstellen, \`127.0.0.1\` nur lokal.
---
> **Tux-Ansage:** Ein Lagebild soll Meldungen sammeln, nicht jedem die Tür aufhalten.
---
### 2. Deep Dive
Auf SLES 15 ist \`netstat\` nicht mehr vorinstalliert, es steckt im Paket \`net-tools-deprecated\`. \`ss\` ist der Ersatz.

Die Dienste auf hornet-cop:

- **sshd :22:** Fernwartung, alle Schnittstellen.
- **nginx :443:** Weboberfläche, alle Schnittstellen.
- **postgres :5432:** Datenbank, alle Schnittstellen.
- **lagebild :7000:** die Lagebild-Software, nur lokal.
- **master :25:** Postfix für Systemmails, nur lokal. So liefert SLES Postfix auch aus.

Der Prozessname \`master\` gehört zu Postfix. Wer ihn nicht kennt, prüft das so:

\`\`\`
ps -o pid,user,cmd -p 1288
\`\`\``,
                    display: 'sudo ss -tlpn',
                    output: OUT.ss,
                    note: 'SSH, nginx und PostgreSQL lauschen auf allen Schnittstellen. Lagebild-Software und Postfix nur lokal.'
                },
                {
                    id: 's7', type: 'finding', xp: 50, ref: 's6',
                    prompt: 'Sieh dir die Adressen an, auf denen die Dienste lauschen. Welcher Dienst ist hier das Problem?',
                    choices: [
                        'Postfix auf 127.0.0.1:25, ein Lagebild-Server darf keine Mails verschicken.',
                        'Die PostgreSQL-Datenbank lauscht auf 0.0.0.0:5432 und ist damit aus jedem Netz erreichbar.',
                        'lagebild auf 127.0.0.1:7000, die Software muss von außen erreichbar sein.',
                        'nginx auf 443, HTTPS gehört nicht auf einen Lagebild-Server.'
                    ],
                    correct: 1,
                    keywords: [['postgres', 'postgresql', 'datenbank', '5432', 'db']],
                    hint: 'Welcher Dienst braucht nur Verbindungen vom Host selbst, lauscht aber auf allen Schnittstellen?',
                    hint2: 'PostgreSQL lauscht standardmäßig nur auf localhost. Hier steht 0.0.0.0:5432.',
                    deepDive: `### 1. tl;dr
PostgreSQL lauscht auf \`0.0.0.0:5432\`. Standard ist \`listen_addresses = 'localhost'\`. Jemand hat die Datenbank also bewusst für alle Netze geöffnet.
---
> **Tux-Ansage:** Die Datenbank ist das Gedächtnis des Lagebilds. Das hängt man nicht ins Schaufenster.
---
### 2. Deep Dive
Die Einstellung steht in \`postgresql.conf\`, auf SLES unter \`/var/lib/pgsql/data/\`:

\`\`\`
sudo grep listen_addresses /var/lib/pgsql/data/postgresql.conf
\`\`\`

- **'localhost':** Standard, nur lokal.
- **'*':** alle Schnittstellen.

Wer sich dann anmelden darf, regelt \`pg_hba.conf\` im selben Verzeichnis. Eine Zeile mit \`trust\` statt \`scram-sha-256\` hieße: Anmeldung ganz ohne Passwort.

\`\`\`
sudo grep -v '^#' /var/lib/pgsql/data/pg_hba.conf
\`\`\`

Gut gelöst sind dagegen lagebild und Postfix: beide nur auf \`127.0.0.1\`. Das gehört als **OK** in den Bericht.`,
                    finding: { level: 'BEFUND', text: 'PostgreSQL lauscht auf `0.0.0.0:5432`. Standard ist `listen_addresses = \'localhost\'`. Die Datenbank ist damit aus jedem Netz erreichbar. Gut gelöst: lagebild auf 127.0.0.1:7000 und Postfix auf 127.0.0.1:25.' }
                },
                {
                    id: 's8', type: 'cmd', xp: 25,
                    prompt: 'SLES nutzt firewalld mit Zonen. Welche Zone gilt gerade für welche Netzwerkschnittstelle?',
                    commands: [/^firewall-cmd --get-active-zones$/i],
                    root: 'Authorization failed.\n    Make sure polkit agent is running or run the application as superuser.',
                    near: [
                        { match: /^firewall-cmd --state$/i, output: 'running', note: 'firewalld läuft. Ob es auch filtert, hängt davon ab, in welcher Zone die Schnittstelle steckt.' },
                        { match: /^firewall-cmd --get-default-zone$/i, output: 'public', note: 'Das ist die Zone für Schnittstellen ohne eigene Zuordnung. Welche Zone eth0 wirklich hat, zeigt die Liste der aktiven Zonen.' },
                        { match: /^firewall-cmd --list-all$/i, output: OUT.publicZone, note: 'Das ist die Default-Zone public. Fällt dir etwas bei „interfaces“ auf? Gesucht ist, welche Zone tatsächlich aktiv ist.' },
                        { match: /^firewall-cmd --get-zone-of-interface=eth0$/i, output: 'trusted', note: 'Gut gefragt. Für alle Schnittstellen auf einmal gibt es eine eigene Option.' },
                        { match: /^iptables(-legacy|-nft)? (-L|-S|--list)( .*)?$/i, output: 'Chain INPUT (policy ACCEPT)\ntarget     prot opt source               destination\n...', note: 'Unter firewalld ist das schwer zu lesen. Frag firewalld selbst nach den aktiven Zonen.' }
                    ],
                    hint: 'Das Werkzeug heißt firewall-cmd. Du willst die aktiven Zonen sehen, auf Englisch „get active zones“.',
                    hint2: 'sudo firewall-cmd --get-active-zones.',
                    deepDive: `### 1. tl;dr
\`firewall-cmd --get-active-zones\` zeigt, welche Zone für welche Schnittstelle gilt. Bei firewalld entscheidet die **Zone**, nicht eine einzelne Regel, wie viel durchkommt.
---
> **Tux-Ansage:** Eine Firewall kann laufen und trotzdem alles durchwinken. Es kommt darauf an, wo du stehst.
---
### 2. Deep Dive
firewalld ordnet jede Schnittstelle genau einer Zone zu. Die Zonen sind fertige Vertrauensstufen:

- **drop:** alles Eingehende verwerfen, ohne Antwort.
- **public:** Standard auf SLES. Nur freigegebene Dienste, Rest wird abgewiesen.
- **internal, home:** mehr Dienste frei, für vertraute Netze.
- **trusted:** alles erlaubt.

Die Details einer Zone:

\`\`\`
sudo firewall-cmd --list-all --zone=trusted
\`\`\`

Achte auf **target**:

- \`default\`: nicht erlaubte Pakete werden abgewiesen.
- \`ACCEPT\`: alles wird angenommen.
- \`DROP\`: alles wird verworfen.

Laufzeit und Dauerkonfiguration können sich unterscheiden. Die gespeicherte Konfiguration zeigt \`--permanent\`.`,
                    display: 'sudo firewall-cmd --get-active-zones',
                    output: OUT.zones,
                    note: 'eth0 steckt in der Zone trusted. Die Zone public ist zwar Standard, gilt aber für keine Schnittstelle.'
                },
                {
                    id: 's9', type: 'finding', xp: 50, ref: 's8',
                    prompt: 'Vergleiche die Zonenzuordnung mit dem Standard auf SLES. Was ist hier das Problem?',
                    choices: [
                        'firewalld ist nicht gestartet.',
                        'eth0 steckt in der Zone trusted. Die nimmt alles an, die Firewall läuft, filtert aber nichts. Standard wäre public.',
                        'Die Zone public erlaubt SSH, das ist zu viel.',
                        'Kein Problem, trusted heißt, das Netz ist vertrauenswürdig.'
                    ],
                    correct: 1,
                    keywords: [['trusted', 'vertrau', 'accept', 'alles erlaubt', 'filtert nicht', 'filtert nichts', 'keine firewall', 'offen', 'public sein', 'auf public', 'falsche zone', 'falschen zone', 'statt public', 'nicht public']],
                    reject: ['kein problem', 'netz ist vertrauens'],
                    hint: 'Was erlaubt die Zone trusted, und was würde die Standardzone public erlauben?',
                    hint2: 'trusted hat das target ACCEPT: jedes Paket kommt durch. Damit ist PostgreSQL auf 5432 aus jedem Netz erreichbar.',
                    deepDive: `### 1. tl;dr
eth0 steckt in der Zone \`trusted\` mit target \`ACCEPT\`. firewalld läuft also, lässt aber alles durch. Standard auf SLES ist die Zone \`public\`: nur ssh und dhcpv6-client frei, alles andere wird abgewiesen.
---
> **Tux-Ansage:** „Firewall läuft“ ist erst die halbe Antwort. Die andere Hälfte heißt: für wen?
---
### 2. Deep Dive
Standard, gehärtet und hornet-cop im Vergleich:

- **Standard SLES:** eth0 in \`public\`, frei sind ssh und dhcpv6-client.
- **Gehärtet:** eth0 in \`public\` oder \`drop\`, frei nur https. SSH nur aus dem Admin-Netz.
- **hornet-cop:** eth0 in \`trusted\`, alles frei.

So sähe eine gehärtete Zuordnung aus:

\`\`\`
firewall-cmd --permanent --zone=public --add-service=https
firewall-cmd --permanent --zone=public --remove-service=ssh
firewall-cmd --permanent --zone=internal --add-source=192.0.2.0/24
\`\`\`

Die Quelle \`192.0.2.0/24\` landet so in der Zone internal, in der SSH freigegeben ist. Alle anderen treffen auf public.

Typischer Grund für trusted: Bei der Inbetriebnahme hat etwas nicht funktioniert, und statt die fehlende Freigabe zu suchen, wurde alles geöffnet.`,
                    finding: { level: 'BEFUND', text: 'eth0 ist der Zone `trusted` zugeordnet, target `ACCEPT`. firewalld läuft, filtert aber nichts. Standard auf SLES ist die Zone `public` mit Freigabe nur für ssh und dhcpv6-client. So sind SSH, nginx und PostgreSQL aus jedem Netz erreichbar.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'SSH',
            intro: 'Port 22 ist offen für alle. Das Betriebsteam schreibt, SSH sei gehärtet. Du prüfst, was wirklich gilt.',
            steps: [
                {
                    id: 's19', type: 'cmd', xp: 25,
                    prompt: 'Schau dir zuerst an, was in der Hauptkonfiguration des SSH-Servers steht.',
                    commands: [/^(cat|less|more) \/etc\/ssh\/sshd_config$/i],
                    near: [
                        { match: /^(cat|less|more) \/etc\/ssh\/ssh_config$/i, output: '# Einstellungen für ausgehende Verbindungen (Client)', note: 'Das ist die Datei für den SSH-Client. Gesucht ist die des Servers, also mit d für Daemon.' },
                        { match: /^grep .* \/etc\/ssh\/sshd_config$/i, output: 'PermitRootLogin no\nPasswordAuthentication no\nPermitEmptyPasswords no', note: 'Gefiltert sieht es gut aus. Lies die ganze Datei, sonst übersiehst du Zeilen, die nicht passen.' }
                    ],
                    hint: 'Die Server-Konfiguration liegt in /etc/ssh und heißt wie der Dienst, sshd, mit der Endung _config.',
                    hint2: 'cat /etc/ssh/sshd_config',
                    deepDive: `### 1. tl;dr
\`/etc/ssh/sshd_config\` ist die Hauptdatei des SSH-Servers. Sie zeigt, was der Admin hineingeschrieben hat, aber nicht unbedingt, was am Ende gilt.
---
> **Tux-Ansage:** sshd_config ist der Server, ssh_config der Client. Ein d Unterschied, zwei Welten.
---
### 2. Deep Dive
Zeilen mit \`#\` am Anfang sind auskommentiert. Dort steht meist der eingebaute Standardwert, aktiv ist er trotzdem, solange nichts anderes gesetzt wird.

Achte auf die \`Include\`-Zeile. Sie lädt weitere Dateien, typischerweise aus \`/etc/ssh/sshd_config.d/\`. Die Hauptdatei allein ist deshalb nur die halbe Wahrheit.

Die Datei ist meist für alle lesbar, dafür brauchst du kein root.`,
                    display: 'cat /etc/ssh/sshd_config',
                    output: OUT.sshdConfig,
                    note: 'Sieht gehärtet aus: PermitRootLogin no, PasswordAuthentication no, PermitEmptyPasswords no. Aber ganz oben steht eine Include-Zeile, die weitere Dateien lädt.'
                },
                {
                    id: 's10', type: 'cmd', xp: 25,
                    prompt: 'Die Hauptdatei zeigt nur, was dort steht, und lädt über Include weitere Dateien nach. Lass dir von sshd selbst die Werte ausgeben, die tatsächlich gelten.',
                    commands: [/^(\/usr\/sbin\/)?sshd -T$/i],
                    root: 'sshd: no hostkeys available -- exiting.',
                    near: [
                        { match: /^(cat|less|more) \/etc\/ssh\/sshd_config$/i, output: OUT.sshdConfig, note: 'Sieht gehärtet aus. Aber oben steht eine Include-Zeile. Was gilt am Ende wirklich? Frag sshd selbst.' },
                        { match: /^ls( -[a-z]+)? \/etc\/ssh\/sshd_config\.d\/?$/i, output: '50-betrieb.conf', note: 'Eine Datei vom Betriebsteam. Was davon am Ende gilt, zeigt sshd mit seinem Testmodus.' },
                        { match: /^(cat|less|more) \/etc\/ssh\/sshd_config\.d\/50-betrieb\.conf$/i, output: OUT.dropIn, note: 'Gefunden. Welcher Wert am Ende gewinnt, zeigt sshd selbst mit seinem Testmodus.' }
                    ],
                    hint: 'sshd hat einen erweiterten Testmodus, der die komplette wirksame Konfiguration ausgibt. Die Option ist ein großes T.',
                    hint2: 'sudo sshd -T.',
                    deepDive: `### 1. tl;dr
\`sshd -T\` liest alle Konfigurationsdateien so, wie der Dienst es beim Start tut, und gibt die wirksamen Werte aus, klein geschrieben. Das ist die einzige Ausgabe, der du bei SSH trauen kannst.
---
> **Tux-Ansage:** Die Hauptdatei ist die Visitenkarte. sshd -T ist der Ausweis.
---
### 2. Deep Dive
sshd liest seine Konfiguration von oben nach unten, und bei den meisten Optionen gilt der **erste** Treffer. Steht oben eine Include-Zeile, werden diese Dateien zuerst gelesen:

\`\`\`
Include /etc/ssh/sshd_config.d/*.conf
\`\`\`

Was in \`sshd_config.d/\` steht, gewinnt also gegen alles, was weiter unten in der Hauptdatei folgt. Die Dateien werden alphabetisch gelesen, \`10-…\` vor \`50-…\`.

\`-T\` braucht root, weil sshd die Host-Schlüssel lesen will. Ohne root bricht es ab.

Gezielt filtern:

\`\`\`
sudo sshd -T | grep -E 'permit|password'
\`\`\``,
                    display: 'sudo sshd -T',
                    output: OUT.sshdT,
                    note: 'permitrootlogin no ist gut. Aber passwordauthentication yes und permitemptypasswords yes, obwohl die Hauptdatei eben no gesagt hat.'
                },
                {
                    id: 's11', type: 'finding', xp: 50, ref: 's10',
                    prompt: 'Vergleiche die wirksamen Werte mit dem Standard von OpenSSH. Was ist hier das kritischste Problem?',
                    choices: [
                        'permitrootlogin no, root muss sich für Notfälle anmelden können.',
                        'permitemptypasswords yes: Konten ohne Passwort dürfen sich anmelden. Eine Datei in sshd_config.d überschreibt die Härtung der Hauptdatei.',
                        'x11forwarding no, damit funktioniert die Fernwartung nicht.',
                        'Port 22 ist nicht verändert.'
                    ],
                    correct: 1,
                    keywords: [['permitemptypasswords', 'empty', 'leer', 'ohne passwort', 'kein passwort'], ['yes', 'erlaubt', 'überschr', 'ueberschr', 'sshd_config.d', 'drop-in', 'dropin', 'include', 'betrieb']],
                    hint: 'Welche Einstellung erlaubt eine Anmeldung, bei der man gar kein Passwort eintippt? Und woher kommt ihr Wert?',
                    hint2: 'permitemptypasswords yes stammt aus /etc/ssh/sshd_config.d/50-betrieb.conf. Die Hauptdatei sagt no, aber die Drop-in-Datei wird zuerst gelesen.',
                    deepDive: `### 1. tl;dr
\`PermitEmptyPasswords yes\` erlaubt die SSH-Anmeldung für Konten ohne Passwort. Standard ist \`no\`. Der Wert kommt aus \`50-betrieb.conf\` in \`sshd_config.d\` und überschreibt die saubere Hauptdatei, zusammen mit \`PasswordAuthentication yes\`.
---
> **Tux-Ansage:** „Temporär“ ist das langlebigste Wort in jeder Konfigurationsdatei.
---
### 2. Deep Dive
Die Werte im Vergleich, jeweils Standard, gehärtet und hornet-cop:

- **PermitRootLogin:** prohibit-password, gehärtet no, hier no. Härtung.
- **PasswordAuthentication:** yes, gehärtet no, hier yes. Die Hauptdatei sagt no, die Drop-in-Datei gewinnt.
- **PermitEmptyPasswords:** no, gehärtet no, hier **yes**. Schlechter als der Standard.
- **X11Forwarding:** no, gehärtet no, hier no.

Fett heißt: schlechter als der Standard. Das ist der Befund.

Die Lehre für jedes Audit: Nie nur die Hauptdatei lesen. Wer prüft, schaut auf die wirksamen Werte und sucht danach die Datei, aus der sie kommen:

\`\`\`
sudo grep -ri permitempty /etc/ssh/
\`\`\`

Der Kommentar „vor Abnahme entfernen“ in der Datei zeigt: Das war als Übergangslösung gedacht und ist geblieben.`,
                    finding: { level: 'BEFUND', text: '`/etc/ssh/sshd_config.d/50-betrieb.conf` setzt `PermitEmptyPasswords yes` und `PasswordAuthentication yes` und überschreibt damit die gehärtete Hauptdatei. Standard für PermitEmptyPasswords ist `no`. Konten ohne Passwort können sich per SSH anmelden. Gut: `PermitRootLogin no`.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Konten und Rechte',
            intro: 'Laut Inbetriebnahmeprotokoll hat das Betriebsteam in /etc/sudoers.d/ die Gruppe wheel für sudo freigeschaltet. Wer steckt darin, und wie sind diese Konten geschützt?',
            steps: [
                {
                    id: 's12', type: 'cmd', xp: 25,
                    prompt: 'Lass dir die Mitglieder der Gruppe wheel anzeigen.',
                    commands: [/^getent group wheel$/i, /^grep (-[a-z]+ )?['"]?\^?wheel:?['"]? \/etc\/group$/i],
                    near: [
                        { match: /^getent group (sudo|admin)$/i, output: '', note: 'Diese Gruppe gibt es auf SUSE nicht. Hier heißt die Admin-Gruppe wie auf RHEL.' },
                        { match: /^cat \/etc\/group$/i, output: 'root:x:0:\n...\nwheel:x:497:johndoe,cop-ops\n...', note: 'Steht drin, aber suchen musst du selbst. Gezielter geht es mit getent und dem Gruppennamen.' }
                    ],
                    hint: 'getent fragt Gruppen ab. Der Gruppenname steht in der Aufgabe.',
                    hint2: 'getent group wheel.',
                    deepDive: `### 1. tl;dr
Auf SUSE heißt die Admin-Gruppe \`wheel\`. Anders als auf Debian gibt sie aber **nicht automatisch** sudo-Rechte: Die passende Zeile in \`/etc/sudoers\` ist im Standard auskommentiert. Erst eine Regel wie hier vom Betriebsteam macht jedes Mitglied zu root.
---
> **Tux-Ansage:** Gleicher Name, andere Wirkung. Lies immer auch die Regel, nicht nur die Gruppe.
---
### 2. Deep Dive
Die Admin-Gruppe je Familie:

- **Debian, Ubuntu:** \`sudo\`, im Standard aktiv.
- **RHEL:** \`wheel\`, im Standard aktiv.
- **SUSE:** \`wheel\`, im Standard **auskommentiert**. Stattdessen gilt \`ALL ALL=(ALL) ALL\` mit \`targetpw\`.

Die Regel des Betriebsteams findest du so:

\`\`\`
sudo grep -r wheel /etc/sudoers /etc/sudoers.d/
\`\`\`

Steht dort \`%wheel ALL=(ALL) ALL\`, fragt sudo nach dem eigenen Passwort des Mitglieds, nicht nach dem von root. Mit \`NOPASSWD:\` fragt es gar nicht.`,
                    display: 'getent group wheel',
                    output: OUT.groupWheel,
                    note: 'Zwei Mitglieder: johndoe und cop-ops. Der zweite Name gehört keiner Person.'
                },
                {
                    id: 's13', type: 'finding', xp: 50, ref: 's12',
                    prompt: 'Wer gehört nicht in diese Gruppe, und warum?',
                    choices: [
                        'johndoe, persönliche Konten dürfen auf SUSE nie in wheel.',
                        'Die GID 497 ist zu niedrig für eine Admin-Gruppe.',
                        'cop-ops ist ein Sammelkonto, das keiner Person gehört. Wer es benutzt, wird root, und im Log steht kein Name.',
                        'Kein Problem, zwei Admins sind üblich.'
                    ],
                    correct: 2,
                    keywords: [['cop-ops', 'sammel', 'gruppenkonto', 'geteilt', 'gemeinsam', 'shared', 'keine person', 'nicht persönlich', 'unpersönlich']],
                    hint: 'Welches der beiden Konten lässt sich keinem Menschen zuordnen?',
                    hint2: 'cop-ops ist ein Betriebskonto, das sich mehrere teilen. Wer damit root wird, bleibt anonym.',
                    deepDive: `### 1. tl;dr
\`cop-ops\` ist ein Sammelkonto in der Gruppe wheel. Mehrere Menschen teilen sich die Anmeldung, und jeder wird damit root. Wer was getan hat, lässt sich später nicht mehr feststellen.
---
> **Tux-Ansage:** Ein Schlüssel für alle heißt: Wenn etwas fehlt, war es keiner.
---
### 2. Deep Dive
Sammelkonten verstoßen gegen zwei Grundregeln:

- **Zurechenbarkeit:** Jede Aktion muss einer Person zugeordnet werden können. Im Log steht nur \`cop-ops\`.
- **Entzug:** Verlässt jemand das Team, müsste das Passwort für alle geändert werden. Das passiert selten.

Die saubere Lösung:

- **Persönliche Konten** für jeden Betreuer, jeweils in wheel.
- **Dienstkonten** ohne Login-Shell und ohne Admin-Rechte, nur für Programme.

Wer das Konto zuletzt benutzt hat, zeigt:

\`\`\`
last cop-ops | head
\`\`\`

Wie das Konto geschützt ist, prüfst du im nächsten Schritt.`,
                    finding: { level: 'BEFUND', text: 'Das Sammelkonto `cop-ops` ist Mitglied der Gruppe `wheel`, die per Regel in `/etc/sudoers.d/` sudo-Rechte bekommt. Mehrere Personen teilen sich damit root, Aktionen sind keiner Person zuzuordnen.' }
                },
                {
                    id: 's14', type: 'cmd', xp: 25,
                    prompt: 'Wie ist cop-ops geschützt? Lass dir den Passwortstatus des Kontos anzeigen, ohne die Hashes auszugeben.',
                    commands: [/^passwd (-S|--status) cop-ops$/i],
                    root: 'passwd: Permission denied.',
                    near: [
                        { match: /^(cat|less|more) \/etc\/shadow$/i, output: 'Abgebrochen: Bitte keine Hashes ausgeben. Gesucht ist nur der Status des Kontos.', note: 'Den Inhalt brauchst du nicht. passwd kann den Status eines Kontos kurz zusammenfassen.' },
                        { match: /^getent shadow cop-ops$/i, output: 'Abgebrochen: Bitte keine Einträge aus shadow ausgeben. Gesucht ist nur der Status des Kontos.', note: 'Nah dran, aber passwd fasst den Status in einer Zeile zusammen.' },
                        { match: /^chage -l cop-ops$/i, output: 'Last password change\t\t\t\t\t: Nov 28, 2026\nPassword expires\t\t\t\t\t: never\nPassword inactive\t\t\t\t\t: never\nAccount expires\t\t\t\t\t\t: never\nMinimum number of days between password change\t\t: 0\nMaximum number of days between password change\t\t: 99999\nNumber of days of warning before password expires\t: 7', note: 'chage zeigt Laufzeiten. Ob überhaupt ein Passwort gesetzt ist, verrät es nicht. Das kann passwd.' },
                        { match: /^getent passwd cop-ops$/i, output: 'cop-ops:x:1002:100:Lagebild Betrieb:/home/cop-ops:/bin/bash', note: 'Ein normales Konto mit Login-Shell. Das x verweist nur auf shadow. Den Passwortstatus zeigt passwd.' }
                    ],
                    hint: 'passwd ändert nicht nur Passwörter. Eine Option zeigt den Status, auf Englisch „status“, als großes S.',
                    hint2: 'sudo passwd -S cop-ops.',
                    deepDive: `### 1. tl;dr
\`passwd -S\` fasst den Passwortstatus eines Kontos in einer Zeile zusammen, ohne den Hash zu zeigen. Das zweite Feld ist entscheidend: \`P\`, \`L\` oder \`NP\`.
---
> **Tux-Ansage:** Du musst den Schlüssel nicht sehen, um zu wissen, ob die Tür überhaupt ein Schloss hat.
---
### 2. Deep Dive
Die Zeile liest du so:

\`\`\`
cop-ops NP 11/28/2026 0 99999 7 -1
name     |  |          | |     | +-- Tage bis Sperre nach Ablauf
         |  |          | |     +---- Warnung vor Ablauf
         |  |          | +---------- höchstes Alter in Tagen
         |  |          +------------ Mindestalter in Tagen
         |  +----------------------- letzte Änderung
         +-------------------------- Status
\`\`\`

Der Status:

- **P:** Passwort gesetzt.
- **L:** Konto gesperrt, typisch für Dienstkonten.
- **NP:** kein Passwort. Das Feld in shadow ist leer.

Für andere Konten braucht \`passwd -S\` root. Alle Konten auf einmal:

\`\`\`
sudo passwd -Sa
\`\`\``,
                    display: 'sudo passwd -S cop-ops',
                    output: OUT.passwdS,
                    note: 'NP: Das Konto cop-ops hat kein Passwort.'
                },
                {
                    id: 's15', type: 'finding', xp: 50, ref: 's14',
                    prompt: 'Was bedeutet dieser Status zusammen mit dem, was du über SSH weißt?',
                    choices: [
                        'Das Konto ist gesperrt, niemand kann sich damit anmelden.',
                        'Das Passwort läuft nie ab, das ist das Hauptproblem.',
                        'cop-ops hat kein Passwort. Da SSH leere Passwörter erlaubt, kommt jeder ohne Passwort als cop-ops auf den Host.',
                        'Kein Problem, ohne Passwort ist kein Login möglich.'
                    ],
                    correct: 2,
                    keywords: [['np', 'kein passwort', 'ohne passwort', 'leer', 'empty', 'no password'], ['ssh', 'permitempty', 'anmeld', 'login', 'einlog']],
                    reject: ['kein problem', 'kein login'],
                    hint: 'Was heißt NP, und welche SSH-Einstellung hast du gerade gefunden?',
                    hint2: 'NP heißt: leeres Passwort. PermitEmptyPasswords yes heißt: SSH nimmt das an.',
                    deepDive: `### 1. tl;dr
\`cop-ops\` hat kein Passwort (\`NP\`), und SSH erlaubt leere Passwörter. Wer den Kontonamen kennt, ist drin. Standard auf SLES: Neue Konten bekommen ein Passwort oder bleiben gesperrt (\`L\`), und SSH lehnt leere Passwörter ab.
---
> **Tux-Ansage:** Zwei kleine Nachlässigkeiten ergeben zusammen eine offene Tür.
---
### 2. Deep Dive
Einzeln wären beide Befunde schon schlecht. Zusammen bilden sie eine Kette:

- **Konto ohne Passwort:** Das Feld in \`/etc/shadow\` ist leer.
- **PermitEmptyPasswords yes:** sshd reicht das leere Passwort weiter.
- **PAM:** Ob es am Ende klappt, entscheidet \`pam_unix\`. Mit der Option \`nullok\` nimmt es leere Passwörter an.

Die PAM-Gegenprobe:

\`\`\`
grep nullok /etc/pam.d/common-auth
\`\`\`

Auf hornet-cop liefert sie einen Treffer. Damit ist die Kette geschlossen.

Ein Konto ohne Passwort darf es auf einem Server nicht geben. Entweder ein Passwort setzen und Schlüssel verwenden, oder das Konto sperren:

\`\`\`
passwd -l cop-ops
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Das Konto `cop-ops` hat kein Passwort (`passwd -S`: `NP`). Zusammen mit `PermitEmptyPasswords yes` in SSH und `nullok` in PAM kann sich jeder ohne Passwort als cop-ops anmelden. Standard ist ein gesetztes Passwort oder ein gesperrtes Konto.' }
                }
            ]
        },
        {
            id: 't6',
            title: 'Härtung',
            intro: 'Zum Schluss die Schutzschicht, die auf SLES 15 Dienste auch nach einem Einbruch noch einhegt: AppArmor.',
            steps: [
                {
                    id: 's16', type: 'cmd', xp: 25,
                    prompt: 'Ist AppArmor aktiv, und in welchem Modus laufen die Profile?',
                    commands: [/^aa-status( --verbose)?$/i, /^apparmor_status$/i],
                    root: 'You do not have enough privilege to read the profile set.',
                    near: [
                        { match: /^aa-enabled$/i, output: 'Yes', note: 'AppArmor ist eingeschaltet. In welchem Modus die Profile laufen, zeigt aa-status.' },
                        { match: /^systemctl (status|is-active|is-enabled) apparmor(\.service)?$/i, output: 'active', note: 'Der Dienst läuft. Ob die Profile auch etwas blockieren, zeigt erst aa-status.' }
                    ],
                    hint: 'Das Werkzeug beginnt mit der Abkürzung für AppArmor und fragt nach dem Status.',
                    hint2: 'sudo aa-status.',
                    deepDive: `### 1. tl;dr
\`aa-status\` zeigt, wie viele Profile geladen sind und in welchem Modus. Nur **enforce** blockiert. **complain** schreibt Verstöße bloß ins Protokoll.
---
> **Tux-Ansage:** Ein Wachhund, der nur bellt und nie zubeißt, ist eine Alarmanlage.
---
### 2. Deep Dive
Die Modi:

- **enforce:** Verstöße werden blockiert und protokolliert.
- **complain:** Verstöße werden nur protokolliert.
- **unconfined:** kein Profil, keine Grenze.

Die Ausgabe hat zwei Teile:

- **profiles:** was geladen ist, egal ob das Programm läuft.
- **processes:** laufende Programme, für die ein Profil gilt.

Auf SLES 15 ist AppArmor der Standard, ab SLES 16 übernimmt SELinux. Die Profile liegen in \`/etc/apparmor.d/\`. Den Modus eines Profils ändert man mit \`aa-enforce\` oder \`aa-complain\`.`,
                    display: 'sudo aa-status',
                    output: OUT.aa,
                    note: 'AppArmor ist geladen, aber alle zehn Profile stehen auf complain. Kein einziges blockiert etwas.'
                },
                {
                    id: 's17', type: 'finding', xp: 50, ref: 's16',
                    prompt: 'Vergleiche den Zustand mit dem Standard auf SLES 15. Was ist hier das Problem?',
                    choices: [
                        'AppArmor ist nicht geladen.',
                        'Zehn Profile sind zu wenig, SLES braucht mindestens fünfzig.',
                        'Alle Profile laufen nur im Modus complain. Verstöße werden protokolliert, aber nicht blockiert. Standard ist enforce.',
                        'Kein Problem, complain ist der sicherere Modus.'
                    ],
                    correct: 2,
                    keywords: [['complain', 'beschwer', 'nur protokoll', 'nur log', 'blockiert nicht', 'nicht blockiert', 'nicht im enforce', 'sollte enforce', 'auf enforce', 'kein enforce', '0 profiles are in enforce', 'nicht erzwungen']],
                    reject: ['kein problem', 'complain ist der sicherere', 'complain ist sicherer'],
                    hint: 'Wie viele Profile stehen auf enforce, und wie viele auf complain?',
                    hint2: '0 in enforce, 10 in complain. AppArmor schaut nur zu.',
                    deepDive: `### 1. tl;dr
AppArmor läuft, aber alle Profile stehen auf \`complain\`. Standard auf SLES 15 ist \`enforce\` für die mitgelieferten Profile. Hier wurde die Schutzschicht also auf Zuschauen herabgestuft, auch für nginx und PostgreSQL.
---
> **Tux-Ansage:** Schlimmer als kein Schutz ist ein Schutz, der im Bericht als vorhanden zählt.
---
### 2. Deep Dive
complain hat einen legitimen Zweck: ein neues Profil ausprobieren, Verstöße sammeln und das Profil danach anpassen. Das gilt für ein einzelnes Programm und eine begrenzte Zeit.

Auf hornet-cop stehen alle Profile auf complain, auch die von SUSE mitgelieferten. Das spricht dafür, dass jemand pauschal umgestellt hat, zum Beispiel so:

\`\`\`
aa-complain /etc/apparmor.d/*
\`\`\`

Was in der Zwischenzeit geloggt wurde, zeigt:

\`\`\`
sudo grep 'apparmor="ALLOWED"' /var/log/audit/audit.log | tail
\`\`\`

\`ALLOWED\` heißt: Das wäre blockiert worden, wurde aber durchgelassen. Diese Zeilen sind genau die Verstöße, die enforce verhindert hätte.`,
                    finding: { level: 'BEFUND', text: 'AppArmor ist geladen, aber alle 10 Profile laufen im Modus `complain`, 0 in `enforce`. Standard auf SLES 15 ist enforce. nginx und PostgreSQL werden nur beobachtet, nicht begrenzt.' }
                }
            ]
        },
        {
            id: 't7',
            title: 'Bewertung',
            intro: '13:59 Uhr. Noch eine Minute bis zum Angriffsfenster. Kessler will wissen: Welche Tür muss zuerst zu?',
            steps: [
                {
                    id: 's18', type: 'finding', xp: 100,
                    prompt: 'Über welchen Weg kommt ein Angreifer von außen am schnellsten zu root auf hornet-cop?',
                    choices: [
                        'SSH als cop-ops: kein Passwort, leere Passwörter erlaubt, eth0 in der Zone trusted, und wheel gibt sudo.',
                        'PostgreSQL auf Port 5432',
                        'Die fehlenden Sicherheitspatches',
                        'AppArmor im Modus complain'
                    ],
                    correct: 0,
                    keywords: [['cop-ops', 'leer', 'kein passwort', 'ohne passwort', 'permitempty', 'empty'], ['ssh', 'wheel', 'sudo', 'root']],
                    hint: 'Welcher Weg braucht weder ein Passwort noch eine bekannte Lücke?',
                    hint2: 'PostgreSQL führt zu den Daten, die Patches brauchen einen passenden Exploit, AppArmor wirkt erst nach dem Einbruch. Bleibt ein Konto, das gar nichts verlangt.',
                    deepDive: `### 1. tl;dr
Der kürzeste Weg ist eine Kette aus vier Befunden: Port 22 ist durch die Zone trusted offen, SSH lässt leere Passwörter zu, cop-ops hat keins, und wheel gibt sudo. Ein Angreifer braucht nur den Kontonamen.
---
> **Tux-Ansage:** Kein Befund allein hätte gereicht. Zusammen sind sie eine Rolltreppe zu root.
---
### 2. Deep Dive
Für die Reihenfolge im Bericht zählen zwei Fragen:

- **Erreichbarkeit:** Wie leicht kommt ein Angreifer an den Startpunkt?
- **Wirkung:** Wie weit kommt er von dort?

So ordnen sich die Befunde von hornet-cop ein:

- **cop-ops ohne Passwort per SSH, mit sudo über wheel:** aus dem Netz erreichbar, führt direkt zu root. Priorität 1.
- **Zone trusted:** öffnet alle Ports und verschärft jeden anderen Befund.
- **PostgreSQL auf 0.0.0.0:** führt zu den Daten des Lagebilds.
- **SP3 ohne Support, Patches fehlen:** bekannte Lücken bleiben dauerhaft offen.
- **AppArmor nur complain:** wirkt erst nach dem Einbruch.

Jedes Glied der Kette zu schließen, reicht schon. Am schnellsten vor 14:00: \`50-betrieb.conf\` entfernen, \`cop-ops\` sperren, eth0 in die Zone public. Alles Weitere gehört als Auflage in den Bericht an die Manöverleitung.
---
### 3. Schaubild
\`\`\`
Netz --> eth0 (Zone trusted) --> :22 sshd
     --> cop-ops, leeres Passwort erlaubt
     --> wheel --> sudo --> root
Netz --> :5432 postgres ---------> Daten
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Kürzester Weg: eth0 in Zone `trusted`, SSH mit `PermitEmptyPasswords yes`, Konto `cop-ops` ohne Passwort, Mitglied in `wheel` mit sudo. Priorität 1 vor dem Angriffsfenster: Drop-in `50-betrieb.conf` entfernen, cop-ops sperren, eth0 in die Zone public.' }
                }
            ]
        }
    ]
};
