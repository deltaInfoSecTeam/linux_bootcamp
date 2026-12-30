// Geführter Raum "SSH-Audit: Mission Sprungbrett".
// Fiktiver Host, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
// Standardwerte: OpenSSH 10.0 auf Debian 13 (man sshd_config). finding.level bewertet den Fund: BEFUND, PRÜFEN oder OK.

module.exports = {
    id: 'ssh-audit',
    title: 'SSH-Audit: Mission Sprungbrett',
    summary: 'Über diesen Sprungserver geht es ins ganze Netz. Prüfe Konfiguration, Schlüssel und Weiterleitung. Fünfzehn Minuten, ein Lesekonto, ein Prüfbericht.',
    group: 'dienste',
    team: 'blue',
    nav: 'ssh',
    mission: 'sprungbrett',
    difficulty: 'Einsteiger',
    timeLimitMin: 15,
    host: 'sprung01',
    user: 'pruefer',
    banner: `
███████╗███████╗██╗  ██╗
██╔════╝██╔════╝██║  ██║
███████╗███████╗███████║
╚════██║╚════██║██╔══██║
███████║███████║██║  ██║
╚══════╝╚══════╝╚═╝  ╚═╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1704               [ DRINGEND ]  ║
╠═══════════════════════════════════════════════╣
║  Von       Jonas, Netzbetrieb                 ║
║  Betreff   Der steht nur im Weg               ║
║  Host      sprung01                           ║
║  Doku      „SSH ist doch verschlüsselt“       ║
║  Auftrag   AUDIT // MISSION SPRUNGBRETT       ║
╚═══════════════════════════════════════════════╝`,
    finale: {
        badge: 'Schlüsselmeister',
        banner: `
███████╗███████╗██╗  ██╗
██╔════╝██╔════╝██║  ██║
███████╗███████╗███████║
╚════██║╚════██║██╔══██║
███████║███████║██║  ██║
╚══════╝╚══════╝╚═╝  ╚═╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1704               [ ERLEDIGT ]  ║
╠═══════════════════════════════════════════════╣
║  An        Jonas, Netzbetrieb                 ║
║  Betreff   Tür geprüft, Schlüssel gezählt     ║
║  Host      sprung01                           ║
║  Status    Bericht übergeben                  ║
║  Auftrag   MISSION SPRUNGBRETT // ERFÜLLT     ║
║  Badge     SCHLÜSSELMEISTER                   ║
╚═══════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Dienstag, 22:11 Uhr. Jonas aus dem Netzbetrieb ruft an: „Der Sprungserver? Der ist sicher. SSH ist doch verschlüsselt.“',
            'Verschlüsselt ist nur die Leitung. Wer sich anmelden darf und wohin er von dort kommt, steht in der Konfiguration und in ein paar unscheinbaren Dateien.',
            'sprung01 ist die einzige Tür von außen ins Servernetz. Wer hier hineinkommt, steht im Flur vor allen anderen Türen.'
        ],
        mission: 'Prüfe, wer sich auf sprung01 wie anmelden darf, wem die Schlüssel gehören und wohin die Weiterleitung führt.',
        rules: [
            'Du liest nur. Eine falsch geänderte SSH-Konfiguration sperrt alle aus, auch dich.',
            'Gemessen wird am Standardwert von OpenSSH. Ein Befund ist, was davon zum Schlechteren abweicht oder für einen Sprungserver nicht reicht.',
            'Maßgeblich ist, was sshd -T zeigt, nicht was in einer einzelnen Datei steht.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Was wirklich gilt',
            intro: '22:12 Uhr. In /etc/ssh liegen eine Hauptdatei und ein Ordner mit Zusätzen. Du fragst lieber gleich den Dienst selbst.',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Lass dir die wirksame Konfiguration von sshd ausgeben.',
                    commands: [/^(\/usr\/sbin\/)?sshd -T$/],
                    root: 'sshd: no hostkeys available -- exiting.',
                    near: [
                        { match: /^sshd -t$/, output: '', note: 'Kleines t prüft nur auf Fehler und schweigt. Du willst die Werte sehen.' },
                        {
                            match: /^(cat|less|more) \/etc\/ssh\/sshd_config$/,
                            output: `Include /etc/ssh/sshd_config.d/*.conf
[ gekürzt ]`,
                            note: 'Das ist nur eine der Dateien. Frag den Dienst nach dem Gesamtergebnis.'
                        }
                    ],
                    hint: 'Der Dienst heißt sshd und hat einen Testmodus mit großem Buchstaben.',
                    hint2: 'sudo sshd -T',
                    deepDive: `### 1. tl;dr
\`sshd -T\` zeigt **alle Werte, die wirklich gelten**, mit Zusatzdateien und Standardwerten.
---
> **Tux-Ansage:** Die Datei sagt, was jemand wollte. sshd -T sagt, was daraus wurde.
---
### 2. Deep Dive
Zwei Schalter, die man leicht verwechselt:

- **sshd -t** prüft nur, ob die Konfiguration fehlerfrei ist, und schweigt im Erfolgsfall.
- **sshd -T** gibt die wirksamen Werte aus.

Bei OpenSSH gewinnt der **erste** gefundene Wert. Auf Debian wird der Ordner \`/etc/ssh/sshd_config.d/\` ganz am Anfang eingelesen. Ein Eintrag dort schlägt also die Hauptdatei.`,
                    display: 'sudo sshd -T',
                    output: `port 22
permitrootlogin yes
maxauthtries 6
pubkeyauthentication yes
passwordauthentication yes
permitemptypasswords no
x11forwarding yes
allowtcpforwarding yes
allowagentforwarding yes
loglevel INFO
[ gekürzt ]`,
                    note: 'Alles auf einen Blick. Zwei Zeilen fallen sofort auf.'
                },
                {
                    id: 's2', type: 'finding', xp: 50, ref: 's1',
                    prompt: 'permitrootlogin yes und passwordauthentication yes: Was heißt das zusammen?',
                    choices: [
                        'root kann sich nur mit Schlüssel anmelden.',
                        'Jeder darf sich ohne Passwort anmelden.',
                        'Von überall lässt sich das root-Passwort durchprobieren.',
                        'root ist gesperrt, normale Konten nicht.'
                    ],
                    correct: 2,
                    keywords: [['brute', 'durchprobier', 'erraten', 'raten']],
                    hint: 'Den Namen root kennt jeder. Was fehlt einem Angreifer dann noch?',
                    hint2: 'Ein Geheimnis, das man raten kann.',
                    deepDive: `### 1. tl;dr
root darf sich **mit Passwort** anmelden. Der Name ist bekannt, es fehlt nur das Passwort.
---
> **Tux-Ansage:** Halbes Rätsel gelöst, bevor es losgeht.
---
### 2. Deep Dive
- \`PermitRootLogin\`: Standard \`prohibit-password\`, gehärtet \`no\`
- \`PasswordAuthentication\`: Standard \`yes\`, gehärtet \`no\`

Der erste Wert ist **lockerer als der Standard**, das hat jemand eingetragen. Der zweite entspricht dem Standard, reicht für eine Tür ins Internet aber nicht.

- [ GUT ] eigenes Konto, Anmeldung mit Schlüssel, dann \`sudo\`
- [ SCHLECHT ] \`root\` mit Passwort, geteilt im Team`,
                    finding: { level: 'BEFUND', text: 'Auf dem Sprungserver darf sich **root mit Passwort** anmelden (`PermitRootLogin yes`, Standard: `prohibit-password`). Maßnahme: beide Werte auf `no`, vorher Schlüssel und `sudo` für eigene Konten einrichten.' }
                },
                {
                    id: 's3', type: 'cmd', xp: 25,
                    prompt: 'Wo steht das? Such PermitRootLogin in allen Dateien unter /etc/ssh, mit Dateinamen.',
                    commands: [/^grep (-ri|-ir|-rni|-rin|-r -i|-i -r|-Ri|-iR|-rn|-r|-R) ['"]?permitrootlogin['"]? \/etc\/ssh\/?$/i],
                    root: 'grep: /etc/ssh/sshd_config.d/10-umzug.conf: Keine Berechtigung',
                    near: [
                        { match: /^grep .*\/etc\/ssh\/sshd_config$/i, output: 'PermitRootLogin no', note: 'In dieser Datei steht no, es gilt aber yes. Such im ganzen Ordner.' }
                    ],
                    hint: 'grep kann ganze Ordner durchsuchen.',
                    hint2: 'sudo grep -ri permitrootlogin /etc/ssh',
                    deepDive: `### 1. tl;dr
In der Hauptdatei steht \`no\`. Die vergessene Datei **10-umzug.conf** setzt \`yes\` und gewinnt, weil sie zuerst gelesen wird.
---
> **Tux-Ansage:** Nichts hält länger als eine Ausnahme für den Umzug.
---
### 2. Deep Dive
\`grep -ri\` heißt: Ordner durchsuchen (\`r\`), Groß- und Kleinschreibung egal (\`i\`).

Wer nur die Hauptdatei prüft, schreibt hier „alles in Ordnung“ in den Bericht. Deshalb immer beides ansehen: erst \`sshd -T\` für das Ergebnis, dann \`grep\` für die Ursache.
---
### 3. Schaubild
\`\`\`
sshd_config.d/10-umzug.conf   PermitRootLogin yes   <-- zuerst gelesen, gilt
sshd_config                   PermitRootLogin no    <-- kommt zu spät
\`\`\``,
                    display: 'sudo grep -ri permitrootlogin /etc/ssh',
                    output: `/etc/ssh/sshd_config:PermitRootLogin no
/etc/ssh/sshd_config.d/10-umzug.conf:PermitRootLogin yes`,
                    note: 'Die Hauptdatei sieht vorbildlich aus. Leider hört niemand auf sie.'
                }
            ]
        },
        {
            id: 't2',
            title: 'Fremde Schlüssel',
            intro: '22:15 Uhr. Ein Schlüssel ist besser als ein Passwort. Vorausgesetzt, man weiß, wem er gehört.',
            steps: [
                {
                    id: 's4', type: 'cmd', xp: 25,
                    prompt: 'Zeig die Schlüssel, die sich als root anmelden dürfen.',
                    commands: [/^(cat|less|more) (\/root|~root)\/\.ssh\/authorized_keys$/],
                    root: 'cat: /root/.ssh/authorized_keys: Keine Berechtigung',
                    near: [
                        { match: /^cat ~\/\.ssh\/authorized_keys$/, output: 'cat: /home/pruefer/.ssh/authorized_keys: Datei oder Verzeichnis nicht gefunden', note: 'Das ist dein eigener Home-Ordner. Du suchst den von root.' }
                    ],
                    hint: 'Die Datei liegt im Home-Ordner von root, im versteckten Ordner .ssh.',
                    hint2: 'sudo cat /root/.ssh/authorized_keys',
                    deepDive: `### 1. tl;dr
Jede Zeile in \`authorized_keys\` ist ein Schlüssel, der ohne Passwort hineindarf.
---
> **Tux-Ansage:** Die Gästeliste. Leider streicht nie jemand einen Namen.
---
### 2. Deep Dive
Eine Zeile besteht aus drei Teilen:

- **Typ:** \`ssh-ed25519\` ist heute die beste Wahl, \`ssh-rsa\` nur ab 3072 Bit
- **Schlüssel:** der öffentliche Teil, darf jeder sehen
- **Kommentar:** meist Name und Gerät. Er ist frei wählbar und **kein Beweis**

Sieh auch in die Home-Ordner der anderen Konten. \`AuthorizedKeysFile\` in \`sshd -T\` sagt, wo gesucht wird.`,
                    display: 'sudo cat /root/.ssh/authorized_keys',
                    output: `ssh-ed25519 AAAAC3Nz[…]kP2 johndoe@laptop
ssh-rsa AAAAB3Nz[…]x9Q praktikant-2021
ssh-ed25519 AAAAC3Nz[…]7tR backup@sicherung01`,
                    note: 'Drei Schlüssel zu root. Einer hat Jubiläum.'
                },
                {
                    id: 's5', type: 'finding', xp: 50, ref: 's4',
                    prompt: 'Einer der Schlüssel gehört laut Kommentar praktikant-2021. Was ist der Befund?',
                    choices: [
                        'Ein ausgeschiedener Nutzer könnte noch als root hinein. Niemand räumt die Schlüssel auf.',
                        'RSA-Schlüssel laufen nach drei Jahren von selbst ab.',
                        'Der Schlüssel ist harmlos, weil das Konto des Praktikanten gelöscht ist.',
                        'Der Kommentar ist falsch geschrieben.'
                    ],
                    correct: 0,
                    keywords: [['ausgeschied', 'ehemalig', 'aufraeum', 'aufgeraeumt', 'veralt', 'nicht mehr', 'entfern', 'verwaist']],
                    hint: 'Wer arbeitet hier vermutlich nicht mehr?',
                    hint2: 'Und wer hätte die Zeile entfernen müssen?',
                    deepDive: `### 1. tl;dr
SSH-Schlüssel **laufen nie ab**. Wer das Haus verlässt, behält seinen Zugang, bis jemand die Zeile löscht.
---
> **Tux-Ansage:** Praktikum vorbei, Generalschlüssel noch am Bund.
---
### 2. Deep Dive
Ein gelöschtes Konto hilft hier nicht: Der Schlüssel liegt bei **root**, nicht beim Praktikanten.

- [ GUT ] eine Liste, welcher Schlüssel wem gehört, und ein Haken beim Austritt
- [ GUT ] keine Schlüssel direkt bei root, sondern bei eigenen Konten
- [ SCHLECHT ] Schlüssel ohne Kommentar oder mit Namen, die keiner mehr kennt

Bei vielen Servern lohnen sich **SSH-Zertifikate**: Die laufen nach Stunden oder Tagen von selbst ab.`,
                    finding: { level: 'BEFUND', text: 'Bei root liegt ein Schlüssel mit dem Kommentar **praktikant-2021**. Schlüssel laufen nicht ab, der Zugang besteht vermutlich noch. Maßnahme: Besitzer klären, Schlüssel entfernen, Austritt mit Schlüsselprüfung verbinden.' }
                },
                {
                    id: 's6', type: 'cmd', xp: 25,
                    prompt: 'Zeig Länge und Typ aller Schlüssel in dieser Datei.',
                    commands: [/^ssh-keygen (-lf|-l -f) (\/root|~root)\/\.ssh\/authorized_keys$/],
                    root: 'ssh-keygen: /root/.ssh/authorized_keys: Permission denied',
                    hint: 'ssh-keygen erzeugt nicht nur Schlüssel, es kann sie auch auflisten.',
                    hint2: 'sudo ssh-keygen -lf /root/.ssh/authorized_keys',
                    deepDive: `### 1. tl;dr
Vorne steht die Länge in Bit, hinten der Typ. **1024 Bit RSA** ist zu kurz.
---
> **Tux-Ansage:** Bei Schlüsseln zählt doch die Länge.
---
### 2. Deep Dive
\`-l\` steht für auflisten, \`-f\` für die Datei.

- **ED25519** hat immer 256 Bit und ist damit stark. Die Zahl ist nicht mit RSA vergleichbar.
- **RSA** ab 3072 Bit ist in Ordnung. Das ist auch der Standard beim Erzeugen.
- **RSA mit 1024 Bit** nimmt aktuelles OpenSSH mit \`RequiredRSASize\` (Standard 1024) gerade noch an.

- [ GUT ] \`ssh-keygen -t ed25519\`
- [ SCHLECHT ] \`RSA\` mit 1024 Bit oder \`DSA\``,
                    display: 'sudo ssh-keygen -lf /root/.ssh/authorized_keys',
                    output: `256 SHA256:Qm4[…]aE johndoe@laptop (ED25519)
1024 SHA256:t0V[…]8c praktikant-2021 (RSA)
256 SHA256:Zp1[…]Lw backup@sicherung01 (ED25519)`,
                    note: 'Der Schlüssel des Praktikanten ist nicht nur alt, sondern auch zu kurz.'
                }
            ]
        },
        {
            id: 't3',
            title: 'Durchgang für alle',
            intro: '22:19 Uhr. Ein Sprungserver soll weiterleiten. Die Frage ist nur: wen und wohin?',
            steps: [
                {
                    id: 's7', type: 'finding', xp: 50, ref: 's1',
                    prompt: 'allowtcpforwarding steht auf yes, dem Standard. Warum ist das gerade auf einem Sprungserver eine Frage wert?',
                    choices: [
                        'Weil Weiterleitung die Verbindung unverschlüsselt macht.',
                        'Weil jedes Konto damit Tunnel zu jedem Ziel aufbauen kann, das sprung01 erreicht.',
                        'Weil Weiterleitung nur mit root geht.',
                        'Weil der Server dadurch langsamer startet.'
                    ],
                    correct: 1,
                    keywords: [['tunnel', 'jedes ziel', 'ueberall', 'intern', 'alle ziele']],
                    hint: 'Was kann man mit ssh -L oder ssh -J tun?',
                    hint2: 'Der Server steht zwischen außen und innen. Wer bestimmt das Ziel?',
                    deepDive: `### 1. tl;dr
Weiterleitung ist die Aufgabe des Sprungservers. Sie gehört aber auf die **nötigen Ziele** begrenzt.
---
> **Tux-Ansage:** Ein Sprungbrett ist gut. Ein Sprungbrett über den Zaun eher nicht.
---
### 2. Deep Dive
Zwei Wege führen durch einen Sprungserver:

- **ssh -J sprung01 www01** springt sauber weiter. Dein Schlüssel bleibt auf deinem Rechner.
- **ssh -L 8080:db01:5432 sprung01** baut einen Tunnel zu einem beliebigen Dienst.

Beide brauchen \`AllowTcpForwarding\`. Abschalten geht hier also nicht, begrenzen schon:

\`\`\`
PermitOpen www01:22 db01:22
\`\`\`

Standard ist \`PermitOpen any\`, also jedes Ziel.
---
### 3. Schaubild
\`\`\`
Laptop ----> sprung01 ----> www01:22    gewollt
                      ----> db01:5432   gewollt?
                      ----> drucker:80  sicher nicht
\`\`\``,
                    finding: { level: 'PRÜFEN', text: 'Die Weiterleitung ist auf sprung01 **ohne Zielgrenze** erlaubt (`PermitOpen any`, Standard). Für einen Sprungserver zu weit. Empfehlung: mit `PermitOpen` auf die nötigen Ziele begrenzen, dazu Regeln in der Firewall.' }
                },
                {
                    id: 's8', type: 'finding', xp: 50, ref: 's1',
                    prompt: 'allowagentforwarding steht ebenfalls auf yes. Welches Risiko hat die Agent-Weiterleitung auf einem Server mit mehreren Admins?',
                    choices: [
                        'Der private Schlüssel wird auf den Server kopiert.',
                        'Die Anmeldung dauert länger.',
                        'Der Agent löscht nach der Anmeldung alle Schlüssel.',
                        'Wer dort root ist, kann deinen Agenten benutzen und sich als du weiter anmelden.'
                    ],
                    correct: 3,
                    keywords: [['als du', 'als ich', 'namen', 'missbrauch', 'fremd', 'benutz']],
                    hint: 'Der Schlüssel selbst verlässt deinen Rechner nicht. Etwas anderes schon.',
                    hint2: 'Der Server darf deinen Agenten um Unterschriften bitten. Wer noch?',
                    deepDive: `### 1. tl;dr
Mit \`ssh -A\` darf der Server deinen Agenten fragen. Das kann dort auch **root**, solange du angemeldet bist.
---
> **Tux-Ansage:** Du leihst nicht den Schlüssel aus, nur die Hand, die ihn dreht.
---
### 2. Deep Dive
Der bessere Weg ist \`ssh -J\`. Damit läuft die zweite Anmeldung Ende zu Ende von deinem Rechner aus, der Sprungserver sieht nur verschlüsselte Daten.

- [ GUT ] \`ssh -J sprung01 www01\`, dazu \`AllowAgentForwarding no\` auf dem Server
- [ SCHLECHT ] \`ssh -A sprung01\`, danach \`ssh www01\`

Standard auf dem Server ist \`yes\`, auf dem eigenen Rechner (\`ForwardAgent\`) dagegen \`no\`.`,
                    finding: { level: 'PRÜFEN', text: '`AllowAgentForwarding yes` (Standard) ist auf einem gemeinsam genutzten Sprungserver unnötig riskant. Empfehlung: `no` und stattdessen `ssh -J` verwenden.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'Wer klopft da?',
            intro: '22:22 Uhr. Die Tür kennst du jetzt. Bleibt die Frage, wer davorsteht.',
            steps: [
                {
                    id: 's9', type: 'cmd', xp: 25,
                    prompt: 'Zeig die Meldungen des SSH-Dienstes von heute.',
                    commands: [
                        /^journalctl (-u ssh(\.service|d)? (--since|-S)[ =]['"]?today['"]?|(--since|-S)[ =]['"]?today['"]? -u ssh(\.service|d)?)$/
                    ],
                    root: `Hint: You are currently not seeing messages from other users and the system.
-- No entries --`,
                    near: [
                        { match: /^journalctl -u ssh(\.service|d)?$/, output: '[ sehr viele Zeilen ]', note: 'Richtiger Dienst, aber alles seit der Installation. Grenz auf heute ein.' }
                    ],
                    hint: 'journalctl zeigt mit -u nur einen Dienst, mit --since erst ab einem Zeitpunkt.',
                    hint2: 'sudo journalctl -u ssh --since today',
                    deepDive: `### 1. tl;dr
\`Failed password\` sind Fehlversuche, \`Accepted\` erfolgreiche Anmeldungen. Hier probiert **eine Adresse** tausende Passwörter für root.
---
> **Tux-Ansage:** Klopfen ist normal. Viertausendmal klopfen ist ein Hobby.
---
### 2. Deep Dive
Auf Debian heißt der Dienst \`ssh\`, auf Red Hat und SUSE \`sshd\`.

Fehlversuche allein sind auf jedem Server im Internet Alltag. Wichtig sind zwei Fragen:

- Kann das Raten überhaupt Erfolg haben? Mit abgeschalteter Passwort-Anmeldung: **nein**.
- Gibt es danach ein **Accepted** von derselben Adresse? Dann ist es ein Vorfall.`,
                    display: 'sudo journalctl -u ssh --since today',
                    output: `22:03:11 sshd-session[4411]: Failed password for root from 203.0.113.77 port 51122 ssh2
22:03:14 sshd-session[4411]: Failed password for root from 203.0.113.77 port 51122 ssh2
22:03:19 sshd-session[4415]: Failed password for root from 203.0.113.77 port 51188 ssh2
[ 4212 weitere Zeilen dieser Art ]
22:10:02 sshd-session[5120]: Accepted publickey for johndoe from 198.51.100.24 port 40312 ssh2`,
                    note: 'Viel Lärm von einer Adresse. Ein Accepted von dort steht hier nicht.'
                },
                {
                    id: 's10', type: 'finding', xp: 50, ref: 's9',
                    prompt: 'Was hilft gegen dieses Raten am besten?',
                    choices: [
                        'Einen anderen Port nehmen.',
                        'Das Protokoll leiser stellen.',
                        'Die Anmeldung mit Passwort abschalten und nur Schlüssel zulassen.',
                        'Das root-Passwort jeden Monat ändern.'
                    ],
                    correct: 2,
                    keywords: [['schluessel', 'key', 'passwortanmeld', 'passwort-anmeld', 'passwort abschalt', 'passwordauth']],
                    hint: 'Raten geht nur, wenn es etwas zu raten gibt.',
                    hint2: 'PasswordAuthentication hat einen besseren Wert als yes.',
                    deepDive: `### 1. tl;dr
Ohne Passwort-Anmeldung läuft jedes Raten ins Leere.
---
> **Tux-Ansage:** Man kann viel klopfen, wenn die Tür keine Klinke hat.
---
### 2. Deep Dive
Reihenfolge, damit sich niemand aussperrt:

- Eigenen Schlüssel hinterlegen und die Anmeldung **testen**.
- \`PasswordAuthentication no\` und \`KbdInteractiveAuthentication no\` setzen.
- \`sshd -t\`, dann \`systemctl reload ssh\`.
- Alte Sitzung offen lassen, neue Anmeldung in einem zweiten Fenster prüfen.

Ein anderer Port macht nur das Protokoll ruhiger. Fail2ban oder CrowdSec bremsen zusätzlich, ersetzen den Schlüssel aber nicht. OpenSSH selbst straft seit Version 9.8 auffällige Adressen kurz ab (\`PerSourcePenalties\`).`,
                    finding: { level: 'BEFUND', text: 'Seit 22:03 Uhr werden **Passwörter für root durchprobiert**, und die Anmeldung mit Passwort ist offen. Maßnahme: `PasswordAuthentication no`, danach das Protokoll auf erfolgreiche Anmeldungen fremder Adressen prüfen.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Bewertung',
            intro: '22:26 Uhr. Jonas hat mitgeschrieben und fragt nach der Reihenfolge.',
            steps: [
                {
                    id: 's11', type: 'finding', xp: 100,
                    prompt: 'Was muss noch heute Abend passieren?',
                    choices: [
                        'Neue Schlüssel für alle Mitarbeiter erzeugen.',
                        'Die root-Anmeldung mit Passwort abschalten und den alten Schlüssel entfernen.',
                        'SSH-Zertifikate einführen.',
                        'PermitOpen für alle Ziele pflegen.'
                    ],
                    correct: 1,
                    keywords: [['root', 'passwort', 'umzug', 'praktikant', 'alten schluessel']],
                    hint: 'Was wird gerade in diesem Moment angegriffen?',
                    hint2: 'Eine Datei aus dem Umzug und eine Zeile in authorized_keys.',
                    deepDive: `### 1. tl;dr
Erst die zwei offenen Wege zu root schließen, dann ordentlich begrenzen.
---
> **Tux-Ansage:** Zuerst die Tür zu, dann den Schlüsselkasten sortieren.
---
### 2. Deep Dive
**Heute**

- \`10-umzug.conf\` entfernen, \`PermitRootLogin no\` gilt dann.
- Schlüssel praktikant-2021 löschen.
- Erfolgreiche Anmeldungen der letzten Wochen durchsehen.

**Diese Woche**

- \`PasswordAuthentication no\`, vorher Schlüssel für alle testen.
- \`AllowAgentForwarding no\` und \`PermitOpen\` setzen.
- Klären, warum die Sicherung als root kommt.

**Als Projekt**

- Schlüsselliste mit Besitzern oder SSH-Zertifikate mit Ablauf.`,
                    finding: { level: 'BEFUND', text: 'Priorität 1 ist die **root-Anmeldung mit Passwort** samt vergessener Datei `10-umzug.conf`, dazu der Schlüssel praktikant-2021. Beides führt direkt zu root auf der einzigen Tür ins Servernetz.' }
                }
            ]
        }
    ]
};
