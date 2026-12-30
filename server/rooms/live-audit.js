// Geführter Raum "Live-Audit: Mission Werkbank".
// Hier ist nichts simuliert: Der Container läuft beim Lernenden, das Image liegt unter labs/werkbank.
// Der Server führt nichts aus. Er vergleicht nur Funde und die Lösungscodes, die pruefe im Container ausgibt.
// Standardwerte: Debian 13, OpenSSH. finding.level bewertet den Fund: BEFUND, PRÜFEN oder OK.

module.exports = {
    id: 'live-audit',
    title: 'Live-Audit: Mission Werkbank',
    summary: 'Diesmal tippst du nicht in ein Übungsfenster, sondern in einen echten Container auf deinem Rechner. Fünf Lücken sind eingebaut: finden, beheben, Code eintragen. Du brauchst nur Docker.',
    group: 'container',
    team: 'blue',
    nav: 'live',
    mission: 'werkbank',
    difficulty: 'Einsteiger',
    timeLimitMin: 30,
    host: 'werkbank',
    user: 'root',
    banner: `
██╗      █████╗ ██████╗
██║     ██╔══██╗██╔══██╗
██║     ███████║██████╔╝
██║     ██╔══██║██╔══██╗
███████╗██║  ██║██████╔╝
╚══════╝╚═╝  ╚═╝╚═════╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #2101               [ DRINGEND ]  ║
╠═══════════════════════════════════════════════╣
║  Von       Hanna, Werkstatt                   ║
║  Betreff   Bitte diesmal reparieren           ║
║  Host      werkbank                           ║
║  Doku      „kann man nichts kaputt machen“    ║
║  Auftrag   AUDIT // MISSION WERKBANK          ║
╚═══════════════════════════════════════════════╝`,
    finale: {
        badge: 'Werkmeister',
        banner: `
██╗      █████╗ ██████╗
██║     ██╔══██╗██╔══██╗
██║     ███████║██████╔╝
██║     ██╔══██║██╔══██╗
███████╗██║  ██║██████╔╝
╚══════╝╚═╝  ╚═╝╚═════╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #2101               [ ERLEDIGT ]  ║
╠═══════════════════════════════════════════════╣
║  An        Hanna, Werkstatt                   ║
║  Betreff   Fünf Lücken, alle zu               ║
║  Host      werkbank                           ║
║  Status    Repariert übergeben                ║
║  Auftrag   MISSION WERKBANK // ERFÜLLT        ║
║  Badge     WERKMEISTER                        ║
╚═══════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Samstag, 10:00 Uhr. Hanna aus der Werkstatt stellt dir eine Kiste auf den Tisch: „Berichte habe ich genug. Ich will jemanden, der es auch repariert.“',
            'In der Kiste steckt ein Container mit fünf eingebauten Sicherheitslücken. Er läuft auf deinem eigenen Rechner, ohne Netz und mit wenig Rechten. Geht etwas schief, startest du ihn einfach neu.',
            'Du arbeitest in zwei Fenstern: links der Container, rechts dieser Raum. Hast du etwas gefunden oder behoben, trägst du die Antwort hier ein.'
        ],
        mission: 'Finde die fünf Lücken, behebe sie und lass jede Reparatur im Container mit dem Befehl `pruefe` bestätigen. Dafür bekommst du je einen Lösungscode.',
        rules: [
            'Im Container darfst du alles ändern. Auf deinem eigenen Rechner änderst du nichts außer dem Image.',
            'Beheben heißt nicht löschen: Was gebraucht wird, muss danach noch funktionieren.',
            'Verlässt du den Container, ist er weg. Beim nächsten Start sind alle Lücken wieder da, deine Codes hier bleiben gelöst.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Werkbank aufbauen',
            intro: 'Zuerst baust du das Image und startest den Container. Der Bau dauert beim ersten Mal ein paar Minuten.',
            steps: [
                {
                    id: 's1', type: 'code', xp: 25,
                    prompt: 'Baue das Image, starte den Container und ruf darin pruefe auf. Wie lautet der Startcode?',
                    run: [
                        { where: 'Auf deinem Rechner: Image bauen', cmd: 'docker build -t bootcamp-werkbank https://github.com/deltaInfoSecTeam/linux_bootcamp.git#main:labs/werkbank' },
                        { where: 'Auf deinem Rechner: Container starten', cmd: 'docker run --rm -it --hostname werkbank --network none --cap-drop ALL --cap-add CHOWN --cap-add DAC_OVERRIDE --cap-add FOWNER --security-opt no-new-privileges bootcamp-werkbank' },
                        { where: 'Im Container', cmd: 'pruefe' }
                    ],
                    answers: ['0-8e9e41'],
                    near: [
                        { match: /^[0-5]-[0-9a-f]{6}$/, note: 'Das ist ein Lösungscode, aber für eine andere Aufgabe.' }
                    ],
                    hint: 'Der Startcode steht in der ersten Zeile, die pruefe ausgibt.',
                    hint2: 'Kopiere die Kommandos nacheinander. Der Code beginnt mit 0 und einem Bindestrich.',
                    deepDive: `### 1. tl;dr
Aus einer Bauanleitung (Dockerfile) wird ein **Image**, aus dem Image ein laufender **Container**.
---
> **Tux-Ansage:** Eine Werkbank, die man wegwerfen und in zwei Sekunden neu haben kann. Mein Schwiegervater wäre neidisch.
---
### 2. Deep Dive
Was die Kommandos tun:

- **docker build** holt die Bauanleitung und baut daraus das Image \`bootcamp-werkbank\`.
- **docker run** startet daraus einen Container.
- **--rm** löscht ihn beim Verlassen, **-it** gibt dir ein Terminal darin.

Bekommst du „permission denied“ am Docker-Socket, darf dein Konto Docker nicht benutzen. Stell dann \`sudo\` voran. Nimm dein Konto nicht leichtfertig in die Gruppe \`docker\` auf: Wer darin ist, kommt auf dem Rechner ohne Passwort an root-Rechte.`,
                    display: 'pruefe',
                    output: `Werkbank bereit. Startcode: 0-8e9e41

 [ OFFEN ] Aufgabe 1
 [ OFFEN ] Aufgabe 2
 [ OFFEN ] Aufgabe 3
 [ OFFEN ] Aufgabe 4
 [ OFFEN ] Aufgabe 5`,
                    note: 'Die Werkbank steht. Fünf Aufgaben sind offen.'
                },
                {
                    id: 's2', type: 'finding', xp: 50, ref: 's1',
                    prompt: 'Der Startbefehl ist lang. Wozu dienen --network none und --cap-drop ALL?',
                    choices: [
                        'Sie machen den Container schneller.',
                        'Sie sind nötig, damit Docker das Image findet.',
                        'Der Container bekommt kein Netz und fast keine Sonderrechte. Selbst mit Lücken richtet er wenig an.',
                        'Sie verschlüsseln die Daten im Container.'
                    ],
                    correct: 2,
                    keywords: [['netz', 'recht', 'capabilit', 'isolier', 'einschraenk', 'abschott', 'schaden', 'privileg']],
                    hint: 'Im Container stecken absichtlich Lücken. Was soll trotzdem nicht passieren?',
                    hint2: 'Das eine Wort betrifft das Netz, das andere die Rechte.',
                    deepDive: `### 1. tl;dr
Der Container bekommt nur, was er für die Übung braucht. Alles andere ist aus.
---
> **Tux-Ansage:** Wer mit Absicht Löcher bohrt, legt ein Brett unter.
---
### 2. Deep Dive
Die Schalter im Einzelnen:

- **--network none:** kein Netz, weder ins Internet noch zu deinen Geräten. Standard wäre ein Netz mit Zugang nach außen.
- **--cap-drop ALL:** nimmt root im Container alle Sonderrechte. Standard sind 14 davon.
- **--cap-add …:** gibt genau drei zurück, damit du Rechte und Besitzer von Dateien ändern kannst.
- **no-new-privileges:** Kein Programm bekommt beim Start mehr Rechte, auch nicht über das SUID-Bit.

Genau so solltest du auch fremde Images starten, denen du noch nicht traust.`,
                    finding: { level: 'OK', text: 'Der Container läuft **ohne Netz und mit drei statt 14 Sonderrechten**. So bleibt eine Lücke im Container auch dort.' }
                }
            ]
        },
        {
            id: 't2',
            title: 'Ein Programm zu viel',
            intro: 'Programme mit SUID-Bit laufen immer mit den Rechten ihres Besitzers, egal wer sie startet. Bei passwd ist das nötig. Hier hat jemand eines dazugelegt.',
            steps: [
                {
                    id: 's3', type: 'code', xp: 25,
                    prompt: 'Such alle Dateien mit SUID-Bit. Welche stammt nicht vom System? Trag den vollen Pfad ein.',
                    answers: ['/usr/local/bin/suche', 'suche'],
                    near: [
                        { match: /^\/usr\/(bin|lib)\//, note: 'Das bringt Debian selbst mit. Such nach dem Pfad, der aus der Reihe tanzt.' }
                    ],
                    hint: 'find kann nach Rechten suchen, das SUID-Bit hat die Zahl 4000. Was das System mitbringt, liegt meist unter /usr/bin oder /usr/lib.',
                    hint2: 'Im Container: find / -perm -4000 -type f 2>/dev/null. Ein Fund liegt unter /usr/local.',
                    deepDive: `### 1. tl;dr
\`find / -perm -4000 -type f\` listet alle SUID-Programme. Was unter \`/usr/local\` liegt, hat jemand von Hand dorthin gelegt.
---
> **Tux-Ansage:** Unter /usr/local wohnt, was der Paketverwaltung nie vorgestellt wurde.
---
### 2. Deep Dive
Der Befehl Stück für Stück:

- \`/\` sucht im ganzen System.
- \`-perm -4000\` findet Dateien, bei denen das SUID-Bit gesetzt ist.
- \`-type f\` nimmt nur echte Dateien.
- \`2>/dev/null\` blendet Fehlermeldungen aus.

Normal sind zum Beispiel \`passwd\`, \`su\`, \`mount\` und \`chsh\`. Bist du unsicher, frag die Paketverwaltung:

\`\`\`
dpkg -S /usr/bin/passwd
dpkg -S /usr/local/bin/suche
\`\`\`

Der erste Aufruf nennt ein Paket, der zweite findet nichts.`,
                    display: 'find / -perm -4000 -type f 2>/dev/null',
                    output: `/usr/bin/chfn
/usr/bin/chsh
/usr/bin/gpasswd
/usr/bin/mount
/usr/bin/newgrp
/usr/bin/passwd
/usr/bin/su
/usr/bin/umount
/usr/lib/openssh/ssh-keysign
/usr/local/bin/suche`,
                    note: 'Eins davon kennt die Paketverwaltung nicht.'
                },
                {
                    id: 's4', type: 'finding', xp: 50, ref: 's3',
                    prompt: 'suche ist eine Kopie von find. Warum ist find mit SUID-Bit und Besitzer root so gefährlich?',
                    choices: [
                        'find braucht sehr viel Arbeitsspeicher.',
                        'find kann andere Programme starten. Jeder Nutzer bekäme so root-Rechte.',
                        'find löscht beim Suchen alte Dateien.',
                        'find ist veraltet und wird nicht mehr gepflegt.'
                    ],
                    correct: 1,
                    keywords: [['start', 'ausfuehr', 'exec', 'shell', 'root-recht', 'root recht', 'rootrecht']],
                    hint: 'find kann mehr als suchen. Schau dir die Option -exec an.',
                    hint2: 'Was passiert, wenn ein Programm mit root-Rechten ein anderes Programm aufruft?',
                    deepDive: `### 1. tl;dr
\`find -exec\` startet beliebige Programme. Läuft find als root, laufen die mit root-Rechten.
---
> **Tux-Ansage:** Ein Suchhund mit Generalschlüssel findet nicht nur, er öffnet auch.
---
### 2. Deep Dive
Dasselbe gilt für viele harmlose Werkzeuge: Editoren, \`less\`, \`awk\`, \`tar\` oder \`cp\`. Sie alle können entweder Programme starten oder beliebige Dateien überschreiben.

Die Seite **GTFOBins** sammelt solche Programme. Zum Prüfen genügt eine einfache Regel: Ein SUID-Bit, das nicht aus einem Paket stammt, braucht eine sehr gute Begründung.

- [ GUT ] nur die SUID-Programme der Distribution
- [ SCHLECHT ] Kopien oder eigene Programme unter \`/usr/local\`, \`/opt\` oder \`/home\``,
                    finding: { level: 'BEFUND', text: '`/usr/local/bin/suche` ist eine **Kopie von find mit SUID-Bit**. Jedes Konto kann damit Befehle als root ausführen. Maßnahme: Datei entfernen und klären, wer sie angelegt hat.' }
                },
                {
                    id: 's5', type: 'code', xp: 50,
                    prompt: 'Mach die Lücke zu und lass sie mit pruefe 1 abnehmen. Wie lautet der Lösungscode?',
                    run: [
                        { where: 'Im Container, wenn du fertig bist', cmd: 'pruefe 1' }
                    ],
                    answers: ['1-5aea4d'],
                    near: [
                        { match: /^[0-5]-[0-9a-f]{6}$/, note: 'Das ist ein Lösungscode, aber für eine andere Aufgabe.' }
                    ],
                    hint: 'Die Kopie braucht niemand, find selbst ist ja noch da.',
                    hint2: 'rm /usr/local/bin/suche, danach pruefe 1.',
                    deepDive: `### 1. tl;dr
Unnötige Kopie löschen. Braucht man ein Programm noch, nimmt man ihm nur das SUID-Bit mit \`chmod u-s\`.
---
> **Tux-Ansage:** Weniger ist sicher. Klingt nach Yoga, ist aber Härtung.
---
### 2. Deep Dive
Zwei Wege führen zum Ziel:

\`\`\`
rm /usr/local/bin/suche
chmod u-s /usr/local/bin/suche
\`\`\`

Auf einem echten Server gilt vorher: erst sichern und fragen, woher die Datei kommt. Ein fremdes SUID-Programm kann die Spur eines Einbruchs sein.

Nimm dagegen nie blind allen Programmen das Bit weg. Ohne SUID kann zum Beispiel niemand mehr mit \`passwd\` sein Passwort ändern.`,
                    display: 'rm /usr/local/bin/suche && pruefe 1',
                    output: ' [  OK  ] Behoben. Lösungscode: 1-5aea4d',
                    note: 'Weg damit. Das echte find arbeitet weiter.'
                }
            ]
        },
        {
            id: 't3',
            title: 'Das nächtliche Skript',
            intro: 'cron startet Aufgaben nach Zeitplan, oft als root. Wer die Aufgabe ändern kann, bestimmt also, was root nachts tut.',
            steps: [
                {
                    id: 's6', type: 'code', xp: 25,
                    prompt: 'In /etc/cron.d liegt ein Auftrag, der jede Nacht als root ein Skript startet. Welche Rechte hat dieses Skript, als Zahl?',
                    answers: ['777', '0777'],
                    near: [
                        { match: /^rwxrwxrwx$|^-rwxrwxrwx$/, note: 'Richtig gelesen. Gesucht ist die Schreibweise als Zahl, stat -c %a zeigt sie.' },
                        { match: /^644$|^0644$/, note: 'Das sind die Rechte des Zeitplans. Gesucht ist das Skript, das er startet.' }
                    ],
                    hint: 'Lies die Datei in /etc/cron.d und schau dir das Skript an, das darin steht.',
                    hint2: 'cat /etc/cron.d/aufraeumen, danach stat -c %a /opt/werkbank/aufraeumen.sh.',
                    deepDive: `### 1. tl;dr
Das Skript hat die Rechte **777**: Jeder darf es lesen, ändern und ausführen.
---
> **Tux-Ansage:** 777 ist keine Glückszahl, sondern eine Einladung.
---
### 2. Deep Dive
Drei Ziffern, drei Empfänger: Besitzer, Gruppe, alle anderen. Jede Ziffer ist eine Summe:

- **4** lesen
- **2** schreiben
- **1** ausführen

7 ist also alles. \`ls -l\` zeigt dasselbe als \`rwxrwxrwx\`.

So findest du alle Dateien, in die jeder schreiben darf:

\`\`\`
find / -perm -0002 -type f 2>/dev/null
\`\`\`

In Ordnern wie \`/proc\` sind Treffer normal, unter \`/opt\` oder \`/etc\` nicht.`,
                    display: 'stat -c %a /opt/werkbank/aufraeumen.sh',
                    output: '777',
                    note: 'Drei Siebenen. Jeder darf hineinschreiben, und root führt es aus.'
                },
                {
                    id: 's7', type: 'code', xp: 50,
                    prompt: 'Behebe das. Das Skript soll nachts weiter laufen. Welchen Code gibt pruefe 2?',
                    run: [
                        { where: 'Im Container, wenn du fertig bist', cmd: 'pruefe 2' }
                    ],
                    answers: ['2-31b763'],
                    near: [
                        { match: /^[0-5]-[0-9a-f]{6}$/, note: 'Das ist ein Lösungscode, aber für eine andere Aufgabe.' }
                    ],
                    hint: 'Nur root soll schreiben dürfen, lesen und ausführen dürfen es alle.',
                    hint2: 'chmod 755 /opt/werkbank/aufraeumen.sh, danach pruefe 2.',
                    deepDive: `### 1. tl;dr
\`chmod 755\` lässt nur den Besitzer schreiben. Ausführbar bleibt das Skript.
---
> **Tux-Ansage:** Der Putzplan hängt aus. Den Stift behält root.
---
### 2. Deep Dive
Löschen wäre hier falsch, denn die nächtliche Aufgabe wird gebraucht. Auch \`chmod 644\` geht daneben: Dann kann cron das Skript nicht mehr starten.

Prüf in so einem Fall immer die ganze Kette:

- den **Zeitplan** in \`/etc/cron.d\`
- das **Skript**
- den **Ordner** darum herum: Wer dort schreiben darf, kann die Datei austauschen

- [ GUT ] \`755\` oder strenger, Besitzer root
- [ SCHLECHT ] \`777\` oder ein Skript im Home-Ordner eines normalen Kontos`,
                    display: 'chmod 755 /opt/werkbank/aufraeumen.sh && pruefe 2',
                    output: ' [  OK  ] Behoben. Lösungscode: 2-31b763',
                    note: 'Läuft weiter, aber nur root schreibt den Text.'
                }
            ]
        },
        {
            id: 't4',
            title: 'Doppelter root',
            intro: 'Linux erkennt root nicht am Namen, sondern an der Nummer 0. Und Nummern lassen sich doppelt vergeben.',
            steps: [
                {
                    id: 's8', type: 'code', xp: 25,
                    prompt: 'Welches Konto hat außer root die Benutzernummer 0?',
                    answers: ['wartung'],
                    near: [
                        { match: /^root$/, note: 'root darf das. Gesucht ist das zweite Konto.' }
                    ],
                    hint: 'Die Nummer steht in /etc/passwd im dritten Feld.',
                    hint2: 'Im Container: awk -F: \'$3 == 0\' /etc/passwd.',
                    deepDive: `### 1. tl;dr
Das Konto \`wartung\` hat die UID 0. Für Linux **ist** es root, nur mit anderem Namen.
---
> **Tux-Ansage:** Zwei Chefs mit derselben Personalnummer. Die Buchhaltung weint.
---
### 2. Deep Dive
Jede Zeile in \`/etc/passwd\` hat sieben Felder, getrennt durch Doppelpunkte. Feld 1 ist der Name, Feld 3 die Benutzernummer (UID).

\`\`\`
awk -F: '$3 == 0' /etc/passwd
\`\`\`

\`-F:\` setzt den Doppelpunkt als Trenner, \`$3 == 0\` nimmt nur Zeilen mit der Nummer 0. Herauskommen darf genau eine Zeile.

Ein zweites Konto mit UID 0 ist ein beliebtes Versteck nach einem Einbruch: Es fällt kaum auf und überlebt jeden Wechsel des root-Passworts.`,
                    display: 'awk -F: \'$3 == 0\' /etc/passwd',
                    output: `root:x:0:0:root:/root:/bin/bash
wartung:x:0:0::/root:/bin/bash`,
                    note: 'Zwei Zeilen, eine zu viel.'
                },
                {
                    id: 's9', type: 'code', xp: 50,
                    prompt: 'Entferne das Konto. Wie lautet der Code von pruefe 3?',
                    run: [
                        { where: 'Im Container, wenn du fertig bist', cmd: 'pruefe 3' }
                    ],
                    answers: ['3-749f83'],
                    near: [
                        { match: /^[0-5]-[0-9a-f]{6}$/, note: 'Das ist ein Lösungscode, aber für eine andere Aufgabe.' }
                    ],
                    hint: 'userdel weigert sich, weil unter der Nummer 0 gerade alles läuft. Du musst die Zeilen selbst entfernen, in /etc/passwd und in /etc/shadow.',
                    hint2: 'sed -i \'/^wartung:/d\' /etc/passwd /etc/shadow, danach pruefe 3.',
                    deepDive: `### 1. tl;dr
Beide Zeilen löschen, danach mit \`pwck -r\` prüfen, ob die Dateien noch zueinander passen.
---
> **Tux-Ansage:** userdel sagt nein, weil es root vor sich sieht. Kann man ihm nicht verübeln.
---
### 2. Deep Dive
\`userdel\` prüft, ob unter der Nummer des Kontos noch Programme laufen. Bei der Nummer 0 ist das immer so, daher die Absage.

- \`/etc/passwd\` enthält Name, Nummer, Home und Shell.
- \`/etc/shadow\` enthält den Passwort-Hash.

Auf einem echten Server bearbeitest du die beiden besser mit \`vipw\` und \`vipw -s\`. Die sperren die Datei, solange du schreibst. Und lass dir eine zweite root-Sitzung offen, falls du dich vertippst.

\`\`\`
pwck -r
\`\`\`

prüft beide Dateien, ohne etwas zu ändern.`,
                    display: 'sed -i \'/^wartung:/d\' /etc/passwd /etc/shadow && pruefe 3',
                    output: ' [  OK  ] Behoben. Lösungscode: 3-749f83',
                    note: 'Es kann nur einen geben.'
                }
            ]
        },
        {
            id: 't5',
            title: 'Zugangsdaten für alle',
            intro: 'Unter /etc/werkbank liegt die Konfiguration eines Dienstes. Er läuft unter dem Konto lager und muss sie lesen können.',
            steps: [
                {
                    id: 's10', type: 'code', xp: 25,
                    prompt: 'Schau dir die Datei in /etc/werkbank und ihre Rechte an. Welche Rechte hat sie als Zahl?',
                    answers: ['644', '0644'],
                    near: [
                        { match: /^640$|^600$/, note: 'So sollte es vielleicht sein. Gefragt ist, wie es jetzt ist.' }
                    ],
                    hint: 'Erst ls, dann stat auf die Datei.',
                    hint2: 'stat -c %a /etc/werkbank/db.conf',
                    deepDive: `### 1. tl;dr
Rechte **644**: Der Besitzer darf schreiben, die Gruppe und **alle anderen** dürfen lesen. Das Passwort darin ist also für jedes Konto offen.
---
> **Tux-Ansage:** Ein Geheimnis, das alle lesen dürfen, heißt Aushang.
---
### 2. Deep Dive
644 ist der übliche Wert für neue Dateien und für die meisten Dateien in \`/etc\` in Ordnung. Sobald ein Passwort darin steht, ist er zu weit.

\`\`\`
grep -ril passwor /etc 2>/dev/null
\`\`\`

zeigt Dateien, in denen das Wort vorkommt. Viele Treffer sind harmlose Kommentare, die übrigen lohnen einen Blick auf die Rechte.`,
                    display: 'stat -c %a /etc/werkbank/db.conf',
                    output: '644',
                    note: 'Die letzte 4 ist das Problem: lesen für alle.'
                },
                {
                    id: 's11', type: 'finding', xp: 50, ref: 's10',
                    prompt: 'Der Dienst läuft als Konto lager, die Datei gehört root und der Gruppe lager. Welche Rechte passen?',
                    choices: [
                        '600: Nur root liest, der Dienst kommt dann nicht mehr heran.',
                        '666: Alle dürfen lesen und schreiben.',
                        '644: So wie jetzt, das ist der Standard.',
                        '640: root schreibt, die Gruppe lager liest, alle anderen bekommen nichts.'
                    ],
                    correct: 3,
                    keywords: [['640', '0640', 'gruppe']],
                    hint: 'Wer muss lesen? Und wer nicht?',
                    hint2: 'Schreiben für den Besitzer, lesen für die Gruppe, nichts für den Rest.',
                    deepDive: `### 1. tl;dr
**640** ist das Muster für Geheimnisse eines Dienstes: Besitzer root, Gruppe des Dienstes, sonst niemand.
---
> **Tux-Ansage:** So offen wie nötig, so zu wie möglich. Gilt auch für Keksdosen.
---
### 2. Deep Dive
Warum gehört die Datei root und nicht dem Dienst? Weil ein gekaperter Dienst seine eigene Konfiguration dann nur lesen, aber nicht ändern kann.

- [ GUT ] \`640 root:lager\`
- [ SCHLECHT ] \`644\`, jeder liest mit
- [ SCHLECHT ] \`600 root:root\`, sicher, aber der Dienst startet nicht mehr`,
                    finding: { level: 'BEFUND', text: '`/etc/werkbank/db.conf` enthält ein Passwort und ist mit `644` **für alle lesbar**. Maßnahme: `640` für root und die Gruppe lager, danach das Passwort wechseln.' }
                },
                {
                    id: 's12', type: 'code', xp: 50,
                    prompt: 'Setz die Rechte passend. Welchen Code gibt pruefe 4?',
                    run: [
                        { where: 'Im Container, wenn du fertig bist', cmd: 'pruefe 4' }
                    ],
                    answers: ['4-a57f97'],
                    near: [
                        { match: /^[0-5]-[0-9a-f]{6}$/, note: 'Das ist ein Lösungscode, aber für eine andere Aufgabe.' }
                    ],
                    hint: 'chmod mit der Zahl, die du eben gefunden hast.',
                    hint2: 'chmod 640 /etc/werkbank/db.conf, danach pruefe 4.',
                    deepDive: `### 1. tl;dr
\`chmod 640\` schließt die anderen aus, der Dienst liest weiter.
---
> **Tux-Ansage:** Tür zu heißt nicht: Schlüssel zurückrufen. Das Passwort war offen, also neu machen.
---
### 2. Deep Dive
Kontrollieren kannst du so:

\`\`\`
ls -l /etc/werkbank/db.conf
\`\`\`

Am Anfang der Zeile steht jetzt \`-rw-r-----\`.

Auf einem echten Server ist das nur die halbe Arbeit. Das Passwort konnte vorher jeder lesen, also gilt es als bekannt und muss **gewechselt** werden. Vergiss dabei alte Kopien nicht, etwa \`db.conf.bak\` oder die Sicherung.`,
                    display: 'chmod 640 /etc/werkbank/db.conf && pruefe 4',
                    output: ' [  OK  ] Behoben. Lösungscode: 4-a57f97',
                    note: 'Der Dienst liest weiter, der Rest schaut in die Röhre.'
                }
            ]
        },
        {
            id: 't6',
            title: 'root von außen',
            intro: 'Der letzte Punkt betrifft SSH. sshd läuft hier nicht, aber seine Konfiguration lässt sich trotzdem prüfen.',
            steps: [
                {
                    id: 's13', type: 'code', xp: 25,
                    prompt: 'Frag sshd nach seiner wirksamen Konfiguration. Welchen Wert hat PermitRootLogin?',
                    answers: ['yes'],
                    near: [
                        { match: /prohibit|without/, note: 'Das wäre der Standard. Hier hat ihn jemand geändert.' }
                    ],
                    hint: 'sshd -T zeigt alle Werte, die wirklich gelten. Such darin nach permitroot.',
                    hint2: 'sshd -T | grep -i permitroot',
                    deepDive: `### 1. tl;dr
\`PermitRootLogin yes\`: root darf sich per SSH anmelden, auch **nur mit Passwort**. Standard ist \`prohibit-password\`, also nur mit Schlüssel.
---
> **Tux-Ansage:** root ist der einzige Benutzername, den Angreifer nie raten müssen.
---
### 2. Deep Dive
\`sshd -T\` liest alle Dateien ein, füllt Standardwerte auf und zeigt das Ergebnis. Das ist verlässlicher als ein Blick in die Datei, denn ein auskommentierter Eintrag oder eine Zusatzdatei führt leicht in die Irre.

Die Werte im Vergleich:

- \`yes\` erlaubt root mit Passwort und Schlüssel
- \`prohibit-password\` (**Standard**) erlaubt root nur mit Schlüssel
- \`no\` (**gehärtet**) erlaubt root gar nicht`,
                    display: 'sshd -T | grep -i permitroot',
                    output: 'permitrootlogin yes',
                    note: 'Lockerer als der Standard. Das hat jemand mit Absicht eingetragen.'
                },
                {
                    id: 's14', type: 'code', xp: 50,
                    prompt: 'Verbiete root die Anmeldung per SSH ganz. Wie lautet der Code von pruefe 5?',
                    run: [
                        { where: 'Im Container, wenn du fertig bist', cmd: 'pruefe 5' }
                    ],
                    answers: ['5-fc1ed8'],
                    near: [
                        { match: /^[0-5]-[0-9a-f]{6}$/, note: 'Das ist ein Lösungscode, aber für eine andere Aufgabe.' }
                    ],
                    hint: 'Die Zeile steht in /etc/ssh/sshd_config. Mit nano kannst du sie ändern.',
                    hint2: 'Setz dort PermitRootLogin no, speichere und starte pruefe 5.',
                    deepDive: `### 1. tl;dr
\`PermitRootLogin no\`. Verwaltet wird mit eigenem Konto und \`sudo\`.
---
> **Tux-Ansage:** Jeder kommt mit seinem Namen. Auch der Chef.
---
### 2. Deep Dive
So geht es im Editor:

\`\`\`
nano /etc/ssh/sshd_config
sshd -t
\`\`\`

\`sshd -t\` prüft die Datei und schweigt, wenn alles stimmt.

Auf einem echten Server kommen zwei Dinge dazu:

- Vorher prüfen, dass du dich mit deinem **eigenen Konto** anmelden kannst und \`sudo\` funktioniert.
- Danach \`systemctl reload ssh\` und die alte Sitzung offen lassen, bis die neue Anmeldung klappt.

Mit eigenen Konten steht außerdem im Protokoll, wer etwas getan hat. Bei root steht dort immer nur root.`,
                    display: 'sed -i \'s/^PermitRootLogin.*/PermitRootLogin no/\' /etc/ssh/sshd_config && pruefe 5',
                    output: ' [  OK  ] Behoben. Lösungscode: 5-fc1ed8',
                    note: 'Alle fünf zu. Hanna nickt.'
                }
            ]
        },
        {
            id: 't7',
            title: 'Bewertung',
            intro: 'Alles repariert. Hanna will für den nächsten Server wissen, womit du anfangen würdest.',
            steps: [
                {
                    id: 's15', type: 'finding', xp: 100,
                    prompt: 'Angenommen, der Server hängt offen am Internet. Welche der fünf Lücken kann ein Fremder ganz ohne Konto angreifen?',
                    choices: [
                        'Die Kopie von find mit SUID-Bit.',
                        'Die Anmeldung als root per SSH mit Passwort.',
                        'Das Skript mit den Rechten 777.',
                        'Die lesbare db.conf.'
                    ],
                    correct: 1,
                    keywords: [['ssh', 'root login', 'rootlogin', 'permitroot', 'root-login', 'root-anmeld', 'anmeldung als root']],
                    hint: 'Vier Lücken nützen nur jemandem, der schon auf dem Server ist.',
                    hint2: 'Welche davon ist über das Netz erreichbar?',
                    deepDive: `### 1. tl;dr
SSH ist die einzige Lücke, die von **außen** erreichbar ist. Die anderen vier machen aus einem kleinen Konto ein großes.
---
> **Tux-Ansage:** Erst die Haustür, dann die Schublade mit den Ersatzschlüsseln.
---
### 2. Deep Dive
**Heute**

- \`PermitRootLogin no\`, besser gleich nur noch Anmeldung mit Schlüssel.
- Zweites Konto mit UID 0 und fremdes SUID-Programm entfernen, Herkunft klären.

**Diese Woche**

- Rechte an Skript und Konfiguration richten, Passwort wechseln.

**Als Projekt**

- Diese fünf Prüfungen regelmäßig laufen lassen, zum Beispiel mit Lynis.

Aufräumen auf deinem Rechner:

\`\`\`
exit
docker rmi bootcamp-werkbank
\`\`\`

\`exit\` verlässt den Container und löscht ihn dank \`--rm\`, \`docker rmi\` löscht das Image.
---
### 3. Schaubild
\`\`\`
von außen:   SSH mit Passwort raten --> root
von innen:   kleines Konto --+--> suche (SUID) ------> root
                             +--> Skript (777) ------> root
                             +--> db.conf (644) -----> Datenbank
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Priorität 1 ist die **Anmeldung als root per SSH**, denn sie ist ohne Konto angreifbar. Die übrigen vier Lücken helfen erst, wenn jemand schon auf dem Server ist, führen dann aber meist direkt zu root.' }
                }
            ]
        }
    ]
};
