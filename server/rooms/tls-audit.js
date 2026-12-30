// Geführter Raum "TLS-Audit: Mission Schlossprobe".
// Fiktiver Host, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
// Standardwerte: nginx leitet nicht von selbst auf HTTPS um und sendet kein HSTS, Node lauscht ohne Angabe auf allen Adressen.
// finding.level bewertet den Fund: BEFUND, PRÜFEN oder OK.

module.exports = {
    id: 'tls-audit',
    title: 'TLS-Audit: Mission Schlossprobe',
    summary: 'Im Browser ist ein Schloss zu sehen, also ist alles sicher. Du prüfst Zertifikat, Schlüssel, Kopfzeilen und die Tür, die neben dem Schloss offen steht.',
    group: 'dienste',
    team: 'blue',
    nav: 'tls',
    mission: 'schlossprobe',
    difficulty: 'Einsteiger',
    timeLimitMin: 15,
    host: 'web03',
    user: 'pruefer',
    banner: `
████████╗██╗     ███████╗
╚══██╔══╝██║     ██╔════╝
   ██║   ██║     ███████╗
   ██║   ██║     ╚════██║
   ██║   ███████╗███████║
   ╚═╝   ╚══════╝╚══════╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #2004               [ DRINGEND ]  ║
╠═══════════════════════════════════════════════╣
║  Von       Selin, Kundenportal                ║
║  Betreff   Schloss ist da, passt also?        ║
║  Host      web03                              ║
║  Doku      „haben jetzt HTTPS“                ║
║  Auftrag   AUDIT // MISSION SCHLOSSPROBE      ║
╚═══════════════════════════════════════════════╝`,
    finale: {
        badge: 'Schließmeister',
        banner: `
████████╗██╗     ███████╗
╚══██╔══╝██║     ██╔════╝
   ██║   ██║     ███████╗
   ██║   ██║     ╚════██║
   ██║   ███████╗███████║
   ╚═╝   ╚══════╝╚══════╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #2004               [ ERLEDIGT ]  ║
╠═══════════════════════════════════════════════╣
║  An        Selin, Kundenportal                ║
║  Betreff   Schloss geprüft, Seitentür auch    ║
║  Host      web03                              ║
║  Status    Bericht übergeben                  ║
║  Auftrag   MISSION SCHLOSSPROBE // ERFÜLLT    ║
║  Badge     SCHLIESSMEISTER                    ║
╚═══════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Samstag, 22:11 Uhr. Selin vom Kundenportal ruft an: „Montag geht das Portal live. Das Schloss im Browser ist da, also passt alles, oder?“',
            'Auf web03 nimmt nginx die Anfragen an und reicht sie an die Anwendung weiter. Das nennt man Reverse Proxy: ein Pförtner vor dem eigentlichen Programm.',
            'Das Schloss sagt nur, dass diese eine Verbindung verschlüsselt ist. Über den Rest sagt es nichts.'
        ],
        mission: 'Prüfe, ob das Portal wirklich nur verschlüsselt und nur über den Pförtner erreichbar ist.',
        rules: [
            'Du liest nur. Keine Einstellung ändern, keinen Dienst neu starten.',
            'Gemessen wird am Standardwert: Du nennst, was ab Werk gilt und was besser wäre.',
            'Geprüft wird die ganze Tür, nicht nur das Schloss.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Die Tür ohne Schloss',
            intro: '22:12 Uhr. Selin tippt immer https davor. Ihre Kunden vermutlich nicht.',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Ruf nur die Kopfzeilen von http://portal.example.org ab, also ohne s.',
                    commands: [/^curl (-I|--head|-sI|-Is|-s -I|-I -s) (http:\/\/)?portal\.example\.org\/?$/],
                    near: [
                        { match: /^curl (-I|-sI) https:\/\/portal\.example\.org\/?$/, output: 'HTTP/1.1 200 OK', note: 'Das ist die Tür mit Schloss. Probier zuerst die ohne, also http.' }
                    ],
                    hint: 'curl holt Seiten. Mit einer Option zeigt es nur die Kopfzeilen.',
                    hint2: 'curl -I http://portal.example.org',
                    deepDive: `### 1. tl;dr
\`200 OK\` heißt: Die Seite kommt **unverschlüsselt**. Erwartet hättest du \`301\` mit der Adresse auf https.
---
> **Tux-Ansage:** 200 OK. Selten war OK so wenig in Ordnung.
---
### 2. Deep Dive
\`-I\` fragt nur die Kopfzeilen ab. Die erste Zeile verrät schon alles:

- [ GUT ] \`301 Moved Permanently\` und \`Location: https://…\`
- [ SCHLECHT ] \`200 OK\`, die Seite wird direkt geliefert

Umleiten muss man ausdrücklich einrichten. **nginx tut es ab Werk nicht**.`,
                    display: 'curl -I http://portal.example.org',
                    output: `HTTP/1.1 200 OK
Server: nginx/1.26.3
Content-Type: text/html; charset=utf-8`,
                    note: 'Das Portal antwortet auch ohne Schloss. Freundlich, aber falsch.'
                },
                {
                    id: 's2', type: 'finding', xp: 50, ref: 's1',
                    prompt: 'Was ist das Risiko, wenn http ohne Umleitung antwortet?',
                    choices: [
                        'Die Seite lädt langsamer.',
                        'Suchmaschinen finden das Portal nicht.',
                        'Anmeldedaten können im Klartext über das Netz gehen.',
                        'Das Zertifikat wird ungültig.'
                    ],
                    correct: 2,
                    keywords: [['klartext', 'mitles', 'unverschluesselt', 'abfang', 'abhoer', 'mitschneid']],
                    hint: 'Ein Kunde sitzt im Café-WLAN und meldet sich über http an.',
                    hint2: 'Wer kann dort mitlesen?',
                    deepDive: `### 1. tl;dr
Wer im selben Netz sitzt, liest **Passwort und Daten mit**. Der Kunde merkt davon kaum etwas.
---
> **Tux-Ansage:** Postkarte statt Brief, nur mit Kontodaten drauf.
---
### 2. Deep Dive
So sieht die Umleitung in nginx aus:

\`\`\`
server {
    listen 80;
    server_name portal.example.org;
    return 301 https://$host$request_uri;
}
\`\`\`

Port 80 einfach zu schließen geht auch. Dann sehen Kunden mit alten Lesezeichen aber nur einen Fehler.`,
                    finding: { level: 'BEFUND', text: 'Das Portal ist über **http ohne Umleitung** erreichbar, Anmeldedaten können im Klartext übertragen werden. Maßnahme: Port 80 leitet nur noch auf https um.' }
                }
            ]
        },
        {
            id: 't2',
            title: 'Das Zertifikat',
            intro: '22:15 Uhr. Selin: „Das Zertifikat hat ein Kollege im Sommer eingerichtet.“ Es ist November.',
            steps: [
                {
                    id: 's3', type: 'cmd', xp: 25,
                    prompt: 'Bis wann gilt das Zertifikat /etc/nginx/ssl/portal.crt? Zeig nur das Enddatum.',
                    commands: [
                        /^openssl x509 (?=.*-in \/etc\/nginx\/ssl\/portal\.crt)(?=.*-(enddate|dates))(-in \/etc\/nginx\/ssl\/portal\.crt|-noout|-enddate|-dates| )+$/
                    ],
                    near: [
                        {
                            match: /^cat \/etc\/nginx\/ssl\/portal\.crt$/,
                            output: `-----BEGIN CERTIFICATE-----
[ gekürzt ]`,
                            note: 'Das ist verpackt und so nicht lesbar. openssl x509 packt es aus.'
                        }
                    ],
                    hint: 'openssl x509 liest Zertifikate. -noout lässt den Datenblock weg.',
                    hint2: 'openssl x509 -in /etc/nginx/ssl/portal.crt -noout -enddate',
                    deepDive: `### 1. tl;dr
Es läuft am **23. November um 08:14 Uhr GMT** ab. Heute ist der 21., und am 23. geht das Portal live.
---
> **Tux-Ansage:** Pünktlich zum Start: ein roter Warnbildschirm für alle.
---
### 2. Deep Dive
\`notAfter\` ist das Ende der Gültigkeit. Mit \`-dates\` siehst du auch den Anfang.

Das prüft die Datei. Was der Server **wirklich ausliefert**, zeigt die Verbindung selbst. Nach einem Tausch ist das oft noch das alte Zertifikat, weil nginx nicht neu geladen wurde:

\`\`\`
openssl s_client -connect portal.example.org:443
\`\`\`

Dort steht das Ablaufdatum hinter \`NotAfter\`.`,
                    display: 'openssl x509 -in /etc/nginx/ssl/portal.crt -noout -enddate',
                    output: 'notAfter=Nov 23 08:14:02 2026 GMT',
                    note: 'Montag, 08:14 Uhr. Da sitzt Selin gerade beim ersten Kaffee.'
                },
                {
                    id: 's4', type: 'cmd', xp: 25,
                    prompt: 'Erneuert es sich von selbst? Prüf, ob der Zeitgeber certbot.timer eingeschaltet ist.',
                    commands: [/^systemctl (is-enabled|status|is-active|list-timers) certbot\.timer$/],
                    hint: 'systemctl kann fragen, ob etwas eingeschaltet ist.',
                    hint2: 'systemctl is-enabled certbot.timer',
                    deepDive: `### 1. tl;dr
**disabled**: Der Zeitgeber ist aus. Niemand erneuert dieses Zertifikat.
---
> **Tux-Ansage:** Der Wecker ist gestellt. Er ist nur nicht eingeschaltet.
---
### 2. Deep Dive
Auf Debian bringt das Paket \`certbot\` den Zeitgeber mit und schaltet ihn **ab Werk ein**. Hier hat ihn also jemand abgeschaltet.

Dazu kommt eine zweite Falle: certbot legt Zertifikate unter \`/etc/letsencrypt/live/\` ab. nginx liest hier aber eine **Kopie** in \`/etc/nginx/ssl\`. Selbst mit Zeitgeber bliebe die Kopie alt.`,
                    display: 'systemctl is-enabled certbot.timer',
                    output: 'disabled',
                    note: 'Ein Wort, ein Befund.'
                },
                {
                    id: 's5', type: 'finding', xp: 50, ref: 's4',
                    prompt: 'Wie löst man das dauerhaft?',
                    choices: [
                        'Automatisch erneuern, nginx auf das Original zeigen lassen und das Ablaufdatum überwachen.',
                        'Einen Termin in Selins Kalender eintragen.',
                        'Ein selbst signiertes Zertifikat mit zehn Jahren Laufzeit nehmen.',
                        'Die Warnung im Browser wegklicken lassen.'
                    ],
                    correct: 0,
                    keywords: [['automat', 'timer', 'zeitgeber', 'ueberwach', 'monitoring']],
                    hint: 'Menschen vergessen Termine. Was vergisst nicht?',
                    hint2: 'Und wer merkt es, wenn auch das ausfällt?',
                    deepDive: `### 1. tl;dr
Automatisch erneuern **und** überwachen. Eins ohne das andere geht irgendwann schief.
---
> **Tux-Ansage:** Kalendereinträge haben die Angewohnheit, im Urlaub zu klingeln.
---
### 2. Deep Dive
Drei Teile gehören zusammen:

- Zeitgeber einschalten
- nginx auf \`/etc/letsencrypt/live/…\` zeigen lassen und nach jeder Erneuerung neu laden
- Überwachung, die Wochen vorher warnt

Die Laufzeiten werden immer kürzer. Zertifikate von Hand zu tauschen, wird damit von Jahr zu Jahr unrealistischer.

\`certbot renew --dry-run\` probt die Erneuerung, ohne etwas zu ändern.`,
                    finding: { level: 'BEFUND', text: 'Das Zertifikat läuft **am 23. November ab**, die automatische Erneuerung ist ausgeschaltet. Maßnahme: sofort erneuern, Zeitgeber einschalten, Ablauf überwachen.' }
                }
            ]
        },
        {
            id: 't3',
            title: 'Schlüssel unter der Matte',
            intro: '22:19 Uhr. Zum Zertifikat gehört ein privater Schlüssel. Der sollte privat sein.',
            steps: [
                {
                    id: 's6', type: 'cmd', xp: 25,
                    prompt: 'Zeig die Rechte der Dateien in /etc/nginx/ssl.',
                    commands: [/^ls -(?=[a-zA-Z]*l)[lahtrA]+ \/etc\/nginx\/ssl\/?$/, /^stat \/etc\/nginx\/ssl\/(\*|portal\.key)$/],
                    hint: 'ls mit langer Ausgabe zeigt die Rechte.',
                    hint2: 'ls -l /etc/nginx/ssl',
                    deepDive: `### 1. tl;dr
\`portal.key\` ist \`-rw-r--r--\`, also \`644\`: **Jedes Konto** auf web03 kann den Schlüssel lesen.
---
> **Tux-Ansage:** Tresor zu, Zahlenkombination auf dem Klebezettel daneben.
---
### 2. Deep Dive
Zwei Dateien, zwei Regeln:

- \`portal.crt\` ist öffentlich. Jeder Besucher bekommt es. \`644\` ist in Ordnung.
- \`portal.key\` ist geheim. Passend ist \`600\`, Besitzer root.

nginx hat damit kein Problem: Der Hauptprozess startet als root, liest den Schlüssel und gibt erst dann seine Rechte ab.`,
                    display: 'ls -l /etc/nginx/ssl',
                    output: `-rw-r--r-- 1 root root 2861 Aug 25 09:14 portal.crt
-rw-r--r-- 1 root root  241 Aug 25 09:14 portal.key`,
                    note: 'Zwei Dateien, gleiche Rechte. Eine davon hätte andere verdient.'
                },
                {
                    id: 's7', type: 'finding', xp: 50, ref: 's6',
                    prompt: 'portal.key hat die Rechte 644. Was folgt daraus?',
                    choices: [
                        'Nichts, der Schlüssel ist ohne Zertifikat wertlos.',
                        'Der Schlüssel muss 644 haben, sonst startet nginx nicht.',
                        'Es genügt, die Datei umzubenennen.',
                        'Der Schlüssel gilt als offengelegt: Rechte auf 600 und ein neues Schlüsselpaar.'
                    ],
                    correct: 3,
                    keywords: [['600', 'neuer schluessel', 'neues schluesselpaar', 'offengelegt', 'kompromitt', 'austausch', 'widerruf']],
                    hint: 'Wer konnte die Datei seit August lesen?',
                    hint2: 'Reicht es, die Rechte zu ändern, wenn schon jemand eine Kopie haben könnte?',
                    deepDive: `### 1. tl;dr
Rechte auf **600**, und einen **neuen Schlüssel** erzeugen. Der alte lag drei Monate offen.
---
> **Tux-Ansage:** Schloss tauschen, nicht nur die Matte wegräumen.
---
### 2. Deep Dive
Wer den Schlüssel hat, kann sich als \`portal.example.org\` ausgeben, ohne dass der Browser warnt.

Weil das Zertifikat ohnehin erneuert werden muss, kostet der neue Schlüssel fast nichts extra. certbot erzeugt bei jeder Erneuerung **ab Werk einen neuen**, und seine Ordner sind nur für root lesbar.

Das alte Zertifikat danach widerrufen, wenn der Schlüssel in fremde Hände gelangt sein könnte.`,
                    finding: { level: 'BEFUND', text: 'Der private Schlüssel ist für **alle Konten lesbar** (644). Maßnahme: neues Schlüsselpaar, Rechte 600, Besitzer root.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'Die Seitentür',
            intro: '22:22 Uhr. Der Pförtner steht vorne. Du gehst einmal ums Haus.',
            steps: [
                {
                    id: 's8', type: 'cmd', xp: 25,
                    prompt: 'Zeig alle wartenden TCP-Dienste mit Port und Programm.',
                    commands: [/^ss -(?=[a-z]*l)(?=[a-z]*t)[tlnpuae]+$/, /^netstat -(?=[a-z]*l)(?=[a-z]*t)[tlnpuae]+$/],
                    near: [
                        { match: /^ss -(tnp|tn|t)$/, output: 'ESTAB 192.0.2.30:443 198.51.100.24:40412', note: 'Das sind bestehende Verbindungen. Mit l siehst du die Dienste, die warten.' }
                    ],
                    hint: 'ss zeigt Dienste: TCP, wartend, Zahlen, Programm.',
                    hint2: 'sudo ss -tlnp',
                    deepDive: `### 1. tl;dr
\`node\` auf **0.0.0.0:3000** ist die Anwendung selbst, erreichbar über jede Netzwerkkarte. redis macht es richtig und hört nur auf \`127.0.0.1\`.
---
> **Tux-Ansage:** Vorne Pförtner mit Ausweiskontrolle, hinten steht die Lieferantentür offen.
---
### 2. Deep Dive
Die Adresse vor dem Port entscheidet:

- \`127.0.0.1\` nur vom Server selbst
- \`0.0.0.0\` von überall, soweit keine Firewall davorsteht

Node lauscht **ohne Angabe auf allen Adressen**. Man muss \`127.0.0.1\` ausdrücklich eintragen.
---
### 3. Schaubild
\`\`\`
Kunde ----> :443  nginx ----> :3000  Anwendung
Angreifer -------------------> :3000  Anwendung
                               (ohne TLS, ohne nginx)
\`\`\``,
                    display: 'sudo ss -tlnp',
                    output: `State  Local Address:Port  Process
LISTEN 0.0.0.0:22          users:(("sshd",pid=701))
LISTEN 0.0.0.0:80          users:(("nginx",pid=822))
LISTEN 0.0.0.0:443         users:(("nginx",pid=822))
LISTEN 0.0.0.0:3000        users:(("node",pid=940))
LISTEN 127.0.0.1:6379      users:(("redis-server",pid=655))`,
                    note: 'Fünf Türen. Eine davon hat keiner bestellt.'
                },
                {
                    id: 's9', type: 'finding', xp: 50, ref: 's8',
                    prompt: 'Warum ist Port 3000 auf 0.0.0.0 ein Befund, obwohl nginx davorsteht?',
                    choices: [
                        'Weil Port 3000 für Drucker reserviert ist.',
                        'Weil man die Anwendung direkt erreicht, an TLS und allen Regeln in nginx vorbei.',
                        'Weil nginx dadurch langsamer wird.',
                        'Weil zwei Programme nicht gleichzeitig lauschen dürfen.'
                    ],
                    correct: 1,
                    keywords: [['direkt', 'vorbei', 'umgeh', '127.0.0.1', 'localhost', 'ohne tls', 'unverschluesselt']],
                    hint: 'Was passiert, wenn jemand http://portal.example.org:3000 aufruft?',
                    hint2: 'Wer kontrolliert ihn dort?',
                    deepDive: `### 1. tl;dr
Wer Port 3000 kennt, spart sich den Pförtner: **kein TLS, keine Sperren, kein Protokoll** von nginx.
---
> **Tux-Ansage:** Der Zaun ist prima. Er steht nur nicht ums ganze Grundstück.
---
### 2. Deep Dive
Oft steckt mehr dahinter: Viele Anwendungen glauben der Kopfzeile \`X-Forwarded-For\` und nehmen sie als Adresse des Besuchers. Wer direkt anklopft, trägt dort ein, was er will.

- [ GUT ] Anwendung an \`127.0.0.1\` binden
- [ GUT ] Firewall lässt nur 80 und 443 durch, ssh nur aus dem Verwaltungsnetz
- [ SCHLECHT ] darauf hoffen, dass niemand den Port findet

Ob eine Firewall davorsteht, siehst du von hier aus nicht. Das prüfst du von außen.`,
                    finding: { level: 'BEFUND', text: 'Die Anwendung ist auf **0.0.0.0:3000** direkt erreichbar und umgeht damit nginx samt TLS. Maßnahme: an 127.0.0.1 binden, zusätzlich Firewall.' }
                },
                {
                    id: 's10', type: 'cmd', xp: 25,
                    prompt: 'Zum Schluss die Tür mit Schloss: Ruf die Kopfzeilen von https://portal.example.org ab.',
                    commands: [/^curl (-I|--head|-sI|-Is|-s -I|-I -s) https:\/\/portal\.example\.org\/?$/],
                    hint: 'Dasselbe Kommando wie am Anfang, nur mit einem s mehr.',
                    hint2: 'curl -I https://portal.example.org',
                    deepDive: `### 1. tl;dr
Es fehlt \`Strict-Transport-Security\`, und dem Cookie fehlt \`Secure\`.
---
> **Tux-Ansage:** Das Schloss ist gut. Die Gebrauchsanweisung für den Browser fehlt.
---
### 2. Deep Dive
Kopfzeilen sind Anweisungen an den Browser. Zwei fehlen hier:

- **HSTS** (\`Strict-Transport-Security\`): „Komm ab jetzt nur noch über https.“ nginx sendet das **ab Werk nicht**.
- **Secure** am Cookie: „Schick mich nie über http.“ Ohne das Wort geht die Sitzung auch über die Tür ohne Schloss.

\`HttpOnly\` ist gesetzt, das ist gut: Skripte in der Seite kommen nicht an das Cookie. Die nginx-Version zu verraten, ist kein Drama. \`server_tokens off;\` blendet sie aus.`,
                    display: 'curl -I https://portal.example.org',
                    output: `HTTP/1.1 200 OK
Server: nginx/1.26.3
Content-Type: text/html; charset=utf-8
Set-Cookie: sid=[…]; Path=/; HttpOnly`,
                    note: 'Was fehlt, sieht man nur, wenn man weiß, was da sein sollte.'
                },
                {
                    id: 's11', type: 'finding', xp: 50, ref: 's10',
                    prompt: 'Was bewirkt die Kopfzeile Strict-Transport-Security?',
                    choices: [
                        'Sie macht die Verschlüsselung stärker.',
                        'Sie erneuert das Zertifikat automatisch.',
                        'Der Browser ruft die Seite künftig von sich aus nur noch über https auf.',
                        'Sie sperrt alle Besucher ohne Anmeldung.'
                    ],
                    correct: 2,
                    keywords: [['nur noch', 'nur https', 'nur ueber https', 'immer https', 'erzwing', 'zwingt']],
                    hint: 'Der Name sagt es fast: strenge Transportsicherheit.',
                    hint2: 'Wer merkt sich die Anweisung? Der Browser.',
                    deepDive: `### 1. tl;dr
Der Browser merkt sich: **diese Seite nur noch über https**. Auch wenn jemand http eintippt.
---
> **Tux-Ansage:** Einmal gesagt, ein Jahr gemerkt. Davon können Kollegen lernen.
---
### 2. Deep Dive
Die Umleitung schützt erst ab dem zweiten Aufruf, denn der erste ging ja über http. HSTS schließt diese Lücke für alle, die schon einmal da waren.

\`\`\`
add_header Strict-Transport-Security "max-age=31536000" always;
\`\`\`

\`31536000\` Sekunden sind ein Jahr. **Klein anfangen**, etwa mit \`300\`: Der Browser vergisst die Anweisung nicht, auch wenn dein https gerade kaputt ist.`,
                    finding: { level: 'BEFUND', text: 'Es fehlen **HSTS** und das Merkmal **Secure** am Sitzungs-Cookie. Maßnahme: beides setzen, HSTS mit kurzer Zeit beginnen und dann auf ein Jahr erhöhen.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Bewertung',
            intro: '22:26 Uhr. Selin hat mitgeschrieben und fragt: „Können wir Montag trotzdem starten?“',
            steps: [
                {
                    id: 's12', type: 'finding', xp: 100,
                    prompt: 'Was muss vor Montag erledigt sein?',
                    choices: [
                        'Zertifikat mit neuem Schlüssel, Port 3000 zu und http umleiten.',
                        'Die nginx-Version ausblenden.',
                        'HSTS gleich mit einem Jahr einschalten.',
                        'Ein teureres Zertifikat kaufen.'
                    ],
                    correct: 0,
                    keywords: [['3000', 'neuem schluessel', 'neuer schluessel', 'umleit', 'erneuern']],
                    hint: 'Was fällt am Montag um 08:14 Uhr aus?',
                    hint2: 'Und was steht heute schon offen?',
                    deepDive: `### 1. tl;dr
Start am Montag geht, wenn **drei Dinge vorher** erledigt sind. Alle drei zusammen dauern etwa einen Vormittag.
---
> **Tux-Ansage:** Ein Schloss, eine Matte, eine Seitentür. Übersichtlich.
---
### 2. Deep Dive
**Heute**

- Port 3000 an \`127.0.0.1\` binden.
- Neues Zertifikat **mit neuem Schlüssel**, Rechte \`600\`.
- Port 80 leitet auf https um.

**Diese Woche**

- certbot-Zeitgeber einschalten, Erneuerung proben, Ablauf überwachen.
- Cookie mit \`Secure\`, HSTS mit kurzer Zeit.

**Als Projekt**

- Alle Zertifikate der Firma in eine Liste mit Ablaufdatum und Besitzer.
- Offene Ports regelmäßig **von außen** prüfen.`,
                    finding: { level: 'BEFUND', text: 'Priorität 1 sind das **ablaufende Zertifikat samt offenliegendem Schlüssel** und die direkt erreichbare Anwendung auf Port 3000. Das Schloss im Browser zeigt keines dieser Probleme.' }
                }
            ]
        }
    ]
};
