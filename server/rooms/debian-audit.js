// Geführter Raum "Debian-Audit: Mission Facettenauge".
// Fiktiver Host, fiktives System, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
//
// Aufbau: tasks[] mit steps[] in fester Reihenfolge. Drei Schritt-Arten:
//   cmd     – das passende Kommando eintippen. commands: RegExp-Liste, geprüft ohne führendes "sudo".
//             near: plausible, aber nicht gesuchte Kommandos mit echter Ausgabe und Hinweis.
//             root: Ausgabe – Kommando braucht root-Rechte. Ohne kommt nur diese Ausgabe als Fehler.
//   dialog  – ein Skript starten und seine Fragen beantworten. rounds[]: ask (Frage, fehlt beim Startkommando),
//             show (Musterantwort, '' = Enter), accept (RegExp-Liste, sudo wird nicht entfernt), out (Ausgabe danach),
//             near wie bei cmd. Der gelöste Verlauf entsteht aus den Runden.
//   finding – "Was ist hier das Problem?". Stufe leicht: choices + correct (Index),
//             mittel/schwer: Freitext, jede Gruppe in keywords braucht mindestens einen Treffer,
//             reject (optional): Aussagen, die eine Antwort falsch machen.
// finding.level: BEFUND | PRÜFEN | OK – Härtung immer als Abweichung vom Standardwert beschreiben.

// Optionen von ss/netstat: t, l und p müssen vorkommen, einzeln, zusammengeschrieben oder lang
const ssOpt = (c, long) => `(?=(?: \\S+)* (?:-[a-z0-9]*${c}[a-z0-9]*|--(?:${long}))(?: |$))`;
const SS_ARGS = '(?: (?:-[a-z0-9]+|--[a-z-]+))+$';

const OUT = {
    sudoL: String.raw`Matching Defaults entries for wartung on hornet-sn03:
    env_reset, mail_badpass,
    secure_path=/usr/local/sbin\:/usr/local/bin\:/usr/sbin\:/usr/bin\:/sbin\:/bin,
    use_pty

User wartung may run the following commands on hornet-sn03:
    (ALL : ALL) ALL`,

    osRelease: String.raw`PRETTY_NAME="Debian GNU/Linux 11 (bullseye)"
NAME="Debian GNU/Linux"
VERSION_ID="11"
VERSION="11 (bullseye)"
VERSION_CODENAME=bullseye
ID=debian
HOME_URL="https://www.debian.org/"
SUPPORT_URL="https://www.debian.org/support"
BUG_REPORT_URL="https://bugs.debian.org/"`,

    upgradable: String.raw`Listing... Done
libssl1.1/oldoldstable-security 1.1.1w-0+deb11u2 amd64 [upgradable from: 1.1.1n-0+deb11u4]
linux-image-amd64/oldoldstable-security 5.10.237-1 amd64 [upgradable from: 5.10.162-1]
openssh-client/oldoldstable-security 1:8.4p1-5+deb11u5 amd64 [upgradable from: 1:8.4p1-5+deb11u1]
openssh-server/oldoldstable-security 1:8.4p1-5+deb11u5 amd64 [upgradable from: 1:8.4p1-5+deb11u1]
sudo/oldoldstable-security 1.9.5p2-3+deb11u2 amd64 [upgradable from: 1.9.5p2-3+deb11u1]`,

    eol: String.raw`eolstat · Debian

ZWEIG   STATUS                   SUPPORT BIS   LETZTE VERSION
13      Voller Support           09.08.2028    13.7
12      Nur Sicherheitsupdates   30.06.2028    12.15
11      Nur erweiterter Support  30.06.2031    11.11
10      Nur erweiterter Support  30.06.2029    10.13

Erweiterter Support: Patches nur über Zusatzprogramm.
Gefährdung mittel – nur mit Vertrag/Abo.`,

    ss: String.raw`State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
LISTEN 0      128          0.0.0.0:22         0.0.0.0:*     users:(("sshd",pid=611,fd=3))
LISTEN 0      511          0.0.0.0:443        0.0.0.0:*     users:(("nginx",pid=702,fd=6))
LISTEN 0      4096       127.0.0.1:9000       0.0.0.0:*     users:(("sensor-ctl",pid=845,fd=7))
LISTEN 0      80           0.0.0.0:3306       0.0.0.0:*     users:(("mariadbd",pid=733,fd=21))
LISTEN 0      4096         0.0.0.0:111        0.0.0.0:*     users:(("rpcbind",pid=498,fd=4))
LISTEN 0      128             [::]:22            [::]:*     users:(("sshd",pid=611,fd=4))`,

    nft: String.raw`table inet filter {
	chain input {
		type filter hook input priority filter; policy accept;
	}

	chain forward {
		type filter hook forward priority filter; policy accept;
	}

	chain output {
		type filter hook output priority filter; policy accept;
	}
}`,

    sshd: String.raw`# This is the sshd server system-wide configuration file.  See
# sshd_config(5) for more information.

Include /etc/ssh/sshd_config.d/*.conf

#Port 22
#ListenAddress 0.0.0.0

# Authentication:
#LoginGraceTime 2m
PermitRootLogin yes
#StrictModes yes
#MaxAuthTries 6

#PubkeyAuthentication yes

# To disable tunneled clear text passwords, change to no here!
PasswordAuthentication yes
#PermitEmptyPasswords no

KbdInteractiveAuthentication no
UsePAM yes

X11Forwarding yes
PrintMotd no

AcceptEnv LANG LC_*
Subsystem	sftp	/usr/lib/openssh/sftp-server`,

    groupSudo: 'sudo:x:27:johndoe,deploy,svc-sensor',

    shadow: '-rw-r--r-- 1 root shadow 1342 Nov 28 16:41 /etc/shadow',

    aa: 'apparmor module is not loaded.',

    cmdline: 'BOOT_IMAGE=/boot/vmlinuz-5.10.0-20-amd64 root=UUID=4b1e2c7a-9d3f-4e58-a6b0-1c8f2d7e5a93 ro quiet apparmor=0'
};

module.exports = {
    id: 'debian-audit',
    title: 'Debian-Audit: Mission Facettenauge',
    summary: 'Manöver STAHLREGEN, Nacht eins: Das Red Team sitzt auf einem Sensorknoten des Drohnenabwehrsystems HORNISSE. Alle Sensoren laufen mit demselben Debian-Image. Du hast zehn Minuten, um den Weg hinein zu finden.',
    group: 'os',
    team: 'red',
    nav: 'debian',
    mission: 'facettenauge',
    difficulty: 'Einsteiger',
    timeLimitMin: 10,
    host: 'hornet-sn03',
    user: 'wartung',
    // ASCII-Banner für Raumliste und Einsatzbeschreibung, höchstens 60 Zeichen breit
    banner: String.raw`
██████╗ ███████╗██████╗ ██╗ █████╗ ███╗   ██╗
██╔══██╗██╔════╝██╔══██╗██║██╔══██╗████╗  ██║
██║  ██║█████╗  ██████╔╝██║███████║██╔██╗ ██║
██║  ██║██╔══╝  ██╔══██╗██║██╔══██║██║╚██╗██║
██████╔╝███████╗██████╔╝██║██║  ██║██║ ╚████║
╚═════╝ ╚══════╝╚═════╝ ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝

╔═════════════════════════════════════════════════╗
║  RED TEAM // AUFTRAG R-01           [ GEHEIM ]  ║
╠═════════════════════════════════════════════════╣
║  Von       Varga, Red Team                      ║
║  Betreff   Zugang Sensorknoten SN-03            ║
║  Host      hornet-sn03                          ║
║  Fenster   bis 00:00 (Wachwechsel Blue)         ║
║  Auftrag   AUFKLÄRUNG // MISSION FACETTENAUGE   ║
╚═════════════════════════════════════════════════╝`,
    // Abschluss: Badge und Schluss-Banner, gespiegelt zum Banner am Anfang
    finale: {
        badge: 'Späher',
        banner: String.raw`
██████╗ ███████╗██████╗ ██╗ █████╗ ███╗   ██╗
██╔══██╗██╔════╝██╔══██╗██║██╔══██╗████╗  ██║
██║  ██║█████╗  ██████╔╝██║███████║██╔██╗ ██║
██║  ██║██╔══╝  ██╔══██╗██║██╔══██║██║╚██╗██║
██████╔╝███████╗██████╔╝██║██║  ██║██║ ╚████║
╚═════╝ ╚══════╝╚═════╝ ╚═╝╚═╝  ╚═╝╚═╝  ╚═══╝

╔═════════════════════════════════════════════════╗
║  RED TEAM // AUFTRAG R-01         [ ERLEDIGT ]  ║
╠═════════════════════════════════════════════════╣
║  An        Varga, Red Team                      ║
║  Betreff   Aufklärung Sensorknoten              ║
║  Host      hornet-sn03                          ║
║  Status    Bericht an Manöverleitung            ║
║  Auftrag   MISSION FACETTENAUGE // ERFÜLLT      ║
║  Badge     SPÄHER                               ║
╚═════════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Montag, 23:48 Uhr. Manöver STAHLREGEN, Nacht eins. Im Container des Red Teams riecht es nach kaltem Kaffee.',
            'Varga vom Red Team schiebt dir einen Zettel hin: Über ein vergessenes Wartungskonto sind wir auf Sensorknoten SN-03 des Drohnenabwehrsystems HORNISSE. Alle vierzig Sensoren laufen mit demselben Debian-Image. Was hier offen ist, ist überall offen.',
            'Das Wartungskonto hat sudo-Rechte. Um 00:00 ist Wachwechsel beim Blue Team, dann schaut jemand frisch auf die Logs. Bis dahin will Varga wissen: Über welchen Weg nehmen wir morgen alle Sensoren?'
        ],
        mission: 'Kläre auf, wie gut der Sensorknoten wirklich geschützt ist. Finde die kritischsten Abweichungen vom sicheren Zustand und sag am Ende, über welchen Weg das Red Team von außen am schnellsten zu root kommt.',
        rules: [
            'Manöverregel: nur aufklären. Nichts installieren, nichts ändern, nichts ausnutzen, keine Dienste neu starten.',
            'Jede Beobachtung wird am Standardwert von Debian gemessen. Ein Befund ist eine Abweichung zum Schlechteren, Härtung eine Abweichung zum Besseren.',
            'Die Schritte schalten sich der Reihe nach frei. Erst orientieren, dann bewerten.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Ankommen',
            intro: 'Du bist eingeloggt. Bevor du irgendetwas bewertest, klärst du drei Dinge: Was darfst du, welches System ist das, und wie aktuell ist es?',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Was darf dein Konto eigentlich? Lass dir deine sudo-Rechte anzeigen.',
                    commands: [/^sudo (-l|--list|-ll)$/i, /^(-l|--list|-ll)$/i],
                    hint: 'sudo hat eine Option, die nur auflistet und nichts ausführt. Sie steht für „list“.',
                    hint2: 'Schreib sudo, ein Leerzeichen, einen Bindestrich und ein kleines L.',
                    deepDive: `### 1. tl;dr
\`sudo -l\` listet, was dein Konto per sudo ausführen darf, ohne etwas auszuführen. \`(ALL : ALL) ALL\` heißt: jeder Befehl als jeder Benutzer und jede Gruppe.
---
> **Tux-Ansage:** Wer prüft, schaut zuerst in den eigenen Werkzeugkasten, bevor er an fremden Schrauben dreht.
---
### 2. Deep Dive
sudo liest seine Regeln aus \`/etc/sudoers\` und \`/etc/sudoers.d/\`. Mit \`-l\` zeigt es nur die Regeln, die für dein Konto gelten:

\`\`\`
sudo -l
User johndoe may run the following commands on host:
    (ALL : ALL) ALL
\`\`\`

So liest du die Klammer:

- Links vom Doppelpunkt steht, als welcher **Benutzer** du Befehle ausführen darfst.
- Rechts davon steht, als welche **Gruppe**.
- Dahinter folgt die Liste der erlaubten **Befehle**.
- Steht \`NOPASSWD:\` davor, fragt sudo nicht nach dem Passwort.

Für das Red Team ist das ein Glücksfall, für den Bericht ein Befund für sich. Ein Wartungskonto braucht nur die Rechte für seine Wartungsaufgaben. \`ALL\` ist bequem, verstößt aber gegen das Prinzip der geringsten Rechte.`,
                    display: 'sudo -l',
                    output: OUT.sudoL,
                    note: '(ALL : ALL) ALL heißt: jeder Befehl als jeder Benutzer. Mehr als genug für die Aufklärung, und viel zu viel für ein Wartungskonto.'
                },
                {
                    id: 's2', type: 'cmd', xp: 25,
                    prompt: 'Welches Betriebssystem in welcher Version läuft auf dem Host? Lies die Datei, in der das steht.',
                    commands: [/^(cat|less|more|head) \/etc\/os-release$/i, /^(cat|less|more|head) \/usr\/lib\/os-release$/i],
                    near: [
                        { match: /^cat \/etc\/debian_version$/i, output: '11.6', note: 'Das ist nur die Punktversion von Debian. Gesucht ist die Datei mit Name, Version und Codename, die es auf jeder modernen Distribution gibt.' },
                        { match: /^hostnamectl( status)?$/i, output: ' Static hostname: hornet-sn03\n       Icon name: computer-server\n         Chassis: server\n Operating System: Debian GNU/Linux 11 (bullseye)\n          Kernel: Linux 5.10.0-20-amd64\n    Architecture: x86-64', note: 'Richtig gelesen, das ist Debian 11. Gesucht ist aber die Datei, aus der hostnamectl das selbst liest.' },
                        { match: /^lsb_release( -[a-z]+)+$/i, output: 'No LSB modules are available.\nDistributor ID:\tDebian\nDescription:\tDebian GNU/Linux 11 (bullseye)\nRelease:\t11\nCodename:\tbullseye', note: 'Stimmt, aber lsb_release ist nicht überall installiert. Gesucht ist die Datei unter /etc, die jede Distribution mitbringt.' }
                    ],
                    hint: 'Die Datei liegt unter /etc und ihr Name sagt, was drinsteht: Betriebssystem und Release.',
                    hint2: 'cat /etc/ und dahinter os-release.',
                    deepDive: `### 1. tl;dr
\`/etc/os-release\` steht auf jeder systemd-Distribution und nennt Name, Version und Codename. Für ein Audit ist das die erste Zeile im Bericht: Ohne Version kein Abgleich mit dem Support-Ende.
---
> **Tux-Ansage:** Erst wissen, was vor dir steht, dann wissen, was ihm fehlt.
---
### 2. Deep Dive
Die wichtigsten Felder:

- **PRETTY_NAME:** lesbarer Name, gut für den Bericht.
- **VERSION_ID:** Hauptversion, damit gleichst du in eolstat ab.
- **VERSION_CODENAME:** Debian-Codename. Er steht auch in \`/etc/apt/sources.list\`.
- **ID:** Kurzname der Distribution, zum Beispiel \`debian\`, \`rhel\` oder \`sles\`.

Weitere Quellen auf Debian:

\`\`\`
cat /etc/debian_version      # Punktversion, zum Beispiel 11.6
hostnamectl                  # Betriebssystem und Kernel
uname -r                     # nur der laufende Kernel
\`\`\`

Debian zählt seine Versionen so: Die neueste heißt **stable**, die davor **oldstable**, die davor **oldoldstable**. Spätestens bei „oldold“ lohnt der Blick ins Support-Ende.`,
                    display: 'cat /etc/os-release',
                    output: OUT.osRelease,
                    note: 'Debian 11 „bullseye“. Wir haben Dezember 2026, Debian 13 ist aktuell. Merk dir die Version, gleich kommt der Abgleich.'
                },
                {
                    id: 's3', type: 'cmd', xp: 25,
                    prompt: 'Sind alle verfügbaren Updates eingespielt? Lass dir die Pakete anzeigen, für die es eine neuere Version gibt.',
                    commands: [/^apt list --upgrad(e)?able$/i, /^apt list --upgrad(e)?able( -a| --all-versions)?$/i],
                    near: [
                        { match: /^apt(-get)? (update|upgrade|full-upgrade|dist-upgrade)( .*)?$/i, output: 'Abgebrochen: Dieser Befehl verändert das System.', note: 'Nur lesen. update und upgrade ändern Paketlisten oder Pakete. Gesucht ist ein Befehl, der nur auflistet.' },
                        { match: /^apt-get -s (upgrade|dist-upgrade)$/i, output: 'Reading package lists... Done\nBuilding dependency tree... Done\nCalculating upgrade... Done\nThe following packages will be upgraded:\n  libssl1.1 linux-image-amd64 openssh-client openssh-server sudo\n5 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.', note: 'Die Simulation zeigt dasselbe, gut. Kürzer und lesbarer geht es mit apt list.' }
                    ],
                    hint: 'apt kann Pakete auflisten und dabei filtern. Der Filter heißt so wie das, was du suchst: „aktualisierbar“ auf Englisch.',
                    hint2: 'apt list und dahinter --upgradable.',
                    deepDive: `### 1. tl;dr
\`apt list --upgradable\` zeigt alle Pakete, für die eine neuere Version in den Quellen liegt. Steht dort \`-security\`, ist es ein Sicherheitsupdate, das nie eingespielt wurde.
---
> **Tux-Ansage:** Ein Patch im Regal schützt niemanden.
---
### 2. Deep Dive
Jede Zeile hat denselben Aufbau:

\`\`\`
paket/quelle   neue-version   arch   [upgradable from: alte-version]
\`\`\`

Auf die **Quelle** kommt es an:

- **…-security:** Sicherheitsupdate. Jedes davon ist eine bekannte, öffentlich beschriebene Lücke.
- **…-updates:** Fehlerkorrektur ohne Sicherheitsbezug.

Die Liste ist nur so aktuell wie die letzte Paketliste. Wann \`apt update\` zuletzt lief, zeigt:

\`\`\`
ls -l /var/lib/apt/lists/
\`\`\`

Standard auf Debian: Updates werden **nicht** automatisch eingespielt. Gehärtet ist ein Host, auf dem \`unattended-upgrades\` mindestens die Sicherheitsupdates einspielt:

\`\`\`
dpkg -l unattended-upgrades
cat /etc/apt/apt.conf.d/20auto-upgrades
\`\`\``,
                    display: 'apt list --upgradable',
                    output: OUT.upgradable,
                    note: 'Fünf Pakete aus oldoldstable-security warten. Darunter openssh-server, sudo, OpenSSL und der Kernel.'
                }
            ]
        },
        {
            id: 't2',
            title: 'Erste Befunde',
            intro: 'Version und Updatestand liegen vor. Jetzt bewertest du, was das für den Angriff bedeutet.',
            steps: [
                {
                    id: 's4', type: 'finding', xp: 50, ref: 's2',
                    prompt: 'Prüfe in eolstat, welchen Support Debian 11 heute noch hat. Was ist hier das Problem?',
                    eolstat: { path: '#os/debian', label: 'Debian', excerpt: OUT.eol },
                    choices: [
                        'Debian 11 ist zu neu und noch nicht für den Einsatz in Abwehrsystemen freigegeben.',
                        'Debian 11 hat nur noch erweiterten Support: Patches gibt es nur mit einem bezahlten Zusatzvertrag, der hier nicht gebucht ist.',
                        'Debian 11 bekommt noch vollen Support, die Version ist unkritisch.',
                        'Kein Problem, solange der Kernel aktuell ist.'
                    ],
                    correct: 1,
                    keywords: [['veralt', 'zu alt', 'alte version', 'eol', 'end of life', 'sicherheitsupdate', 'update', 'patch', 'lts', 'elts', 'kein regulär', 'erweitert', 'vertrag', 'abo', 'nur noch', 'kein support', 'keinen support', 'ohne support', 'gar kein', 'ausgelaufen', 'abgelaufen', 'beendet', 'endete', 'zu ende']],
                    reject: ['vollen support', 'unkritisch'],
                    hint: 'Such in eolstat den Zweig 11 und lies seinen Status. Was steht unten zu „erweitertem Support“?',
                    hint2: 'Der reguläre Sicherheitssupport für Debian 11 endete im August 2024, das kostenlose LTS am 31.08.2026. Danach gibt es Patches nur noch gegen Vertrag.',
                    deepDive: `### 1. tl;dr
Debian 11 hat seit dem 31.08.2026 keinen kostenlosen Support mehr. Patches gibt es nur noch über Extended LTS, ein bezahltes Zusatzprogramm. Auf hornet-sn03 ist das nicht gebucht, neue Lücken bleiben offen.
---
> **Tux-Ansage:** Ein Image auf vierzig Sensoren macht aus einer Lücke vierzig.
---
### 2. Deep Dive
Debian pflegt jede Version in drei Phasen:

- **Regulärer Support:** etwa drei Jahre, Sicherheitsupdates vom Debian-Sicherheitsteam. Für Debian 11 bis 14.08.2024.
- **LTS:** weitere zwei Jahre, getragen von Freiwilligen und Sponsoren, nur für die wichtigsten Pakete. Für Debian 11 bis 31.08.2026.
- **Extended LTS:** kommerziell, nur mit Vertrag. Läuft der nicht, gibt es nichts.

Prüfen, ob ELTS eingebunden ist:

\`\`\`
grep -r elts /etc/apt/sources.list /etc/apt/sources.list.d/
\`\`\`

Kein Treffer heißt: kein Vertrag, keine Patches.

Für das Red Team heißt das: Jede neue Lücke in Debian 11 bleibt auf allen Sensoren offen. Im Bericht an die Manöverleitung steht dazu die Abhilfe: Upgrade auf Debian 12 oder 13 oder ein dokumentierter ELTS-Vertrag.`,
                    finding: { level: 'BEFUND', text: 'Debian 11 „bullseye“ liegt außerhalb des freien Supports: Sicherheitssupport bis 14.08.2024, LTS bis 31.08.2026. Patches gibt es nur noch über Extended LTS gegen Vertrag, der auf hornet-sn03 nicht eingebunden ist. Abhilfe: auf Debian 12 oder 13 heben.' }
                },
                {
                    id: 's5', type: 'finding', xp: 50, ref: 's3',
                    prompt: 'Schau dir die Liste der aktualisierbaren Pakete an. Was ist hier das Problem?',
                    choices: [
                        'Die Pakete stammen aus einer fremden Quelle und sind nicht vertrauenswürdig.',
                        'Es gibt nur kosmetische Updates, die man ignorieren kann.',
                        'Sicherheitsupdates für SSH, sudo, OpenSSL und den Kernel liegen bereit, wurden aber nie eingespielt.',
                        'apt zeigt Fehler, die Paketverwaltung ist defekt.'
                    ],
                    correct: 2,
                    keywords: [['security', 'sicherheit', 'patch', 'update', 'aktualis', 'eingespielt', 'veralt', 'nicht installiert', 'ausstehend', 'offen']],
                    reject: ['kosmetisch', 'ignorieren kann'],
                    hint: 'Lies den Namen der Quelle hinter jedem Paket. Was bedeutet das Wort nach dem Bindestrich?',
                    hint2: 'Alle fünf kommen aus oldoldstable-security. Das sind bekannte Sicherheitslücken, für die es längst eine Korrektur gibt.',
                    deepDive: `### 1. tl;dr
Fünf Sicherheitsupdates liegen bereit und wurden nie installiert. Betroffen sind genau die Teile, die von außen erreichbar sind oder Rechte vergeben: openssh-server, sudo, OpenSSL und der Kernel.
---
> **Tux-Ansage:** „Gehärtet“ und „seit Monaten ungepatcht“ passen nicht in denselben Satz.
---
### 2. Deep Dive
Die Versionsnummern verraten den Abstand. Bei \`openssh-server\` stehen vier Debian-Updates aus (\`deb11u1\` bis \`deb11u5\`). Jedes \`uN\` ist eine eigene Korrektur, meist für eine Lücke mit CVE-Nummer.

Welche Lücken das sind, zeigt das Changelog, ohne etwas zu installieren:

\`\`\`
apt changelog openssh-server | head -40
\`\`\`

Beim Kernel kommt etwas hinzu: Ein neues Kernel-Paket wirkt erst nach einem Neustart. Ob der laufende Kernel dem installierten entspricht, siehst du mit:

\`\`\`
uname -r
ls /boot/vmlinuz-*
\`\`\`

Standard auf Debian ist: Updates spielt der Admin selbst ein. Gehärtet heißt hier: \`unattended-upgrades\` installiert und aktiv, mindestens für die Quelle \`-security\`.`,
                    finding: { level: 'BEFUND', text: 'Fünf Sicherheitsupdates aus `oldoldstable-security` sind nicht eingespielt, darunter openssh-server (vier Korrekturen zurück), sudo, libssl1.1 und der Kernel. Automatische Sicherheitsupdates sind nicht wirksam.' }
                }
            ]
        },
        {
            id: 't3',
            title: 'Erreichbarkeit',
            intro: 'Was nicht erreichbar ist, kann nicht angegriffen werden. Du prüfst, welche Dienste lauschen und ob etwas davor filtert.',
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
                    hint: 'Das Werkzeug heißt ss, die Abkürzung für „socket statistics“. Du brauchst drei Optionen: TCP, lauschend und Prozess.',
                    hint2: 'sudo ss -tlpn. Das n zeigt Portnummern statt Dienstnamen.',
                    deepDive: `### 1. tl;dr
\`ss -tlpn\` zeigt alle lauschenden TCP-Ports mit Adresse und Prozess. Entscheidend ist die Adresse: \`0.0.0.0\` heißt alle Schnittstellen, \`127.0.0.1\` nur lokal.
---
> **Tux-Ansage:** Jeder offene Port ist eine Tür. Zähl sie, bevor du die Schlösser prüfst.
---
### 2. Deep Dive
Die Optionen:

- **-t:** nur TCP
- **-l:** nur lauschende Sockets
- **-p:** Prozess anzeigen, braucht root
- **-n:** Zahlen statt Namen, schneller und eindeutig

Die Spalte **Local Address** liest du so:

- \`0.0.0.0:3306\` oder \`[::]:3306\`: von jedem Netz erreichbar, sofern keine Firewall filtert.
- \`127.0.0.1:9000\`: nur vom Host selbst.
- \`192.0.2.10:443\`: nur auf dieser einen Schnittstelle.

UDP nicht vergessen:

\`\`\`
sudo ss -ulpn
\`\`\`

Ohne \`-p\` und ohne root siehst du die Ports, aber nicht, welcher Dienst dahintersteckt.`,
                    display: 'sudo ss -tlpn',
                    output: OUT.ss,
                    note: 'SSH, nginx, MariaDB und rpcbind lauschen auf allen Schnittstellen. Nur die Steuerung sensor-ctl ist auf 127.0.0.1 begrenzt.'
                },
                {
                    id: 's7', type: 'finding', xp: 50, ref: 's6',
                    prompt: 'Sieh dir die Adressen an, auf denen die Dienste lauschen. Welcher Dienst ist hier das Problem?',
                    choices: [
                        'sensor-ctl auf 127.0.0.1:9000, denn die Steuerung muss von außen erreichbar sein.',
                        'nginx auf 443, denn HTTPS darf auf einem Server nicht laufen.',
                        'Die MariaDB-Datenbank lauscht auf 0.0.0.0:3306 und ist damit aus jedem Netz erreichbar.',
                        'sshd auf IPv6, denn IPv6 ist grundsätzlich unsicher.'
                    ],
                    correct: 2,
                    keywords: [['mariadb', 'mysql', 'datenbank', '3306', 'db']],
                    hint: 'Welcher Dienst braucht eigentlich nur Verbindungen vom Host selbst, lauscht aber auf allen Schnittstellen?',
                    hint2: 'Eine Datenbank hinter einer Anwendung auf demselben Host gehört auf 127.0.0.1. Hier steht 0.0.0.0:3306.',
                    deepDive: `### 1. tl;dr
MariaDB lauscht auf \`0.0.0.0:3306\` und ist damit aus jedem Netz erreichbar. Debian bindet MariaDB standardmäßig an \`127.0.0.1\`. Jemand hat das also bewusst geöffnet.
---
> **Tux-Ansage:** Eine Datenbank im Schaufenster lädt zum Einbruch ein, auch wenn die Tür abgeschlossen ist.
---
### 2. Deep Dive
Der Standard steht in \`/etc/mysql/mariadb.conf.d/50-server.cnf\`:

\`\`\`
bind-address = 127.0.0.1
\`\`\`

Den aktuellen Wert prüfen:

\`\`\`
grep -r bind-address /etc/mysql/
\`\`\`

Steht dort \`0.0.0.0\` oder fehlt die Zeile, nimmt MariaDB Verbindungen von überall an. Dann hängt alles an Passwörtern und am Zugriff pro Benutzer und Host.

Dagegen ist sensor-ctl auf \`127.0.0.1:9000\` gut gelöst: Die Steuerung ist nur lokal erreichbar. Das gehört als **OK** in den Bericht.

Noch ein Kandidat: **rpcbind** auf Port 111. Es wird nur für NFS gebraucht und ist sonst überflüssige Angriffsfläche.`,
                    finding: { level: 'BEFUND', text: 'MariaDB lauscht auf `0.0.0.0:3306`. Standard auf Debian ist `bind-address = 127.0.0.1`. Die Datenbank ist damit aus jedem Netz erreichbar. Daneben lauscht rpcbind auf Port 111 ohne erkennbaren Bedarf. Gut gelöst: sensor-ctl nur auf 127.0.0.1:9000.' }
                },
                {
                    id: 's8', type: 'cmd', xp: 25,
                    prompt: 'Filtert eine Firewall den Zugriff auf diese Ports? Lass dir das komplette Regelwerk von nftables anzeigen.',
                    commands: [/^nft list ruleset$/i, /^nft -a list ruleset$/i],
                    root: 'netlink: Error: cache initialization failed: Operation not permitted',
                    near: [
                        { match: /^ufw status( verbose| numbered)?$/i, output: 'bash: ufw: command not found', note: 'ufw ist auf Debian nicht vorinstalliert. Darunter arbeitet nftables, das Standardwerkzeug seit Debian 10.' },
                        { match: /^iptables(-legacy|-nft)? (-L|-S|--list)( .*)?$/i, output: 'Chain INPUT (policy ACCEPT)\ntarget     prot opt source               destination\n\nChain FORWARD (policy ACCEPT)\ntarget     prot opt source               destination\n\nChain OUTPUT (policy ACCEPT)\ntarget     prot opt source               destination', note: 'iptables zeigt nur die Tabellen seiner eigenen Schicht. Auf Debian ist nftables der Standard, frag es direkt.' },
                        { match: /^nft list tables$/i, output: 'table inet filter', note: 'Es gibt eine Tabelle. Was in ihr steht, zeigt erst das ganze Regelwerk.' }
                    ],
                    hint: 'Das Werkzeug heißt nft. Du willst alles sehen, also die ganze Regelsammlung, auf Englisch „ruleset“.',
                    hint2: 'sudo nft list ruleset.',
                    deepDive: `### 1. tl;dr
\`nft list ruleset\` zeigt alle Tabellen, Ketten und Regeln von nftables. Zählt, was in der Kette **input** steht und welche **policy** sie hat.
---
> **Tux-Ansage:** Eine Firewall ohne Regeln ist ein Türrahmen ohne Tür.
---
### 2. Deep Dive
Seit Debian 10 ist nftables der Standard. iptables-Befehle laufen dort über eine Übersetzungsschicht.

So liest du eine Kette:

\`\`\`
chain input {
    type filter hook input priority filter; policy accept;
    ...Regeln...
}
\`\`\`

- **hook input:** gilt für Pakete an den Host selbst.
- **policy:** was mit Paketen passiert, auf die keine Regel passt. \`accept\` lässt sie durch, \`drop\` verwirft sie.

Ob der Dienst beim Start lädt:

\`\`\`
systemctl is-enabled nftables
cat /etc/nftables.conf
\`\`\`

Debian liefert \`/etc/nftables.conf\` mit genau diesen leeren Ketten aus. Wer nichts einträgt, hat formal eine Firewall, die nichts filtert.`,
                    display: 'sudo nft list ruleset',
                    output: OUT.nft,
                    note: 'Drei Ketten, alle mit policy accept, keine einzige Regel. Das ist exakt die Vorlage, die Debian mitliefert.'
                },
                {
                    id: 's9', type: 'finding', xp: 50, ref: 's8',
                    prompt: 'Vergleiche das Regelwerk mit dem, was du von einem gehärteten Host erwartest. Was ist hier das Problem?',
                    choices: [
                        'Die Firewall blockiert alles, auch SSH. Niemand kommt mehr auf den Host.',
                        'Die Ketten haben policy accept und keine Regeln. Die Firewall filtert nichts, alle lauschenden Ports sind offen.',
                        'nftables ist veraltet, auf Debian 11 muss iptables laufen.',
                        'Kein Problem, die Tabelle inet filter ist vorhanden.'
                    ],
                    correct: 1,
                    keywords: [['accept', 'keine regel', 'leer', 'filtert nicht', 'filtert nichts', 'keine firewall', 'offen', 'drop', 'policy']],
                    hint: 'Was passiert mit einem Paket an Port 3306, wenn in der Kette input keine einzige Regel steht?',
                    hint2: 'Es greift die policy der Kette, und die ist accept. Jedes Paket kommt durch.',
                    deepDive: `### 1. tl;dr
Die Firewall ist im Auslieferungszustand: drei leere Ketten mit \`policy accept\`. Standard auf Debian ist genau das, also kein Filter. Gehärtet wäre \`policy drop\` in input mit Ausnahmen nur für die Ports, die wirklich von außen gebraucht werden.
---
> **Tux-Ansage:** „Firewall vorhanden“ und „Firewall wirksam“ sind zwei verschiedene Häkchen.
---
### 2. Deep Dive
Ein gehärtetes Minimum für diesen Host sähe etwa so aus:

\`\`\`
chain input {
    type filter hook input priority filter; policy drop;
    ct state established,related accept
    iif "lo" accept
    tcp dport 443 accept
    ip saddr 192.0.2.0/24 tcp dport 22 accept
}
\`\`\`

- **policy drop:** alles verwerfen, was nicht erlaubt ist.
- **established,related:** Antworten auf eigene Verbindungen durchlassen.
- **lo:** lokale Verbindungen, etwa zu sensor-ctl auf 127.0.0.1.
- **443:** der eine Dienst, der wirklich nach außen muss.
- **22 nur aus dem Admin-Netz:** SSH nicht für die ganze Welt.

Mit dieser Firewall wären MariaDB und rpcbind von außen nicht mehr erreichbar, obwohl sie noch auf 0.0.0.0 lauschen. Das ist Verteidigung in Schichten.`,
                    finding: { level: 'BEFUND', text: 'nftables enthält nur die leere Debian-Vorlage: Ketten input, forward und output mit `policy accept`, keine Regeln. Standard auf Debian ist kein Filter, gehärtet wäre `policy drop` in input mit Freigaben nur für 443 und SSH aus dem Admin-Netz. So sind SSH, MariaDB und rpcbind aus jedem Netz erreichbar.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'SSH',
            intro: 'Port 22 ist offen für alle. Jetzt zählt, wie der SSH-Dienst konfiguriert ist.',
            steps: [
                {
                    id: 's10', type: 'cmd', xp: 25,
                    prompt: 'Lies die Konfigurationsdatei des SSH-Servers.',
                    commands: [/^(cat|less|more) \/etc\/ssh\/sshd_config$/i],
                    near: [
                        { match: /^(cat|less|more) \/etc\/ssh\/ssh_config$/i, output: 'Host *\n    SendEnv LANG LC_*\n    HashKnownHosts yes\n    GSSAPIAuthentication yes', note: 'Das ist die Konfiguration des SSH-Clients. Gesucht ist die des Servers, im Namen steht ein d für „daemon“.' },
                        { match: /^sshd -T$/i, output: 'port 22\npermitrootlogin yes\npasswordauthentication yes\nx11forwarding yes\nmaxauthtries 6\n...', note: 'Sehr gut, das sind die tatsächlich wirksamen Werte. Für den Bericht lies trotzdem die Datei, damit du siehst, wo sie gesetzt sind.' }
                    ],
                    hint: 'Die Datei liegt im Verzeichnis /etc/ssh. Server heißt bei SSH „sshd“.',
                    hint2: 'cat /etc/ssh/sshd_config.',
                    deepDive: `### 1. tl;dr
\`/etc/ssh/sshd_config\` steuert den SSH-Server. Zeilen mit \`#\` sind auskommentiert und zeigen nur den eingebauten Standard. Wirksam ist, was ohne \`#\` dasteht.
---
> **Tux-Ansage:** Die Raute ist der Standard, alles ohne Raute ist eine Entscheidung von jemandem.
---
### 2. Deep Dive
Zwei Dateien, leicht zu verwechseln:

- **/etc/ssh/sshd_config:** Server, also wer sich wie einloggen darf.
- **/etc/ssh/ssh_config:** Client, also wie du dich zu anderen verbindest.

Achtung bei \`Include\`: Dateien in \`/etc/ssh/sshd_config.d/\` werden zuerst gelesen, und bei sshd gilt der **erste** Treffer. Was dort steht, gewinnt gegen die Hauptdatei.

Die tatsächlich wirksamen Werte zeigt:

\`\`\`
sudo sshd -T | grep -Ei 'permitroot|passwordauth|x11'
\`\`\`

Diese Werte prüfst du auf jedem Host:

- \`PermitRootLogin\`
- \`PasswordAuthentication\`
- \`X11Forwarding\`
- \`MaxAuthTries\``,
                    display: 'cat /etc/ssh/sshd_config',
                    output: OUT.sshd,
                    note: 'Drei Zeilen ohne Raute fallen auf: PermitRootLogin yes, PasswordAuthentication yes und X11Forwarding yes.'
                },
                {
                    id: 's11', type: 'finding', xp: 50, ref: 's10',
                    prompt: 'Vergleiche die gesetzten Werte mit dem Standard von OpenSSH. Was ist hier das kritischste Problem?',
                    choices: [
                        'X11Forwarding yes, damit lassen sich grafische Programme starten.',
                        'PermitRootLogin yes: root darf sich direkt per Passwort anmelden. Standard ist prohibit-password.',
                        'UsePAM yes, PAM ist veraltet.',
                        'Der Port 22 ist nicht verändert.'
                    ],
                    correct: 1,
                    keywords: [['permitrootlogin', 'root-login', 'rootlogin', 'root login', 'root anmelden', 'root einloggen', 'root darf', 'root per'], ['passwort', 'password', 'yes', 'prohibit', 'direkt']],
                    hint: 'Welche Einstellung entscheidet, ob sich das mächtigste Konto direkt über das Netz anmelden darf?',
                    hint2: 'PermitRootLogin steht auf yes. Zusammen mit PasswordAuthentication yes reicht ein erratenes root-Passwort.',
                    deepDive: `### 1. tl;dr
\`PermitRootLogin yes\` erlaubt root die direkte Anmeldung per Passwort. Standard seit OpenSSH 7.0 ist \`prohibit-password\`: root nur mit Schlüssel. Gehärtet ist \`no\`, Admins melden sich persönlich an und nutzen sudo.
---
> **Tux-Ansage:** root hat keinen Namen auf der Klingel. Wer als root kommt, hinterlässt keine Spur, wer es war.
---
### 2. Deep Dive
Die Werte im Vergleich, jeweils Standard, gehärtet und hornet-sn03:

- **PermitRootLogin:** prohibit-password, gehärtet no, hier **yes**
- **PasswordAuthentication:** yes, gehärtet no, hier yes
- **X11Forwarding:** no, gehärtet no, hier **yes**
- **MaxAuthTries:** 6, gehärtet 3, hier 6

Fett heißt: schlechter als der Standard. Das ist der Befund.

Warum root direkt so schwer wiegt:

- **Ziel bekannt:** Der Benutzername steht fest. Angreifer müssen nur noch das Passwort raten.
- **Keine Zuordnung:** Im Log steht root, nicht die Person dahinter.
- **Kein zweiter Schritt:** Wer drin ist, hat sofort alle Rechte.

\`X11Forwarding yes\` ist der zweite Befund. Ein Server ohne grafische Oberfläche braucht das nicht, Standard in OpenSSH ist \`no\`.`,
                    finding: { level: 'BEFUND', text: '`PermitRootLogin yes` erlaubt root die direkte Anmeldung, zusammen mit `PasswordAuthentication yes` auch per Passwort. Standard ist `prohibit-password`, gehärtet `no`. Dazu `X11Forwarding yes` gegen den Standard `no`.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Konten und Rechte',
            intro: 'Wer darf auf dem Host root werden, und wer kommt an die Passwort-Hashes?',
            steps: [
                {
                    id: 's12', type: 'cmd', xp: 25,
                    prompt: 'Wer darf auf Debian per sudo alles? Lass dir die Mitglieder der zuständigen Gruppe anzeigen.',
                    commands: [/^getent group sudo$/i, /^grep (-[a-z]+ )?['"]?\^?sudo:?['"]? \/etc\/group$/i],
                    near: [
                        { match: /^getent group (wheel|admin)$/i, output: '', note: 'Diese Gruppe gibt es auf Debian nicht oder sie ist leer. Auf Debian heißt die Admin-Gruppe so wie das Werkzeug.' },
                        { match: /^cat \/etc\/group$/i, output: 'root:x:0:\n...\nsudo:x:27:johndoe,deploy,svc-sensor\n...', note: 'Steht drin, aber suchen musst du selbst. Gezielter geht es mit getent und dem Gruppennamen.' }
                    ],
                    hint: 'Auf Debian heißt die Admin-Gruppe genauso wie das Werkzeug, mit dem man root wird. getent fragt Gruppen ab.',
                    hint2: 'getent group sudo.',
                    deepDive: `### 1. tl;dr
Auf Debian gibt die Gruppe **sudo** volle root-Rechte. Die Regel dafür steht in \`/etc/sudoers\`: \`%sudo ALL=(ALL:ALL) ALL\`. Jedes Mitglied ist also faktisch root.
---
> **Tux-Ansage:** Zähl die Schlüssel zum Tresor, nicht die Schilder an der Tür.
---
### 2. Deep Dive
Die Admin-Gruppe heißt je nach Familie anders:

- **Debian, Ubuntu:** \`sudo\`
- **RHEL, Fedora, SUSE:** \`wheel\`

\`getent\` fragt alle Quellen ab, also auch LDAP oder SSSD, nicht nur \`/etc/group\`.

Die Zeile liest du so:

\`\`\`
sudo:x:27:johndoe,deploy,svc-sensor
name:pw:GID:Mitglieder
\`\`\`

Vollständig ist die Liste erst mit den Regeln aus sudoers:

\`\`\`
sudo grep -rv '^#' /etc/sudoers /etc/sudoers.d/
\`\`\`

Dort können einzelne Konten auch ohne Gruppe Rechte haben.`,
                    display: 'getent group sudo',
                    output: OUT.groupSudo,
                    note: 'Drei Mitglieder: johndoe, deploy und svc-sensor. Der letzte Name klingt nicht nach einem Menschen.'
                },
                {
                    id: 's13', type: 'finding', xp: 50, ref: 's12',
                    prompt: 'Wer gehört nicht in diese Gruppe, und warum?',
                    choices: [
                        'johndoe, denn persönliche Konten dürfen nie Admin sein.',
                        'Das Dienstkonto svc-sensor ist in der Gruppe sudo. Wer den Dienst übernimmt, wird damit sofort root.',
                        'Die Gruppe hat die GID 27, das ist ein Fehler.',
                        'Kein Problem, drei Admins sind üblich.'
                    ],
                    correct: 1,
                    keywords: [['svc', 'dienstkonto', 'dienst-konto', 'service', 'sensor']],
                    hint: 'Welches der drei Konten gehört zu einem Programm statt zu einem Menschen?',
                    hint2: 'svc-sensor ist das Dienstkonto der Steuerung. Ein Dienst braucht keine vollen root-Rechte.',
                    deepDive: `### 1. tl;dr
Das Dienstkonto svc-sensor ist Mitglied der Gruppe sudo und damit faktisch root. Standard ist: Dienstkonten haben keine Shell und keine sudo-Rechte. Eine Lücke in sensor-ctl würde so direkt zur Übernahme des Hosts.
---
> **Tux-Ansage:** Ein Dienst sollte nur die Schlüssel tragen, die er für seine eigene Tür braucht.
---
### 2. Deep Dive
Ein Dienstkonto ist richtig eingerichtet, wenn:

- **keine Login-Shell:** \`/usr/sbin/nologin\` in \`/etc/passwd\`
- **kein Passwort:** \`!\` oder \`*\` in \`/etc/shadow\`
- **keine Admin-Gruppe:** weder \`sudo\` noch \`adm\`
- **eigene Rechte nur für eigene Dateien:** Konfiguration lesbar, Programm nicht schreibbar

Prüfen:

\`\`\`
getent passwd svc-sensor
id svc-sensor
\`\`\`

Braucht der Dienst wirklich einen einzelnen root-Befehl, etwa einen Neustart, gibt man genau diesen einen in \`/etc/sudoers.d/\` frei, nicht \`ALL\`.

Auch **deploy** gehört hinterfragt: Ein Konto für Auslieferungen ist oft automatisiert und hat Schlüssel auf anderen Rechnern.`,
                    finding: { level: 'BEFUND', text: 'Das Dienstkonto `svc-sensor` ist Mitglied der Gruppe `sudo` und damit faktisch root. Eine Lücke in der Steuerung führt so direkt zur Übernahme des Hosts. Dienstkonten gehören in keine Admin-Gruppe. Das Konto `deploy` gehört ebenfalls geprüft.' }
                },
                {
                    id: 's14', type: 'cmd', xp: 25,
                    prompt: 'Wer darf die Datei mit den Passwort-Hashes lesen? Lass dir Rechte, Besitzer und Gruppe von /etc/shadow anzeigen.',
                    commands: [/^ls (-[a-z]*l[a-z]*) \/etc\/shadow$/i, /^stat \/etc\/shadow$/i],
                    near: [
                        { match: /^cat \/etc\/shadow$/i, output: 'Abgebrochen: Bitte keine Hashes ausgeben. Gesucht sind nur die Rechte der Datei.', note: 'Den Inhalt brauchst du nicht. Für das Audit zählt, wer die Datei lesen darf.' },
                        { match: /^ls \/etc\/shadow$/i, output: '/etc/shadow', note: 'Die Datei ist da. Für Rechte, Besitzer und Gruppe brauchst du die lange Ausgabe.' }
                    ],
                    hint: 'ls zeigt Rechte erst in der langen Form. Die Option dafür ist ein kleines L.',
                    hint2: 'ls -l /etc/shadow.',
                    deepDive: `### 1. tl;dr
\`ls -l\` zeigt Rechte, Besitzer und Gruppe. Bei \`/etc/shadow\` zählt das letzte Drittel der Rechte: Steht dort ein \`r\`, kann jedes Konto die Passwort-Hashes lesen.
---
> **Tux-Ansage:** Hashes sind keine Passwörter. Aber wer sie hat, hat Zeit, und Zeit knackt schwache Passwörter.
---
### 2. Deep Dive
So liest du die Rechte:

\`\`\`
-rw-r-----  1 root shadow  /etc/shadow
 |  |  |
 |  |  +-- alle anderen
 |  +----- Gruppe shadow
 +-------- Besitzer root
\`\`\`

- **r:** lesen
- **w:** schreiben
- **-:** kein Recht

Als Zahl geht es schneller:

\`\`\`
stat -c '%a %U:%G %n' /etc/shadow
\`\`\``,
                    display: 'ls -l /etc/shadow',
                    output: OUT.shadow,
                    note: 'rw-r--r--: Das letzte r gilt für alle anderen. Jedes Konto auf dem Host kann die Datei lesen.'
                },
                {
                    id: 's15', type: 'finding', xp: 50, ref: 's14',
                    prompt: 'Vergleiche die Rechte mit dem Standard auf Debian. Was ist hier das Problem?',
                    choices: [
                        'Die Datei gehört root, sie müsste dem Benutzer shadow gehören.',
                        'Die Datei ist für alle lesbar (644). Jedes Konto kommt an die Passwort-Hashes. Standard auf Debian ist 640 root:shadow.',
                        'Die Datei ist zu klein, es fehlen Konten.',
                        'Kein Problem, ohne Schreibrecht kann niemand etwas ändern.'
                    ],
                    correct: 1,
                    keywords: [['lesbar', 'lesen', 'world', 'alle', 'jeder', '644', 'other', 'r--r--', 'hash']],
                    hint: 'Schau auf das letzte Drittel der Rechte. Wer ist mit „alle anderen“ gemeint?',
                    hint2: 'r-- für alle anderen heißt: Auch svc-sensor, www-data oder jedes andere Konto kann die Hashes lesen und offline knacken.',
                    deepDive: `### 1. tl;dr
\`/etc/shadow\` hat \`644\` statt des Debian-Standards \`640 root:shadow\`. Jedes Konto kann die Passwort-Hashes lesen und offline angreifen, zum Beispiel das root-Passwort, das per SSH direkt nutzbar ist.
---
> **Tux-Ansage:** Der Tresor ist zu, aber der Bauplan des Schlosses hängt im Flur.
---
### 2. Deep Dive
Standard und Befund:

- **Standard auf Debian:** \`-rw-r----- root shadow\` (640). Nur root schreibt, nur die Gruppe shadow liest.
- **hornet-sn03:** \`-rw-r--r-- root shadow\` (644). Alle lesen.

Wie schwer ein Hash zu knacken ist, hängt am Verfahren. Das steht in \`/etc/pam.d/common-password\`:

\`\`\`
grep pam_unix /etc/pam.d/common-password
\`\`\`

- **yescrypt:** Standard seit Debian 11, bewusst langsam. Im Hash am Anfang zu erkennen an \`$y$\`.
- **sha512:** Standard bis Debian 10, \`$6$\`.
- **md5:** veraltet, \`$1$\`. Ein Befund für sich.

Ein gutes Verfahren bremst nur. Ein schwaches Passwort fällt trotzdem, sobald der Hash lesbar ist.

Gegenprobe für weitere Dateien:

\`\`\`
ls -l /etc/gshadow /etc/passwd /etc/group
\`\`\``,
                    finding: { level: 'BEFUND', text: '`/etc/shadow` hat die Rechte `644` statt des Debian-Standards `640 root:shadow`. Jedes Konto kann die Passwort-Hashes lesen und offline angreifen. Zusammen mit dem erlaubten root-Login per Passwort ist das ein direkter Weg zu root.' }
                }
            ]
        },
        {
            id: 't6',
            title: 'Härtung',
            intro: 'Zum Schluss die Schutzschicht, die Dienste auch nach einem Einbruch noch einhegt: AppArmor.',
            steps: [
                {
                    id: 's16', type: 'cmd', xp: 25,
                    prompt: 'Ist AppArmor aktiv, und welche Profile sind geladen?',
                    commands: [/^aa-status( --verbose)?$/i, /^apparmor_status$/i],
                    root: 'You do not have enough privilege to read the profile set.',
                    near: [
                        { match: /^cat \/proc\/cmdline$/i, output: OUT.cmdline, note: 'Gut beobachtet: Am Ende der Kernel-Parameter steht etwas über AppArmor. Den Status selbst zeigt das AppArmor-Werkzeug.' },
                        { match: /^systemctl (status|is-active|is-enabled) apparmor(\.service)?$/i, output: 'active', note: 'Der Dienst ist durchgelaufen. Das sagt aber nichts darüber, ob AppArmor im Kernel geladen ist. Frag das AppArmor-Werkzeug.' },
                        { match: /^cat \/sys\/module\/apparmor\/parameters\/enabled$/i, output: 'N', note: 'N heißt: im Kernel abgeschaltet. Die vollständige Übersicht zeigt das AppArmor-Werkzeug.' }
                    ],
                    hint: 'Das Werkzeug beginnt mit der Abkürzung für AppArmor, zwei Buchstaben, und fragt nach dem Status.',
                    hint2: 'sudo aa-status.',
                    deepDive: `### 1. tl;dr
\`aa-status\` zeigt, ob AppArmor im Kernel geladen ist und welche Profile im Modus enforce oder complain laufen. AppArmor begrenzt, was ein Dienst lesen und schreiben darf, auch wenn er übernommen wurde.
---
> **Tux-Ansage:** Rechte auf Dateien sagen, wer darf. AppArmor sagt, was ein Programm darf, egal wer es startet.
---
### 2. Deep Dive
AppArmor ist ein Mandatory-Access-Control-System. Jedes Profil beschreibt, welche Dateien, Netzwerkzugriffe und Fähigkeiten ein Programm haben darf.

Die Modi:

- **enforce:** Verstöße werden blockiert und protokolliert.
- **complain:** Verstöße werden nur protokolliert.
- **unconfined:** kein Profil, keine Grenze.

Die Ausgabe eines gesunden Hosts beginnt so:

\`\`\`
apparmor module is loaded.
42 profiles are loaded.
38 profiles are in enforce mode.
\`\`\`

Auf RHEL und SUSE ab 16 übernimmt SELinux diese Rolle. Das Prinzip ist dasselbe.`,
                    display: 'sudo aa-status',
                    output: OUT.aa,
                    note: 'AppArmor ist nicht geladen. Keines der Profile wirkt, auch nicht für nginx oder MariaDB.'
                },
                {
                    id: 's17', type: 'finding', xp: 50, ref: 's16',
                    prompt: 'Vergleiche den Zustand mit dem Standard auf Debian. Was ist hier das Problem?',
                    choices: [
                        'AppArmor ist nicht installiert, Debian liefert es nicht mit.',
                        'AppArmor ist abgeschaltet. Standard seit Debian 10 ist aktiv, hier wurde es über den Kernel-Parameter apparmor=0 bewusst deaktiviert.',
                        'AppArmor läuft im Modus complain, das reicht.',
                        'Kein Problem, AppArmor ist nur für Desktops gedacht.'
                    ],
                    correct: 1,
                    keywords: [['apparmor', 'mac', 'profil'], ['aus', 'deaktiv', 'abgeschaltet', 'nicht geladen', 'not loaded', 'apparmor=0', 'inaktiv', 'nicht aktiv']],
                    hint: 'Debian hat AppArmor seit Version 10 standardmäßig eingeschaltet. Was sagt die Ausgabe?',
                    hint2: 'Das Modul ist nicht geladen. In /proc/cmdline steht apparmor=0, jemand hat es beim Booten abgeschaltet.',
                    deepDive: `### 1. tl;dr
AppArmor ist abgeschaltet. Standard seit Debian 10 ist **aktiv**. Hier steht \`apparmor=0\` in den Kernel-Parametern, jemand hat es also bewusst ausgeschaltet. Das ist eine Abweichung vom Standard zum Schlechteren.
---
> **Tux-Ansage:** Wer den Rauchmelder abschraubt, weil er nervt, hat das Feuer nicht gelöscht.
---
### 2. Deep Dive
So findest du heraus, wo es abgeschaltet wurde:

\`\`\`
cat /proc/cmdline
grep apparmor /etc/default/grub /etc/default/grub.d/*
\`\`\`

Typischer Grund: Ein Profil hat eine Anwendung blockiert, und statt das Profil anzupassen, wurde alles ausgeschaltet. Der saubere Weg wäre:

- **Profil in complain:** nur für das eine Programm, Verstöße beobachten.
- **Profil anpassen:** mit \`aa-logprof\` aus den Protokollen lernen.
- **Zurück auf enforce:** sobald die Anwendung sauber läuft.

Für hornet-sn03 heißt das: Wird nginx oder MariaDB übernommen, hält nichts den Angreifer im Dienst fest. Er kann alles lesen, was das Dienstkonto darf, inklusive der lesbaren \`/etc/shadow\`.`,
                    finding: { level: 'BEFUND', text: 'AppArmor ist nicht geladen, in `/proc/cmdline` steht `apparmor=0`. Standard seit Debian 10 ist AppArmor aktiv. Kein Dienst ist auf sein Profil begrenzt.' }
                }
            ]
        },
        {
            id: 't7',
            title: 'Bewertung',
            intro: '23:59 Uhr. Noch eine Minute bis zum Wachwechsel. Varga will nur eins wissen: Über welchen Weg gehen wir morgen rein?',
            steps: [
                {
                    id: 's18', type: 'finding', xp: 100,
                    prompt: 'Über welchen Weg kommt ein Angreifer von außen am schnellsten zu root auf hornet-sn03?',
                    choices: [
                        'SSH: root darf sich per Passwort über Port 22 anmelden, und keine Firewall filtert.',
                        'MariaDB auf Port 3306',
                        'Die lesbare /etc/shadow',
                        'Das abgeschaltete AppArmor'
                    ],
                    correct: 0,
                    keywords: [['ssh', 'permitrootlogin', 'root-login', 'rootlogin', 'root login', 'port 22']],
                    hint: 'Welcher Befund führt direkt zu root, ohne dass der Angreifer vorher schon ein Konto auf dem Host braucht?',
                    hint2: 'Die lesbare shadow und das fehlende AppArmor helfen erst, wenn man schon drin ist. MariaDB führt zur Datenbank, nicht zu root. Bleibt ein Dienst, der root direkt hereinlässt.',
                    deepDive: `### 1. tl;dr
SSH ist der kürzeste Weg: Port 22 ist aus jedem Netz erreichbar, keine Firewall filtert, und root darf sich per Passwort anmelden. Ein erratenes Passwort genügt. Das ist der Weg für den Hauptangriff, und im Bericht an die Manöverleitung steht er ganz oben.
---
> **Tux-Ansage:** Ein guter Bericht zeigt nicht nur Löcher, sondern den kürzesten Weg hindurch.
---
### 2. Deep Dive
Für die Reihenfolge im Bericht zählen zwei Fragen:

- **Erreichbarkeit:** Wie leicht kommt ein Angreifer an den Startpunkt?
- **Wirkung:** Wie weit kommt er von dort?

So ordnen sich die Befunde von hornet-sn03 ein:

- **SSH mit root per Passwort, ohne Firewall:** aus dem Netz erreichbar, führt direkt zu root. Priorität 1.
- **Ungepatchtes openssh-server und Debian ohne Support:** verschärfen Priorität 1, bekannte Lücken bleiben offen.
- **MariaDB auf 0.0.0.0:** aus dem Netz erreichbar, führt zu den Daten.
- **svc-sensor in sudo:** eine Lücke im Dienst führt zu root.
- **lesbare shadow, AppArmor aus:** wirken erst nach dem Einbruch, beschleunigen ihn aber.

Die kleinsten wirksamen Gegenmaßnahmen für den Bericht: \`PermitRootLogin no\`, Firewall mit \`policy drop\`, Sicherheitsupdates einspielen. Alles Weitere kommt in die Nachbesprechung.
---
### 3. Schaubild
\`\`\`
Netz --> :22 sshd --root + Passwort----------> root
Netz --> :3306 mariadbd --------------------> Daten
sensor-ctl --svc-sensor in sudo-------> root
lokales Konto --/etc/shadow lesbar--knacken-> root
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Kürzester Weg: Port 22 ist ohne Firewall erreichbar, `PermitRootLogin yes` mit Passwort lässt root direkt herein, openssh-server ist vier Sicherheitsupdates zurück. Gegenmaßnahme mit Priorität 1: root-Login schließen, Firewall auf `policy drop`, Updates einspielen.' }
                }
            ]
        }
    ]
};
