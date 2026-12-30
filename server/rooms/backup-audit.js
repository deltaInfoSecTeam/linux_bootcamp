// Geführter Raum "Backup-Audit: Mission Ernstfall".
// Fiktiver Host, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
// Aufbau: Zeitplan, Skript, Ablage, Rücksicherung in einen eigenen Ordner. Am Original wird nur gelesen.
// finding.level bewertet den Fund: BEFUND, PRÜFEN oder OK.

module.exports = {
    id: 'backup-audit',
    title: 'Backup-Audit: Mission Ernstfall',
    summary: '„Backup OK“ steht jede Nacht im Skript. Ob man daraus etwas zurückholen kann, hat nie jemand versucht. Du versuchst es, bevor es jemand muss.',
    group: 'dienste',
    team: 'blue',
    nav: 'backup',
    mission: 'ernstfall',
    difficulty: 'Einsteiger',
    timeLimitMin: 15,
    host: 'akten01',
    user: 'pruefer',
    banner: `
██████╗  █████╗  ██████╗██╗  ██╗██╗   ██╗██████╗
██╔══██╗██╔══██╗██╔════╝██║ ██╔╝██║   ██║██╔══██╗
██████╔╝███████║██║     █████╔╝ ██║   ██║██████╔╝
██╔══██╗██╔══██║██║     ██╔═██╗ ██║   ██║██╔═══╝
██████╔╝██║  ██║╚██████╗██║  ██╗╚██████╔╝██║
╚═════╝ ╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1911               [ DRINGEND ]  ║
╠═══════════════════════════════════════════════╣
║  Von       Heiko, Verwaltung                  ║
║  Betreff   Sichern wir eigentlich?            ║
║  Host      akten01                            ║
║  Doku      „läuft jede Nacht, glaube ich“     ║
║  Auftrag   AUDIT // MISSION ERNSTFALL         ║
╚═══════════════════════════════════════════════╝`,
    finale: {
        badge: 'Rückholer',
        banner: `
██████╗  █████╗  ██████╗██╗  ██╗██╗   ██╗██████╗
██╔══██╗██╔══██╗██╔════╝██║ ██╔╝██║   ██║██╔══██╗
██████╔╝███████║██║     █████╔╝ ██║   ██║██████╔╝
██╔══██╗██╔══██║██║     ██╔═██╗ ██║   ██║██╔═══╝
██████╔╝██║  ██║╚██████╗██║  ██╗╚██████╔╝██║
╚═════╝ ╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝ ╚═════╝ ╚═╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1911               [ ERLEDIGT ]  ║
╠═══════════════════════════════════════════════╣
║  An        Heiko, Verwaltung                  ║
║  Betreff   Sicherung geprüft, Lücke gefunden  ║
║  Host      akten01                            ║
║  Status    Bericht übergeben                  ║
║  Auftrag   MISSION ERNSTFALL // ERFÜLLT       ║
║  Badge     RÜCKHOLER                          ║
╚═══════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Samstag, 22:11 Uhr. Heiko aus der Verwaltung ruft an: „Die Nachbarfirma ist verschlüsselt worden. Wir sichern doch, oder?“',
            'Auf akten01 liegen die Akten als Dateien und eine Datenbank dazu. Nachts läuft ein Skript, geschrieben von jemandem, der nicht mehr da ist.',
            'Beschwert hat sich noch nie jemand. Gebraucht hat die Sicherung allerdings auch noch nie jemand.'
        ],
        mission: 'Finde heraus, ob sich Akten und Datenbank aus der Sicherung wirklich zurückholen lassen.',
        rules: [
            'Am Original und an den Sicherungen liest du nur.',
            'Zurückgeholt wird nur nach /srv/probe. Der Ordner ist leer, gehört root und ist für andere gesperrt, denn auch Kopien sind vertraulich.',
            'Eine Sicherung zählt erst, wenn die Rücksicherung geklappt hat.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Der Plan',
            intro: '22:12 Uhr. Heiko ist sich sicher, dass nachts etwas läuft. Du schaust nach, was genau.',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Der Zeitplan steht in /etc/cron.d/backup. Zeig ihn an.',
                    commands: [/^(cat|less|more) \/etc\/cron\.d\/backup$/],
                    near: [
                        { match: /^crontab -l$/, output: 'no crontab for pruefer', note: 'Das wären deine eigenen Aufgaben. Diese hier steht in einer Datei unter /etc/cron.d.' }
                    ],
                    hint: 'Eine kleine Textdatei anzeigen: Das macht cat.',
                    hint2: 'cat /etc/cron.d/backup',
                    deepDive: `### 1. tl;dr
Jede Nacht um **02:15 Uhr** läuft \`backup.sh\` als root. Alle Meldungen landen in \`/dev/null\`.
---
> **Tux-Ansage:** /dev/null ist der einzige Ordner, der nie voll wird.
---
### 2. Deep Dive
Die ersten fünf Felder sind Minute, Stunde, Tag, Monat, Wochentag. Danach kommen das Konto und das Kommando.

Am Ende steht das Interessante:

- \`>/dev/null\` wirft normale Ausgaben weg
- \`2>&1\` schickt die Fehler hinterher

Ohne diesen Zusatz verschickt cron jede Ausgabe **standardmäßig per Mail** an das Konto, sofern auf dem Server ein Mailprogramm eingerichtet ist.`,
                    display: 'cat /etc/cron.d/backup',
                    output: '15 2 * * * root /usr/local/sbin/backup.sh >/dev/null 2>&1',
                    note: 'Es läuft also etwas. Was dabei herauskommt, will offenbar niemand wissen.'
                },
                {
                    id: 's2', type: 'finding', xp: 50, ref: 's1',
                    prompt: 'Was ist an >/dev/null 2>&1 in dieser Zeile das Problem?',
                    choices: [
                        'Die Sicherung wird nach /dev/null geschrieben.',
                        'Schlägt die Sicherung fehl, erfährt es niemand.',
                        'Das Skript läuft dadurch ohne root-Rechte.',
                        'Die Sicherung wird langsamer.'
                    ],
                    correct: 1,
                    keywords: [['erfaehrt', 'niemand', 'merkt', 'fehlermeld', 'unbemerkt', 'keine meldung', 'verschluckt', 'fehler weg']],
                    hint: 'Wohin gehen die Fehlermeldungen?',
                    hint2: 'Und wer liest sie dort?',
                    deepDive: `### 1. tl;dr
Fehler verschwinden **unbemerkt**. Die Sicherung kann seit Monaten kaputt sein, und alles sieht ruhig aus.
---
> **Tux-Ansage:** Der Rauchmelder ist montiert. Nur die Batterie liegt in der Schublade.
---
### 2. Deep Dive
- [ GUT ] Erfolg **und** Fehler werden gemeldet, und jemand bemerkt es, wenn die Meldung ausbleibt
- [ SCHLECHT ] Ruhe gilt als gutes Zeichen

Der wichtigste Teil ist das Ausbleiben. Ein Server, der nicht mehr läuft, schickt auch keine Fehlermail. Deshalb sollte eine Überwachung prüfen, **wie alt die letzte gute Sicherung ist**.`,
                    finding: { level: 'BEFUND', text: 'Meldungen des Sicherungslaufs werden **verworfen**. Ein Fehlschlag fällt niemandem auf. Maßnahme: Ergebnis melden und das Alter der letzten guten Sicherung überwachen.' }
                }
            ]
        },
        {
            id: 't2',
            title: 'Das Skript',
            intro: '22:15 Uhr. Heiko: „Im Skript steht aber Backup OK.“ Das macht dich neugierig.',
            steps: [
                {
                    id: 's3', type: 'cmd', xp: 25,
                    prompt: 'Zeig das Skript /usr/local/sbin/backup.sh.',
                    commands: [/^(cat|less|more) \/usr\/local\/sbin\/backup\.sh$/],
                    hint: 'Wieder nur eine Textdatei.',
                    hint2: 'cat /usr/local/sbin/backup.sh',
                    deepDive: `### 1. tl;dr
Akten einpacken, Datenbank ausgeben, alles Ältere als eine Woche löschen, „Backup OK“ melden.
---
> **Tux-Ansage:** Das Skript lobt sich selbst. Das machen nur Skripte und Praktikumszeugnisse.
---
### 2. Deep Dive
Zeile für Zeile:

- \`tar -czf\` packt den Ordner \`/srv/akten\` in ein Archiv
- \`mariadb-dump\` schreibt die Datenbank als Text, \`gzip\` packt ihn
- \`find … -mtime +7 -delete\` räumt alte Dateien weg
- \`echo\` schreibt den Erfolg hin

Zwischen den Zeilen steht **keine einzige Prüfung**.`,
                    display: 'cat /usr/local/sbin/backup.sh',
                    output: `#!/bin/bash
ZIEL=/backup
TAG=$(date +%F)
tar -czf $ZIEL/akten-$TAG.tar.gz /srv/akten
mariadb-dump akten | gzip > $ZIEL/db-$TAG.sql.gz
find $ZIEL -type f -mtime +7 -delete
echo "Backup OK"`,
                    note: 'Sieben Zeilen. Eine davon behauptet etwas, das keine der anderen prüft.'
                },
                {
                    id: 's4', type: 'finding', xp: 50, ref: 's3',
                    prompt: 'Wann schreibt dieses Skript „Backup OK“?',
                    choices: [
                        'Immer, egal ob vorher etwas schiefging.',
                        'Nur wenn tar und Datenbank erfolgreich waren.',
                        'Nur wenn die Dateien lesbar sind.',
                        'Nur wenn genug Platz auf der Platte ist.'
                    ],
                    correct: 0,
                    keywords: [['immer', 'egal', 'jedes mal', 'in jedem fall', 'ungeprueft', 'bedingungslos']],
                    hint: 'Was macht bash nach einem Fehler, wenn man nichts anderes sagt?',
                    hint2: 'Es macht einfach mit der nächsten Zeile weiter.',
                    deepDive: `### 1. tl;dr
bash macht nach einem Fehler **standardmäßig weiter**. Die letzte Zeile kommt also immer.
---
> **Tux-Ansage:** Titanic, Logbuch, letzter Eintrag: Backup OK.
---
### 2. Deep Dive
Der Standard von bash: Ein Fehler hält das Skript nicht an.

Eine Zeile am Anfang ändert das:

\`\`\`
set -euo pipefail
\`\`\`

- \`-e\` bricht nach einem Fehler ab
- \`-u\` bricht bei einer unbekannten Variable ab
- \`pipefail\` meldet auch einen Fehler **vor** dem senkrechten Strich

Ohne \`pipefail\` zählt nur, ob das letzte Programm klappte. Hier ist das \`gzip\`, und \`gzip\` packt auch ein leeres Nichts fehlerfrei ein.
---
### 3. Schaubild
\`\`\`
mariadb-dump  --->  gzip  --->  db.sql.gz
   FEHLER            ok          leer, aber da
                     |
                     v
                "Backup OK"
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Das Skript meldet Erfolg **ohne jede Prüfung**. Maßnahme: `set -euo pipefail` an den Anfang, Erfolg erst nach einem Lesetest melden.' }
                }
            ]
        },
        {
            id: 't3',
            title: 'Die Ablage',
            intro: '22:18 Uhr. Genug gelesen, was passieren sollte. Jetzt schaust du, was wirklich da ist.',
            steps: [
                {
                    id: 's5', type: 'cmd', xp: 25,
                    prompt: 'Zeig den Inhalt von /backup mit Rechten und lesbaren Größen.',
                    commands: [/^ls -(?=[a-zA-Z]*l)(?=[a-zA-Z]*h)[lhatrAS]+ \/backup\/?$/],
                    near: [
                        { match: /^ls( -l| -la| -al)? \/backup\/?$/, output: '[ 16 Dateien, Größen in Byte ]', note: 'Richtig gedacht. Mit h werden die Größen lesbar.' }
                    ],
                    hint: 'ls kann lang (l) und lesbar (h) ausgeben.',
                    hint2: 'ls -lh /backup',
                    deepDive: `### 1. tl;dr
Die Akten haben 2,1 GB, die Datenbank hat jede Nacht genau **20 Byte**.
---
> **Tux-Ansage:** 20 Byte. So viel Datenbank passt auf einen Klebezettel.
---
### 2. Deep Dive
Drei Dinge siehst du auf einen Blick:

- **Größe:** 20 Byte ist genau das, was \`gzip\` aus einer leeren Eingabe macht. Immer gleich große Dateien sind verdächtig.
- **Alter:** Die neueste Datei ist von heute Nacht. Das ist gut.
- **Rechte:** Das \`r\` ganz hinten heißt, dass jedes Konto auf dem Server alle Akten aus der Sicherung lesen darf. Passend wäre \`600\`.`,
                    display: 'ls -lh /backup',
                    output: `-rw-r--r-- 1 root root 2,1G Nov 19 02:19 akten-2026-11-19.tar.gz
-rw-r--r-- 1 root root 2,1G Nov 20 02:19 akten-2026-11-20.tar.gz
-rw-r--r-- 1 root root 2,1G Nov 21 02:19 akten-2026-11-21.tar.gz
-rw-r--r-- 1 root root   20 Nov 19 02:19 db-2026-11-19.sql.gz
-rw-r--r-- 1 root root   20 Nov 20 02:19 db-2026-11-20.sql.gz
-rw-r--r-- 1 root root   20 Nov 21 02:19 db-2026-11-21.sql.gz
[ gekürzt: 14.–18. November sehen genauso aus ]`,
                    note: 'Die Dateien sind alle da. Nur ist nicht in allen etwas drin.'
                },
                {
                    id: 's6', type: 'finding', xp: 50, ref: 's5',
                    prompt: 'Was heißt das für die Datenbank?',
                    choices: [
                        'Sie ist sehr gut komprimiert.',
                        'Nur die letzte Nacht fehlt, ältere Stände sind brauchbar.',
                        'Es gibt keine einzige brauchbare Sicherung mehr.',
                        'Die Datenbank ist leer, da ist nichts zu sichern.'
                    ],
                    correct: 2,
                    keywords: [
                        [
                            'keine brauchbar',
                            'keine einzige',
                            'keine sicherung',
                            'kein backup',
                            'nicht gesichert',
                            'wertlos',
                            'unbrauchbar'
                        ]
                    ],
                    hint: 'Alle Dateien haben 20 Byte. Wo ist die letzte gute?',
                    hint2: 'Erinnere dich an die Zeile mit find und -delete.',
                    deepDive: `### 1. tl;dr
Alle acht Stände sind leer. Die letzte gute Sicherung hat das Skript **selbst gelöscht**, als sie eine Woche alt war.
---
> **Tux-Ansage:** Ordnung ist das halbe Leben. Die andere Hälfte war in der Datenbank.
---
### 2. Deep Dive
Das ist die eigentliche Falle: Das Aufräumen lief weiter, obwohl nichts Neues nachkam. Nach gut einer Woche war der letzte gute Stand weg.

Aufbewahrung braucht deshalb zwei Regeln:

- [ GUT ] alte Stände erst löschen, wenn ein neuer **geprüft** ist
- [ GUT ] gestaffelt aufheben, etwa 7 Tage, 4 Wochen, 12 Monate

Eine Woche ist auch sonst knapp. Ein Einbruch oder eine gelöschte Akte fällt oft erst später auf.`,
                    finding: { level: 'BEFUND', text: 'Von der Datenbank gibt es **keine brauchbare Sicherung**: Alle Dateien haben 20 Byte. Ältere Stände hat die Aufräumzeile gelöscht. Dazu sind die Archive für alle Konten lesbar.' }
                },
                {
                    id: 's7', type: 'cmd', xp: 25,
                    prompt: 'Liegen Original und Sicherung auf derselben Platte? Zeig den Speicherplatz für /srv/akten und /backup.',
                    commands: [/^df( -hT?| -Th)? (\/srv\/akten\/? \/backup\/?|\/backup\/? \/srv\/akten\/?)$/],
                    near: [
                        { match: /^df -h$/, output: '/dev/sda2  100G  41G  54G  44%  /', note: 'Hier taucht /backup gar nicht auf. Gib df die beiden Ordner mit, dann ist es eindeutig.' }
                    ],
                    hint: 'df zeigt den Platz. Du kannst ihm mehrere Ordner mitgeben.',
                    hint2: 'df -h /srv/akten /backup',
                    deepDive: `### 1. tl;dr
Zweimal \`/dev/sda2\`: Original und Sicherung liegen auf **derselben Platte**.
---
> **Tux-Ansage:** Der Ersatzschlüssel hängt am Schlüsselbund. Praktisch, bis man ihn verliert.
---
### 2. Deep Dive
\`df\` zeigt für jeden Ordner, auf welchem Dateisystem er liegt. Steht vorne zweimal dasselbe Gerät, teilen sich beide ihr Schicksal.

Auch zwei verschiedene Namen sind noch kein Beweis: \`/dev/sda1\` und \`/dev/sda2\` sind zwei Bereiche **einer** Platte. \`lsblk\` zeigt, was zusammengehört.`,
                    display: 'df -h /srv/akten /backup',
                    output: `Dateisystem    Größe Benutzt Verf. Verw% Eingehängt auf
/dev/sda2       100G     41G   54G   44% /
/dev/sda2       100G     41G   54G   44% /`,
                    note: 'Zweimal dieselbe Zeile. Kürzer kann ein Befund kaum sein.'
                },
                {
                    id: 's8', type: 'finding', xp: 50, ref: 's7',
                    prompt: 'Ein Erpresser verschlüsselt akten01 mit root-Rechten. Was passiert mit der Sicherung?',
                    choices: [
                        'Nichts, gepackte Dateien lassen sich nicht verschlüsseln.',
                        'Nichts, /backup gehört root.',
                        'Nur die Sicherung der letzten Nacht ist betroffen.',
                        'Sie wird mit verschlüsselt oder gelöscht, weil sie auf demselben Server liegt.'
                    ],
                    correct: 3,
                    keywords: [
                        [
                            'mit verschluesselt',
                            'mitverschluesselt',
                            'geloescht',
                            'auch weg',
                            'ebenfalls',
                            'derselbe server',
                            'demselben server',
                            'selben platte',
                            'gleichen platte'
                        ]
                    ],
                    hint: 'Wer root ist, darf überall schreiben.',
                    hint2: 'Gibt es irgendeine Kopie, an die er nicht herankommt?',
                    deepDive: `### 1. tl;dr
Alles weg, **Original und Sicherung**. Erpresser suchen sogar gezielt nach Sicherungen.
---
> **Tux-Ansage:** Zwei Eier, ein Korb, ein Stolperer.
---
### 2. Deep Dive
Die alte Merkregel heißt **3-2-1**:

- **3** Kopien der Daten
- auf **2** verschiedenen Medien
- davon **1** an einem anderen Ort

Gegen Erpresser gehört noch etwas dazu: eine Kopie, die der Server **nicht löschen kann**. Am besten holt der Sicherungsserver die Daten ab, statt sie sich bringen zu lassen. Dann liegt auf akten01 kein Zugang zur Sicherung.
---
### 3. Schaubild
\`\`\`
Bringen:  akten01 ---Schlüssel---> Sicherung    root auf akten01 löscht mit
Holen:    akten01 <---Schlüssel--- Sicherung    akten01 kommt nicht heran
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Sicherung und Original liegen auf **derselben Platte desselben Servers**. Defekt, Brand oder Erpressung treffen beides. Maßnahme: Kopie auf ein getrenntes System, das akten01 nicht löschen kann.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'Die Probe',
            intro: '22:23 Uhr. Bleiben die Akten. 2,1 GB sehen gut aus, aber das tat „Backup OK“ auch.',
            steps: [
                {
                    id: 's9', type: 'cmd', xp: 25,
                    prompt: 'Entpacke /backup/akten-2026-11-21.tar.gz in den Ordner /srv/probe.',
                    commands: [
                        /^tar (-?xz?f|-?xz?vf|-?xvzf) \/backup\/akten-2026-11-21\.tar\.gz (-C|--directory[= ]?) ?\/srv\/probe\/?$/,
                        /^tar -C \/srv\/probe\/? (-?xz?v?f|-?xvzf) \/backup\/akten-2026-11-21\.tar\.gz$/
                    ],
                    root: 'tar: /srv/probe: Funktion open fehlgeschlagen: Keine Berechtigung',
                    near: [
                        {
                            match: /^tar (-?tz?f|-?tz?vf|-?tvzf) \/backup\/akten-2026-11-21\.tar\.gz$/,
                            output: `srv/akten/
srv/akten/2026/
[ gekürzt ]`,
                            note: 'Gut für einen schnellen Blick ins Archiv. Du sollst es aber wirklich auspacken, und zwar nach /srv/probe.'
                        },
                        { match: /^tar -?xz?v?f \/backup\/akten-2026-11-21\.tar\.gz$/, output: '[ angehalten ]', note: 'Ohne Ziel packt tar in den aktuellen Ordner. Gib mit -C den Ordner /srv/probe an.' }
                    ],
                    hint: 'x heißt auspacken, f nennt die Datei. Mit -C gibst du das Ziel an.',
                    hint2: 'sudo tar -xzf /backup/akten-2026-11-21.tar.gz -C /srv/probe',
                    deepDive: `### 1. tl;dr
Das Archiv lässt sich vollständig auspacken. **-C** sorgt dafür, dass nichts über das Original geschrieben wird.
---
> **Tux-Ansage:** Keine Meldung ist hier wirklich eine gute Meldung. Ausnahmsweise.
---
### 2. Deep Dive
Die Buchstaben: \`x\` auspacken, \`z\` mit gzip, \`f\` diese Datei.

\`-C\` ist die Lebensversicherung. \`tar\` entfernt beim Einpacken den ersten Schrägstrich, deshalb landet alles unter \`/srv/probe/srv/akten\`. Ohne \`-C\` packt \`tar\` in den Ordner, in dem du gerade stehst. Ist das \`/\`, überschreibst du die echten Akten.

Schau auch auf die Uhr: Wie lange die Rücksicherung dauert, will im Ernstfall jeder wissen.`,
                    display: 'sudo tar -xzf /backup/akten-2026-11-21.tar.gz -C /srv/probe',
                    output: '[ keine Meldung, fertig nach 48 Sekunden ]',
                    note: '48 Sekunden. Diese Zahl gehört in den Bericht.'
                },
                {
                    id: 's10', type: 'cmd', xp: 25,
                    prompt: 'Vergleiche die echten Akten mit der ausgepackten Kopie unter /srv/probe/srv/akten.',
                    commands: [
                        /^diff (-r|-rq|-qr|-r -q|-q -r) (\/srv\/akten\/? \/srv\/probe\/srv\/akten\/?|\/srv\/probe\/srv\/akten\/? \/srv\/akten\/?)$/
                    ],
                    root: 'diff: /srv/probe: Keine Berechtigung',
                    hint: 'diff vergleicht. Für ganze Ordner braucht es eine Option.',
                    hint2: 'sudo diff -r /srv/akten /srv/probe/srv/akten',
                    deepDive: `### 1. tl;dr
Eine einzige Akte fehlt. Sie kam heute dazu, **nach** der Sicherung. Der Rest ist gleich.
---
> **Tux-Ansage:** So sieht ein bestandener Test aus: langweilig.
---
### 2. Deep Dive
\`diff -r\` geht durch alle Unterordner und meldet nur Unterschiede. Bleibt es still, ist alles gleich.

Die fehlende Akte ist kein Fehler, sondern der **normale Verlust**: Gesichert wird um 02:15 Uhr. Was danach kommt, ist bis zur nächsten Nacht ungeschützt. Ob ein Tag Verlust tragbar ist, entscheidet die Fachabteilung, nicht die Technik.

Danach die Probe wieder löschen lassen. Es sind echte Akten.`,
                    display: 'sudo diff -r /srv/akten /srv/probe/srv/akten',
                    output: 'Nur in /srv/akten/2026: antrag-0412.odt',
                    note: 'Die Akten sind also zu retten. Immerhin die halbe Miete.'
                }
            ]
        },
        {
            id: 't5',
            title: 'Bewertung',
            intro: '22:26 Uhr. Heiko hat mitgeschrieben und fragt: „Sichern wir jetzt oder nicht?“',
            steps: [
                {
                    id: 's11', type: 'finding', xp: 100,
                    prompt: 'Was muss noch heute passieren?',
                    choices: [
                        'Eine neue Sicherungssoftware ausschreiben.',
                        'Die Datenbank von Hand sichern, prüfen und die Kopie auf ein anderes System legen.',
                        'Die Aufbewahrung auf 30 Tage erhöhen.',
                        'Das Skript schöner schreiben.'
                    ],
                    correct: 1,
                    keywords: [['datenbank', 'von hand', 'anderes system', 'dump']],
                    hint: 'Wovon gibt es gerade überhaupt keine Kopie?',
                    hint2: 'Erst eine gute Sicherung schaffen, dann das Skript verbessern.',
                    deepDive: `### 1. tl;dr
Erst **eine** gute Kopie der Datenbank, außerhalb des Servers. Dann das Skript.
---
> **Tux-Ansage:** Heute Abend zählt nur, dass morgen früh etwas da ist.
---
### 2. Deep Dive
**Heute**

- Datenbank von Hand sichern. Die Fehlermeldung, die dabei erscheint, erklärt vermutlich die leeren Dateien.
- Größe ansehen, Probe einspielen, Kopie auf ein anderes System legen.
- Aufräumzeile im Skript abschalten, bis neue Stände geprüft sind.

**Diese Woche**

- \`set -euo pipefail\`, Meldung bei Fehlern, Rechte auf \`600\`.
- Kopie auf ein getrenntes System, das akten01 nicht löschen kann.

**Als Projekt**

- Rücksicherung fest einplanen, zum Beispiel jedes Quartal, mit Protokoll und gemessener Zeit.
- Mit der Fachabteilung klären: Wie viel Verlust ist tragbar, wie lange darf es dauern?`,
                    finding: { level: 'BEFUND', text: 'Priorität 1 ist eine **geprüfte Sicherung der Datenbank außerhalb von akten01**. Die Akten ließen sich zurückholen, die Datenbank nicht. „Backup OK“ sagt darüber nichts aus.' }
                }
            ]
        }
    ]
};
