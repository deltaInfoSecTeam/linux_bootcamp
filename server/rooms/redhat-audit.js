// Geführter Raum "RedHat-Audit: Mission Königin".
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
    sudoL: String.raw`Matching Defaults entries for pruefer on hornet-c2:
    !visiblepw, always_set_home, match_group_by_gid, always_query_group_plugin,
    env_reset, env_keep="COLORS DISPLAY HOSTNAME HISTSIZE KDEDIR LS_COLORS",
    secure_path=/sbin\:/bin\:/usr/sbin\:/usr/bin

User pruefer may run the following commands on hornet-c2:
    (ALL) ALL`,

    osRelease: String.raw`NAME="Red Hat Enterprise Linux"
VERSION="8.10 (Ootpa)"
ID="rhel"
ID_LIKE="fedora"
VERSION_ID="8.10"
PLATFORM_ID="platform:el8"
PRETTY_NAME="Red Hat Enterprise Linux 8.10 (Ootpa)"
ANSI_COLOR="0;31"
CPE_NAME="cpe:/o:redhat:enterprise_linux:8::baseos"
HOME_URL="https://www.redhat.com/"
BUG_REPORT_URL="https://bugzilla.redhat.com/"`,

    advisories: String.raw`Updating Subscription Management repositories.
Last metadata expiration check: 0:41:12 ago on Thu 10 Dec 2026 21:07:03 CET.
RHSA-2026:0412 Important/Sec. openssh-8.0p1-25.el8_10.x86_64
RHSA-2026:0688 Important/Sec. sudo-1.9.5p2-2.el8_10.x86_64
RHSA-2026:1033 Important/Sec. kernel-4.18.0-553.40.1.el8_10.x86_64
RHSA-2026:1290 Moderate/Sec.  glibc-2.28-251.el8_10.13.x86_64`,

    eol: String.raw`eolstat · Red Hat Enterprise Linux

ZWEIG   STATUS                   SUPPORT BIS
10      Voller Support           31.05.2035
9       Voller Support           31.05.2032
8       Nur Wartung              31.05.2029
7       Nur erweiterter Support  30.06.2028

Wartung: nur noch Sicherheits- und kritische Fehlerkorrekturen.
Erweiterter Support: Patches nur über ELS gegen Aufpreis.`,

    ss: String.raw`State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
LISTEN 0      128          0.0.0.0:22         0.0.0.0:*     users:(("sshd",pid=1094,fd=3))
LISTEN 0      32                 *:21               *:*     users:(("vsftpd",pid=1156,fd=3))
LISTEN 0      511                *:443              *:*     users:(("httpd",pid=1210,fd=4))
LISTEN 0      4096               *:9090             *:*     users:(("systemd",pid=1,fd=61))
LISTEN 0      4096       127.0.0.1:8800       0.0.0.0:*     users:(("leitstand",pid=1488,fd=7))
LISTEN 0      128             [::]:22            [::]:*     users:(("sshd",pid=1094,fd=4))`,

    fwStatus: String.raw`● firewalld.service - firewalld - dynamic firewall daemon
   Loaded: loaded (/usr/lib/systemd/system/firewalld.service; disabled; vendor preset: enabled)
   Active: inactive (dead)
     Docs: man:firewalld(1)`,

    iptables: String.raw`Chain INPUT (policy ACCEPT)
target     prot opt source               destination

Chain FORWARD (policy ACCEPT)
target     prot opt source               destination

Chain OUTPUT (policy ACCEPT)
target     prot opt source               destination`,

    sshdConfigRh: String.raw`#	$OpenBSD: sshd_config,v 1.104 2021/07/02 05:11:21 dtucker Exp $

# This system is following system-wide crypto policy. The changes to
# crypto properties (Ciphers, MACs, ...) will not have any effect in
# this or following included files. To override some configuration option,
# write it before this block or include it before this file.
# Please, see manual pages for update-crypto-policies(8) and sshd_config(5).
Include /etc/crypto-policies/back-ends/opensshserver.config

#Port 22
PermitRootLogin no
PasswordAuthentication yes
UsePAM yes
X11Forwarding no
Subsystem	sftp	/usr/libexec/openssh/sftp-server`,

    groupWheel: 'wheel:x:10:johndoe,integrator',

    shadowLs: '-rw-r--r--. 1 root root 1342 Dec  9 16:02 /etc/shadow',

    shadowStat: String.raw`  File: /etc/shadow
  Size: 1342      	Blocks: 8          IO Block: 4096   regular file
Device: fd00h/64768d	Inode: 33620001    Links: 1
Access: (0644/-rw-r--r--)  Uid: (    0/    root)   Gid: (    0/    root)
Context: system_u:object_r:shadow_t:s0
Access: 2026-12-10 21:30:14.000000000 +0100
Modify: 2026-12-09 16:02:51.000000000 +0100
Change: 2026-12-09 16:03:07.000000000 +0100
 Birth: -`,

    sestatus: String.raw`SELinux status:                 enabled
SELinuxfs mount:                /sys/fs/selinux
SELinux root directory:         /etc/selinux
Loaded policy name:             targeted
Current mode:                   permissive
Mode from config file:          permissive
Policy MLS status:              enabled
Policy deny_unknown status:     allowed
Memory protection checking:     actual (secure)
Max kernel policy version:      33`
};

module.exports = {
    id: 'redhat-audit',
    title: 'RedHat-Audit: Mission Königin',
    summary: 'Manöver STAHLREGEN, Tag 2. Um 22:00 öffnet sich das nächste Angriffsfenster des Red Teams, Ziel ist der Leitstand des Drohnenabwehrsystems HORNISSE. Der Integrator nennt den Red-Hat-Host „gehärtet“. Du hast zehn Minuten, um das zu prüfen.',
    group: 'os',
    team: 'blue',
    nav: 'redhat',
    mission: 'königin',
    difficulty: 'Einsteiger',
    timeLimitMin: 10,
    host: 'hornet-c2',
    user: 'pruefer',
    // ASCII-Banner für Raumliste und Einsatzbeschreibung, höchstens 60 Zeichen breit
    banner: String.raw`
██████╗ ███████╗██████╗ ██╗  ██╗ █████╗ ████████╗
██╔══██╗██╔════╝██╔══██╗██║  ██║██╔══██╗╚══██╔══╝
██████╔╝█████╗  ██║  ██║███████║███████║   ██║
██╔══██╗██╔══╝  ██║  ██║██╔══██║██╔══██║   ██║
██║  ██║███████╗██████╔╝██║  ██║██║  ██║   ██║
╚═╝  ╚═╝╚══════╝╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝

╔═════════════════════════════════════════════════╗
║  BLUE TEAM // TICKET B-02         [ DRINGEND ]  ║
╠═════════════════════════════════════════════════╣
║  Von       Kessler, Manöverleitung              ║
║  Betreff   Leitstand vor 22:00 prüfen           ║
║  Host      hornet-c2                            ║
║  Doku      „gehärtet“ (laut Integrator)         ║
║  Auftrag   AUDIT // MISSION KÖNIGIN             ║
╚═════════════════════════════════════════════════╝`,
    // Abschluss: Badge und Schluss-Banner, gespiegelt zum Banner am Anfang
    finale: {
        badge: 'Königinnen-Garde',
        banner: String.raw`
██████╗ ███████╗██████╗ ██╗  ██╗ █████╗ ████████╗
██╔══██╗██╔════╝██╔══██╗██║  ██║██╔══██╗╚══██╔══╝
██████╔╝█████╗  ██║  ██║███████║███████║   ██║
██╔══██╗██╔══╝  ██║  ██║██╔══██║██╔══██║   ██║
██║  ██║███████╗██████╔╝██║  ██║██║  ██║   ██║
╚═╝  ╚═╝╚══════╝╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝

╔═════════════════════════════════════════════════╗
║  BLUE TEAM // TICKET B-02         [ ERLEDIGT ]  ║
╠═════════════════════════════════════════════════╣
║  An        Kessler, Manöverleitung              ║
║  Betreff   Prüfbericht Leitstand                ║
║  Host      hornet-c2                            ║
║  Status    Bericht vor 22:00 abgegeben          ║
║  Auftrag   MISSION KÖNIGIN // ERFÜLLT           ║
║  Badge     KÖNIGINNEN-GARDE                     ║
╚═════════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Dienstag, 21:48 Uhr, Manöver STAHLREGEN. Das Lagebild hat das Angriffsfenster am Nachmittag überstanden. Jetzt landet das nächste Ticket mit dem Vermerk „dringend“ bei dir im Blue Team.',
            'Kessler aus der Manöverleitung schreibt: Um 22:00 öffnet sich das nächste Angriffsfenster. Ziel ist der Leitstand, die Königin im Stock: Hier fällt die Feuerfreigabe für die Abfangdrohnen. Der Integrator, das Systemhaus, das den Leitstand aufgebaut hat, nennt ihn laut Inbetriebnahmeprotokoll „gehärtet“, diesmal auf Red Hat Enterprise Linux.',
            'Du bekommst ein Prüfkonto mit sudo-Rechten, gültig für zehn Minuten. Kessler will vor dem Angriffsfenster wissen: Wer außer dem Betriebsteam kommt an den Leitstand?'
        ],
        mission: 'Prüfe, ob der Red-Hat-Host wirklich gehärtet ist. Finde die kritischsten Abweichungen vom sicheren Zustand und sag am Ende, wer außer dem Betriebsteam noch zu root kommt.',
        rules: [
            'Nur lesen: nichts installieren, nichts ändern, keine Dienste neu starten.',
            'Jede Beobachtung wird am Standardwert von RHEL gemessen. Ein Befund ist eine Abweichung zum Schlechteren, Härtung eine Abweichung zum Besseren.',
            'Die Schritte schalten sich der Reihe nach frei. Erst orientieren, dann bewerten.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Ankommen',
            intro: 'Du bist eingeloggt. Die ersten drei Fragen sind immer dieselben: Was darfst du, welches System ist das, und wie aktuell ist es?',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Was darf dein Konto eigentlich? Lass dir deine sudo-Rechte anzeigen.',
                    commands: [/^sudo (-l|--list|-ll)$/i, /^(-l|--list|-ll)$/i],
                    hint: 'sudo hat eine Option, die nur auflistet und nichts ausführt. Sie steht für „list“.',
                    hint2: 'Schreib sudo, ein Leerzeichen, einen Bindestrich und ein kleines L.',
                    deepDive: `### 1. tl;dr
\`sudo -l\` listet, was dein Konto per sudo ausführen darf. Auf Red Hat fragt sudo nach deinem eigenen Passwort, nicht nach dem von root wie auf SUSE.
---
> **Tux-Ansage:** Neue Familie, neue Hausregeln. Erst lesen, dann klopfen.
---
### 2. Deep Dive
RHEL liefert \`/etc/sudoers\` mit einer aktiven Zeile für die Gruppe wheel aus:

\`\`\`
%wheel  ALL=(ALL)       ALL
\`\`\`

Das heißt:

- **Wer in wheel ist, darf alles,** mit dem eigenen Passwort.
- **Wer nicht in wheel ist, darf nichts,** solange keine eigene Regel existiert.

Damit wird die Gruppe wheel zur wichtigsten Liste auf dem Host. Wer dort steht, ist faktisch root. Merk dir das für später.

Zwei Defaults aus der Ausgabe:

- **!visiblepw:** sudo verweigert die Passworteingabe, wenn sie auf dem Bildschirm sichtbar wäre.
- **secure_path:** sudo nutzt einen festen Suchpfad, eigene Verzeichnisse im PATH zählen nicht.

Woher deine Rechte kommen, zeigt:

\`\`\`
id
sudo grep -v '^#' /etc/sudoers /etc/sudoers.d/*
\`\`\``,
                    display: 'sudo -l',
                    output: OUT.sudoL,
                    note: '(ALL) ALL: jeder Befehl als jeder Benutzer, mit deinem eigenen Passwort.'
                },
                {
                    id: 's2', type: 'cmd', xp: 25,
                    prompt: 'Welches Betriebssystem in welcher Version läuft auf dem Host? Lies die Datei, in der das steht.',
                    commands: [/^(cat|less|more|head) \/etc\/os-release$/i, /^(cat|less|more|head) \/usr\/lib\/os-release$/i, /^(cat|less|more|head) \/etc\/redhat-release$/i],
                    near: [
                        { match: /^hostnamectl( status)?$/i, output: '   Static hostname: hornet-c2\n         Icon name: computer-server\n           Chassis: server\n  Operating System: Red Hat Enterprise Linux 8.10 (Ootpa)\n       CPE OS Name: cpe:/o:redhat:enterprise_linux:8::baseos\n            Kernel: Linux 4.18.0-553.22.1.el8_10.x86_64\n      Architecture: x86-64', note: 'Richtig gelesen, RHEL 8.10. Gesucht ist aber die Datei, aus der hostnamectl das selbst liest.' },
                        { match: /^uname( -[a-z]+)?$/i, output: 'Linux hornet-c2 4.18.0-553.22.1.el8_10.x86_64 #1 SMP x86_64 x86_64 x86_64 GNU/Linux', note: 'Das ist der Kernel. Das el8_10 im Namen verrät die Familie, aber nicht den Namen der Distribution.' }
                    ],
                    hint: 'Die Datei liegt unter /etc und ihr Name sagt, was drinsteht: Betriebssystem und Release.',
                    hint2: 'cat /etc/ und dahinter os-release.',
                    deepDive: `### 1. tl;dr
\`/etc/os-release\` nennt Name und Version. Bei RHEL zählt die **Minor-Version** hinter dem Punkt: 8.10 ist das letzte Minor-Release von RHEL 8.
---
> **Tux-Ansage:** Bei Red Hat ist die Zahl hinter dem Punkt kein Kleingedrucktes.
---
### 2. Deep Dive
Die Felder auf RHEL:

- **VERSION:** \`8.10 (Ootpa)\`, Version und Codename.
- **ID:** \`rhel\`. Verwandte Systeme heißen \`rocky\`, \`almalinux\` oder \`centos\`.
- **ID_LIKE:** \`fedora\`. RHEL stammt von Fedora ab.
- **PLATFORM_ID:** \`platform:el8\`, die Plattform, für die Pakete gebaut sind.

Red Hat pflegt eine Hauptversion zehn Jahre lang. Darin erscheinen Minor-Releases, die letzte ist bei RHEL 8 die 8.10. Ab dann gibt es für RHEL 8 nur noch Korrekturen auf 8.10.

Weitere Quellen auf RHEL:

\`\`\`
cat /etc/redhat-release      # eine Zeile, auch auf alten Systemen
hostnamectl                  # Betriebssystem und Kernel
subscription-manager status  # Registrierung und Abo
\`\`\``,
                    display: 'cat /etc/os-release',
                    output: OUT.osRelease,
                    note: 'RHEL 8.10, das letzte Minor-Release von RHEL 8. Inzwischen gibt es RHEL 9 und 10.'
                },
                {
                    id: 's3', type: 'cmd', xp: 25,
                    prompt: 'Sind alle Sicherheitskorrekturen eingespielt? Red Hat veröffentlicht sie als Advisories. Lass dir die fehlenden Sicherheits-Advisories auflisten.',
                    commands: [/^(dnf|yum) updateinfo (list|--list) (--security|security|--sec)$/i, /^(dnf|yum) (list-sec|list-security)$/i],
                    near: [
                        { match: /^(dnf|yum) updateinfo( summary)?$/i, output: 'Updating Subscription Management repositories.\nLast metadata expiration check: 0:41:12 ago on Thu 10 Dec 2026 21:07:03 CET.\nUpdates Information Summary: available\n    4 Security notice(s)\n        3 Important Security notice(s)\n        1 Moderate Security notice(s)\n    2 Bugfix notice(s)', note: 'Die Zusammenfassung zeigt vier Sicherheitshinweise. Welche das sind, zeigt die Liste.' },
                        { match: /^(dnf|yum) updateinfo (list|--list)$/i, output: OUT.advisories + '\nRHBA-2026:0533 bugfix       tzdata-2026c-1.el8.noarch\nRHBA-2026:0871 bugfix       NetworkManager-1.40.16-18.el8_10.x86_64', note: 'Das ist alles, auch Fehlerkorrekturen. Für das Audit zählt nur eine Kategorie. Filtere danach.' },
                        { match: /^(dnf|yum) check-update( --security)?$/i, output: 'Updating Subscription Management repositories.\n\nglibc.x86_64            2.28-251.el8_10.13        rhel-8-for-x86_64-baseos-rpms\nkernel.x86_64           4.18.0-553.40.1.el8_10    rhel-8-for-x86_64-baseos-rpms\nopenssh.x86_64          8.0p1-25.el8_10           rhel-8-for-x86_64-baseos-rpms\nsudo.x86_64             1.9.5p2-2.el8_10          rhel-8-for-x86_64-baseos-rpms', note: 'Das sind die Pakete. Welches Advisory mit welchem Schweregrad dahintersteht, zeigt updateinfo.' },
                        { match: /^(dnf|yum) (up|update|upgrade|install|distro-sync|makecache|upgrade-minimal)( .*)?$/i, output: 'Abgebrochen: Dieser Befehl verändert das System.', note: 'Nur lesen. Gesucht ist ein Befehl, der die fehlenden Sicherheits-Advisories nur auflistet.' }
                    ],
                    hint: 'Das Paketwerkzeug auf RHEL 8 heißt dnf. Advisories zeigt der Unterbefehl updateinfo. Du willst eine Liste, gefiltert auf Sicherheit.',
                    hint2: 'dnf updateinfo list --security.',
                    deepDive: `### 1. tl;dr
\`dnf updateinfo list --security\` zeigt jedes Sicherheits-Advisory, das für installierte Pakete bereitliegt, aber nicht eingespielt ist. Ein \`RHSA\` ist ein Red Hat Security Advisory.
---
> **Tux-Ansage:** Red Hat schreibt die Warnung. Lesen und handeln muss der Admin.
---
### 2. Deep Dive
Red Hat unterscheidet drei Arten von Advisories:

- **RHSA:** Security Advisory, behebt Sicherheitslücken.
- **RHBA:** Bug Fix Advisory, behebt Fehler.
- **RHEA:** Enhancement Advisory, bringt Neuerungen.

Der Schweregrad steht direkt dabei: \`Critical\`, \`Important\`, \`Moderate\`, \`Low\`.

Was ein Advisory behebt, zeigt dnf ohne etwas zu installieren:

\`\`\`
dnf updateinfo info RHSA-2026:0412
\`\`\`

Dort stehen die CVE-Nummern und eine Beschreibung.

Auf RHEL 8 ist \`yum\` nur ein Verweis auf \`dnf\`. Beide Namen funktionieren.`,
                    display: 'dnf updateinfo list --security',
                    output: OUT.advisories,
                    note: 'Vier Sicherheits-Advisories fehlen: openssh, sudo, Kernel und glibc. Drei davon Important.'
                }
            ]
        },
        {
            id: 't2',
            title: 'Erste Befunde',
            intro: 'Version und Patchstand liegen vor. Jetzt bewertest du, was das für den Einsatz bedeutet. Nicht jede Prüfung endet mit einem Befund.',
            steps: [
                {
                    id: 's4', type: 'finding', xp: 50, ref: 's2',
                    prompt: 'Prüfe in eolstat, welchen Support RHEL 8 heute noch hat. Wie bewertest du das?',
                    eolstat: { path: '#os/rhel', label: 'Red Hat Enterprise Linux', excerpt: OUT.eol },
                    choices: [
                        'RHEL 8 hat keinen Support mehr, der Host darf so nicht in den Einsatz.',
                        'RHEL 8 ist in der Wartungsphase bis 31.05.2029. Sicherheitskorrekturen kommen noch. Kein akuter Befund, aber das Upgrade auf 9 oder 10 gehört in die Planung.',
                        'RHEL 8.10 ist die neueste Version, besser geht es nicht.',
                        'Ohne Abo gibt es nur noch Support bis Ende des Jahres.'
                    ],
                    correct: 1,
                    keywords: [['wartung', 'maintenance', '2029', 'unterstützt', 'ok', 'kein befund', 'upgrade', 'planen', 'noch im support', 'support läuft noch', 'noch support', 'noch bis', 'bekommt noch', 'noch sicherheit', 'noch update', 'noch patch', 'noch gepflegt', 'noch unterstützt', 'hat support']],
                    reject: ['kein support', 'keinen support', 'ende des jahres', 'nicht mehr unterstützt'],
                    hint: 'Such in eolstat die Zeile 8. Was steht in der Spalte Status, und was heißt das laut Fußzeile?',
                    hint2: 'Nur Wartung heißt: Sicherheitskorrekturen kommen weiter, bis 31.05.2029. Das ist kein Befund, aber ein Termin.',
                    deepDive: `### 1. tl;dr
RHEL 8 ist seit dem 31.05.2024 in der Wartungsphase. Sicherheitskorrekturen kommen bis zum 31.05.2029, danach nur noch gegen Aufpreis über ELS bis 2032. Für den Einsatz reicht das. Die Migration auf 9 oder 10 muss aber geplant werden.
---
> **Tux-Ansage:** Nicht jede graue Strähne ist ein Notfall. Ein Termin beim Friseur ist trotzdem fällig.
---
### 2. Deep Dive
Red Hat pflegt eine Hauptversion in Phasen:

- **Full Support:** etwa fünf Jahre. Sicherheitskorrekturen, Fehlerkorrekturen, neue Hardware, neue Funktionen.
- **Maintenance Support:** etwa weitere fünf Jahre. Nur noch Sicherheits- und kritische Fehlerkorrekturen.
- **Extended Life Cycle Support (ELS):** gegen Aufpreis, einige Jahre über das Ende hinaus.

Für RHEL 8:

- Full Support bis 31.05.2024
- Maintenance bis 31.05.2029
- ELS bis 31.05.2032

Die Bewertung ist hier **OK**: Patches gibt es, nur eingespielt werden müssen sie. Ein Auditor, der jeden älteren Release als Befund meldet, verliert schnell sein Gewicht im Bericht.

Eine Auflage gehört trotzdem in den Bericht: Der Betrieb muss ein Upgrade vor 2029 einplanen. Den Pfad prüft ohne Änderung:

\`\`\`
leapp preupgrade
\`\`\`

Das schreibt nur einen Bericht, schaltet aber nichts um. Im Audit trotzdem nicht ausführen, es installiert vorher Pakete.`,
                    finding: { level: 'OK', text: 'RHEL 8.10 ist in der Wartungsphase, Sicherheitskorrekturen kommen bis 31.05.2029, mit ELS bis 31.05.2032. Kein Befund. Auflage für den Betrieb: Upgrade auf RHEL 9 oder 10 vor 2029 einplanen.' }
                },
                {
                    id: 's5', type: 'finding', xp: 50, ref: 's3',
                    prompt: 'Schau dir die Liste der fehlenden Advisories an. Was ist hier das Problem?',
                    choices: [
                        'Die Advisories sind nur Fehlerkorrekturen und können warten.',
                        'RHSA heißt, dass Red Hat die Pakete zurückgezogen hat.',
                        'Das System ist nicht registriert und bekommt keine Updates.',
                        'Vier Sicherheits-Advisories für openssh, sudo, Kernel und glibc sind nicht eingespielt, obwohl sie bereitliegen.'
                    ],
                    correct: 3,
                    keywords: [['security', 'sicherheit', 'rhsa', 'advisor', 'patch', 'update', 'aktualis', 'eingespielt', 'veralt', 'nicht installiert', 'offen', 'fehl']],
                    reject: ['nur fehlerkorrektur', 'können warten', 'zurückgezogen', 'nicht registriert'],
                    hint: 'Was bedeutet das Kürzel RHSA, und was die Angabe Important/Sec.?',
                    hint2: 'RHSA sind Sicherheits-Advisories. Sie stehen in der Liste, weil sie für installierte Pakete fehlen.',
                    deepDive: `### 1. tl;dr
Vier Sicherheits-Advisories fehlen, drei davon \`Important\`. Anders als auf einem System ohne Support liegen die Korrekturen hier bereit. Es fehlt nur der Prozess, der sie einspielt.
---
> **Tux-Ansage:** Der Lieferdienst hat geklingelt. Die Tür hat keiner aufgemacht.
---
### 2. Deep Dive
Standard auf RHEL: Updates spielt der Admin selbst ein. Gehärtet ist ein Host, auf dem ein Zeitplan mindestens die Sicherheitskorrekturen einspielt, zum Beispiel mit \`dnf-automatic\`:

\`\`\`
# /etc/dnf/automatic.conf
[commands]
upgrade_type = security
apply_updates = yes
\`\`\`

Ob das eingerichtet ist, zeigt:

\`\`\`
systemctl list-timers 'dnf-automatic*'
\`\`\`

Zwei Besonderheiten:

- **Kernel:** wirkt erst nach einem Neustart. \`uname -r\` gegen \`rpm -q kernel\` zeigt, ob der laufende Kernel der neueste ist.
- **glibc:** fast jeder Prozess nutzt sie. \`dnf needs-restarting -r\` sagt, ob ein Neustart nötig ist.`,
                    finding: { level: 'BEFUND', text: 'Vier Sicherheits-Advisories sind nicht eingespielt: openssh, sudo, Kernel (braucht Neustart) und glibc. Die Korrekturen liegen bereit. Ein Patch-Prozess wie dnf-automatic ist nicht erkennbar.' }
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
                    hint: 'Das Werkzeug heißt ss. Du brauchst drei Optionen: TCP, lauschend und Prozess.',
                    hint2: 'sudo ss -tlpn.',
                    deepDive: `### 1. tl;dr
\`ss -tlpn\` zeigt alle lauschenden TCP-Ports mit Adresse und Prozess. Neu ist hier der Stern: \`*:21\` heißt alle Schnittstellen, IPv4 und IPv6 zugleich.
---
> **Tux-Ansage:** Ein Stern vor dem Port ist kein Gütesiegel. Er heißt: alle dürfen.
---
### 2. Deep Dive
Die Adressspalte kennt vier Formen:

- **0.0.0.0:** alle IPv4-Schnittstellen.
- **[::]:** alle IPv6-Schnittstellen.
- **\\*:** ein Socket für IPv4 und IPv6 zugleich.
- **127.0.0.1:** nur lokal.

Die Dienste auf hornet-c2:

- **sshd :22:** Fernwartung.
- **vsftpd :21:** FTP-Server. Auf RHEL nicht vorinstalliert.
- **httpd :443:** Apache mit TLS.
- **systemd :9090:** Hier lauscht systemd für die Web-Konsole Cockpit. Der Dienst startet erst, wenn jemand verbindet. Im Standard ist das ausgeschaltet.
- **leitstand :8800:** die Leitstand-Software mit der Feuerfreigabe, nur lokal.`,
                    display: 'sudo ss -tlpn',
                    output: OUT.ss,
                    note: 'Fünf Dienste aus dem Netz erreichbar. Zwei davon sind im Standard nicht da: FTP auf 21 und Cockpit auf 9090.'
                },
                {
                    id: 's7', type: 'finding', xp: 50, ref: 's6',
                    prompt: 'Einer der Dienste fällt besonders auf. Was ist hier das Problem?',
                    choices: [
                        'sshd lauscht doppelt, einmal für IPv4 und einmal für IPv6.',
                        'Auf Port 21 läuft ein FTP-Server. FTP überträgt Benutzername und Passwort im Klartext, jeder im Netz kann mitlesen.',
                        'leitstand lauscht nur auf 127.0.0.1 und ist deshalb nicht erreichbar.',
                        'httpd auf 443 nutzt eine unsichere Portnummer.'
                    ],
                    correct: 1,
                    keywords: [['ftp', 'vsftpd', '21'], ['klartext', 'unverschlüsselt', 'unverschluesselt', 'mitles', 'passwort', 'sniff', 'abhör', 'abhoer']],
                    hint: 'Welcher Dienst stammt aus einer Zeit, in der Verschlüsselung noch kein Standard war?',
                    hint2: 'FTP auf Port 21. Was passiert mit dem Passwort beim Login?',
                    deepDive: `### 1. tl;dr
FTP schickt Benutzername und Passwort im Klartext. Wer auf dem Weg mitlauscht, hat danach ein gültiges Konto. Auf RHEL ist kein FTP-Server vorinstalliert, er wurde also absichtlich eingerichtet.
---
> **Tux-Ansage:** FTP ist eine Postkarte. Jeder Briefträger kann das Passwort lesen.
---
### 2. Deep Dive
Ein FTP-Login sieht auf der Leitung so aus:

\`\`\`
USER integrator
PASS ...
230 Login successful.
\`\`\`

Das Passwort steht dort, wo die Punkte sind, lesbar. vsftpd nutzt auf RHEL die normalen Systemkonten. Das FTP-Passwort ist also dasselbe wie für SSH.

Standard auf RHEL: kein FTP-Server. Gehärtet:

- **Dateien per SFTP** über den vorhandenen sshd übertragen.
- **Wenn FTP sein muss:** \`ssl_enable=YES\` und \`force_local_logins_ssl=YES\` in \`/etc/vsftpd/vsftpd.conf\`.

Ebenfalls prüfen: **Cockpit auf 9090.** Die Web-Konsole akzeptiert Systemkonten mit Passwort und kann alles, was das Konto per sudo darf. Im Standard ist \`cockpit.socket\` aus.

Welche Konten FTP nutzen, zeigt das Log:

\`\`\`
sudo grep 'OK LOGIN' /var/log/vsftpd.log
\`\`\``,
                    finding: { level: 'BEFUND', text: 'vsftpd lauscht auf *:21 und überträgt Zugangsdaten im Klartext. Auf RHEL ist kein FTP-Server Standard. Abschalten und durch SFTP ersetzen. Prüfen: Cockpit auf 9090 ist ebenfalls zusätzlich aktiviert.' }
                },
                {
                    id: 's19', type: 'cmd', xp: 25,
                    prompt: 'Wer nutzt den FTP-Server überhaupt? Such im Log von vsftpd nach erfolgreichen Anmeldungen.',
                    commands: [
                        /^grep (-[a-z]+ )?(['"]?OK LOGIN['"]?|['"]?integrator['"]?) \/var\/log\/vsftpd\.log$/i,
                        /^(cat|less|more|tail( -n ?\d+| -\d+)?) \/var\/log\/vsftpd\.log$/i
                    ],
                    root: 'grep: /var/log/vsftpd.log: Keine Berechtigung',
                    near: [
                        { match: /^(journalctl -u vsftpd(\.service)?|systemctl status vsftpd(\.service)?)$/i, output: 'vsftpd.service - Vsftpd ftp daemon\n     Active: active (running) since Mon 2026-12-14 06:58:11 CET', note: 'Der Dienst läuft, aber die Anmeldungen schreibt vsftpd in seine eigene Logdatei unter /var/log.' },
                        { match: /^(last|lastlog)( .*)?$/i, output: 'integrator  pts/0  192.0.2.15  Tue Dec 15 07:44   still logged in', note: 'Das sind Anmeldungen am System. FTP-Logins stehen im Log von vsftpd.' }
                    ],
                    hint: 'vsftpd schreibt in /var/log/vsftpd.log. Erfolgreiche Anmeldungen enthalten den Text OK LOGIN. Das Log darf nur root lesen.',
                    hint2: "sudo grep 'OK LOGIN' /var/log/vsftpd.log",
                    deepDive: `### 1. tl;dr
Das vsftpd-Log zeigt, welches Konto sich wann von wo per FTP angemeldet hat. Hier ist es das Konto integrator, jeden Morgen, also geht sein Passwort regelmäßig im Klartext durchs Netz.
---
> **Tux-Ansage:** Ein offener Port ist eine Möglichkeit. Ein Eintrag im Log ist ein Beweis.
---
### 2. Deep Dive
Eine Zeile im Log:

\`\`\`
Tue Dec 15 07:41:12 2026 [pid 3121] [integrator] OK LOGIN: Client "192.0.2.15"
\`\`\`

- **[integrator]:** das Konto, mit dem sich jemand angemeldet hat.
- **OK LOGIN:** Anmeldung erfolgreich. Fehlversuche heißen \`FAIL LOGIN\`.
- **Client:** die Adresse, von der die Anmeldung kam.

Das Log gehört root und ist für andere nicht lesbar, deshalb \`sudo\`.

Gezielt nach einem Konto suchen:

\`\`\`
sudo grep '\\[integrator\\]' /var/log/vsftpd.log
\`\`\``,
                    display: "sudo grep 'OK LOGIN' /var/log/vsftpd.log",
                    output: `Mon Dec 14 07:39:55 2026 [pid 2210] [integrator] OK LOGIN: Client "192.0.2.15"
Mon Dec 14 16:02:31 2026 [pid 2874] [integrator] OK LOGIN: Client "192.0.2.15"
Tue Dec 15 07:41:12 2026 [pid 3121] [integrator] OK LOGIN: Client "192.0.2.15"
Tue Dec 15 13:18:47 2026 [pid 3390] [integrator] OK LOGIN: Client "192.0.2.15"`,
                    note: 'Nur ein Konto nutzt FTP: integrator, mehrmals am Tag. Sein Passwort geht also regelmäßig im Klartext durchs Netz. Merk dir den Namen.'
                },
                {
                    id: 's8', type: 'cmd', xp: 25,
                    prompt: 'Filtert eine Firewall den Zugriff auf diese Ports? Frag firewalld, ob es läuft.',
                    commands: [/^firewall-cmd --state$/i],
                    near: [
                        { match: /^systemctl (status|is-active|is-enabled) firewalld(\.service)?$/i, output: OUT.fwStatus, note: 'Richtig gelesen: firewalld ist aus und startet auch nicht beim Booten. Gesucht ist aber die Frage direkt an firewalld.' },
                        { match: /^firewall-cmd (--list-all|--get-active-zones|--get-default-zone|--list-services)$/i, output: 'FirewallD is not running', note: 'Diese Frage beantwortet firewalld nur, wenn es läuft. Frag zuerst nach seinem Zustand.' },
                        { match: /^iptables (-L|-nL|-L -n|-nvL|-L -n -v|-S)$/i, output: OUT.iptables, note: 'Alle Ketten leer, Richtlinie ACCEPT. Nichts wird gefiltert. Gesucht ist aber, ob firewalld selbst läuft.' }
                    ],
                    hint: 'firewalld wird mit firewall-cmd gesteuert. Es gibt eine Option, die nur den Zustand meldet.',
                    hint2: 'firewall-cmd --state.',
                    deepDive: `### 1. tl;dr
\`firewall-cmd --state\` meldet \`running\` oder \`not running\`. Auf hornet-c2 läuft keine Firewall. Jeder lauschende Port ist damit aus dem Netz erreichbar.
---
> **Tux-Ansage:** Eine Firewall, die nicht läuft, hat die gleiche Wirkung wie keine.
---
### 2. Deep Dive
Standard auf RHEL: firewalld ist installiert, aktiviert und läuft. Die Zone \`public\` lässt nur \`ssh\`, \`dhcpv6-client\` und \`cockpit\` durch.

Ob der Dienst beim Booten startet, zeigt:

\`\`\`
systemctl is-enabled firewalld
\`\`\`

Hier: \`disabled\`. In \`systemctl status\` steht dazu \`vendor preset: enabled\`. Der Hersteller will sie an, jemand hat sie ausgeschaltet.

Darunter liegt nftables. Ohne firewalld sind dessen Regeln leer:

\`\`\`
sudo nft list ruleset
\`\`\``,
                    display: 'firewall-cmd --state',
                    output: 'not running',
                    note: 'firewalld läuft nicht. Nichts filtert die fünf offenen Ports.'
                },
                {
                    id: 's9', type: 'finding', xp: 50, ref: 's8',
                    prompt: 'firewalld meldet „not running“. Was ist hier das Problem?',
                    choices: [
                        'firewalld ist abgeschaltet, im Standard läuft es. Alle lauschenden Dienste, auch FTP und Cockpit, sind ungefiltert aus dem Netz erreichbar.',
                        'firewalld läuft nur im Hintergrund und zeigt das nicht an.',
                        'Ohne firewalld greift automatisch die Zone public.',
                        'Kein Problem, SELinux ersetzt die Firewall.'
                    ],
                    correct: 0,
                    keywords: [['firewall', 'firewalld', 'filter'], ['aus', 'abgeschaltet', 'deaktiv', 'not running', 'läuft nicht', 'laeuft nicht', 'inaktiv', 'disabled', 'keine', 'offen', 'ungefiltert']],
                    hint: 'Was ist der Standard auf RHEL, und was bedeutet es für die Ports aus dem letzten Schritt?',
                    hint2: 'Im Standard läuft firewalld mit der Zone public. Hier läuft es nicht, also kommt alles durch.',
                    deepDive: `### 1. tl;dr
firewalld ist im Standard an. Hier ist es abgeschaltet und beim Booten deaktiviert. Damit erreicht jeder im Netz alle fünf Dienste, auch die, die im Standard gar nicht durchgelassen würden.
---
> **Tux-Ansage:** Der Integrator hat das Tor ausgehängt, weil es beim Einbau im Weg war.
---
### 2. Deep Dive
Typischer Grund: Während der Inbetriebnahme stört die Firewall, also wird sie abgeschaltet und danach vergessen.

Standard auf RHEL:

- **firewalld:** enabled und running.
- **Zone public:** nur ssh, dhcpv6-client, cockpit.

Gehärtet:

- **firewalld an,** nur die Dienste freigeben, die gebraucht werden.
- **cockpit aus der Zone entfernen,** wenn die Web-Konsole nicht genutzt wird.
- **ssh auf ein Verwaltungsnetz beschränken,** zum Beispiel mit einer Zone für \`192.0.2.0/24\`.

SELinux ersetzt keine Firewall. SELinux regelt, was ein Prozess auf dem Host darf, nicht wer ihn aus dem Netz erreicht.`,
                    finding: { level: 'BEFUND', text: 'firewalld ist abgeschaltet und beim Booten deaktiviert (Standard: enabled und running mit Zone public). Alle lauschenden Dienste, darunter FTP und Cockpit, sind ungefiltert erreichbar. firewalld aktivieren und nur benötigte Dienste freigeben.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'SSH und Kryptografie',
            intro: 'Auf RHEL legt nicht jeder Dienst selbst fest, welche Verschlüsselung er nutzt. Das regelt eine systemweite Richtlinie für SSH, TLS und Co. Du prüfst, welche hier gilt.',
            steps: [
                {
                    id: 's10', type: 'cmd', xp: 25,
                    prompt: 'Welche systemweite Kryptorichtlinie ist auf hornet-c2 eingestellt?',
                    commands: [/^update-crypto-policies --show$/i, /^(cat|less|more) \/etc\/crypto-policies\/config$/i],
                    near: [
                        { match: /^(cat|less|more) \/etc\/ssh\/sshd_config$/i, output: OUT.sshdConfigRh, note: 'Keine Zeile zu Ciphers oder MACs. Der Kommentar oben sagt, woher sie kommen: aus der systemweiten Richtlinie.' },
                        { match: /^update-crypto-policies --set( .*)?$/i, output: 'Abgebrochen: Dieser Befehl verändert das System.', note: 'Nur lesen. Gesucht ist die Option, die die Richtlinie nur anzeigt.' }
                    ],
                    hint: 'Das Werkzeug heißt update-crypto-policies. Es hat eine Option, die nur anzeigt, was eingestellt ist.',
                    hint2: 'update-crypto-policies --show.',
                    deepDive: `### 1. tl;dr
\`update-crypto-policies --show\` nennt die Richtlinie, die für OpenSSH, OpenSSL, GnuTLS, Kerberos und weitere gilt. Hier steht \`LEGACY\`.
---
> **Tux-Ansage:** Ein Schalter für alle Schlösser im Haus. Praktisch, solange er richtig steht.
---
### 2. Deep Dive
Seit RHEL 8 gibt es systemweite Kryptorichtlinien. Die Auswahl:

- **DEFAULT:** der Standard. TLS 1.2 und 1.3, RSA und DH ab 2048 Bit.
- **LEGACY:** maximale Kompatibilität mit alten Gegenstellen. Zusätzlich TLS 1.0 und 1.1, RSA und DH ab 1024 Bit, SHA-1 in Signaturen.
- **FUTURE:** strenger. RSA und DH ab 3072 Bit, kein SHA-1.
- **FIPS:** nur nach FIPS 140 zugelassene Verfahren.

Dazu kommen Unterrichtlinien, zum Beispiel \`DEFAULT:NO-SHA1\`.

Die Richtlinie steht in \`/etc/crypto-policies/config\`. Die erzeugten Einstellungen je Dienst liegen in \`/etc/crypto-policies/back-ends/\`. Dort zeigt \`opensshserver.config\`, welche Verfahren sshd tatsächlich anbietet.`,
                    display: 'update-crypto-policies --show',
                    output: 'LEGACY',
                    note: 'LEGACY statt DEFAULT. Die Richtlinie gilt für SSH, httpd und jede andere Bibliothek auf dem Host.'
                },
                {
                    id: 's11', type: 'finding', xp: 50, ref: 's10',
                    prompt: 'Die Kryptorichtlinie steht auf LEGACY. Was ist hier das Problem?',
                    choices: [
                        'LEGACY ist die strengste Richtlinie, sie verbietet alte Verfahren.',
                        'LEGACY betrifft nur alte Programme, SSH und httpd sind nicht betroffen.',
                        'LEGACY lässt veraltete Verfahren zu: TLS 1.0 und 1.1, RSA- und DH-Schlüssel ab 1024 Bit und SHA-1. Der Standard ist DEFAULT.',
                        'Ohne Neustart gilt die Richtlinie nicht.'
                    ],
                    correct: 2,
                    keywords: [['legacy', 'richtlinie', 'policy'], ['tls 1.0', 'tls 1.1', 'tls1.0', 'tls1.1', '1024', 'sha-1', 'sha1', 'veraltet', 'schwach', 'unsicher', 'alt', 'default']],
                    reject: ['strengste', 'verbietet alte', 'nicht betroffen', 'nur alte programme'],
                    hint: 'Was erlaubt LEGACY, was DEFAULT verbietet?',
                    hint2: 'TLS 1.0 und 1.1, 1024-Bit-Schlüssel und SHA-1. Alles seit Jahren als unsicher eingestuft.',
                    deepDive: `### 1. tl;dr
LEGACY schaltet veraltete Verfahren für alle Dienste frei. Ein Angreifer kann eine Verbindung auf das schwächste gemeinsame Verfahren herunterhandeln. Standard ist DEFAULT, gehärtet ist FUTURE oder \`DEFAULT:NO-SHA1\`.
---
> **Tux-Ansage:** Ein Schloss, das auch alte Schlüssel annimmt, nimmt auch nachgemachte an.
---
### 2. Deep Dive
Was LEGACY gegenüber DEFAULT erlaubt:

- **TLS 1.0 und 1.1:** seit 2021 offiziell abgekündigt.
- **RSA und DH ab 1024 Bit:** gelten als brechbar mit genug Rechenleistung.
- **SHA-1 in Signaturen:** Kollisionen sind seit 2017 praktisch gezeigt.

Typischer Grund: Ein altes Gerät konnte sich nicht verbinden, und LEGACY war die schnelle Lösung. Besser ist eine Ausnahme nur für diesen einen Dienst.

Standard auf RHEL 8: \`DEFAULT\`. Gehärtet:

\`\`\`
update-crypto-policies --show
FUTURE
\`\`\`

oder \`DEFAULT:NO-SHA1\`, wenn FUTURE zu streng ist. Nach dem Umstellen müssen Dienste neu starten. Im Audit wird das nur empfohlen, nicht getan.`,
                    finding: { level: 'BEFUND', text: 'Systemweite Kryptorichtlinie LEGACY (Standard: DEFAULT). Erlaubt TLS 1.0/1.1, RSA- und DH-Schlüssel ab 1024 Bit und SHA-1 für SSH, httpd und alle anderen Dienste. Auf DEFAULT zurückstellen, gehärtet FUTURE oder DEFAULT:NO-SHA1.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Konten und Rechte',
            intro: 'Auf RHEL ist die Zeile %wheel ALL=(ALL) ALL im Standard aktiv. Wer in wheel ist, darf per sudo alles. Du prüfst, wer dort steht, und wer die Passwort-Hashes lesen kann.',
            steps: [
                {
                    id: 's12', type: 'cmd', xp: 25,
                    prompt: 'Wer ist Mitglied der Gruppe wheel?',
                    commands: [/^getent group wheel$/i, /^grep (-[a-z]+ )?['"]?\^?wheel:?['"]? \/etc\/group$/i],
                    near: [
                        { match: /^(cat|less|more) \/etc\/group$/i, output: 'root:x:0:\n...\nwheel:x:10:johndoe,integrator\n...', note: 'Steht drin, aber suchen musst du selbst. Gezielter geht es mit getent und dem Gruppennamen.' },
                        { match: /^(id|groups)$/i, output: 'uid=1003(pruefer) gid=1003(pruefer) groups=1003(pruefer)', note: 'Das bist du. Gefragt ist, wer sonst in wheel steht.' }
                    ],
                    hint: 'getent fragt die Benutzerdatenbank ab. Du willst eine Gruppe, und zwar wheel.',
                    hint2: 'getent group wheel.',
                    deepDive: `### 1. tl;dr
\`getent group wheel\` zeigt die Mitglieder von wheel. Auf RHEL ist das gleichbedeutend mit: Wer darf per sudo alles?
---
> **Tux-Ansage:** Auf Red Hat ist wheel kein Stammtisch. Es ist der Schlüsselbund.
---
### 2. Deep Dive
Aufbau der Zeile:

\`\`\`
wheel:x:10:johndoe,integrator
\`\`\`

- **wheel:** Name der Gruppe.
- **x:** Passwortfeld, ungenutzt.
- **10:** Gruppen-ID. Auf RHEL hat wheel immer die 10.
- **johndoe,integrator:** Mitglieder.

\`getent\` ist besser als \`cat /etc/group\`, weil es auch Gruppen aus LDAP oder FreeIPA findet. Auf RHEL hängen Server oft an einem Verzeichnisdienst.

Wann ein Konto zuletzt angemeldet war, zeigt:

\`\`\`
last integrator | head
lastlog -u integrator
\`\`\``,
                    display: 'getent group wheel',
                    output: OUT.groupWheel,
                    note: 'Zwei Mitglieder: johndoe und integrator.'
                },
                {
                    id: 's13', type: 'finding', xp: 50, ref: 's12',
                    prompt: 'Schau dir die Mitglieder von wheel an. Was ist hier das Problem?',
                    choices: [
                        'wheel hat die Gruppen-ID 10, das ist zu niedrig.',
                        'johndoe ist in wheel, das ist ein Beispielkonto.',
                        'Die Gruppe wheel sollte leer sein, sonst funktioniert sudo nicht.',
                        'Das Konto integrator ist noch in wheel. Der Integrator hat damit auch im laufenden Betrieb volle root-Rechte.'
                    ],
                    correct: 3,
                    keywords: [['integrator'], ['wheel', 'sudo', 'root', 'admin', 'rechte', 'entfern', 'sperr', 'betrieb', 'systemhaus', 'extern']],
                    hint: 'Wer von beiden gehört im laufenden Betrieb nicht mehr auf diesen Host?',
                    hint2: 'Der Integrator baut das System, betreibt es aber nicht. Sein Konto hat in wheel nichts mehr verloren.',
                    deepDive: `### 1. tl;dr
Das Konto \`integrator\` gehört dem Systemhaus, das den Host eingerichtet hat. In wheel hat es per sudo volle root-Rechte. Nach der Inbetriebnahme muss es raus, am besten ganz gesperrt.
---
> **Tux-Ansage:** Der Handwerker gibt nach dem Umbau den Schlüssel ab. Auch wenn er sehr nett war.
---
### 2. Deep Dive
Typisch nach einer Inbetriebnahme: Während der Einrichtung braucht der Integrator root. Danach wird vergessen, das Konto zu entfernen.

Nach der Inbetriebnahme gehören geprüft:

- **Gruppen:** wheel und alle Gruppen mit Regeln in sudoers.
- **Schlüssel:** \`~integrator/.ssh/authorized_keys\`, sonst geht es auch ohne Passwort.
- **Ablauf:** \`chage -l integrator\` zeigt, ob das Konto ein Ablaufdatum hat.

Standard auf RHEL: wheel ist leer, bis ein Admin jemanden einträgt. Gehärtet heißt: nur benannte Betreiber in wheel, Fremdkonten gesperrt mit:

\`\`\`
usermod -L -e 1 integrator
\`\`\`

Im Audit wird das nur empfohlen, nicht getan.`,
                    finding: { level: 'BEFUND', text: 'Das Konto `integrator` des externen Systemhauses ist Mitglied in `wheel` und hat damit per sudo volle root-Rechte. Vor dem Angriffsfenster aus wheel entfernen und sperren, authorized_keys prüfen.' }
                },
                {
                    id: 's14', type: 'cmd', xp: 25,
                    prompt: 'In /etc/shadow stehen die Passwort-Hashes. Wer darf die Datei lesen? Lass dir ihre Rechte anzeigen.',
                    commands: [/^ls (-[a-z]+ )*-[a-z]*l[a-z]*( -[a-z]+)* \/etc\/shadow$/i, /^stat \/etc\/shadow$/i],
                    near: [
                        { match: /^(cat|less|more|head|tail) \/etc\/shadow$/i, output: 'Abgebrochen: Im Audit liest du keine Passwort-Hashes aus.', note: 'Für das Audit reichen die Rechte der Datei. Wer sie lesen darf, sagt ls.' },
                        { match: /^getent shadow( .*)?$/i, output: 'Abgebrochen: Im Audit liest du keine Passwort-Hashes aus.', note: 'Für das Audit reichen die Rechte der Datei. Wer sie lesen darf, sagt ls.' },
                        { match: /^ls (-[a-z]+ )*-[a-z]*l[a-z]*( -[a-z]+)* \/etc\/passwd$/i, output: '-rw-r--r--. 1 root root 2183 Dec  9 16:02 /etc/passwd', note: 'Für passwd ist 644 richtig, dort stehen keine Hashes. Gefragt ist die andere Datei.' }
                    ],
                    hint: 'ls zeigt mit einer Option für das lange Format Rechte, Besitzer und Gruppe an.',
                    hint2: 'ls -l /etc/shadow.',
                    deepDive: `### 1. tl;dr
\`ls -l /etc/shadow\` zeigt Rechte, Besitzer und Gruppe. Hier steht \`-rw-r--r--\`: Jeder Benutzer auf dem Host darf die Hashes lesen.
---
> **Tux-Ansage:** Das Tresorbuch liegt im Flur. Jeder darf mal reinschauen.
---
### 2. Deep Dive
So liest du die Rechte:

\`\`\`
-rw-r--r--.
\`\`\`

- **Erstes Zeichen:** \`-\` heißt normale Datei.
- **rw-:** Besitzer root darf lesen und schreiben.
- **r--:** Gruppe root darf lesen.
- **r--:** alle anderen dürfen lesen.
- **Punkt am Ende:** Die Datei hat einen SELinux-Kontext. Den zeigt \`ls -Z\`.

Standard auf RHEL: \`----------\`, also 000, root:root. Nicht einmal root hat Leserechte, root liest trotzdem, weil root die Dateirechte übergeht. Alle anderen kommen nicht heran.

Auf Debian ist es 640 mit der Gruppe shadow. Beides ist sicher, 644 ist es nirgends.`,
                    display: 'ls -l /etc/shadow',
                    output: OUT.shadowLs,
                    note: '644: Jeder darf lesen. Der Punkt hinter den Rechten heißt, die Datei hat einen SELinux-Kontext.'
                },
                {
                    id: 's15', type: 'finding', xp: 50, ref: 's14',
                    prompt: '/etc/shadow hat die Rechte -rw-r--r--. Was ist hier das Problem?',
                    choices: [
                        'root sollte keine Schreibrechte haben.',
                        'Jeder Benutzer und jeder Dienst kann die Passwort-Hashes lesen und offline knacken. Standard auf RHEL ist 000 root:root.',
                        'Der Punkt hinter den Rechten bedeutet, dass die Datei beschädigt ist.',
                        'Kein Problem, die Hashes sind verschlüsselt und können nicht gelesen werden.'
                    ],
                    correct: 1,
                    keywords: [['shadow', 'hash', 'passwort', 'kennwort'], ['lesbar', 'lesen', 'jeder', 'alle', '644', 'world', 'other', 'knack', 'crack', 'offline', '000', '0000']],
                    reject: ['kein problem', 'können nicht gelesen'],
                    hint: 'Wer steckt hinter der dritten Rechtegruppe r--, und was kann man mit einem Hash anfangen?',
                    hint2: 'Alle anderen dürfen lesen. Einen Hash kann man auf einem fremden Rechner in Ruhe durchprobieren.',
                    deepDive: `### 1. tl;dr
Mit 644 kann jedes Konto und jeder Dienst die Hashes lesen. Ein Angreifer, der über httpd oder FTP eine Shell bekommt, kopiert die Datei und knackt die Passwörter offline. Standard auf RHEL ist 000 root:root.
---
> **Tux-Ansage:** Ein Hash ist kein Passwort. Aber er verrät jedes schwache Passwort, wenn man ihm Zeit gibt.
---
### 2. Deep Dive
Hashes sind Einwegfunktionen. Knacken heißt: Kandidaten durchprobieren, bis ein Hash passt. Das geht offline, ohne Sperre, ohne Log, mit voller Rechenleistung.

Welches Verfahren genutzt wird, steht in \`/etc/login.defs\`:

\`\`\`
grep ENCRYPT_METHOD /etc/login.defs
\`\`\`

Auf RHEL 8 ist das SHA512. Starke Passwörter halten auch dann lange, schwache nicht.

SELinux hätte hier eine zweite Schranke: Die Datei hat den Typ \`shadow_t\`, den Dienste wie httpd nicht lesen dürfen. Das greift aber nur im Modus Enforcing. Dazu gleich mehr.

Prüfen, ob noch mehr Dateien vom Standard abweichen:

\`\`\`
rpm -Va shadow-utils setup
\`\`\`

\`rpm -V\` vergleicht Dateien mit dem, was das Paket ausgeliefert hat. Ein \`M\` heißt: Rechte geändert.`,
                    finding: { level: 'BEFUND', text: '/etc/shadow hat die Rechte 644 (Standard auf RHEL: 000 root:root). Jedes Konto und jeder Dienst kann die Passwort-Hashes lesen und offline knacken. Rechte zurücksetzen, betroffene Passwörter ändern.' }
                }
            ]
        },
        {
            id: 't6',
            title: 'Härtung',
            intro: 'Red Hat bringt eine eigene Schutzschicht mit: SELinux. Jeder Prozess und jede Datei hat ein Etikett, und eine Richtlinie legt fest, wer was darf. Du prüfst, ob sie greift.',
            steps: [
                {
                    id: 's16', type: 'cmd', xp: 25,
                    prompt: 'In welchem Modus läuft SELinux? Lass dir den vollständigen Status anzeigen.',
                    commands: [/^sestatus( -v)?$/i],
                    near: [
                        { match: /^getenforce$/i, output: 'Permissive', note: 'Richtig, Permissive. Gesucht ist aber der vollständige Status, der auch zeigt, was nach einem Neustart gilt.' },
                        { match: /^(cat|less|more) \/etc\/selinux\/config$/i, output: 'SELINUX=permissive\nSELINUXTYPE=targeted', note: 'Das gilt nach dem nächsten Neustart. Was gerade läuft, zeigt ein anderer Befehl, der beides vergleicht.' },
                        { match: /^setenforce( .*)?$/i, output: 'Abgebrochen: Dieser Befehl verändert das System.', note: 'Nur lesen. Gesucht ist der Befehl, der den Status nur anzeigt.' }
                    ],
                    hint: 'Der Befehl setzt sich aus SE für SELinux und status zusammen.',
                    hint2: 'sestatus.',
                    deepDive: `### 1. tl;dr
\`sestatus\` zeigt, ob SELinux aktiv ist, welche Richtlinie geladen ist und in welchem Modus es läuft. Wichtig sind zwei Zeilen: \`Current mode\` jetzt, \`Mode from config file\` nach dem Neustart.
---
> **Tux-Ansage:** Ein Wachmann mit Notizblock, aber ohne Schlagbaum.
---
### 2. Deep Dive
SELinux kennt drei Modi:

- **enforcing:** verbietet und protokolliert.
- **permissive:** protokolliert nur, verbietet nichts.
- **disabled:** ganz aus, kein Etikett wird gepflegt.

Weitere Zeilen:

- **Loaded policy name:** \`targeted\` ist der Standard. Nur ausgewählte Dienste wie httpd, vsftpd und sshd sind eingesperrt.
- **Policy deny_unknown status:** was mit Rechten passiert, die die Richtlinie nicht kennt.

Was im Modus permissive verboten worden wäre, steht im Audit-Log:

\`\`\`
sudo ausearch -m AVC -ts today
\`\`\``,
                    display: 'sestatus',
                    output: OUT.sestatus,
                    note: 'SELinux ist geladen, aber im Modus permissive. Auch nach dem nächsten Neustart.'
                },
                {
                    id: 's17', type: 'finding', xp: 50, ref: 's16',
                    prompt: 'SELinux läuft im Modus permissive. Wie bewertest du das?',
                    choices: [
                        'Gut, SELinux ist geladen und schützt den Host.',
                        'Kein Problem, permissive ist der Standard auf RHEL.',
                        'SELinux protokolliert nur und blockiert nichts. Standard auf RHEL ist enforcing. Ein Angreifer im httpd oder vsftpd ist nicht eingesperrt.',
                        'permissive heißt, dass nur root SELinux umgehen kann.'
                    ],
                    correct: 2,
                    keywords: [['permissive', 'selinux'], ['enforcing', 'blockiert nicht', 'protokolliert nur', 'blockiert nichts', 'nur protokoll', 'nur log', 'kein schutz', 'schützt nicht', 'schuetzt nicht', 'verbietet nicht', 'standard', 'erzwing']],
                    reject: ['kein problem', 'permissive ist der standard', 'permissive ist standard'],
                    hint: 'Was ist der Unterschied zwischen protokollieren und verbieten, und was ist der Standard auf RHEL?',
                    hint2: 'permissive schreibt nur ins Log. Auf RHEL steht SELinux im Standard auf enforcing.',
                    deepDive: `### 1. tl;dr
permissive heißt: SELinux sieht alles und verhindert nichts. Standard auf RHEL ist enforcing. Damit fällt die Schranke weg, die einen übernommenen Dienst wie httpd oder vsftpd einsperren würde, auch vor \`/etc/shadow\`.
---
> **Tux-Ansage:** Ein Rauchmelder ohne Sprinkler. Er meldet den Brand, löschen tut er nicht.
---
### 2. Deep Dive
Ein Beispiel auf hornet-c2:

- Ein Angreifer übernimmt vsftpd.
- vsftpd läuft im Etikett \`ftpd_t\`.
- \`/etc/shadow\` hat das Etikett \`shadow_t\`.
- **enforcing:** Zugriff verweigert, Eintrag im Log.
- **permissive:** Zugriff erlaubt, Eintrag im Log.

Zusammen mit den Rechten 644 auf \`/etc/shadow\` heißt das: Es gibt keine Schranke mehr zwischen einem Dienst und den Hashes.

Typischer Grund: Ein Dienst lief nicht, und permissive war die schnelle Lösung. Richtig ist, das fehlende Recht gezielt freizugeben, meist mit einem Boolean wie \`setsebool -P ftpd_full_access on\`.

Standard auf RHEL: \`SELINUX=enforcing\`, Richtlinie \`targeted\`. Gehärtet: enforcing, und keine Domäne steht einzeln auf permissive:

\`\`\`
sudo semanage permissive -l
\`\`\``,
                    finding: { level: 'BEFUND', text: 'SELinux läuft im Modus permissive, auch laut Konfigurationsdatei (Standard auf RHEL: enforcing). Verstöße werden nur protokolliert, übernommene Dienste wie httpd oder vsftpd sind nicht eingesperrt. Auf enforcing stellen, fehlende Rechte gezielt freigeben.' }
                }
            ]
        },
        {
            id: 't7',
            title: 'Bewertung',
            intro: '21:59 Uhr. In einer Minute öffnet sich das Angriffsfenster. Kessler will nur eine Antwort: Über welches Konto kommt das Red Team zu root?',
            steps: [
                {
                    id: 's18', type: 'finding', xp: 100,
                    prompt: 'Über welchen Weg kommt ein Angreifer am schnellsten zu root auf hornet-c2?',
                    choices: [
                        'Über das Konto integrator: Es ist in wheel, sein Passwort geht per FTP im Klartext übers Netz, und ohne Firewall ist SSH für jeden erreichbar.',
                        'Über die Kryptorichtlinie LEGACY',
                        'Über die fehlenden Sicherheits-Advisories',
                        'Über SELinux im Modus permissive'
                    ],
                    correct: 0,
                    keywords: [['integrator'], ['wheel', 'sudo', 'root', 'ftp', 'klartext', 'ssh', 'firewall']],
                    hint: 'Welcher Weg braucht keine Lücke, sondern nur ein Passwort? Und wo bekommt man das her?',
                    hint2: 'LEGACY braucht einen Mitlauscher mit viel Rechenleistung, die Advisories einen Exploit, SELinux wirkt erst nach dem Einbruch. Bleibt ein Konto mit sudo, dessen Passwort im Klartext unterwegs ist.',
                    deepDive: `### 1. tl;dr
Der kürzeste Weg ist das Konto \`integrator\`: in wheel, also root per sudo. Sein Passwort geht über FTP im Klartext durchs Netz, und weil keine Firewall läuft, ist SSH von überall erreichbar. Das Red Team muss nur mitlauschen, der Integrator selbst braucht nicht einmal das.
---
> **Tux-Ansage:** Der Schlüssel steckt noch, und eine Kopie liegt auf der Postkarte.
---
### 2. Deep Dive
Für die Reihenfolge im Bericht zählen zwei Fragen:

- **Erreichbarkeit:** Wie leicht kommt jemand an den Startpunkt?
- **Wirkung:** Wie weit kommt er von dort?

So ordnen sich die Befunde von hornet-c2 ein:

- **integrator in wheel, Passwort per FTP im Klartext:** führt direkt zu root. Priorität 1.
- **firewalld aus:** öffnet alle Dienste und verschärft jeden anderen Befund.
- **/etc/shadow lesbar und SELinux permissive:** jeder übernommene Dienst kommt an alle Hashes.
- **Kryptorichtlinie LEGACY:** schwächt jede verschlüsselte Verbindung.
- **Advisories offen:** bekannte Lücken bleiben offen, obwohl Korrekturen bereitliegen.
- **RHEL 8.10 in Wartung:** kein Befund, aber eine Auflage.

Am schnellsten vor 22:00: integrator aus wheel entfernen und sperren, vsftpd stoppen, firewalld aktivieren. Alles Weitere gehört als Auflage in den Bericht an die Manöverleitung.
---
### 3. Schaubild
\`\`\`
Integrator ---------------------------> :22 sshd
Netz --> :21 vsftpd --> Passwort im Klartext
     --> :22 sshd (keine Firewall) --> integrator
     --> wheel --> sudo --> root
Dienst übernommen --> /etc/shadow (644, permissive)
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Kürzester Weg: Konto `integrator` in `wheel`, Passwort über FTP im Klartext, SSH ohne Firewall von überall erreichbar. Priorität 1 vor dem Angriffsfenster: integrator aus wheel entfernen und sperren, vsftpd stoppen, firewalld aktivieren.' }
                }
            ]
        }
    ]
};
