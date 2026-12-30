// Geführter Raum "Keycloak-Audit: Mission Generalschlüssel".
// Fiktiver Host, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
//
// Aufbau und Schritt-Arten wie in docker-audit.js (cmd, finding).
// Standardwerte: Keycloak Server Administration Guide und Quelltext (RealmManager), Stand 26.x.
// finding.level: BEFUND | PRÜFEN | OK – Härtung immer als Abweichung vom Standardwert beschreiben.

const BIN = '(?:\\.\\/|\\/opt\\/keycloak\\/bin\\/)?';
const kcadm = (rest) => new RegExp(`^${BIN}kcadm\\.sh ${rest}$`, 'i');
// Optionen von ss/netstat: t, l und p müssen vorkommen, einzeln, zusammengeschrieben oder lang
const ssOpt = (c, long) => `(?=(?: \\S+)* (?:-[a-z0-9]*${c}[a-z0-9]*|--(?:${long}))(?: |$))`;
const SS_ARGS = '(?: (?:-[a-z0-9]+|--[a-z-]+))+$';

const OUT = {
    version: String.raw`Keycloak 26.0.8
JVM: 21.0.5 (Eclipse Adoptium OpenJDK 64-Bit Server VM 21.0.5+11-LTS)
OS: Linux 6.1.0-28-amd64 amd64`,

    unit: String.raw`# /etc/systemd/system/keycloak.service
[Unit]
Description=Keycloak
After=network-online.target postgresql.service

[Service]
User=keycloak
Environment=KC_BOOTSTRAP_ADMIN_USERNAME=admin
Environment=KC_BOOTSTRAP_ADMIN_PASSWORD=changeme
Environment=KC_HEALTH_ENABLED=true
Environment=KC_METRICS_ENABLED=true
ExecStart=/opt/keycloak/bin/kc.sh start-dev
Restart=on-failure

[Install]
WantedBy=multi-user.target`,

    ss: String.raw`State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
LISTEN 0      511          0.0.0.0:443        0.0.0.0:*     users:(("nginx",pid=911,fd=6))
LISTEN 0      4096               *:8080             *:*     users:(("java",pid=1204,fd=412))
LISTEN 0      4096               *:9000             *:*     users:(("java",pid=1204,fd=415))
LISTEN 0      244        127.0.0.1:5432       0.0.0.0:*     users:(("postgres",pid=877,fd=5))
LISTEN 0      128          0.0.0.0:22         0.0.0.0:*     users:(("sshd",pid=842,fd=3))`,

    nginx: String.raw`server {
    listen 443 ssl;
    server_name login.example.com;

    ssl_certificate     /etc/nginx/tls/login.crt;
    ssl_certificate_key /etc/nginx/tls/login.key;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
    }
}`,

    login: String.raw`Logging into http://localhost:8080 as user pruefer of realm master
Enter password: ********`,

    realms: String.raw`[ {
  "realm" : "master",
  "enabled" : true
}, {
  "realm" : "kundenportal",
  "enabled" : true
} ]`,

    realm: String.raw`{
  "realm" : "kundenportal",
  "enabled" : true,
  "sslRequired" : "none",
  "registrationAllowed" : false,
  "resetPasswordAllowed" : true,
  "loginWithEmailAllowed" : true,
  "bruteForceProtected" : false,
  "permanentLockout" : false,
  "failureFactor" : 30,
  "waitIncrementSeconds" : 60,
  "maxFailureWaitSeconds" : 900,
  "accessTokenLifespan" : 300,
  "eventsEnabled" : false,
  "eventsListeners" : [ "jboss-logging" ],
  "adminEventsEnabled" : false,
  ...
}

(gekürzt. Ein Feld passwordPolicy kommt in der ganzen Ausgabe nicht vor.)`,

    clients: String.raw`[ {
  "clientId" : "portal-web",
  "publicClient" : true,
  "redirectUris" : [ "*" ],
  "standardFlowEnabled" : true,
  "directAccessGrantsEnabled" : false
}, {
  "clientId" : "portal-api",
  "publicClient" : false,
  "redirectUris" : [ "https://api.example.com/callback" ],
  "standardFlowEnabled" : true,
  "directAccessGrantsEnabled" : false
}, {
  "clientId" : "reporting",
  "publicClient" : false,
  "redirectUris" : [ "https://reporting.example.com/callback" ],
  "standardFlowEnabled" : true,
  "directAccessGrantsEnabled" : true
} ]

(gekürzt, ohne die eingebauten Clients)`,

    admins: String.raw`[ {
  "username" : "admin",
  "enabled" : true,
  "totp" : false
}, {
  "username" : "mkraft",
  "enabled" : true,
  "totp" : true
}, {
  "username" : "tseidel",
  "enabled" : true,
  "totp" : true
} ]

(gekürzt)`
};

module.exports = {
    id: 'keycloak-audit',
    title: 'Keycloak-Audit: Mission Generalschlüssel',
    summary: 'Alle Kundinnen und Kunden melden sich künftig über einen einzigen Keycloak an. Wer ihn übernimmt, hat den Schlüssel zu jeder Anwendung dahinter. Zwölf Minuten, ein Lesekonto, ein Prüfbericht.',
    group: 'dienste',
    team: 'blue',
    nav: 'keycloak',
    mission: 'generalschlüssel',
    difficulty: 'Fortgeschritten',
    timeLimitMin: 12,
    host: 'sso-host',
    user: 'pruefer',
    // ASCII-Banner für Raumliste und Einsatzbeschreibung, höchstens 60 Zeichen breit
    banner: String.raw`
 ██████╗██╗      ██████╗  █████╗ ██╗  ██╗
██╔════╝██║     ██╔═══██╗██╔══██╗██║ ██╔╝
██║     ██║     ██║   ██║███████║█████╔╝
██║     ██║     ██║   ██║██╔══██║██╔═██╗
╚██████╗███████╗╚██████╔╝██║  ██║██║  ██╗
 ╚═════╝╚══════╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1318               [ DRINGEND ]  ║
╠═══════════════════════════════════════════════╣
║  Von       Jonas, Portal-Team                 ║
║  Betreff   Eine Anmeldung für alles           ║
║  Host      sso-host                           ║
║  Doku      „Login klappt“                     ║
║  Auftrag   AUDIT // GENERALSCHLÜSSEL          ║
╚═══════════════════════════════════════════════╝`,
    // Abschluss: Badge und Schluss-Banner, gespiegelt zum Banner am Anfang
    finale: {
        badge: 'Schlüsselmeister',
        banner: String.raw`
 ██████╗██╗      ██████╗  █████╗ ██╗  ██╗
██╔════╝██║     ██╔═══██╗██╔══██╗██║ ██╔╝
██║     ██║     ██║   ██║███████║█████╔╝
██║     ██║     ██║   ██║██╔══██║██╔═██╗
╚██████╗███████╗╚██████╔╝██║  ██║██║  ██╗
 ╚═════╝╚══════╝ ╚═════╝ ╚═╝  ╚═╝╚═╝  ╚═╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1318               [ ERLEDIGT ]  ║
╠═══════════════════════════════════════════════╣
║  An        Jonas, Portal-Team                 ║
║  Betreff   Prüfbericht Keycloak               ║
║  Host      sso-host                           ║
║  Status    Bericht übergeben                  ║
║  Auftrag   GENERALSCHLÜSSEL // ERFÜLLT        ║
║  Badge     SCHLÜSSELMEISTER                   ║
╚═══════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Dienstag, 08:10 Uhr. In deiner Queue liegt ein Ticket aus dem Portal-Team, Vermerk „dringend“.',
            'Jonas schreibt: Nächste Woche ziehen drei Anwendungen auf eine gemeinsame Anmeldung um, der Keycloak dafür steht schon. Aufgesetzt wurde er für eine Vorführung, dann blieb er einfach stehen. Die Doku endet mit dem Satz: „Login klappt“.',
            'Eine zentrale Anmeldung ist bequem, für Angreifer aber auch: ein Einbruch, alle Türen offen. Du bekommst ein Prüfkonto auf dem Host und ein Lesekonto in Keycloak. Beide laufen nach zwölf Minuten ab.'
        ],
        mission: 'Prüfe Keycloak von außen nach innen: Betrieb, Netz, Realm, Clients, Admin-Konten. Am Ende weiß Jonas, was vor dem Umzug behoben sein muss.',
        rules: [
            'Nur lesen: nichts umstellen, keine Konten anlegen, keinen Dienst neu starten.',
            'Jede Beobachtung wird am Standardwert von Keycloak gemessen. Wo schon der Standard zu schwach ist, steht das ausdrücklich dabei.',
            'Der Ordner /opt/keycloak/bin liegt in deinem PATH. Du kannst kc.sh und kcadm.sh direkt aufrufen.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Ankommen',
            intro: 'Du bist auf dem Host eingeloggt. Erst die Grundlagen: Welche Version läuft, und wie wird sie gestartet?',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Welche Keycloak-Version ist installiert? Das Startskript heißt kc.sh.',
                    commands: [new RegExp(`^${BIN}kc\\.sh (?:--version|-V)$`, 'i')],
                    near: [
                        { match: new RegExp(`^${BIN}kc\\.sh version$`, 'i'), output: "Unknown option: 'version'", note: 'Fast. Bei kc.sh ist die Version eine Option, kein Unterbefehl.' }
                    ],
                    hint: 'Viele Programme verraten ihre Version über eine lange Option mit zwei Bindestrichen.',
                    hint2: 'kc.sh, ein Leerzeichen, dann zwei Bindestriche und das englische Wort für Version.',
                    deepDive: `### 1. tl;dr
\`kc.sh --version\` zeigt die Version von Keycloak und die Java-Umgebung, in der es läuft. Beides braucht Updates.
---
> **Tux-Ansage:** Erst das Typenschild lesen, dann die Maschine beurteilen.
---
### 2. Deep Dive
Zwei Skripte begleiten dich durch dieses Audit:

- \`kc.sh\` startet und konfiguriert den **Server**.
- \`kcadm.sh\` ist die **Admin-Kommandozeile**. Sie spricht mit dem laufenden Server und liest Realms, Clients und Konten aus.

Im Container rufst du dasselbe Skript so auf:

\`\`\`
docker exec keycloak /opt/keycloak/bin/kc.sh --version
\`\`\``,
                    display: 'kc.sh --version',
                    output: OUT.version,
                    note: 'Keycloak 26.0.8. Merk dir die Zahl, gleich kommt die Bewertung.'
                },
                {
                    id: 's2', type: 'finding', xp: 50, ref: 's1',
                    prompt: 'Auf der Projektseite steht als aktuelle Version 26.8.1. Fehler behebt das Projekt immer nur in der neuesten Version. Was ist hier das Problem?',
                    choices: [
                        'Die Java-Umgebung passt nicht zu Keycloak.',
                        'Version 26.0.8 ist veraltet und bekommt keine Sicherheitsupdates mehr.',
                        'Keycloak darf nur in einem Container laufen.',
                        'Alles gut, die Hauptversion 26 stimmt ja überein.'
                    ],
                    correct: 1,
                    keywords: [['veralt', 'zu alt', 'alte version', 'sicherheitsupdate', 'support', 'patch', 'nicht aktuell', 'nicht mehr aktuell', 'keine update', 'eol']],
                    hint: 'Vergleich die zweite Zahl der Version. Was passiert mit Lücken, die nach 26.0 gefunden wurden?',
                    hint2: 'Behoben wird nur in der neuesten Version. 26.0 liegt mehrere Ausgaben zurück.',
                    deepDive: `### 1. tl;dr
26.0.8 ist mehrere Ausgaben alt. Das Projekt behebt Sicherheitslücken nur in der jeweils neuesten Version. Wer stehen bleibt, sammelt Lücken.
---
> **Tux-Ansage:** Ein Schloss, für das es keine Ersatzteile mehr gibt, gehört nicht an die Haustür.
---
### 2. Deep Dive
Für Keycloak gibt es keine Langzeitversion vom Projekt selbst. Du hast zwei ehrliche Wege:

- **Mitgehen:** Updates fest einplanen, vorher in einer Testumgebung prüfen. Die Upgrade-Hinweise des Projekts lesen, sie nennen Änderungen am Verhalten.
- **Einkaufen:** Eine Variante mit Hersteller-Support, zum Beispiel die von Red Hat. Dort gelten eigene Zeiträume.

Vor jedem Update gehört eine Sicherung der Datenbank. Der Server passt das Schema beim Start an, zurück geht es nur über die Sicherung.`,
                    finding: { level: 'BEFUND', text: 'Keycloak **26.0.8** ist veraltet. Sicherheitslücken behebt das Projekt nur in der neuesten Version. Maßnahme: Update mit vorheriger Datenbanksicherung, danach fester Update-Rhythmus.' }
                },
                {
                    id: 's3', type: 'cmd', xp: 25,
                    prompt: 'Keycloak läuft als systemd-Dienst mit dem Namen keycloak. Zeig dir die Unit-Datei an, ohne ihren Pfad zu kennen.',
                    commands: [/^systemctl cat keycloak(\.service)?( --no-pager)?$/i, /^systemctl --no-pager cat keycloak(\.service)?$/i, /^cat \/etc\/systemd\/system\/keycloak\.service$/i],
                    near: [
                        { match: /^systemctl status keycloak(\.service)?$/i, output: '● keycloak.service - Keycloak\n     Loaded: loaded (/etc/systemd/system/keycloak.service; enabled)\n     Active: active (running) since Mon; 3 weeks ago\n   Main PID: 1204 (java)', note: 'Der Dienst läuft. Gesucht ist aber der Inhalt der Unit-Datei: Womit und wie wird er gestartet?' }
                    ],
                    hint: 'systemctl hat einen Unterbefehl, der heißt wie das Programm zum Ausgeben von Dateien.',
                    hint2: 'systemctl cat und dahinter der Name des Dienstes.',
                    deepDive: `### 1. tl;dr
\`systemctl cat <dienst>\` zeigt die Unit-Datei samt allen Ergänzungen. Du siehst Startbefehl, Benutzer und Umgebungsvariablen.
---
> **Tux-Ansage:** Der Startbefehl verrät mehr über einen Dienst als jede Doku.
---
### 2. Deep Dive
Drei Zeilen sind für ein Audit besonders spannend:

- **User=** Unter welchem Konto läuft der Dienst? Hier ist es \`keycloak\` und nicht root. Gut so.
- **Environment=** Welche Einstellungen bekommt er mit, und stehen dort Geheimnisse?
- **ExecStart=** Mit welchem Befehl und welchen Optionen startet er?

\`systemctl cat\` braucht keine root-Rechte. Das ist praktisch für dich, und genau das wird gleich noch wichtig.`,
                    display: 'systemctl cat keycloak',
                    output: OUT.unit,
                    note: 'In dieser Datei stecken gleich zwei Befunde. Schau auf ExecStart und auf die Environment-Zeilen.'
                },
                {
                    id: 's4', type: 'finding', xp: 50, ref: 's3',
                    prompt: 'Schau dir die Zeile ExecStart an. Was ist hier das Problem?',
                    choices: [
                        'Der Pfad /opt ist für Dienste nicht erlaubt.',
                        'Der Dienst läuft als root.',
                        'Keycloak startet im Entwicklungsmodus (start-dev) statt mit start.',
                        'Es fehlt die Angabe, wie viel Speicher Java bekommt.'
                    ],
                    correct: 2,
                    keywords: [['start-dev', 'startdev', 'entwickl', 'dev-mod', 'dev mod', 'devmod', 'development', 'testmodus', 'nicht produktiv', 'im dev']],
                    hint: 'Vergleich: Für den echten Betrieb heißt der Unterbefehl nur start.',
                    hint2: 'dev steht für development, also Entwicklung.',
                    deepDive: `### 1. tl;dr
\`start-dev\` ist zum Ausprobieren gedacht. HTTP ist an, der Hostname wird nicht streng geprüft. Für den Betrieb gibt es \`start\`.
---
> **Tux-Ansage:** Wer mit Stützrädern auf die Autobahn fährt, sollte sich über das Hupen nicht wundern.
---
### 2. Deep Dive
Die beiden Modi haben unterschiedliche Standardwerte:

- **start-dev:** HTTP eingeschaltet, Hostname wird aus der Anfrage übernommen, Caches für Themes aus.
- **start:** HTTP ausgeschaltet, Hostname und TLS werden erwartet. Fehlt etwas davon, startet Keycloak gar nicht erst. Das ist Absicht.

Hinter einem Reverse Proxy auf demselben Host sieht der saubere Start so aus:

\`\`\`
kc.sh start --hostname https://login.example.com \\
  --http-enabled true --http-host 127.0.0.1 --proxy-headers xforwarded
\`\`\`

HTTP ist hier bewusst an, aber nur auf 127.0.0.1. Von außen kommt niemand daran vorbei am Proxy.`,
                    finding: { level: 'BEFUND', text: 'Keycloak läuft mit **start-dev**: HTTP an, Hostname ungeprüft. Maßnahme: auf `start` umstellen, mit festem `--hostname` und passenden `--proxy-headers`.' }
                },
                {
                    id: 's5', type: 'finding', xp: 50, ref: 's3',
                    prompt: 'Jetzt die Environment-Zeilen. Welche davon ist ein Sicherheitsproblem, und warum?',
                    choices: [
                        'KC_HEALTH_ENABLED: Gesundheitsabfragen machen den Server langsam.',
                        'KC_METRICS_ENABLED: Messwerte sind in Keycloak verboten.',
                        'KC_BOOTSTRAP_ADMIN_USERNAME: Der Name muss großgeschrieben werden.',
                        'KC_BOOTSTRAP_ADMIN_PASSWORD: Das Admin-Passwort steht im Klartext in der Unit, jeder lokale Benutzer kann es lesen.'
                    ],
                    correct: 3,
                    keywords: [['passwor', 'kennwort', 'klartext', 'zugangsdaten', 'changeme']],
                    hint: 'Du hast die Datei gerade ohne sudo gelesen. Was konntest du darin sehen, das niemand sehen sollte?',
                    hint2: 'Es geht um die Zeile, deren Name auf PASSWORD endet.',
                    deepDive: `### 1. tl;dr
Das Passwort des ersten Admin-Kontos steht lesbar in der Unit. Jedes Konto auf dem Host kann es abrufen, ganz ohne root.
---
> **Tux-Ansage:** Den Generalschlüssel unter die Fußmatte zu legen, ist kein Schlüsselkonzept.
---
### 2. Deep Dive
Die Variablen mit \`BOOTSTRAP\` legen beim **allerersten Start** ein Admin-Konto an. Keycloak nennt es ausdrücklich **temporär**. Danach ignoriert der Server die Werte. Sie nützen dann niemandem mehr, außer einem Angreifer.

So sieht der vorgesehene Ablauf aus:

1. Mit dem temporären Konto anmelden.
2. Persönliche Admin-Konten mit zweitem Faktor anlegen.
3. Das temporäre Konto löschen.
4. Die Variablen aus der Unit entfernen.

Geheimnisse, die ein Dienst dauerhaft braucht (zum Beispiel das Datenbankpasswort), gehören in eine Datei, die nur root lesen darf:

\`\`\`
EnvironmentFile=/etc/keycloak/keycloak.env     # root:root, Rechte 600
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Das Passwort des Bootstrap-Admins steht im **Klartext** in der Unit und ist für jeden lokalen Benutzer lesbar. Maßnahme: Variablen entfernen, Passwort als bekannt geworden behandeln, das Konto ersetzen.' }
                }
            ]
        },
        {
            id: 't2',
            title: 'Von außen',
            intro: 'Vor Keycloak steht ein nginx. Die Frage ist, ob man an ihm vorbeikommt und was er alles durchlässt.',
            steps: [
                {
                    id: 's6', type: 'cmd', xp: 25,
                    prompt: 'Welche TCP-Ports lauschen auf dem Host, und welches Programm steckt dahinter?',
                    commands: [
                        new RegExp('^ss' + ssOpt('t', 'tcp') + ssOpt('l', 'listening') + ssOpt('p', 'processes') + SS_ARGS, 'i'),
                        new RegExp('^netstat' + ssOpt('t', 'tcp') + ssOpt('l', 'listening') + ssOpt('p', 'programs?') + SS_ARGS, 'i')
                    ],
                    root: 'State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process\nLISTEN 0      511          0.0.0.0:443        0.0.0.0:*\nLISTEN 0      4096               *:8080             *:*\nLISTEN 0      4096               *:9000             *:*\n\n(Spalte Process leer: fremde Prozesse zeigt ss nur mit root-Rechten)',
                    hint: 'Das Werkzeug heißt ss. Du brauchst die Optionen für TCP, lauschend, numerisch und Prozesse.',
                    hint2: 'sudo ss und dahinter die vier Buchstaben t, l, n und p.',
                    deepDive: `### 1. tl;dr
\`sudo ss -tlnp\` zeigt alle lauschenden TCP-Ports mit Programm. Entscheidend ist die Spalte mit der lokalen Adresse.
---
> **Tux-Ansage:** Eine offene Tür erkennt man nicht am Türschild, sondern daran, dass man durchkommt.
---
### 2. Deep Dive
Die vier Buchstaben: **t** für TCP, **l** für listening, **n** für Zahlen statt Namen, **p** für Prozesse.

So liest du die Adresse:

- \`127.0.0.1:5432\` ist nur vom Host selbst erreichbar.
- \`0.0.0.0:443\` lauscht auf allen IPv4-Adressen.
- \`*:8080\` lauscht auf allen Adressen, IPv4 und IPv6.

Bei Keycloak sind drei Ports üblich: **8080** für HTTP, **8443** für HTTPS und **9000** für die Verwaltungsschnittstelle mit \`/health\` und \`/metrics\`.`,
                    display: 'sudo ss -tlnp',
                    output: OUT.ss,
                    note: 'Zwei Ports gehören zu java, also zu Keycloak. Achte auf die Adresse davor.'
                },
                {
                    id: 's7', type: 'finding', xp: 50, ref: 's6',
                    prompt: 'nginx nimmt auf 443 die Anfragen an und reicht sie an Keycloak weiter. Was stimmt mit den beiden java-Ports nicht?',
                    choices: [
                        'Sie lauschen auf allen Adressen. Man erreicht Keycloak direkt, am Proxy vorbei und ohne TLS.',
                        'Java darf keine Ports unter 10000 benutzen.',
                        'Es müsste derselbe Port sein wie bei nginx.',
                        'Kein Problem, 8080 ist der übliche Port.'
                    ],
                    correct: 0,
                    keywords: [['alle adress', 'allen adress', 'alle schnittstell', 'allen schnittstell', 'alle interface', 'allen interface', 'vorbei', 'direkt', 'umgeh', 'umgang', 'von aussen', '127.0.0.1', 'localhost', 'ueberall', 'unverschluessel', 'ohne tls']],
                    hint: 'Vergleich die Adresse bei 8080 mit der bei postgres.',
                    hint2: 'Der Stern bedeutet: jede Adresse. Wer 8080 direkt anspricht, sieht nginx nie.',
                    deepDive: `### 1. tl;dr
8080 und 9000 lauschen überall. Wer den Host im Netz erreicht, spricht direkt mit Keycloak: ohne TLS und ohne die Regeln im Proxy.
---
> **Tux-Ansage:** Der beste Türsteher nützt nichts, wenn der Lieferanteneingang offen steht.
---
### 2. Deep Dive
Alles, was du im Proxy filterst, gilt nur für den Weg über den Proxy. Steht daneben ein zweiter Weg offen, ist der Filter Dekoration.

Port 9000 liefert mit eingeschalteten Messwerten Einblicke in den Betrieb. Er ist für die Überwachung gedacht, nicht für die Öffentlichkeit.

Abhilfe, am besten beides:

- **Bindung:** \`--http-host 127.0.0.1\` und \`--http-management-host 127.0.0.1\`, wenn der Proxy auf demselben Host läuft.
- **Firewall:** von außen nur 443 erlauben.
---
### 3. Schaubild
\`\`\`
Internet --> :443 nginx --> :8080 Keycloak     geplant
Internet ----------------> :8080 Keycloak      auch offen
Internet ----------------> :9000 Messwerte     auch offen
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Die Ports **8080** und **9000** lauschen auf allen Adressen. Keycloak ist am Proxy vorbei und ohne TLS erreichbar. Maßnahme: an 127.0.0.1 binden und per Firewall nur 443 öffnen.' }
                },
                {
                    id: 's8', type: 'cmd', xp: 25,
                    prompt: 'Welche Pfade lässt der Proxy durch? Die Konfiguration liegt in /etc/nginx/sites-enabled/sso.conf.',
                    commands: [/^(cat|less|more|bat) \/etc\/nginx\/sites-enabled\/sso\.conf$/i],
                    hint: 'Du willst nur den Inhalt einer Datei sehen.',
                    hint2: 'cat und dahinter der Pfad aus der Aufgabe.',
                    deepDive: `### 1. tl;dr
In der nginx-Konfiguration entscheiden die \`location\`-Blöcke, welche Pfade nach hinten durchgereicht werden.
---
> **Tux-Ansage:** Ein Proxy ist nur so streng wie seine großzügigste Zeile.
---
### 2. Deep Dive
So liest du die Datei:

- \`listen 443 ssl\`: Hier endet TLS. Dahinter geht es unverschlüsselt weiter, auf demselben Host ist das in Ordnung.
- \`location /pfad/\`: gilt für alle Adressen, die so beginnen. \`location /\` passt auf alles.
- \`proxy_set_header X-Forwarded-…\`: Damit erfährt Keycloak die echte Adresse und das echte Protokoll. Ohne passendes \`--proxy-headers\` wertet Keycloak sie nicht aus.

Die komplette wirksame Konfiguration zeigt \`sudo nginx -T\`.`,
                    display: 'cat /etc/nginx/sites-enabled/sso.conf',
                    output: OUT.nginx,
                    note: 'Ein einziger location-Block. Überleg, was alles darauf passt.'
                },
                {
                    id: 's9', type: 'finding', xp: 50, ref: 's8',
                    prompt: 'Die Anmeldung braucht von außen nur die Pfade /realms/, /resources/ und /.well-known/. Was ist an dieser Konfiguration das Problem?',
                    choices: [
                        'Das Zertifikat liegt im falschen Ordner.',
                        'location / reicht alles durch, auch die Admin-Oberfläche unter /admin/ und den Realm master.',
                        'nginx kann keine Anmeldeseiten ausliefern.',
                        'Die X-Forwarded-Zeilen verraten den Kunden ihre eigene Adresse.'
                    ],
                    correct: 1,
                    keywords: [['admin', 'master', 'alles durch', 'alle pfade', 'verwaltung']],
                    hint: 'location / passt auf jeden Pfad. Welche Oberfläche von Keycloak sollte nicht im Internet stehen?',
                    hint2: 'Die Konsole für Verwalter liegt unter /admin/.',
                    deepDive: `### 1. tl;dr
Der Proxy reicht jeden Pfad durch. Damit steht die Admin-Oberfläche im Internet, und jeder darf Passwörter raten.
---
> **Tux-Ansage:** Kunden brauchen den Eingang, nicht den Schlüsselkasten im Büro.
---
### 2. Deep Dive
Das empfiehlt die Keycloak-Doku für den Proxy:

- **/realms/**, **/resources/**, **/.well-known/**: von außen erreichbar.
- **/admin/** und **/realms/master/**: nur intern.
- **/metrics** und **/health**: gar nicht.

In nginx wird daraus eine Erlaubnisliste. Alles, was nicht genannt ist, gibt es nicht:

\`\`\`
location /realms/       { proxy_pass http://127.0.0.1:8080; }
location /resources/    { proxy_pass http://127.0.0.1:8080; }
location /.well-known/  { proxy_pass http://127.0.0.1:8080; }

location /admin/        { allow 192.0.2.0/24; deny all; proxy_pass http://127.0.0.1:8080; }
location /realms/master/ { allow 192.0.2.0/24; deny all; proxy_pass http://127.0.0.1:8080; }

location /              { return 404; }
\`\`\`

Eine Falle: Mit \`--hostname-admin\` bekommt die Admin-Oberfläche einen eigenen Namen. Gesperrt ist sie unter dem alten damit **nicht**. Das muss der Proxy erledigen.`,
                    finding: { level: 'BEFUND', text: '`location /` veröffentlicht auch **/admin/** und **/realms/master/**. Maßnahme: im Proxy nur die nötigen Pfade erlauben, die Verwaltung nur aus dem Admin-Netz.' }
                }
            ]
        },
        {
            id: 't3',
            title: 'Der Realm',
            intro: 'Jetzt geht es hinein. Ein Realm ist ein abgeschlossener Bereich mit eigenen Konten, Anwendungen und Regeln.',
            steps: [
                {
                    id: 's10', type: 'cmd', xp: 25,
                    prompt: 'Melde die Admin-Kommandozeile an: Unterbefehl config credentials, Server http://localhost:8080, Realm master, Benutzer pruefer. Das Passwort tippst du erst auf Nachfrage ein.',
                    commands: [new RegExp(`^${BIN}kcadm\\.sh config credentials(?=.* --server http:\\/\\/(?:localhost|127\\.0\\.0\\.1):8080\\/?(?: |$))(?=.* --realm master(?: |$))(?=.* --user pruefer(?: |$))(?!.* --password)(?: --(?:server|realm|user) \\S+){3}$`, 'i')],
                    near: [
                        { match: /kcadm\.sh config credentials.* --password/i, output: '', note: 'Das würde klappen, aber dein Passwort stünde danach im Verlauf der Shell und kurz in der Prozessliste. Lass --password weg, dann wirst du gefragt.' },
                        { match: /kcadm\.sh config credentials/i, output: 'Required option not specified: --server, --realm oder --user prüfen', note: 'Der Unterbefehl stimmt. Es fehlt noch eine der drei Angaben, oder ein Wert passt nicht.' }
                    ],
                    hint: 'kcadm.sh config credentials, danach drei Optionen: --server, --realm und --user, jeweils mit ihrem Wert.',
                    hint2: 'kcadm.sh config credentials --server http://localhost:8080 --realm master --user … Der Name steht in der Aufgabe.',
                    deepDive: `### 1. tl;dr
\`kcadm.sh config credentials\` meldet dich an und merkt sich die Sitzung. Danach reichen kurze Befehle wie \`kcadm.sh get realms\`.
---
> **Tux-Ansage:** Ein Passwort in der Befehlszeile ist ein Passwort auf der Postkarte.
---
### 2. Deep Dive
Die Sitzung liegt in \`~/.keycloak/kcadm.config\`. Darin steht ein Token, also gehört die Datei nur dir. Nach dem Audit löschst du sie.

Für eine Prüfung reicht ein **Lesekonto**. In Keycloak sind das die Rollen \`view-realm\`, \`view-clients\`, \`view-users\` und \`view-events\`. Die Rolle \`admin\` brauchst du nicht, und du solltest sie auch nicht annehmen.`,
                    display: 'kcadm.sh config credentials --server http://localhost:8080 --realm master --user pruefer',
                    output: OUT.login,
                    note: 'Angemeldet. Ab jetzt arbeitet kcadm.sh mit deinem Lesekonto.'
                },
                {
                    id: 's11', type: 'cmd', xp: 25,
                    prompt: 'Welche Realms gibt es auf diesem Server?',
                    commands: [kcadm('get realms(?: --fields [\'"]?[a-z,]+[\'"]?)?')],
                    hint: 'Lesen heißt bei kcadm.sh get. Dahinter kommt das, was du lesen willst, in der Mehrzahl.',
                    hint2: 'kcadm.sh get und dahinter realms.',
                    deepDive: `### 1. tl;dr
\`kcadm.sh get realms\` listet alle Bereiche. **master** ist der eingebaute Bereich für die Verwaltung.
---
> **Tux-Ansage:** Im Heizungskeller vermietet man keine Wohnungen.
---
### 2. Deep Dive
Ohne Zusatz ist die Ausgabe sehr lang. Mit \`--fields\` wählst du aus:

\`\`\`
kcadm.sh get realms --fields realm,enabled
\`\`\`

Prüfpunkt: Kunden, Mitarbeitende und Anwendungen gehören in einen **eigenen** Realm, niemals in master. Konten aus master können alle anderen Realms verwalten. Hier ist das richtig gemacht, es gibt \`kundenportal\`.`,
                    display: 'kcadm.sh get realms --fields realm,enabled',
                    output: OUT.realms,
                    note: 'master ist für die Verwaltung da, kundenportal für die Kundschaft. Diese Trennung ist richtig.'
                },
                {
                    id: 's12', type: 'cmd', xp: 25,
                    prompt: 'Lies die Einstellungen des Realms kundenportal aus.',
                    commands: [kcadm('get realms\\/kundenportal(?: --fields \\S+)?')],
                    near: [
                        { match: kcadm('get realms? kundenportal'), output: 'Too many arguments', note: 'Realm und Name gehören zusammen, wie bei einem Pfad: mit Schrägstrich.' },
                        { match: kcadm('get (?:realms )?-r kundenportal'), output: '', note: 'Mit -r wählst du den Bereich für Clients und Konten. Den Realm selbst sprichst du wie einen Pfad an.' }
                    ],
                    hint: 'Wie eben, aber mit einem Schrägstrich und dem Namen des Realms dahinter.',
                    hint2: 'kcadm.sh get realms/ und direkt dahinter kundenportal.',
                    deepDive: `### 1. tl;dr
\`kcadm.sh get realms/<name>\` zeigt alle Einstellungen eines Realms als JSON. Das ist die ergiebigste Quelle im ganzen Audit.
---
> **Tux-Ansage:** Eine Seite JSON ersetzt zwanzig Klicks durch die Oberfläche.
---
### 2. Deep Dive
Diese Felder schaust du dir immer an:

- \`sslRequired\`: Wird Verschlüsselung verlangt?
- \`bruteForceProtected\`: Werden Rateversuche gebremst?
- \`passwordPolicy\`: Welche Regeln gelten für Passwörter? Fehlt das Feld, gibt es keine.
- \`eventsEnabled\`, \`adminEventsEnabled\`: Werden Anmeldungen und Änderungen gespeichert?

Für den Bericht speicherst du die Ausgabe als Beleg:

\`\`\`
kcadm.sh get realms/kundenportal > kundenportal.json
\`\`\``,
                    display: 'kcadm.sh get realms/kundenportal',
                    output: OUT.realm,
                    note: 'Hier stecken vier Befunde. Die nächsten Fragen gehen sie der Reihe nach durch.'
                },
                {
                    id: 's13', type: 'finding', xp: 50, ref: 's12',
                    prompt: 'bruteForceProtected steht auf false. Was bedeutet das für die Anmeldeseite?',
                    choices: [
                        'Die Anmeldeseite ist abgeschaltet.',
                        'Konten werden nach drei Versuchen für immer gesperrt.',
                        'Angreifer dürfen beliebig oft Passwörter raten, ohne gebremst zu werden.',
                        'Der Wert betrifft nur den Export von Daten.'
                    ],
                    correct: 2,
                    keywords: [['rate', 'erraten', 'durchprobier', 'ausprobier', 'beliebig', 'unbegrenzt', 'unendlich', 'brute', 'ungebremst', 'keine sperr', 'nicht gesperrt', 'fehlversuch']],
                    hint: 'Brute Force heißt: so lange probieren, bis es passt.',
                    hint2: 'Ohne den Schutz zählt niemand mit, wie oft ein falsches Passwort kommt.',
                    deepDive: `### 1. tl;dr
Der Schutz gegen Rateversuche ist aus. Das ist der **Standard** in Keycloak, und er ist für eine öffentliche Anmeldung zu schwach.
---
> **Tux-Ansage:** Ein Zahlenschloss ohne Zeitsperre ist nur eine Frage der Geduld.
---
### 2. Deep Dive
Du findest die Einstellung unter Realm settings, Security defenses, Brute force detection.

Schaltest du sie ein, gelten zunächst diese Standardwerte:

- **30** Fehlversuche, bis gebremst wird (\`failureFactor\`)
- danach **1 Minute** Wartezeit, steigend bis höchstens **15 Minuten**
- der Zähler springt nach **12 Stunden** ohne Fehler zurück

Gehärtet: Schutz an und die Schwelle deutlich senken, zum Beispiel auf 5 bis 10. Eine **dauerhafte** Sperre ist zweischneidig: Damit kann jeder fremde Konten mit Absicht aussperren.`,
                    finding: { level: 'BEFUND', text: '`bruteForceProtected` ist **false** (Standard). Passwörter lassen sich ungebremst durchprobieren. Maßnahme: einschalten und `failureFactor` von 30 auf 5 bis 10 senken.' }
                },
                {
                    id: 's14', type: 'finding', xp: 50, ref: 's12',
                    prompt: 'sslRequired steht auf none. Der Standard wäre external. Was ist das Problem?',
                    choices: [
                        'Es gibt keins, um TLS kümmert sich immer das Betriebssystem.',
                        'Keycloak akzeptiert Anmeldungen auch unverschlüsselt per HTTP, von überall her.',
                        'Das Zertifikat ist abgelaufen.',
                        'Die Anmeldung geht nur noch aus dem internen Netz.'
                    ],
                    correct: 1,
                    keywords: [['unverschluessel', 'http', 'mitles', 'klartext', 'ohne tls', 'ohne ssl', 'kein tls', 'kein ssl', 'keine verschluessel', 'abhoer', 'ohne verschluessel']],
                    hint: 'none heißt: nichts wird verlangt. Denk an den offenen Port 8080.',
                    hint2: 'Was sieht jemand im selben Netz, wenn ein Passwort ohne Verschlüsselung übertragen wird?',
                    deepDive: `### 1. tl;dr
Mit \`none\` verlangt Keycloak nie eine verschlüsselte Verbindung. Zusammen mit dem offenen Port 8080 gehen Passwörter lesbar durchs Netz.
---
> **Tux-Ansage:** Hier hat jemand den Standard mit eigener Hand schlechter gemacht. So etwas steht im Bericht oben.
---
### 2. Deep Dive
Es gibt drei Stufen:

- **external** (Standard): Ohne TLS geht es nur von privaten Adressen aus.
- **all**: TLS ist immer Pflicht, auch intern.
- **none**: TLS ist nie Pflicht. Laut Doku nur zum Ausprobieren gedacht.

Gehärtet ist **all**. Hinter einem Proxy klappt das nur, wenn Keycloak dessen Kopfzeilen auswertet (\`--proxy-headers xforwarded\`). Sonst hält es jede Anfrage für unverschlüsselt.`,
                    finding: { level: 'BEFUND', text: '`sslRequired` steht auf **none**, Standard ist `external`. Anmeldungen gehen auch unverschlüsselt. Maßnahme: auf `all` stellen, mindestens zurück auf `external`.' }
                },
                {
                    id: 's15', type: 'finding', xp: 50, ref: 's12',
                    prompt: 'Das Feld passwordPolicy fehlt ganz. Was folgt daraus?',
                    choices: [
                        'Keycloak nimmt jedes Passwort an, auch 123 oder ein einzelnes Zeichen.',
                        'Alle Konten haben noch kein Kennwort.',
                        'Es gilt automatisch die Vorgabe des Betriebssystems.',
                        'Die Kennwörter werden im Klartext gespeichert.'
                    ],
                    correct: 0,
                    keywords: [['jedes passwor', 'jedes kennwort', 'schwach', 'einfache passw', 'kurze passw', 'triviale', 'unsichere passw', 'keine regel', 'keine richtlinie', 'keine vorgabe', 'keine mindest', 'keine anforderung', 'keine passwor', '123', 'mindestlaenge']],
                    hint: 'policy heißt Richtlinie. Was gilt, wenn es keine gibt?',
                    hint2: 'Überleg, wie kurz ein Passwort hier sein dürfte.',
                    deepDive: `### 1. tl;dr
Ein neuer Realm hat **keine** Passwortregeln. Jedes noch so schwache Passwort geht durch, bis du selbst Regeln setzt.
---
> **Tux-Ansage:** Zusammen mit ungebremstem Raten ergibt das eine Einladung mit Wegbeschreibung.
---
### 2. Deep Dive
Regeln setzt du unter Authentication, Policies, Password policy. Sinnvoll sind:

- **Minimum length:** mindestens 12, für Admin-Konten mehr. Länge bringt mehr als Sonderzeichen.
- **Password blacklist:** sperrt bekannte Passwörter aus einer Liste.
- **Not username** und **Not email:** Der eigene Name taugt nicht als Passwort.

Nicht nötig ist ein erzwungener Wechsel alle 90 Tage. Er führt nur zu \`Sommer1\`, \`Sommer2\`, \`Sommer3\`.

Eine Falle: Neue Regeln gelten nur für neue Passwörter. Bestehende Konten brauchen die Aktion **Update password**.

Um das Speichern musst du dich nicht kümmern: Keycloak hasht Passwörter, im Standard mit Argon2.`,
                    finding: { level: 'BEFUND', text: 'Es gibt **keine Passwortrichtlinie** (Standard bei neuen Realms). Jedes Passwort wird angenommen. Maßnahme: Mindestlänge 12, Sperrliste bekannter Passwörter, bestehende Konten zum Wechsel auffordern.' }
                },
                {
                    id: 's16', type: 'finding', xp: 50, ref: 's12',
                    prompt: 'eventsEnabled und adminEventsEnabled stehen beide auf false. Was fehlt dir dadurch nach einem Einbruch?',
                    choices: [
                        'Die Sicherung der Datenbank.',
                        'Die Liste der installierten Pakete.',
                        'Die Möglichkeit, den Server neu zu starten.',
                        'Der Nachweis, wer sich wann angemeldet und wer welche Einstellung geändert hat.'
                    ],
                    correct: 3,
                    keywords: [['nachweis', 'protokoll', 'log', 'spur', 'wer sich', 'wer hat', 'wer was', 'nachvollzieh', 'aufzeichn', 'ereignis', 'audit', 'historie', 'beweis']],
                    hint: 'Events sind Ereignisse: Anmeldung, Fehlversuch, geänderte Rolle.',
                    hint2: 'Stell dir die erste Frage nach einem Vorfall vor: Wer war das, und wann?',
                    deepDive: `### 1. tl;dr
Keycloak speichert hier weder Anmeldungen noch Änderungen durch Admins. Nach einem Vorfall fehlt die Spur.
---
> **Tux-Ansage:** Ohne Aufzeichnung wird aus jeder Untersuchung ein Ratespiel.
---
### 2. Deep Dive
Es gibt zwei Arten:

- **User events:** Anmeldung, Fehlversuch, Abmeldung, Passwortwechsel.
- **Admin events:** jede Änderung über Konsole und API, etwa ein neuer Client oder eine neue Rolle.

Ganz blind bist du nicht: \`jboss-logging\` schreibt Fehlversuche ins Server-Log. Erfolgreiche Anmeldungen stehen dort im Standard nicht sichtbar.

Gehärtet: beides einschalten, eine Aufbewahrungsfrist setzen (Datenschutz mitdenken) und die Ereignisse an ein zentrales System schicken. Wer den Server übernimmt, kann sonst auch die Spuren löschen.`,
                    finding: { level: 'PRÜFEN', text: 'Weder **User events** noch **Admin events** werden gespeichert. Maßnahme: beide einschalten, Aufbewahrungsfrist festlegen, an die zentrale Protokollierung weiterleiten.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'Die Anwendungen',
            intro: 'Ein Client ist in Keycloak eine Anwendung, die sich Anmeldungen bestätigen lässt. Jede bringt eigene Einstellungen mit.',
            steps: [
                {
                    id: 's17', type: 'cmd', xp: 25,
                    prompt: 'Liste die Clients im Realm kundenportal auf. Den Realm gibst du mit -r an.',
                    commands: [
                        kcadm('get clients (?:-r|--target-realm) kundenportal(?: --fields [\'"]?[a-z,()*]+[\'"]?)?'),
                        kcadm('get clients --fields [\'"]?[a-z,()*]+[\'"]? (?:-r|--target-realm) kundenportal')
                    ],
                    near: [
                        { match: kcadm('get clients'), output: '', note: 'Ohne -r liest kcadm.sh aus dem Realm, an dem du angemeldet bist, also aus master. Gesucht ist kundenportal.' }
                    ],
                    hint: 'Wieder get, diesmal für clients. Dahinter -r und der Name des Realms.',
                    hint2: 'kcadm.sh get clients -r und dahinter kundenportal.',
                    deepDive: `### 1. tl;dr
\`kcadm.sh get clients -r <realm>\` listet alle Anwendungen eines Realms mit ihren Einstellungen.
---
> **Tux-Ansage:** Die Kette reißt am schwächsten Client, nicht am stärksten Server.
---
### 2. Deep Dive
Nur die wichtigen Felder holst du so:

\`\`\`
kcadm.sh get clients -r kundenportal \\
  --fields clientId,publicClient,redirectUris,directAccessGrantsEnabled
\`\`\`

Darauf achtest du:

- \`publicClient\`: true heißt, die Anwendung hat kein eigenes Geheimnis. Bei Apps im Browser ist das normal.
- \`redirectUris\`: Wohin darf Keycloak nach der Anmeldung zurückschicken?
- \`directAccessGrantsEnabled\`: Darf die Anwendung Passwörter selbst entgegennehmen?`,
                    display: 'kcadm.sh get clients -r kundenportal',
                    output: OUT.clients,
                    note: 'Drei Anwendungen. Zwei davon haben eine Einstellung, die dir auffallen sollte.'
                },
                {
                    id: 's18', type: 'finding', xp: 50, ref: 's17',
                    prompt: 'Bei portal-web steht bei redirectUris nur ein Stern. Was ist das Problem?',
                    choices: [
                        'Der Stern verlangsamt die Suche nach der richtigen Seite.',
                        'Die Anwendung kann sich nicht mehr abmelden.',
                        'Nach der Anmeldung wird auf jede beliebige Adresse zurückgeleitet, auch auf eine fremde Seite. Dort landet der Anmeldecode.',
                        'Kein Problem, der Realm ist ja geschützt.'
                    ],
                    correct: 2,
                    keywords: [['beliebig', 'jede adress', 'jede url', 'jede seite', 'jede domain', 'jede website', 'fremde', 'alle adress', 'alle url', 'alle seite', 'alles erlaubt', 'open redirect', 'angreifer', 'ueberallhin', 'abfang', 'abgreif', 'stehlen']],
                    hint: 'Der Stern ist ein Platzhalter. Wofür steht er bei Adressen?',
                    hint2: 'Ein Angreifer verschickt einen echten Anmelde-Link, bei dem nur das Ziel danach ihm gehört.',
                    deepDive: `### 1. tl;dr
Mit \`*\` schickt Keycloak den Anmeldecode an jede Adresse. Ein Angreifer baut einen Link zur **echten** Anmeldeseite, dessen Rückweg zu ihm führt.
---
> **Tux-Ansage:** Der Link ist echt, das Schloss im Browser ist echt, nur der Ausgang gehört dem Falschen.
---
### 2. Deep Dive
So läuft der Angriff:

1. Das Opfer klickt auf einen Link zu \`login.example.com\` und meldet sich ganz normal an.
2. Keycloak leitet zur Adresse aus dem Link weiter, zum Beispiel \`https://boese.example.net\`.
3. Im Link steckt ein Anmeldecode. Der Client ist öffentlich, also braucht der Angreifer kein weiteres Geheimnis, um ihn einzulösen.

Die Doku rät vom vollen Stern im Betrieb ausdrücklich ab. Richtig ist die genaue Adresse:

\`\`\`
https://portal.example.com/callback
\`\`\`

Zusätzlich verlangst du bei öffentlichen Clients **PKCE** (Methode S256). Das bindet den Code an den Browser, der die Anmeldung begonnen hat.`,
                    finding: { level: 'BEFUND', text: '`portal-web` erlaubt als Redirect-URI **`*`**. Anmeldecodes lassen sich an fremde Seiten umleiten. Maßnahme: genaue Adressen eintragen und PKCE mit S256 verlangen.' }
                },
                {
                    id: 's19', type: 'finding', xp: 50, ref: 's17',
                    prompt: 'Beim Client reporting steht directAccessGrantsEnabled auf true. Damit fragt die Anwendung das Passwort selbst ab und reicht es an Keycloak weiter. Warum ist das ungünstig?',
                    choices: [
                        'Berichte lassen sich dadurch nicht mehr drucken.',
                        'Die Anwendung bekommt das Passwort im Klartext zu sehen, und die Anmeldeseite mit zweitem Faktor wird umgangen.',
                        'Der Client braucht dann eine eigene Datenbank.',
                        'Das ist die empfohlene Einstellung für alle Clients.'
                    ],
                    correct: 1,
                    keywords: [['klartext', 'sieht das passw', 'passwort zu sehen', 'kennt das passw', 'bekommt das passw', 'passwort sieht', 'passwort mitles', 'passwort kenn', 'zweiter faktor', 'zweiten faktor', 'zweitem faktor', 'mfa', '2fa', 'umgeh', 'umgang', 'abgreif', 'anwendung hat das passw', 'passwoerter in der anwend']],
                    hint: 'Der Sinn einer zentralen Anmeldung ist, dass Anwendungen das Passwort nie anfassen.',
                    hint2: 'Wer das Passwort abfragt, der kennt es. Und wo bliebe die Abfrage des Einmalcodes?',
                    deepDive: `### 1. tl;dr
Mit Direct Access Grants nimmt die Anwendung das Passwort selbst entgegen. Wird sie übernommen, liest der Angreifer mit.
---
> **Tux-Ansage:** Zentrale Anmeldung heißt, dass nur einer das Passwort sieht. Nicht jeder, der höflich fragt.
---
### 2. Deep Dive
Der technische Name ist **Resource Owner Password Credentials Grant**. Die Neufassung OAuth 2.1 enthält ihn nicht mehr.

Zwei Nachteile:

- Die Anwendung wird zum lohnenden Ziel, weil dort Passwörter vorbeikommen.
- Weitere Prüfungen der Anmeldeseite, etwa ein Einmalcode oder ein Passkey, passen nicht in diesen Ablauf.

Die Alternativen:

- **Menschen melden sich an:** Standard Flow, also die Anmeldeseite von Keycloak.
- **Programme melden sich an:** Service Account mit eigenem Geheimnis (Client Credentials).

Vor dem Abschalten klärst du mit dem Team, ob noch ein alter Aufruf daran hängt. Deshalb steht hier PRÜFEN.`,
                    finding: { level: 'PRÜFEN', text: '`reporting` nutzt **Direct Access Grants**, die Anwendung sieht Passwörter im Klartext. Maßnahme: Nutzung klären, dann abschalten und auf Standard Flow oder Service Account umstellen.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Die Schlüsselträger',
            intro: 'Zum Schluss die Konten, die alles dürfen. Sie liegen im Realm master und tragen die Rolle admin.',
            steps: [
                {
                    id: 's20', type: 'cmd', xp: 25,
                    prompt: 'Wer hat im Realm master die Rolle admin? Der Pfad dafür ist roles/admin/users.',
                    commands: [
                        kcadm('get roles\\/admin\\/users (?:-r|--target-realm) master(?: --fields \\S+)?'),
                        kcadm('get roles\\/admin\\/users(?: --fields \\S+)?')
                    ],
                    hint: 'Wieder get, dann der Pfad aus der Aufgabe, dann -r mit dem Realm.',
                    hint2: 'kcadm.sh get roles/admin/users -r und dahinter master.',
                    deepDive: `### 1. tl;dr
\`kcadm.sh get roles/admin/users -r master\` nennt alle Konten mit Vollzugriff. Jedes davon muss einem Menschen gehören, der es wirklich braucht.
---
> **Tux-Ansage:** Zähl die Generalschlüssel, bevor du über Türen redest.
---
### 2. Deep Dive
Das Feld \`totp\` sagt, ob ein Einmalcode eingerichtet ist. Passkeys und Sicherheitsschlüssel erscheinen dort nicht, die findest du in den Anmeldedaten des Kontos.

Zu jedem Konto stellst du drei Fragen:

- Gehört es einer **Person**, die noch hier arbeitet?
- Hat es einen **zweiten Faktor**?
- Braucht es wirklich **alles**? Für einen einzelnen Realm reicht oft \`realm-admin\` in genau diesem Bereich.

Rollen können auch über Gruppen kommen. Dieser Befehl zeigt nur direkte Zuweisungen, schau also zusätzlich in \`roles/admin/groups\`.`,
                    display: 'kcadm.sh get roles/admin/users -r master',
                    output: OUT.admins,
                    note: 'Drei Konten mit Vollzugriff. Eines fällt aus der Reihe.'
                },
                {
                    id: 's21', type: 'finding', xp: 50, ref: 's20',
                    prompt: 'Zwei Konten gehören zu Personen, eines heißt nur admin. Was stimmt mit diesem Konto nicht?',
                    choices: [
                        'Es ist das temporäre Konto vom ersten Start, nie gelöscht und ohne zweiten Faktor.',
                        'Der Name ist zu kurz für Keycloak.',
                        'Es ist gesperrt und blockiert die anderen.',
                        'Es fehlt ein Profilbild.'
                    ],
                    correct: 0,
                    keywords: [['temporaer', 'bootstrap', 'nie geloescht', 'nicht geloescht', 'loeschen', 'zweiter faktor', 'zweiten faktor', 'kein totp', 'totp', 'mfa', '2fa', 'erster start', 'ersten start', 'keiner person', 'keine person', 'unpersoenlich', 'sammelkonto', 'geteilt']],
                    hint: 'Den Namen hast du schon gesehen, in der Unit-Datei. Und schau auf das Feld totp.',
                    hint2: 'Die Variable hieß KC_BOOTSTRAP_ADMIN_USERNAME. Wie lange sollte so ein Konto leben?',
                    deepDive: `### 1. tl;dr
\`admin\` ist das Konto vom ersten Start. Es sollte nach der Einrichtung verschwinden. Hier lebt es noch, ohne zweiten Faktor und mit bekanntem Passwort.
---
> **Tux-Ansage:** Provisorien halten am längsten, vor allem die mit Vollzugriff.
---
### 2. Deep Dive
Die Doku ist eindeutig: Dieses Konto ist **temporär**. Es soll nur so lange bestehen, bis dauerhafte und besser gesicherte Konten da sind.

Beim Aufräumen gilt die Reihenfolge:

1. Prüfen, dass sich mindestens zwei Personen mit eigenem Konto **und** zweitem Faktor anmelden können.
2. Erst dann \`admin\` löschen.

Und wenn sich doch jemand aussperrt? Dafür gibt es einen Rückweg direkt auf dem Server, bei gestopptem Keycloak:

\`\`\`
kc.sh bootstrap-admin user
\`\`\`

Niemand muss also ein Notfallkonto dauerhaft offen lassen.`,
                    finding: { level: 'BEFUND', text: 'Das **temporäre Bootstrap-Konto** `admin` ist noch aktiv und hat keinen zweiten Faktor. Maßnahme: löschen, sobald zwei persönliche Admin-Konten mit zweitem Faktor geprüft sind.' }
                }
            ]
        },
        {
            id: 't6',
            title: 'Bewertung',
            intro: '08:21 Uhr. Dein Konto läuft gleich ab. Jonas fragt: Wenn wir heute nur eine Sache schaffen, welche?',
            steps: [
                {
                    id: 's22', type: 'finding', xp: 100,
                    prompt: 'Über welches Konto führt der kürzeste Weg zur Übernahme aller Anwendungen?',
                    choices: ['mkraft', 'pruefer', 'tseidel', 'admin'],
                    correct: 3,
                    keywords: [['admin']],
                    hint: 'Bei welchem Konto kommen mehrere Befunde zusammen: Passwort, zweiter Faktor, Erreichbarkeit?',
                    hint2: 'Sein Passwort steht in der Unit-Datei.',
                    deepDive: `### 1. tl;dr
Beim Konto \`admin\` treffen sich vier Befunde: Passwort lesbar, kein zweiter Faktor, Konsole aus dem Internet erreichbar, kein Schutz vor Rateversuchen. Das ist Priorität 1.
---
> **Tux-Ansage:** Einzeln sind es Schwächen. Zusammen ist es ein Generalschlüssel mit Adressanhänger.
---
### 2. Deep Dive
Ein guter Bericht sortiert nach Wirkung und Aufwand:

**Heute**

- Konto \`admin\` ersetzen, Passwort aus der Unit entfernen.
- \`/admin/\` und \`/realms/master/\` im Proxy sperren, 8080 und 9000 nach außen schließen.

**Vor dem Umzug**

- \`start\` statt \`start-dev\`, \`sslRequired\` auf all.
- Redirect-URIs genau eintragen.
- Schutz vor Rateversuchen und Passwortregeln einschalten.
- Update auf die aktuelle Version.

**Danach**

- Events speichern und weiterleiten.
- Direct Access Grants ablösen.
---
### 3. Schaubild
\`\`\`
Unit-Datei --> Passwort von admin --+
Proxy /  ----> /admin/ offen -------+--> alle Realms, alle Anwendungen
kein zweiter Faktor ----------------+
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Priorität 1 ist das Konto **admin**: Passwort lesbar, kein zweiter Faktor, Konsole aus dem Internet erreichbar. Wer es hat, stellt sich für jede Anwendung eine gültige Anmeldung aus.' }
                }
            ]
        }
    ]
};
