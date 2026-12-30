// Geführter Raum "EOL-Audit: Mission Altbestand".
// Fiktive Flotte, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
// Der Raum führt durch eolstat: Suche von Hand, Single Host Check, Collector,
// Multi Host Check mit Demo-Flotte, Prüfserver und eine Kill-Chain nach MITRE ATT&CK.
//
// Aufbau wie debian-audit.js. Zusätzlich:
//   demo – 'flotte' blendet den Download der Demo-Flotte ein (server/demo/eol-flotte.js),
//          'pruefserver' die Adresse der Demo-API für "Vom Prüfserver holen".
//   type 'dialog' – ein Skript stellt mehrere Fragen, Aufbau siehe debian-audit.js.

const OUT = {
    osVpn: String.raw`NAME="CentOS Linux"
VERSION="7 (Core)"
ID="centos"
ID_LIKE="rhel fedora"
VERSION_ID="7"
PRETTY_NAME="CentOS Linux 7 (Core)"
ANSI_COLOR="0;31"
CPE_NAME="cpe:/o:centos:centos:7"
HOME_URL="https://www.centos.org/"`,

    eolCentos: String.raw`eolstat · CentOS

ZWEIG   STATUS          SUPPORT BIS   LETZTE VERSION
8       Kein Support    31.12.2021    8.5.2111
7       Kein Support    30.06.2024    7.9.2009

Kein Support: keine Sicherheitsupdates mehr.
Gefährdung hoch – jede neue Lücke bleibt offen.`,

    eolUbuntu: String.raw`eolstat · Ubuntu

ZWEIG   STATUS                   SUPPORT BIS   LETZTE VERSION
26.04   Voller Support           29.05.2031    26.04.1
24.04   Voller Support           31.05.2029    24.04.5
22.04   Nur Sicherheitsupdates   01.06.2027    22.04.5
20.04   Nur erweiterter Support  26.04.2035    20.04.6
18.04   Nur erweiterter Support  28.04.2033    18.04.6

22.04: Sicherheitsupdates enden am 01.06.2027 (noch 6 Monate).
Erweiterter Support: Patches nur mit Ubuntu Pro (ESM).`,

    apacheV: String.raw`Server version: Apache/2.4.49 (Unix)
Server built:   2021-09-15T08:12:44`,

    eolApache: String.raw`eolstat · Apache HTTP Server 2.4.49

ZWEIG   STATUS           SUPPORT BIS   LETZTE VERSION
2.4     Voller Support   –             2.4.71

Bekannte Lücken in 2.4.49 (Auswahl):
CVE-2021-41773   9.8   RCE   KEV   Path Traversal, nur 2.4.49
CVE-2021-42013   9.8   RCE   KEV   Path Traversal, 2.4.49 und 2.4.50

Ein Update innerhalb des Zweigs (2.4.71) schließt beide Lücken.`,

    ssApp01: String.raw`State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
LISTEN 0      100          0.0.0.0:8080       0.0.0.0:*     users:(("java",pid=1184,fd=41))
LISTEN 0      100          0.0.0.0:8009       0.0.0.0:*     users:(("java",pid=1184,fd=44))
LISTEN 0      128          0.0.0.0:22         0.0.0.0:*     users:(("sshd",pid=702,fd=3))`,

    ssApp02: String.raw`State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
LISTEN 0      100        127.0.0.1:8080       0.0.0.0:*     users:(("java",pid=1093,fd=41))
LISTEN 0      128          0.0.0.0:22         0.0.0.0:*     users:(("sshd",pid=655,fd=3))`,

    eolTomcat: String.raw`eolstat · Apache Tomcat 9.0.30

ZWEIG   STATUS        SUPPORT BIS   LETZTE VERSION
9.0     Voller Support  31.03.2027  9.0.124

Bekannte Lücken in 9.0.30 (Auswahl):
CVE-2020-1938   9.8   RCE   KEV   "Ghostcat", AJP-Connector (Port 8009)`,

    osMail: String.raw`PRETTY_NAME="Debian GNU/Linux 10 (buster)"
NAME="Debian GNU/Linux"
VERSION_ID="10"
VERSION="10 (buster)"
VERSION_CODENAME=buster
ID=debian
HOME_URL="https://www.debian.org/"`,

    eolDebian: String.raw`eolstat · Single Host Check

Debian GNU/Linux 10 (buster)
Zweig 10 · Nur erweiterter Support · Support bis 30.06.2029

Erweiterter Support: Patches nur über Zusatzprogramm (Extended LTS).
Gefährdung mittel – nur mit Vertrag/Abo.`,

    collect: String.raw`$ ls -l files-01.txt
-rw-r--r-- 1 pruefer pruefer 48211 Dec 15 09:14 files-01.txt
$ head -4 files-01.txt
# eolstat-collect
meta host files-01
meta os ubuntu 18.04
meta kernel 4.15.0-213-generic`,

    // eol-remotescan.sh: ein Abschnitt je Abfrage, das Banner am Anfang ist weggelassen
    scanStart: String.raw`> 01/04  ZIELE  ■□□□
────────────────────────────────────────────────────────────
[ INFO ] Name aus ~/.ssh/config, benutzer@host, host:port oder eine Datei mit Hostliste
Eingerichtet   portal-01 portal-02 app-01 app-02 vpn-gw files-01 db-01 mail-01 build-01`,

    scanZiele: String.raw`[  OK  ] portal-01
[  OK  ] portal-02
[  OK  ] app-01
[  OK  ] app-02
[  OK  ] vpn-gw
[  OK  ] files-01
[  OK  ] db-01
[  OK  ] mail-01
[  OK  ] build-01`,

    scanRechte: String.raw`
> 02/04  RECHTE  ■■□□
────────────────────────────────────────────────────────────
[ INFO ] Ohne sudo fehlen nur die Zuordnung von Ports zu Prozessen und ein Teil der Container`,

    scanOrdner: String.raw`
> 03/04  ORDNER  ■■■□
────────────────────────────────────────────────────────────`,

    scanUebersicht: String.raw`
> 04/04  SCAN  ■■■■
────────────────────────────────────────────────────────────
Ziele          9
Rechte         ohne sudo
Ordner         ./scans/2026-12-27-193335`,

    scanLauf: String.raw`
[ INFO ] portal-01: verbinde (1/9)
[  OK  ] portal-01 (3s): portal-01.txt
[ INFO ] portal-02: verbinde (2/9)
[  OK  ] portal-02 (4s): portal-02.txt
[ INFO ] app-01: verbinde (3/9)
[  OK  ] app-01 (2s): app-01.txt
[ INFO ] app-02: verbinde (4/9)
[  OK  ] app-02 (3s): app-02.txt
[ INFO ] vpn-gw: verbinde (5/9)
[  OK  ] vpn-gw (3s): vpn-gw.txt
[ INFO ] files-01: verbinde (6/9)
[  OK  ] files-01 (2s): files-01.txt
[ INFO ] db-01: verbinde (7/9)
[  OK  ] db-01 (3s): db-01.txt
[ INFO ] mail-01: verbinde (8/9)
[  OK  ] mail-01 (3s): mail-01.txt
[ INFO ] build-01: verbinde (9/9)
[  OK  ] build-01 (2s): build-01.txt

┌─ Fertig ─────────────────────────────────────────────────────────────────┐
│  Erfolgreich     9                                                       │
│  Fehlgeschlagen  0                                                       │
│  Ordner          ./scans/2026-12-27-193335                               │
│                                                                          │
│  Weiter in eolstat.html: „Multi Host Check“, „Einlesen“, Ordner wählen   │
└──────────────────────────────────────────────────────────────────────────┘`,

    report: String.raw`eolstat · Multi Host Report (Auszug)

9 Systeme · 4 Kritisch · 3 Handeln · 2 Beobachten · 0 In Ordnung

STATUS      HOST        BETRIEBSSYSTEM   WICHTIGSTER BEFUND
Kritisch    app-01      Ubuntu 22.04     Tomcat 9.0.30: 53 CVEs, 4 RCE, 3 KEV
Kritisch    app-02      Debian 12        Tomcat 9.0.30: 53 CVEs, 4 RCE, 3 KEV
Kritisch    portal-01   Debian 12        Apache 2.4.49: 69 CVEs, 4 RCE, 3 KEV
Kritisch    vpn-gw      CentOS 7         Kein Support, OpenSSL 1.0.1f: 1 RCE, 1 KEV
Handeln     files-01    Ubuntu 18.04     Nur erweiterter Support bis 28.04.2033
Handeln     portal-02   Debian 11        Nur erweiterter Support, Apache laut Upstream
Handeln     mail-01     Debian 10        Nur erweiterter Support bis 30.06.2029
Beobachten  build-01    Debian 12        ...
Beobachten  db-01       RHEL 8           ...`
};

// ss mit t, l, n/p in beliebiger Schreibweise, auch über ssh
const SS = '(?:ss|netstat) (?:-[a-z]+ ?)+';
const ssh = (host, cmd) => new RegExp(`^ssh (?:-\\S+ )*(?:[a-z0-9._-]+@)?${host} ['"]?(?:sudo )?${cmd}['"]?$`, 'i');

module.exports = {
    id: 'eol-audit',
    title: 'EOL-Audit: Mission Altbestand',
    summary: 'Ein Unternehmen hat eine gewachsene Serverlandschaft übernommen, niemand weiß, was davon noch Updates bekommt. Mit eolstat prüfst du die Flotte: erst von Hand, dann mit Collector und Prüfserver. Am Ende trennst du echte Befunde von Fehlalarmen und zeichnest den Weg eines Angreifers nach MITRE ATT&CK.',
    group: 'eolstat',
    team: 'blue',
    nav: 'eolstat',
    mission: 'altbestand',
    difficulty: 'Einsteiger',
    timeLimitMin: 40,
    host: 'audit-ws',
    user: 'pruefer',
    // ASCII-Banner für Raumliste und Einsatzbeschreibung, höchstens 60 Zeichen breit
    banner: String.raw`
███████╗ ██████╗ ██╗
██╔════╝██╔═══██╗██║
█████╗  ██║   ██║██║
██╔══╝  ██║   ██║██║
███████╗╚██████╔╝███████╗
╚══════╝ ╚═════╝ ╚══════╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1215                [ AUDIT ]    ║
╠═══════════════════════════════════════════════╣
║  Von       Jonas, IT-Leitung                  ║
║  Betreff   Übernommene Server prüfen          ║
║  Host      audit-ws, 9 Server                 ║
║  Doku      „Excel von 2019“                   ║
║  Auftrag   EOL-AUDIT // MISSION ALTBESTAND    ║
╚═══════════════════════════════════════════════╝`,
    // Abschluss: Badge und Schluss-Banner, gespiegelt zum Banner am Anfang
    finale: {
        badge: 'Lebenszyklus-Lotse',
        banner: String.raw`
███████╗ ██████╗ ██╗
██╔════╝██╔═══██╗██║
█████╗  ██║   ██║██║
██╔══╝  ██║   ██║██║
███████╗╚██████╔╝███████╗
╚══════╝ ╚═════╝ ╚══════╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1215               [ ERLEDIGT ]  ║
╠═══════════════════════════════════════════════╣
║  An        Jonas, IT-Leitung                  ║
║  Betreff   Prüfbericht Altbestand             ║
║  Host      9 Server bewertet                  ║
║  Status    Bericht übergeben                  ║
║  Auftrag   MISSION ALTBESTAND // ERFÜLLT      ║
║  Badge     LEBENSZYKLUS-LOTSE                 ║
╚═══════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Montag, 08:30 Uhr. Die Firma hat einen kleineren Mitbewerber übernommen und mit ihm neun Server, die seit Jahren niemand mehr angefasst hat.',
            'Jonas aus der IT-Leitung schickt dir die einzige Doku, die es gibt: eine Excel-Liste von 2019. Welche Systeme noch Updates bekommen und welche Lücken offen sind, weiß keiner.',
            'Du bekommst eine Prüf-Workstation mit eolstat. Dein Konto pruefer hat per SSH-Schlüssel Zugang zu allen Servern, dort heißt es genauso. Bis zum Nachmittag will Jonas wissen, wo es brennt und wo nicht.'
        ],
        mission: 'Bewerte die Flotte mit eolstat: Lebenszyklus der Systeme, bekannte Lücken der Software und ob diese Lücken hier wirklich ausnutzbar sind. Am Ende zeigst du Jonas, auf welchem Weg ein Angreifer durch das Netz käme und wo man ihn am frühesten stoppt.',
        rules: [
            'Nur lesen: nichts installieren, nichts neu starten, keine Exploits ausprobieren.',
            'Ein CVE-Treffer ist ein Hinweis, kein Beweis. Erst prüfen, ob die Bedingungen auf dem Host zutreffen.',
            'eolstat bewertet mit dem heutigen Datum. Was heute OK ist, kann in sechs Monaten gelb sein.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Von Hand nachschlagen',
            intro: 'Der einfachste Weg: System ablesen, in eolstat suchen, Ampel lesen. Du fängst beim VPN-Gateway an, das schon in der Excel-Liste „alt“ hieß.',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Welches Betriebssystem läuft auf vpn-gw? Lies die Datei, in der Linux-Systeme Name und Version ablegen, per SSH aus.',
                    commands: [ssh('vpn-gw', 'cat /etc/os-release'), ssh('vpn-gw', 'cat /usr/lib/os-release')],
                    near: [
                        { match: /^cat \/etc\/os-release$/i, output: 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\nID=debian\nVERSION_ID="12"', note: 'Das ist deine eigene Workstation. Gesucht ist das System auf vpn-gw, also per ssh davor.' },
                        { match: ssh('vpn-gw', 'cat /etc/(centos|redhat)-release'), output: 'CentOS Linux release 7.9.2009 (Core)', note: 'Richtig gelesen, aber eolstat und der Collector arbeiten mit /etc/os-release. Diese Datei gibt es auf jeder aktuellen Distribution.' }
                    ],
                    hint: 'Die Datei heißt os-release und liegt in /etc. Davor kommt ssh mit dem Hostnamen. Ein Benutzername ist nicht nötig: ohne Angabe nimmt ssh deinen eigenen, pruefer.',
                    hint2: 'ssh vpn-gw cat /etc/os-release',
                    deepDive: `### 1. tl;dr
\`/etc/os-release\` nennt Distribution (\`ID\`) und Version (\`VERSION_ID\`). Mehr braucht eolstat nicht, um den Lebenszyklus nachzuschlagen.
---
> **Tux-Ansage:** Bevor du über Lücken redest, musst du wissen, auf welchem Boden du stehst.
---
### 2. Deep Dive
Die Datei ist ein Standard von systemd und auf fast allen Distributionen gleich aufgebaut:

- \`ID\` – Kurzname, z. B. \`debian\`, \`ubuntu\`, \`centos\`.
- \`VERSION_ID\` – Versionszweig, z. B. \`12\` oder \`22.04\`.
- \`PRETTY_NAME\` – lesbarer Name für Menschen.

Mit \`ssh host cat /etc/os-release\` liest du sie aus der Ferne, ohne dich interaktiv anzumelden. Genau so arbeitet später auch der Collector, nur für viel mehr Dateien auf einmal.`,
                    display: 'ssh vpn-gw cat /etc/os-release',
                    output: OUT.osVpn,
                    note: 'ID="centos", VERSION_ID="7". Jetzt in eolstat nachschlagen.'
                },
                {
                    id: 's2', type: 'finding', xp: 50, ref: 's1',
                    prompt: 'Such in eolstat nach „centos 7“. Was ist hier das Problem?',
                    eolstat: { path: '#os/centos', label: 'CentOS', excerpt: OUT.eolCentos },
                    choices: [
                        'CentOS 7 ist ein Testsystem und darf nicht produktiv laufen.',
                        'CentOS 7 bekommt seit dem 30.06.2024 keine Sicherheitsupdates mehr. Jede neue Lücke bleibt offen.',
                        'CentOS 7 hat noch erweiterten Support bis 2028, kein Handlungsbedarf.',
                        'Kein Problem, CentOS bekommt Updates direkt von Red Hat.'
                    ],
                    correct: 1,
                    keywords: [['eol', 'end of life', 'kein support', 'keine update', 'keine sicherheitsupdate', 'ohne support', 'abgelaufen', 'ausgelaufen', '2024', 'rot']],
                    hint: 'Schau auf die Ampel und das Datum in der Spalte „Support bis“. Liegt es vor oder nach heute?',
                    hint2: 'Rot heißt: Support beendet. Für CentOS 7 endete er am 30.06.2024.',
                    deepDive: `### 1. tl;dr
CentOS 7 ist seit 30.06.2024 end of life. Es gibt keine Sicherheitsupdates mehr, auch nicht gegen Geld beim Projekt selbst.
---
> **Tux-Ansage:** Ein rotes Feld in eolstat heißt nicht „bald“, sondern „schon vorbei“.
---
### 2. Deep Dive
Die Ampel in eolstat:

- **Grün:** voller Support oder Sicherheitssupport.
- **Gelb:** endet in weniger als sechs Monaten oder nur noch erweiterter Support gegen Vertrag.
- **Rot:** kein Support mehr.

Für CentOS 7 gibt es nur noch Auswege: Umstieg auf einen Nachfolger wie AlmaLinux, Rocky Linux oder RHEL, oder ein kommerzieller Drittanbieter-Support. Beides gehört als Empfehlung in den Bericht.

Wichtig für später: Auf einem System ohne Support bringt auch ein Update einzelner Pakete wenig. Die nächste Lücke im Kernel oder in glibc bleibt trotzdem offen.`,
                    finding: { level: 'BEFUND', text: 'vpn-gw läuft auf CentOS 7. Der Support endete am 30.06.2024, Sicherheitsupdates gibt es keine mehr. Empfehlung: Migration auf einen unterstützten Nachfolger (AlmaLinux, Rocky Linux, RHEL).' }
                }
            ]
        },
        {
            id: 't2',
            title: 'Zeitleiste lesen',
            intro: 'Nicht alles ist rot oder grün. eolstat warnt sechs Monate vor dem Ende, damit eine Migration noch geplant werden kann.',
            steps: [
                {
                    id: 's3', type: 'finding', xp: 50,
                    prompt: 'app-01 läuft auf Ubuntu 22.04. Schau dir in eolstat die Zeitleiste von Ubuntu an. Wie ist 22.04 heute zu bewerten?',
                    eolstat: { path: '#os/ubuntu', label: 'Ubuntu', excerpt: OUT.eolUbuntu },
                    choices: [
                        'Ubuntu 22.04 ist bereits ohne Support und muss sofort abgeschaltet werden.',
                        'Ubuntu 22.04 hat noch Support, aber der Standard-Support endet am 01.06.2027. Die Migration muss jetzt geplant werden.',
                        'Ubuntu 22.04 ist eine LTS-Version und braucht nie ein Upgrade.',
                        'Ubuntu 22.04 ist die neueste Version, kein Handlungsbedarf.'
                    ],
                    correct: 1,
                    keywords: [['2027', 'endet bald', 'bald', 'gelb', 'warnung', 'planen', 'migration', 'upgrade', 'sechs monate', '6 monate']],
                    reject: ['nie ein upgrade', 'kein upgrade'],
                    hint: 'Welchen Status hat der Zweig 22.04? Wie viel Zeit bleibt bis zum Datum in „Support bis“?',
                    hint2: 'Heute ist Dezember 2026, das Ende ist am 01.06.2027. Das sind weniger als sechs Monate.',
                    deepDive: `### 1. tl;dr
Gelb heißt: noch versorgt, aber das Ende ist nah. Bei Ubuntu 22.04 endet der Standard-Support am 01.06.2027. Danach gibt es Patches nur noch mit Ubuntu Pro.
---
> **Tux-Ansage:** Ein Upgrade plant man im Gelb, nicht im Rot.
---
### 2. Deep Dive
Ein Distributions-Upgrade braucht Vorlauf: Tests der Anwendung, Wartungsfenster, Abstimmung mit dem Fachbereich. Sechs Monate sind dafür knapp, deshalb setzt eolstat die Warnung genau dort.

Im Bericht steht so etwas als **PRÜFEN**, nicht als BEFUND: Heute ist das System versorgt, aber es braucht eine Entscheidung. Optionen:

- Upgrade auf Ubuntu 26.04 LTS, das eolstat als Upgrade-Ziel nennt (24.04 LTS geht auch).
- Ubuntu Pro (ESM) buchen, wenn das Upgrade nicht rechtzeitig klappt.`,
                    finding: { level: 'PRÜFEN', text: 'app-01 läuft auf Ubuntu 22.04. Der Standard-Support endet am 01.06.2027, also in weniger als sechs Monaten. Upgrade auf 26.04 LTS (eolstat-Upgrade-Ziel) planen oder Ubuntu Pro buchen.' }
                }
            ]
        },
        {
            id: 't3',
            title: 'CVE-Abgleich',
            intro: 'Der Lebenszyklus sagt, ob es Updates gibt. Ob die installierte Version bekannte Lücken hat, zeigt der CVE-Abgleich. portal-01 ist das Kundenportal und hängt direkt im Internet.',
            steps: [
                {
                    id: 's4', type: 'cmd', xp: 25,
                    prompt: 'Welche Version des Webservers läuft auf portal-01? Frag apache2 selbst per SSH nach seiner Version.',
                    commands: [ssh('portal-01', '(apache2|apache2ctl|apachectl|httpd) -v'), ssh('portal-01', '(apache2|apache2ctl|apachectl|httpd) -V')],
                    near: [
                        { match: ssh('portal-01', 'dpkg -l( apache2\\S*)?'), output: 'ii  apache2  2.4.49-1  amd64  Apache HTTP Server', note: 'Gute Idee. Die Paketversion passt, aber die Herkunft siehst du so nicht. Gesucht ist die Version, die das Programm selbst meldet.' }
                    ],
                    hint: 'Viele Programme nennen ihre Version mit der Option -v.',
                    hint2: 'ssh portal-01 apache2 -v',
                    deepDive: `### 1. tl;dr
\`apache2 -v\` meldet die Version des laufenden Binarys. Bei Software, die nicht aus der Distribution kommt, ist das die Zahl, die für den CVE-Abgleich zählt.
---
> **Tux-Ansage:** Die Versionsnummer ist die Postleitzahl der Lücken.
---
### 2. Deep Dive
Auf Debian heißt das Programm \`apache2\`, auf Red Hat \`httpd\`. Beide kennen:

- \`-v\` – nur die Version.
- \`-V\` – Version plus Kompilier-Optionen.

Später liefert der Collector dieselbe Information für alle Pakete auf einmal, samt Herkunft (Distribution oder Hersteller).`,
                    display: 'ssh portal-01 apache2 -v',
                    output: OUT.apacheV,
                    note: 'Apache 2.4.49. Diese Version ist bekannt.'
                },
                {
                    id: 's5', type: 'finding', xp: 50, ref: 's4',
                    prompt: 'Such in eolstat nach „apache 2.4.49“. Der Zweig 2.4 hat noch vollen Support. Ist portal-01 damit in Ordnung?',
                    eolstat: { path: '#web/apache-http-server', label: 'Apache HTTP Server', excerpt: OUT.eolApache },
                    choices: [
                        'Ja, der Zweig 2.4 wird noch gepflegt, also ist alles gut.',
                        'Nein. 2.4.49 hat zwei kritische Lücken (CVE-2021-41773 und CVE-2021-42013, CVSS 9.8, RCE), die laut CISA KEV aktiv ausgenutzt werden. Ein Update auf 2.4.71 schließt sie.',
                        'Nein, der Zweig 2.4 ist end of life und muss auf 3.0 gehoben werden.',
                        'Das lässt sich nicht sagen, ohne einen Exploit auszuprobieren.'
                    ],
                    correct: 1,
                    keywords: [['cve-2021-41773', 'cve-2021-42013', '41773', '42013', 'rce', 'kev', 'path traversal', '9.8', 'kritisch'], ['update', 'aktualis', '2.4.71', 'patch', 'version']],
                    hint: 'Ein gepflegter Zweig heißt nur, dass es Updates gibt. Ob die installierte Version Lücken hat, steht in der CVE-Liste darunter.',
                    hint2: 'Achte auf die Marken RCE und KEV. KEV ist der Katalog der CISA für Lücken, die nachweislich ausgenutzt werden.',
                    deepDive: `### 1. tl;dr
Zweig gepflegt heißt nicht Version sicher. 2.4.49 hat zwei Path-Traversal-Lücken mit Codeausführung, beide im KEV-Katalog. Auf einem Internet-Server ist das der schlimmste Fall.
---
> **Tux-Ansage:** Support ist das Angebot. Ob jemand es angenommen hat, zeigt die Versionsnummer.
---
### 2. Deep Dive
eolstat gleicht die Version mit der NVD ab und markiert:

- **CVSS ≥ 7:** hohe oder kritische Schwere.
- **RCE:** Codeausführung aus der Ferne möglich.
- **KEV:** im Known Exploited Vulnerabilities Catalog der CISA, also in freier Wildbahn ausgenutzt.

KEV ist das stärkste Signal. Ein CVSS-Wert sagt, wie schlimm eine Lücke sein *könnte*. KEV sagt, dass sie gerade benutzt *wird*.

CVE-2021-41773 erlaubt mit einer präparierten URL das Lesen von Dateien außerhalb des DocumentRoot. Ist CGI aktiv, wird daraus Codeausführung. 2.4.50 sollte das beheben, war aber unvollständig (CVE-2021-42013). Erst 2.4.51 schließt beides.`,
                    finding: { level: 'BEFUND', text: 'portal-01 betreibt Apache 2.4.49 vom Hersteller, erreichbar auf Port 80 und 443. CVE-2021-41773 und CVE-2021-42013 (CVSS 9.8, RCE, CISA KEV) sind offen. Sofort auf 2.4.71 aktualisieren.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'Kritisch oder nicht zutreffend',
            intro: 'app-01 und app-02 laufen mit demselben Tomcat 9.0.30. eolstat meldet für beide Ghostcat (CVE-2020-1938). Die Lücke steckt aber im AJP-Connector. Ob sie zählt, entscheidet die Konfiguration.',
            steps: [
                {
                    id: 's6', type: 'cmd', xp: 25,
                    prompt: 'Welche Ports lauschen auf app-01, und welcher Prozess steckt dahinter? Frag es per SSH ab.',
                    commands: [ssh('app-01', SS)],
                    hint: 'Das Werkzeug heißt ss. Du brauchst TCP, nur lauschende Sockets, Zahlen statt Namen und den Prozess.',
                    hint2: 'ssh app-01 ss -tlnp',
                    deepDive: `### 1. tl;dr
\`ss -tlnp\` zeigt lauschende TCP-Ports (\`-t -l\`), numerisch (\`-n\`) und mit Prozess (\`-p\`). Die Spalte Local Address verrät, ob ein Dienst nur lokal (127.0.0.1) oder im Netz (0.0.0.0) lauscht.
---
> **Tux-Ansage:** Eine Lücke ohne offenen Port ist ein Schloss ohne Tür.
---
### 2. Deep Dive
- \`0.0.0.0:8009\` heißt: auf allen Schnittstellen erreichbar.
- \`127.0.0.1:8080\` heißt: nur vom Host selbst.

Port 8009 ist der Standardport von AJP, dem Binärprotokoll zwischen Webserver und Tomcat. Bis Tomcat 9.0.30 war der AJP-Connector ab Werk aktiv und auf allen Schnittstellen offen.`,
                    display: 'ssh app-01 ss -tlnp',
                    output: OUT.ssApp01,
                    note: 'java lauscht auf 8080 und 8009, beides auf 0.0.0.0.'
                },
                {
                    id: 's7', type: 'finding', xp: 50, ref: 's6',
                    prompt: 'Schlag Tomcat 9.0.30 in eolstat nach und vergleiche mit den offenen Ports. Trifft Ghostcat auf app-01 zu?',
                    eolstat: { path: '#web/tomcat', label: 'Apache Tomcat', excerpt: OUT.eolTomcat },
                    choices: [
                        'Nein, Ghostcat betrifft nur Port 8080.',
                        'Ja. Der AJP-Connector lauscht auf 0.0.0.0:8009, die Bedingung für CVE-2020-1938 ist erfüllt. Kritisch, sofort handeln.',
                        'Nein, Tomcat 9.0 hat noch Support, also ist die Lücke gepatcht.',
                        'Das lässt sich nur mit einem Exploit klären.'
                    ],
                    correct: 1,
                    keywords: [['ajp', '8009', 'ghostcat', 'cve-2020-1938', '1938'], ['offen', 'erreichbar', '0.0.0.0', 'lauscht', 'zutreff', 'kritisch', 'ja']],
                    hint: 'Ghostcat braucht einen erreichbaren AJP-Connector. Auf welchem Port lauscht AJP, und an welcher Adresse?',
                    hint2: 'Port 8009 auf 0.0.0.0 heißt: aus dem Netz erreichbar. Die Bedingung ist erfüllt.',
                    deepDive: `### 1. tl;dr
Ghostcat (CVE-2020-1938) erlaubt über AJP das Lesen beliebiger Dateien der Webanwendung, bei Datei-Upload auch Codeausführung. Auf app-01 ist AJP aus dem Netz erreichbar, die Lücke ist ausnutzbar.
---
> **Tux-Ansage:** Ein CVE wird erst zum Befund, wenn seine Bedingung auf dem Host erfüllt ist. Hier ist sie es.
---
### 2. Deep Dive
Jede CVE-Beschreibung nennt Voraussetzungen. Bei Ghostcat:

- Tomcat vor 9.0.31, 8.5.51 oder 7.0.100.
- AJP-Connector aktiv.
- AJP-Port für den Angreifer erreichbar.

Alle drei treffen auf app-01 zu. Abhilfe in dieser Reihenfolge:

1. Sofort: AJP-Connector in \`server.xml\` abschalten oder an 127.0.0.1 binden.
2. Dann: Tomcat auf den aktuellen Stand im Zweig 9.0 heben (9.0.124).
3. Mittelfristig: Ende des Zweigs 9.0 am 31.03.2027 einplanen.`,
                    finding: { level: 'BEFUND', text: 'app-01: Tomcat 9.0.30 vom Hersteller, AJP-Connector auf 0.0.0.0:8009 erreichbar. CVE-2020-1938 „Ghostcat“ (CVSS 9.8, KEV) ist ausnutzbar. AJP sofort abschalten, dann auf 9.0.124 aktualisieren.' }
                },
                {
                    id: 's8', type: 'cmd', xp: 25,
                    prompt: 'Jetzt dasselbe auf app-02: Welche Ports lauschen dort?',
                    commands: [ssh('app-02', SS)],
                    near: [
                        { match: ssh('app-01', SS), output: OUT.ssApp01, note: 'Das ist noch app-01. Gesucht ist app-02.' }
                    ],
                    hint: 'Dasselbe Kommando wie eben, nur ein anderer Host.',
                    hint2: 'ssh app-02 ss -tlnp',
                    deepDive: `### 1. tl;dr
Dieselbe Abfrage, anderer Host. Gleiche Software heißt nicht gleiche Gefahr: Entscheidend ist, wie sie konfiguriert und erreichbar ist.
---
> **Tux-Ansage:** Zwei gleiche Versionsnummern, zwei verschiedene Geschichten.
---
### 2. Deep Dive
Prüfe in der Ausgabe zwei Dinge:

- Gibt es Port 8009 überhaupt?
- Lauschen die Dienste auf 0.0.0.0 oder nur auf 127.0.0.1?`,
                    display: 'ssh app-02 ss -tlnp',
                    output: OUT.ssApp02,
                    note: 'Kein Port 8009, und 8080 nur auf 127.0.0.1.'
                },
                {
                    id: 's9', type: 'finding', xp: 50, ref: 's8',
                    prompt: 'eolstat meldet für app-02 dieselbe Ghostcat-Lücke. Wie bewertest du sie?',
                    eolstat: { path: '#web/tomcat', label: 'Apache Tomcat', excerpt: OUT.eolTomcat },
                    choices: [
                        'Genauso kritisch wie app-01, dieselbe Version heißt dieselbe Gefahr.',
                        'Ghostcat trifft nicht zu: Kein AJP-Connector, Tomcat nur lokal erreichbar. Kein kritischer Befund, aber die alte Version trotzdem aktualisieren.',
                        'Gar kein Handlungsbedarf, die Version kann bleiben.',
                        'app-02 muss sofort vom Netz.'
                    ],
                    correct: 1,
                    keywords: [['nicht zutreff', 'trifft nicht', 'kein ajp', 'ohne ajp', 'kein 8009', 'nicht erreichbar', 'nur lokal', '127.0.0.1', 'localhost', 'nicht ausnutzbar', 'bedingung'], ['update', 'aktualis', 'trotzdem', '9.0.124', 'prüfen', 'niedrig']],
                    hint: 'Welche Bedingung braucht Ghostcat? Ist sie auf app-02 erfüllt?',
                    hint2: 'Kein Port 8009, kein AJP, keine Ghostcat. Die Version bleibt trotzdem alt.',
                    deepDive: `### 1. tl;dr
Der Versionsabgleich trifft beide Hosts gleich. Die Prüfung der Bedingungen trennt sie: Auf app-02 ist Ghostcat nicht ausnutzbar. Das ist eine Herabstufung, kein Freispruch.
---
> **Tux-Ansage:** Ein Fehlalarm ist kein Fehler des Werkzeugs. Er ist der Moment, in dem du als Prüfer gebraucht wirst.
---
### 2. Deep Dive
eolstat arbeitet mit Versionsnummern. Es weiß nicht, ob ein Connector aktiv ist oder eine Firewall davor steht. Deshalb gilt:

| | app-01 | app-02 |
|---|---|---|
| Version | 9.0.30 | 9.0.30 |
| AJP 8009 | offen auf 0.0.0.0 | nicht vorhanden |
| Ghostcat | **ausnutzbar** | nicht zutreffend |
| Bewertung | BEFUND | PRÜFEN |

Warum trotzdem aktualisieren? 9.0.30 hat weitere Lücken, und eine Konfigurationsänderung morgen kann AJP wieder einschalten. Schreib im Bericht ausdrücklich, *warum* die Lücke nicht zutrifft. Dann kann jeder die Bewertung nachvollziehen und erneut prüfen.`,
                    finding: { level: 'PRÜFEN', text: 'app-02: Tomcat 9.0.30 wie app-01, aber ohne AJP-Connector und nur auf 127.0.0.1:8080. CVE-2020-1938 trifft nicht zu. Herabgestuft, Update auf 9.0.124 trotzdem einplanen.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Single Host Check',
            intro: 'Statt von Hand zu suchen, kann eolstat den Inhalt von /etc/os-release direkt auswerten. Das geht schneller und ohne Tippfehler.',
            steps: [
                {
                    id: 's10', type: 'cmd', xp: 25,
                    prompt: 'Hol dir den Inhalt von /etc/os-release von mail-01.',
                    commands: [ssh('mail-01', 'cat /etc/os-release'), ssh('mail-01', 'cat /usr/lib/os-release')],
                    hint: 'Wie bei vpn-gw am Anfang.',
                    hint2: 'ssh mail-01 cat /etc/os-release',
                    deepDive: `### 1. tl;dr
Dieselbe Datei wie bei vpn-gw. Diesmal kopierst du die ganze Ausgabe und gibst sie eolstat.
---
> **Tux-Ansage:** Kopieren ist schneller als abtippen und macht keine Zahlendreher.
---
### 2. Deep Dive
Der Single Host Check liest \`ID\` und \`VERSION_ID\` aus dem eingefügten Text und springt sofort zum passenden Zweig. Er läuft komplett im Browser, nichts wird verschickt.`,
                    display: 'ssh mail-01 cat /etc/os-release',
                    output: OUT.osMail,
                    note: 'Ausgabe markieren und kopieren.'
                },
                {
                    id: 's11', type: 'finding', xp: 50, ref: 's10',
                    prompt: 'Öffne in eolstat „Single Host Check (os-release)“, füge die Ausgabe ein und klick auf „Prüfen“. Was ist das Ergebnis?',
                    eolstat: { path: '', label: 'Single Host Check', excerpt: OUT.eolDebian },
                    choices: [
                        'Debian 10 hat noch vollen Support.',
                        'Debian 10 hat nur noch erweiterten Support (Extended LTS). Patches gibt es nur mit Vertrag.',
                        'Debian 10 wird nicht erkannt.',
                        'Debian 10 ist eine Testversion.'
                    ],
                    correct: 1,
                    keywords: [['erweitert', 'extended', 'elts', 'lts', 'vertrag', 'abo', 'gelb', 'kein freier', 'kein regul']],
                    hint: 'Der Check zeigt den Zweig und seinen Status. Welcher Status steht bei 10?',
                    hint2: 'Gelb mit „Nur erweiterter Support“. Ohne Vertrag gibt es keine Patches.',
                    deepDive: `### 1. tl;dr
Debian 10 „buster“ ist aus dem freien Support heraus. Patches gibt es nur über Extended LTS gegen Bezahlung. Auf einem Mailserver im Internet ist das zu wenig.
---
> **Tux-Ansage:** Erweiterter Support ist ein Rettungsboot, kein Kreuzfahrtschiff.
---
### 2. Deep Dive
Prüfen, ob ein ELTS-Vertrag wirklich eingebunden ist:

\`\`\`
grep -r elts /etc/apt/sources.list /etc/apt/sources.list.d/
\`\`\`

Ohne Treffer fehlt der Vertrag, und das System ist faktisch ohne Updates. Mit Treffer ist es versorgt, aber nur für einen Teil der Pakete. Empfehlung in beiden Fällen: Upgrade auf Debian 12 oder 13.`,
                    finding: { level: 'BEFUND', text: 'mail-01 läuft auf Debian 10 „buster“ mit Mail (25) und HTTPS (443) im Netz. Nur erweiterter Support, ein ELTS-Vertrag ist nicht nachgewiesen. Upgrade auf Debian 12 oder 13.' }
                }
            ]
        },
        {
            id: 't6',
            title: 'Collector',
            intro: 'Neun Server von Hand prüfen dauert. eolstat bringt einen Collector mit: ein Shell-Skript, das über SSH alles Nötige einsammelt, ohne etwas zu installieren.',
            steps: [
                {
                    id: 's12', type: 'cmd', xp: 25,
                    prompt: 'Lass den Collector eolstat-collect.sh auf files-01 laufen. Das Skript liegt nur auf deiner Workstation. Reich es per SSH an sh weiter und schreib die Ausgabe nach files-01.txt.',
                    commands: [/^ssh (?:-\S+ )*(?:[a-z0-9._-]+@)?files-01 ['"]?(?:sudo )?(?:sh|bash) -s['"]? < ?(?:\.\/)?eolstat-collect\.sh > ?files-01\.txt$/i],
                    near: [
                        { match: /^(?:sh |bash |\.\/)eolstat-collect\.sh/i, output: 'eolstat-collect: sammle auf audit-ws …', note: 'So läuft der Collector auf deiner Workstation. Er soll auf files-01 laufen, also per ssh.' },
                        { match: /^scp .*eolstat-collect\.sh/i, output: 'Kopieren wäre möglich, hinterlässt aber eine Datei auf dem Zielsystem. Es geht ohne.', note: 'Mit sh -s liest die Shell auf files-01 das Skript von der Standardeingabe. Es landet nie auf der Platte.' }
                    ],
                    hint: 'sh -s liest ein Skript von der Standardeingabe. Mit < schickst du die Datei hinein, mit > fängst du die Ausgabe auf.',
                    hint2: "ssh files-01 'sh -s' < eolstat-collect.sh > files-01.txt",
                    deepDive: `### 1. tl;dr
\`ssh host 'sh -s' < eolstat-collect.sh > host.txt\` führt das lokale Skript auf dem Zielsystem aus. Auf dem Ziel wird nichts installiert und keine Datei abgelegt.
---
> **Tux-Ansage:** Ein guter Prüfer hinterlässt keine Spuren außer seinem Bericht.
---
### 2. Deep Dive
So greifen die Teile ineinander:

- \`< eolstat-collect.sh\` – deine lokale Shell schickt das Skript in die SSH-Verbindung.
- \`'sh -s'\` – auf files-01 liest sh das Skript von stdin und führt es aus.
- \`> files-01.txt\` – die Ausgabe kommt zurück und landet lokal.

Der Collector sammelt nur lesend: os-release, Kernel, Paketliste mit Herkunft (Distribution oder fremde Quelle), lauschende Ports, Prozesse und ausstehende Updates. Mit sudo davor sieht er auch Prozesse anderer Benutzer. Für die Bewertung von Support und CVEs reicht der normale Benutzer. sudo nur dann, wenn du die Prozessdetails wirklich brauchst: So wenig Rechte wie möglich, auch beim Prüfen.

Das Skript kannst du dir in eolstat unter „Multi Host Check“, Schritt „Offline-Paket“ herunterladen. Es ist kurz genug, um es vor dem Einsatz zu lesen. Das solltest du mit jedem Skript tun, das du auf fremden Systemen ausführst.`,
                    display: "ssh files-01 'sh -s' < eolstat-collect.sh > files-01.txt",
                    output: OUT.collect,
                    note: 'Die Datei ist da. Für neun Hosts gibt es einen bequemeren Weg.'
                },
                {
                    id: 's13', type: 'dialog', xp: 25,
                    prompt: 'Für viele Hosts gibt es eol-remotescan.sh. Es fragt alle Angaben nacheinander ab und lässt den Collector auf jedem Ziel laufen. Die neun Server stehen in hosts.txt, einer pro Zeile. Starte das Skript und beantworte seine Fragen: alle Server aus der Datei, nur die nötigen Rechte, Ergebnisse im Standardordner.',
                    rounds: [
                        {
                            show: './eol-remotescan.sh',
                            accept: [/^(?:\.\/|(?:sh|bash) (?:\.\/)?)eol-remotescan\.sh$/],
                            near: [
                                { match: /^sudo .*eol-remotescan\.sh/, output: '[ WARN ] Läuft als root: deine SSH-Schlüssel und ~/.ssh/config gelten dann nicht.\n[ INFO ] Für root-Rechte auf dem Zielsystem kommt gleich eine eigene Frage.', note: 'Das Skript gehört auf deiner Workstation nicht in root-Hände. Starte es als normaler Benutzer.' },
                                { match: /eol-remotescan\.sh (?:-h|--help)$/, output: 'eol-remotescan – Systeme per SSH einsammeln\n\nAufruf:\n  ./eol-remotescan.sh      als normaler Benutzer, nicht mit sudo', note: 'Gut, erst die Hilfe zu lesen. Danach startest du das Skript ohne Argumente.' },
                                { match: /^(?:\.\/|(?:sh|bash) (?:\.\/)?)eol-remotescan\.sh ./, output: 'eol-remotescan fragt alle Angaben ab, bitte ohne Argumente starten (Hilfe: --help)', note: 'Ziele, Rechte und Ordner gibst du nicht beim Aufruf an, das Skript fragt danach.' },
                                { match: /^eol-remotescan\.sh$/, output: 'eol-remotescan.sh: command not found', note: 'Das Skript liegt im aktuellen Ordner, und der steht nicht im PATH. Der Pfad muss davor.' }
                            ],
                            out: OUT.scanStart
                        },
                        {
                            ask: '[ FRAGE ] Ziel:', show: 'hosts.txt',
                            accept: [/^(?:\.\/)?hosts\.txt$/],
                            near: [
                                { match: /^$/, output: '[ WARN ] Mindestens ein Ziel angeben', note: 'Ohne Ziel geht es nicht weiter. Die Serverliste liegt schon als Datei bereit.' },
                                { match: /^(?:[a-z0-9._-]+@)?(?:portal-0[12]|app-0[12]|vpn-gw|files-01|db-01|mail-01|build-01)(?::\d+)?$/i, output: '', note: 'Ein einzelner Host geht auch, dann tippst du aber neun Namen. Nimm die Datei mit der Hostliste.' }
                            ],
                            out: OUT.scanZiele
                        },
                        {
                            ask: '[ FRAGE ] Weiteres Ziel (Enter = fertig):', show: '',
                            accept: [/^$/],
                            near: [{ match: /./, output: '', note: 'Alle neun Server sind schon erfasst. Wie du die Liste abschließt, steht in der Frage.' }],
                            out: OUT.scanRechte
                        },
                        {
                            ask: '[ FRAGE ] Auf den Zielsystemen mit sudo ausführen? [j/N]:', show: 'n',
                            accept: [/^(?:n|nein)?$/i],
                            near: [{ match: /^(?:j|ja|y|yes)$/i, output: '', note: 'Ginge, bringt hier aber nichts: Für Support und CVEs reicht der normale Benutzer. So wenig Rechte wie möglich, auch beim Prüfen.' }],
                            out: OUT.scanOrdner
                        },
                        {
                            ask: '[ FRAGE ] Basisordner für die Ergebnisse [./scans]:', show: '',
                            accept: [/^(?:(?:\.\/)?scans\/?)?$/],
                            near: [{ match: /./, output: '', note: 'Ein eigener Ordner ist möglich, gesucht ist hier der Standardordner. Er steht in den eckigen Klammern.' }],
                            out: OUT.scanUebersicht
                        },
                        {
                            ask: '[ FRAGE ] Scan starten? [J/n]', show: '',
                            accept: [/^(?:j|ja|y|yes)?$/i],
                            near: [{ match: /^(?:n|nein|no)$/i, output: '[ INFO ] Nichts ausgeführt', note: 'Damit bricht das Skript ab, bevor es sich verbindet. Die Übersicht stimmt, du kannst starten.' }],
                            out: OUT.scanLauf
                        }
                    ],
                    hint: 'Das Skript startest du ohne Argumente. In eckigen Klammern steht der Standardwert, den großen Buchstaben oder den genannten Ordner übernimmst du mit Enter.',
                    hint2: './eol-remotescan.sh, dann hosts.txt, Enter, n, Enter, Enter',
                    deepDive: `### 1. tl;dr
\`./eol-remotescan.sh\` fragt Ziele, Rechte und Ordner ab, lässt den Collector nacheinander auf allen Zielen laufen und legt je System eine Datei in einen eigenen Lauf-Ordner.
---
> **Tux-Ansage:** Ein Skript für neun Server ist besser als neun Kommandos mit neun Tippfehlern.
---
### 2. Deep Dive
Das fragt das Skript:

- **Ziel** – Name aus \`~/.ssh/config\`, \`benutzer@host\`, \`host:port\` oder eine Datei mit einem System pro Zeile. Fehlen Benutzer oder Port, fragt es nach.
- **sudo** – Standard ist nein. Mit sudo siehst du zusätzlich, welcher Prozess einen Port belegt, und alle Container.
- **Basisordner** – Standard ist \`./scans\`. Jeder Lauf bekommt darin einen Ordner mit Datum und Uhrzeit, ältere Ergebnisse bleiben erhalten.

Starte das Skript als normaler Benutzer. Mit sudo davor gelten deine SSH-Schlüssel und deine \`~/.ssh/config\` nicht mehr.

Scans enthalten Hostnamen, Adressen und Paketlisten. Das Skript legt sie deshalb so ab, dass nur dein Benutzer sie lesen kann. Behandle sie wie jedes andere vertrauliche Prüfergebnis.

Fällt ein Host aus, meldet das Skript ihn und macht mit dem nächsten weiter. Den Lauf-Ordner wählst du in eolstat unter „Multi Host Check“, Schritt „Einlesen“.`,
                    note: 'Neun Hosts, neun Dateien in einem Ordner. Im nächsten Schritt liest du sie in eolstat ein.'
                }
            ]
        },
        {
            id: 't7',
            title: 'Multi Host Report',
            intro: 'Jetzt siehst du die ganze Flotte auf einen Blick. Im echten Audit wählst du in eolstat den Ordner aus dem letzten Lauf. Für die Demo stecken die neun Dateien in einem einzigen Download: neun fiktive Hosts, mit dem heutigen Datum gescannt.',
            steps: [
                {
                    id: 's14', type: 'finding', xp: 50, ref: 's13', demo: 'flotte',
                    prompt: 'Lade eolstat-flotte.txt herunter. Öffne in eolstat „Multi Host Check“, Schritt „Einlesen“, und lade die Datei. Im Report: Welcher Host ist am dringendsten, weil das System selbst keinen Support mehr hat?',
                    eolstat: { path: '#hosts/import', label: 'Multi Host Check', excerpt: OUT.report },
                    choices: [
                        'db-01, weil OpenSSL 1.1.1 end of life ist.',
                        'vpn-gw: CentOS 7 ohne Support, dazu OpenSSL 1.0.1f vom Hersteller mit Heartbleed (KEV).',
                        'build-01, weil nginx 1.22 end of life ist.',
                        'app-02, weil Tomcat 9.0.30 alt ist.'
                    ],
                    correct: 1,
                    keywords: [['vpn-gw', 'vpn'], ['centos', 'eol', 'kein support', 'ohne support', 'heartbleed', 'openssl 1.0.1', '1.0.1f']],
                    hint: 'Nutze die Filterkachel „Kritisch“ oben. Bei welchem der vier Hosts steht unter dem Betriebssystem „Kein Support“?',
                    hint2: 'CentOS 7 kennst du schon aus der ersten Aufgabe. Klapp den Host auf und schau dir OpenSSL an.',
                    deepDive: `### 1. tl;dr
vpn-gw vereint beides: ein System ohne Support und eine Herstellerversion von OpenSSL mit Heartbleed (CVE-2014-0160, KEV). Auf einem VPN-Gateway am Netzrand ist das der dringendste Fall.
---
> **Tux-Ansage:** Der Report ersetzt neun Suchen. Das Denken ersetzt er nicht.
---
### 2. Deep Dive
So liest du den Multi Host Report:

- **Filterkacheln** oben zählen Hosts nach Bewertung. Ein Klick filtert die Liste.
- **Herkunft** jedes Pakets: Distribution oder Hersteller/fremde Quelle. Das entscheidet, wie ein CVE-Treffer zu lesen ist (nächster Schritt).
- **Ports:** „davon N nicht nur lokal“ zeigt, was aus dem Netz erreichbar ist.
- **Ausstehende Updates:** Sicherheitsupdates, die bereitliegen, aber nicht eingespielt sind.
- **CSV:** Export für Ticketsystem oder Tabellenkalkulation.

Warum steht vpn-gw nicht oben? eolstat sortiert innerhalb einer Stufe nach Anzahl RCE und KEV. app-01 hat mehr Treffer, vpn-gw hat aber gar keinen Support mehr und steht am Netzrand. Die Reihenfolge ist ein Vorschlag, die Priorität legst du fest.

Falle in der Antwort: db-01 und build-01 haben Software aus Zweigen, die beim Hersteller end of life sind. Sie stammen aber aus der Distribution (RHEL 8, Debian 12), und die patcht weiter. Dazu mehr im nächsten Schritt.`,
                    finding: { level: 'BEFUND', text: 'vpn-gw: CentOS 7 ohne Support seit 30.06.2024, dazu OpenSSL 1.0.1f aus fremder Quelle mit CVE-2014-0160 „Heartbleed“ (KEV) auf Port 443. Höchste Priorität: Gateway ersetzen.' }
                },
                {
                    id: 's15', type: 'finding', xp: 50, ref: 's14', demo: 'flotte',
                    prompt: 'portal-01 und portal-02 haben beide Apache 2.4.49. Bei portal-02 steht an den CVEs „laut Upstream“. Warum bewertet eolstat die beiden unterschiedlich?',
                    eolstat: { path: '#hosts/report', label: 'Multi Host Report', excerpt: OUT.report },
                    choices: [
                        'portal-02 hat weniger offene Ports.',
                        'Bei portal-02 kommt Apache aus der Distribution (bullseye-security). Debian portiert Fixes zurück, ohne die Versionsnummer zu ändern. Der CVE-Treffer ist dort nur ein Hinweis und muss im Changelog geprüft werden.',
                        'portal-02 läuft auf Debian 11, das ist neuer als Debian 12.',
                        'eolstat hat einen Fehler, beide sind gleich kritisch.'
                    ],
                    correct: 1,
                    keywords: [['backport', 'zurückport', 'distribution', 'distro', 'paketquelle', 'debian', 'security', 'upstream'], ['changelog', 'prüfen', 'hinweis', 'versionsnummer', 'gleiche version', 'nicht ändert', 'patch']],
                    hint: 'Klapp beide Hosts auf und vergleiche die Herkunft des Pakets apache2.',
                    hint2: 'portal-01: „Paket eines Drittanbieters“, CVEs „betroffen“. portal-02: „Paket der Distribution“, CVEs „laut Upstream“. Wer patcht hier jeweils?',
                    deepDive: `### 1. tl;dr
Gleiche Versionsnummer, verschiedene Herkunft. Distributionen spielen Sicherheitsfixes in die alte Version ein (Backport). Bei Herstellerpaketen heißt eine alte Nummer wirklich alter Code.
---
> **Tux-Ansage:** Die Versionsnummer lügt nicht, aber bei Distributionspaketen erzählt sie nicht die ganze Geschichte.
---
### 2. Deep Dive
Debian, Ubuntu und Red Hat ändern in einer stabilen Version keine Upstream-Versionsnummern. Sie hängen nur ein Suffix an, z. B. \`+deb11u3\`. Ein Abgleich nur über \`2.4.49\` meldet deshalb Lücken, die längst geschlossen sind.

So prüfst du es auf dem Host:

\`\`\`
apt changelog apache2 | grep -E 'CVE-2021-(41773|42013)'
\`\`\`

Steht die CVE im Changelog, ist sie gepatcht. Bei Red Hat geht das mit \`rpm -q --changelog paket\`.

eolstat bewertet deshalb:

| | Distribution | Hersteller |
|---|---|---|
| Was zählt | Support des Systems, ausstehende Updates | Versionsnummer |
| CVE-Treffer | „laut Upstream“, Hinweis | „betroffen“ |
| Typische Stufe | niedriger | hoch |

Für den Bericht: portal-02 als PRÜFEN mit dem Changelog-Kommando als Nachweis. Dazu kommt Debian 11, das nur noch erweiterten Support hat.`,
                    finding: { level: 'PRÜFEN', text: 'portal-02: Apache 2.4.49+deb11u3 aus bullseye-security. CVE-Treffer nur laut Upstream, Backport wahrscheinlich, per apt changelog zu belegen. Debian 11 hat nur noch erweiterten Support, Upgrade planen.' }
                }
            ]
        },
        {
            id: 't8',
            title: 'Prüfserver live',
            intro: 'In größeren Umgebungen sammelt ein Prüfserver die Daten zentral ein. eolstat kann die Ergebnisse direkt dort abholen, ohne Dateien hin und her zu kopieren. Für die Demo läuft ein fiktiver Prüfserver mit derselben Flotte.',
            steps: [
                {
                    id: 's16', type: 'finding', xp: 50, ref: 's14', demo: 'pruefserver',
                    prompt: 'Öffne in eolstat „Multi Host Check“, Schritt „Einlesen“, und klapp „Vom Prüfserver holen“ auf. Trag die Adresse des Demo-Prüfservers ein und klick auf „Ziele laden“. Der Prüfserver kennt zehn Ziele. Wie viele zeigt eolstat zur Auswahl an, und warum?',
                    eolstat: { path: '#hosts/import', label: 'Multi Host Check', excerpt: 'Vom Prüfserver holen\n\nAdresse: <Demo-Prüfserver>   [ Ziele laden ]\n\n[x] portal-01  [x] portal-02  [x] app-01  [x] app-02  [x] vpn-gw\n[x] files-01   [x] db-01      [x] mail-01 [x] build-01\n\n[ Holen und auswerten ]' },
                    choices: [
                        'Zehn, eolstat zeigt immer alle Ziele.',
                        'Neun. Ein Ziel (drucker-3og) ist auf dem Prüfserver als ausgeschlossen markiert und wird nicht angeboten.',
                        'Keins, der Prüfserver braucht erst ein Passwort.',
                        'Neun, weil eolstat höchstens neun Hosts gleichzeitig auswerten kann.'
                    ],
                    correct: 1,
                    keywords: [['9', 'neun'], ['ausgeschlossen', 'excluded', 'drucker', 'ausgenommen', 'markiert']],
                    hint: 'Zähl die Ziele in der Liste nach „Ziele laden“. Welcher Name fehlt gegenüber dem Prüfserver?',
                    hint2: 'Der Drucker ist auf dem Prüfserver als ausgeschlossen markiert. eolstat respektiert das.',
                    deepDive: `### 1. tl;dr
eolstat holt über die API des Prüfservers die Zielliste (\`/api/targets\`) und je Host die Ergebnisse (\`/api/results/<host>\`). Ziele, die dort ausgeschlossen sind, bietet es gar nicht erst an.
---
> **Tux-Ansage:** Ein Ausschluss ist eine Entscheidung. Das Werkzeug setzt sie um, der Bericht nennt sie.
---
### 2. Deep Dive
Der Ablauf:

1. **Ziele laden:** eolstat fragt \`/api/targets\` ab und blendet ausgeschlossene Ziele aus.
2. **Auswahl:** Du hakst an, welche Hosts du holen willst.
3. **Holen und auswerten:** Für jeden Host fragt eolstat \`/api/results/<host>\` ab und baut daraus denselben Report wie aus der Datei.

Alles läuft im Browser. eolstat schickt nichts an Dritte, es liest nur vom Prüfserver. Der Prüfserver muss dafür Anfragen von der Adresse von eolstat erlauben (CORS). Klappt das nicht, nennt eolstat genau das als Ursache.

Für den Bericht: Ausgeschlossene Systeme gehören als Lücke der Prüfung hinein. Ein Netzwerkdrucker hat oft selbst eine veraltete Firmware.

Klick danach auf „Holen und auswerten“. Hast du vorher die Datei eingelesen, steht jeder Host doppelt im Report (18 statt 9 Systeme), einmal aus der Datei und einmal vom Prüfserver. Dann im Report zweimal auf „Prüfung abschließen“ klicken: Das löscht alle Scandaten aus dem Browser. Danach erneut holen, und der Report sieht genauso aus wie mit der Datei.

Gute Gewohnheit nach jeder echten Prüfung: Die Scandaten liegen unverschlüsselt im Browser. „Prüfung abschließen“ räumt sie weg.`,
                    finding: { level: 'PRÜFEN', text: 'Prüfserver: 10 Ziele, davon 9 ausgewertet. drucker-3og ist ausgeschlossen und damit nicht bewertet. Im Bericht als Prüflücke vermerken, Firmware gesondert prüfen.' }
                }
            ]
        },
        {
            id: 't9',
            title: 'Kill-Chain nach MITRE ATT&CK',
            intro: 'Einzelne Befunde überzeugen selten eine IT-Leitung. Ein Angriffsweg schon. MITRE ATT&CK beschreibt Angriffe als Folge von Taktiken: Was will der Angreifer in diesem Schritt erreichen? Du verbindest deine Befunde zu einem Weg.',
            steps: [
                {
                    id: 's17', type: 'finding', xp: 50, ref: 's15',
                    prompt: 'Ein Angreifer kommt aus dem Internet. Welche Reihenfolge ergibt aus deinen Befunden einen plausiblen Angriffsweg?',
                    choices: [
                        'db-01 (Initial Access) → vpn-gw (Execution) → portal-01 (Exfiltration)',
                        'portal-01, Apache-RCE (Initial Access, T1190) → app-01, Ghostcat über AJP (Lateral Movement, T1210) → vpn-gw, Heartbleed liest Zugangsdaten aus dem Speicher (Credential Access, T1212)',
                        'app-02, Ghostcat (Initial Access) → portal-02 (Persistence) → mail-01 (Impact)',
                        'files-01 (Reconnaissance) → build-01 (Initial Access) → db-01 (Lateral Movement)'
                    ],
                    correct: 1,
                    keywords: [['portal-01', 'portal'], ['app-01'], ['vpn-gw', 'vpn', 'heartbleed'], ['initial access', 'lateral', 'credential', 't1190', 't1210', 't1212']],
                    hint: 'Initial Access braucht einen Host, der aus dem Internet erreichbar ist und eine ausnutzbare Lücke hat. Von dort geht es zu Hosts, die im Netz offen sind.',
                    hint2: 'Nutze nur BEFUNDE, keine herabgestuften Treffer. app-02 und portal-02 fallen damit als Sprungbrett weg.',
                    deepDive: `### 1. tl;dr
portal-01 ist die Eintrittstür (T1190), app-01 der nächste Schritt im Netz (T1210), vpn-gw liefert Zugangsdaten (T1212). Drei Befunde, ein Weg.
---
> **Tux-Ansage:** Ein Befund ist eine offene Tür. Drei Befunde hintereinander sind ein Flur.
---
### 2. Deep Dive
Die Taktiken von MITRE ATT&CK beschreiben das *Ziel* eines Schritts, die Techniken (T-Nummern) das *Wie*:

| Schritt | Host | Taktik | Technik |
|---|---|---|---|
| 1 | portal-01 | Initial Access | T1190 Exploit Public-Facing Application (CVE-2021-41773) |
| 2 | portal-01 | Execution | T1059 Command and Scripting Interpreter, Shell über CGI |
| 3 | app-01 | Lateral Movement | T1210 Exploitation of Remote Services (Ghostcat, AJP 8009) |
| 4 | vpn-gw | Credential Access | T1212 Exploitation for Credential Access (Heartbleed) |

Wichtig ist, was **nicht** im Weg steht: app-02 und portal-02 hast du herabgestuft. Ohne die Prüfung aus Aufgabe 4 und 7 wären sie als falsche Sprungbretter in der Kette gelandet und hätten Zeit und Budget gebunden.

Die Kette ist ein Modell, kein Pentest. Sie zeigt, welche Befunde zusammen gefährlicher sind als einzeln.`,
                    finding: { level: 'BEFUND', text: 'Angriffsweg: portal-01 (T1190, CVE-2021-41773) → app-01 (T1210, CVE-2020-1938 über AJP 8009) → vpn-gw (T1212, CVE-2014-0160). Alle drei Glieder sind ausnutzbar und KEV-gelistet.' }
                },
                {
                    id: 's18', type: 'finding', xp: 50, ref: 's17',
                    prompt: 'Jonas hat heute nur Zeit für eine einzige Maßnahme. Welche unterbricht die Kette am frühesten?',
                    choices: [
                        'vpn-gw ersetzen, weil CentOS 7 am längsten ohne Support ist.',
                        'Apache auf portal-01 auf 2.4.71 aktualisieren. Ohne Initial Access gibt es keinen Weg ins Netz.',
                        'Ubuntu 22.04 auf app-01 auf 24.04 heben.',
                        'mail-01 auf Debian 12 heben.'
                    ],
                    correct: 1,
                    keywords: [['portal-01', 'portal', 'apache'], ['update', 'aktualis', '2.4.71', 'patch', 'initial access', 'eintritt', 'erste']],
                    hint: 'In welchem Glied der Kette hängen alle anderen?',
                    hint2: 'Ohne Initial Access kommt der Angreifer gar nicht erst ins Netz.',
                    deepDive: `### 1. tl;dr
Das erste Glied ist das wichtigste: Das Apache-Update auf portal-01 schließt die Eintrittstür. Danach kommen AJP auf app-01 und der Ersatz von vpn-gw.
---
> **Tux-Ansage:** Priorisieren heißt nicht, das Schlimmste zuerst zu reparieren, sondern das, was am meisten verhindert.
---
### 2. Deep Dive
Die schwerste Einzelbewertung hat vpn-gw. Für den Angriffsweg aber ist portal-01 entscheidend, und das Update dort dauert Minuten statt Wochen.

Vorschlag für den Maßnahmenplan:

1. **Heute:** Apache auf portal-01 aktualisieren. AJP auf app-01 abschalten (eine Zeile in server.xml).
2. **Diese Woche:** Tomcat auf app-01 und app-02 auf 9.0.124. Changelog-Nachweis für portal-02.
3. **Diesen Monat:** vpn-gw ersetzen. Upgrade-Plan für mail-01, portal-02, files-01 und app-01.

Und in einem halben Jahr: den Scan wiederholen. eolstat bewertet immer mit dem heutigen Datum, und was heute grün ist, wird irgendwann gelb.`,
                    finding: { level: 'OK', text: 'Erste Maßnahme: Apache auf portal-01 auf 2.4.71 aktualisieren. Das unterbricht die Kette beim Initial Access. Danach AJP auf app-01 abschalten und vpn-gw ersetzen.' }
                }
            ]
        }
    ]
};
