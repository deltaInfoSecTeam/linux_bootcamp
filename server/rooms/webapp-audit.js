// Geführter Raum "Webapp-Audit: Mission Tagesgericht".
// Fiktive Anwendung, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
//
// Aufbau und Schritt-Arten wie in docker-audit.js (cmd, finding).
// Der gezeigte PHP-Code ist absichtlich unsicher, die sichere Fassung steht jeweils im Deep Dive.
// finding.level: BEFUND | PRÜFEN | OK – Härtung immer als Abweichung vom Standardwert beschreiben.

const OUT = {
    kopf: String.raw`HTTP/1.1 200 OK
Server: Apache/2.4.66 (Debian)
X-Powered-By: PHP/8.4.16
Content-Type: text/html; charset=UTF-8`,

    http: String.raw`HTTP/1.1 200 OK
Server: Apache/2.4.66 (Debian)
X-Powered-By: PHP/8.4.16
Content-Type: text/html; charset=UTF-8`,

    login: String.raw`HTTP/1.1 200 OK
Server: Apache/2.4.66 (Debian)
X-Powered-By: PHP/8.4.16
Set-Cookie: PHPSESSID=beispielwert; path=/
Cache-Control: no-store, no-cache, must-revalidate
Content-Type: text/html; charset=UTF-8`,

    vhost: String.raw`<VirtualHost *:80>
    ServerName kantine.example
    DocumentRoot /var/www/kantine
</VirtualHost>

<VirtualHost *:443>
    ServerName kantine.example
    DocumentRoot /var/www/kantine
    SSLEngine on
    SSLCertificateFile    /etc/ssl/certs/kantine.pem
    SSLCertificateKeyFile /etc/ssl/private/kantine.key

    <Directory /var/www/kantine>
        Options Indexes FollowSymLinks
        AllowOverride None
        Require all granted
    </Directory>
</VirtualHost>`,

    ls: String.raw`total 44
drwxr-xr-x 3 deploy   deploy   4096 Nov 12 09:14 .
drwxr-xr-x 4 root     root     4096 Oct 02 08:00 ..
-rw-r--r-- 1 deploy   deploy    212 Nov 12 09:02 .env
-rw-r--r-- 1 deploy   deploy   9120 Nov 10 16:40 composer.lock
-rw-r--r-- 1 deploy   deploy    388 Nov 03 11:21 db.php
-rw-r--r-- 1 deploy   deploy    611 Nov 12 09:10 hochladen.php
-rw-r--r-- 1 deploy   deploy   1904 Nov 10 16:38 index.php
-rw-r--r-- 1 deploy   deploy    934 Nov 05 10:27 login.php
-rw-r--r-- 1 deploy   deploy    402 Nov 11 14:55 suche.php
drwxr-xr-x 2 www-data www-data 4096 Nov 12 09:14 uploads`,

    env: String.raw`HTTP/1.1 200 OK
Server: Apache/2.4.66 (Debian)
Content-Length: 212`,

    fehler: String.raw`; display_errors
display_errors = On`,

    suche: String.raw`<?php
require 'db.php';

$name = $_GET['name'];

echo "<h2>Treffer für $name</h2>";

$sql = "SELECT name, preis FROM gerichte WHERE name = '$name'";
foreach ($db->query($sql) as $g) {
    echo "<li>" . $g['name'] . ": " . $g['preis'] . " Euro</li>";
}`,

    hochladen: String.raw`<?php
session_start();
if (!isset($_SESSION['user'])) {
    header('Location: /login.php');
    exit;
}

$bild = $_FILES['bild'];

if ($bild['type'] === 'image/jpeg') {
    move_uploaded_file($bild['tmp_name'], 'uploads/' . $bild['name']);
    echo 'Danke für das Foto!';
}`,

    dbUser: 'DB_USER=root',

    composer: String.raw`Found 1 security vulnerability advisory affecting 1 package:
Package:            twig/twig
Severity:           high
CVE:                CVE-2022-39261
Title:              Possibility to load a template outside a configured
                    directory when using the filesystem loader
Affected versions:  >=1.0.0,<1.44.7|>=2.0.0,<2.15.3|>=3.0.0,<3.4.3`
};

const URL = String.raw`["']?https:\/\/kantine\.example`;
const kopf = (pfad) => new RegExp(String.raw`^curl (?:-I|-sI|-Is|-s -I|-I -s|--head) ${URL}${pfad}["']?$`);
const KEIN_KOPF = { match: /^curl (?:-s )?["']?https?:\/\//, output: '<!DOCTYPE html>\n<html lang="de">\n…', note: 'So bekommst du den Inhalt der Seite. Hier geht es nur um die Kopfzeilen, dafür hat curl eine Option.' };

module.exports = {
    id: 'webapp-audit',
    title: 'Webapp-Audit: Mission Tagesgericht',
    summary: 'Die Bestellseite der Kantine soll am Montag live gehen. Sie sieht gut aus, aber hat jemand in den Code geschaut? Fünfzehn Minuten, echte Klassiker, zu jedem schlechten Beispiel das gute.',
    group: 'dienste',
    team: 'blue',
    nav: 'webapp',
    mission: 'tagesgericht',
    difficulty: 'Fortgeschritten',
    timeLimitMin: 15,
    host: 'app-host',
    user: 'pruefer',
    // ASCII-Banner für Raumliste und Einsatzbeschreibung, höchstens 60 Zeichen breit
    banner: String.raw`
██╗    ██╗███████╗██████╗  █████╗ ██████╗ ██████╗
██║    ██║██╔════╝██╔══██╗██╔══██╗██╔══██╗██╔══██╗
██║ █╗ ██║█████╗  ██████╔╝███████║██████╔╝██████╔╝
██║███╗██║██╔══╝  ██╔══██╗██╔══██║██╔═══╝ ██╔═══╝
╚███╔███╔╝███████╗██████╔╝██║  ██║██║     ██║
 ╚══╝╚══╝ ╚══════╝╚═════╝ ╚═╝  ╚═╝╚═╝     ╚═╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1612               [ DRINGEND ]  ║
╠═══════════════════════════════════════════════╣
║  Von       Nele, Kantinen-Team                ║
║  Betreff   Bestellseite geht Montag live      ║
║  Host      app-host                           ║
║  Doku      „zweimal getestet“                 ║
║  Auftrag   AUDIT // MISSION TAGESGERICHT      ║
╚═══════════════════════════════════════════════╝`,
    // Abschluss: Badge und Schluss-Banner, gespiegelt zum Banner am Anfang
    finale: {
        badge: 'Vorkoster',
        banner: String.raw`
██╗    ██╗███████╗██████╗  █████╗ ██████╗ ██████╗
██║    ██║██╔════╝██╔══██╗██╔══██╗██╔══██╗██╔══██╗
██║ █╗ ██║█████╗  ██████╔╝███████║██████╔╝██████╔╝
██║███╗██║██╔══╝  ██╔══██╗██╔══██║██╔═══╝ ██╔═══╝
╚███╔███╔╝███████╗██████╔╝██║  ██║██║     ██║
 ╚══╝╚══╝ ╚══════╝╚═════╝ ╚═╝  ╚═╝╚═╝     ╚═╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1612               [ ERLEDIGT ]  ║
╠═══════════════════════════════════════════════╣
║  An        Nele, Kantinen-Team                ║
║  Betreff   Prüfbericht Bestellseite           ║
║  Host      app-host                           ║
║  Status    Bericht übergeben                  ║
║  Auftrag   MISSION TAGESGERICHT // ERFÜLLT    ║
║  Badge     VORKOSTER                          ║
╚═══════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Freitag, 13:30 Uhr. Nele aus dem Kantinen-Team hat eine Bestellseite gebaut: Gericht suchen, Foto hochladen, Mittagessen reservieren. Am Montag soll sie live gehen.',
            'Die Seite läuft mit Apache, PHP und einer MariaDB. Nele schreibt: „Funktioniert alles, ich habe es zweimal getestet.“ Getestet hat sie allerdings nur, ob es Essen gibt.',
            'Eine Webanwendung ist angreifbar, sobald sie im Netz steht, denn jeder darf ihr etwas schicken. Du schaust deshalb erst von außen drauf und danach in Konfiguration und Code.'
        ],
        mission: 'Prüfe die Seite, bevor es andere tun: Kopfzeilen, Cookies, Webserver, PHP, Code, Datenbankkonto und fremde Pakete. Am Ende sagst du Nele, was vor Montag weg muss.',
        rules: [
            'Nur lesen: nichts ändern, nichts hochladen, keine Angriffe ausprobieren. Der Code verrät genug.',
            'Findest du Zugangsdaten, belegst du nur, dass sie erreichbar sind. Den Inhalt rufst du nicht ab.',
            'Die Anwendung liegt unter /var/www/kantine und heißt im Netz https://kantine.example.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Von außen',
            intro: 'Zuerst siehst du, was jeder Besucher sieht. Dafür reicht curl.',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Welche Kopfzeilen schickt https://kantine.example mit? Der Inhalt der Seite interessiert noch nicht.',
                    commands: [kopf(String.raw`\/?`)],
                    near: [KEIN_KOPF],
                    hint: 'curl kann nur den Kopf der Antwort holen. Die Option ist ein großer Buchstabe.',
                    hint2: 'curl -I und dahinter die Adresse.',
                    deepDive: `### 1. tl;dr
\`curl -I\` holt nur die Kopfzeilen einer Antwort. Darin steht oft mehr, als der Betreiber verraten wollte.
---
> **Tux-Ansage:** Bevor du die Tür aufmachst, lies das Klingelschild.
---
### 2. Deep Dive
Jede Antwort eines Webservers hat zwei Teile: den Kopf mit Angaben zur Antwort und den Inhalt, also die Seite. Der Browser zeigt dir nur den Inhalt.

Interessant sind im Kopf vor allem:

- **Server** und **X-Powered-By**: womit die Seite läuft.
- **Set-Cookie**: wie sie sich Besucher merkt.
- **Location**: wohin sie weiterleitet.`,
                    display: 'curl -I https://kantine.example/',
                    output: OUT.kopf,
                    note: 'Vier Zeilen, zwei davon sind recht gesprächig.'
                },
                {
                    id: 's2', type: 'finding', xp: 50, ref: 's1',
                    prompt: 'Was geben diese Kopfzeilen unnötig preis?',
                    choices: [
                        'Die genauen Versionen von Webserver und PHP.',
                        'Das Passwort der Datenbank.',
                        'Die Namen aller Besucher.',
                        'Nichts, ohne diese Angaben könnte kein Browser die Seite anzeigen.'
                    ],
                    correct: 0,
                    keywords: [['version', '2.4', '8.4', 'x-powered', 'softwarestand']],
                    hint: 'Lies die Zeilen Server und X-Powered-By bis zum Ende.',
                    hint2: 'Die Zahlen hinter Apache und PHP.',
                    deepDive: `### 1. tl;dr
Apache und PHP nennen ihre genaue Version. Das ist im Standard so und lässt sich abschalten.
---
> **Tux-Ansage:** Niemand muss wissen, welches Schloss du hast. Am wenigsten die mit dem Dietrich.
---
### 2. Deep Dive
Mit der Version sucht ein Angreifer gezielt nach bekannten Lücken.

- [ SCHLECHT ] \`expose_php = On\` (Standard)
- [ GUT ] \`expose_php = Off\` in der php.ini
- [ SCHLECHT ] \`ServerTokens OS\` (Standard bei Debian)
- [ GUT ] \`ServerTokens Prod\` in der Apache-Konfiguration, dann steht dort nur noch \`Apache\`

Das macht die Seite nicht sicherer gebaut, nur weniger geschwätzig. Updates ersetzt es nicht. Deshalb PRÜFEN und nicht BEFUND.`,
                    finding: { level: 'PRÜFEN', text: 'Apache und PHP nennen ihre **genaue Version** (Standard). Maßnahme: `expose_php = Off` und `ServerTokens Prod`.' }
                },
                {
                    id: 's3', type: 'cmd', xp: 25,
                    prompt: 'Und was passiert, wenn jemand die Seite ohne Verschlüsselung aufruft, also mit http statt https?',
                    commands: [/^curl (?:-I|-sI|-Is|-s -I|-I -s|--head) ["']?(?:http:\/\/)?kantine\.example\/?["']?$/],
                    near: [
                        { match: /^curl .*https:/, output: OUT.kopf, note: 'Das war wieder die verschlüsselte Adresse. Lass das s weg.' },
                        KEIN_KOPF
                    ],
                    hint: 'Derselbe Befehl wie eben, nur mit anderer Adresse.',
                    hint2: 'curl -I http://kantine.example/',
                    deepDive: `### 1. tl;dr
Wer eine Adresse ohne https aufruft, muss sofort umgeleitet werden. Das prüfst du mit genau einem Aufruf.
---
> **Tux-Ansage:** Eine Haustür mit drei Schlössern bringt wenig, wenn daneben das Gartentor offen steht.
---
### 2. Deep Dive
Die erste Zeile der Antwort ist die wichtigste:

- **301** oder **308** mit \`Location: https://…\`: Der Server leitet dauerhaft um. So soll es sein.
- **200**: Der Server liefert die Seite unverschlüsselt aus.`,
                    display: 'curl -I http://kantine.example/',
                    output: OUT.http,
                    note: 'Schau auf die erste Zeile.'
                },
                {
                    id: 's4', type: 'finding', xp: 50, ref: 's3',
                    prompt: 'Wie bewertest du diese Antwort?',
                    choices: [
                        'Alles gut, 200 bedeutet, dass die Verbindung sicher ist.',
                        'Die Seite ist abgestürzt.',
                        'Die Seite wird unverschlüsselt ausgeliefert, statt auf https umzuleiten.',
                        'Der Server braucht mehr Arbeitsspeicher.'
                    ],
                    correct: 2,
                    keywords: [['umleit', 'weiterleit', 'redirect', '301', '308', 'unverschluessel', 'klartext', 'nicht verschluessel', 'ohne verschluessel']],
                    hint: 'Welche Zahl hättest du bei einer Umleitung erwartet?',
                    hint2: '301 fehlt. Der Server antwortet einfach.',
                    deepDive: `### 1. tl;dr
Über http kommt die Seite im Klartext. Wer sich so anmeldet, schickt sein Passwort lesbar durchs Netz.
---
> **Tux-Ansage:** HTTP ist eine Postkarte. Schreib da kein Passwort drauf.
---
### 2. Deep Dive
Webserver leiten im Standard nicht um, das muss man einrichten:

- [ SCHLECHT ] Der Block für Port 80 liefert dieselbe Seite aus wie der für 443
- [ GUT ] Im Block für Port 80 steht statt des DocumentRoot nur \`Redirect permanent / https://kantine.example/\`

Dazu gehört die Kopfzeile \`Strict-Transport-Security\`. Damit merkt sich der Browser, dass er diese Seite nur noch verschlüsselt aufrufen darf. Erst einschalten, wenn https sicher läuft.`,
                    finding: { level: 'BEFUND', text: 'Die Seite antwortet auch **unverschlüsselt über http**. Maßnahme: Port 80 dauerhaft auf https umleiten, danach `Strict-Transport-Security` setzen.' }
                },
                {
                    id: 's5', type: 'cmd', xp: 25,
                    prompt: 'Nach dem Anmelden merkt sich die Seite den Besucher mit einem Cookie. Hol dir die Kopfzeilen von https://kantine.example/login.php.',
                    commands: [kopf(String.raw`\/login\.php`)],
                    near: [KEIN_KOPF],
                    hint: 'Wieder nur die Kopfzeilen, diesmal von der Anmeldeseite.',
                    hint2: 'curl -I https://kantine.example/login.php',
                    deepDive: `### 1. tl;dr
Die Zeile \`Set-Cookie\` zeigt, wie gut der Ausweis des Besuchers geschützt ist.
---
> **Tux-Ansage:** Der Cookie ist das Bändchen am Handgelenk. Wer deins trägt, ist du.
---
### 2. Deep Dive
Nach dem Anmelden bekommt der Browser eine lange Zufallszahl, die Sitzungsnummer. Bei PHP heißt der Cookie \`PHPSESSID\`. Der Browser schickt ihn bei jedem Klick mit, und die Seite weiß, wer du bist.

Wer diesen Cookie stiehlt, braucht kein Passwort mehr.`,
                    display: 'curl -I https://kantine.example/login.php',
                    output: OUT.login,
                    note: 'Die Zeile Set-Cookie ist auffällig kurz.'
                },
                {
                    id: 's6', type: 'finding', xp: 50, ref: 's5',
                    prompt: 'Was fehlt dem Sitzungs-Cookie?',
                    choices: [
                        'Ein kürzerer Name.',
                        'Die Schutzangaben Secure, HttpOnly und SameSite.',
                        'Das Passwort des Benutzers.',
                        'Eine zweite Sitzungsnummer als Reserve.'
                    ],
                    correct: 1,
                    keywords: [['secure', 'httponly', 'http-only', 'http only', 'samesite', 'same-site', 'flag', 'attribut']],
                    hint: 'Hinter path=/ könnten noch drei Angaben stehen.',
                    hint2: 'Eine sorgt für https, eine sperrt JavaScript aus, eine bremst fremde Seiten.',
                    deepDive: `### 1. tl;dr
Dem Cookie fehlen drei Schutzangaben. PHP setzt sie im Standard nicht.
---
> **Tux-Ansage:** Drei Wörter in der php.ini, und das Bändchen lässt sich nicht mehr so leicht abziehen.
---
### 2. Deep Dive
- **Secure**: Der Cookie reist nur über https.
- **HttpOnly**: JavaScript kann ihn nicht lesen. Das hilft, wenn jemand fremden Code in die Seite schmuggelt.
- **SameSite=Lax**: Fremde Seiten können ihn nicht bei versteckten Anfragen mitschicken lassen.

\`\`\`
[ SCHLECHT ]  Set-Cookie: PHPSESSID=…; path=/
[ GUT ]       Set-Cookie: PHPSESSID=…; path=/; secure; HttpOnly; SameSite=Lax
\`\`\`

In der php.ini heißen sie \`session.cookie_secure\`, \`session.cookie_httponly\` und \`session.cookie_samesite\`. Alle drei sind im Standard aus oder leer.`,
                    finding: { level: 'BEFUND', text: 'Dem Sitzungs-Cookie fehlen **Secure, HttpOnly und SameSite** (PHP-Standard). Maßnahme: alle drei in der php.ini setzen.' }
                }
            ]
        },
        {
            id: 't2',
            title: 'Webserver und Dateien',
            intro: 'Jetzt auf den Server. Was liefert Apache aus, und was liegt in diesem Ordner?',
            steps: [
                {
                    id: 's7', type: 'cmd', xp: 25,
                    prompt: 'Zeig die Apache-Konfiguration der Seite: /etc/apache2/sites-enabled/kantine.conf',
                    commands: [/^(?:cat|less|more) \/etc\/apache2\/sites-enabled\/kantine\.conf$/],
                    hint: 'Eine Datei einfach anzeigen. Der Pfad steht in der Aufgabe.',
                    hint2: 'cat und der volle Pfad.',
                    deepDive: `### 1. tl;dr
In dieser Datei steht, welchen Ordner Apache ins Netz stellt und was dort erlaubt ist.
---
> **Tux-Ansage:** DocumentRoot ist das Schaufenster. Schau nach, was du reingelegt hast.
---
### 2. Deep Dive
Zwei Zeilen sind entscheidend:

- **DocumentRoot**: Alles in diesem Ordner ist von außen abrufbar, solange nichts anderes geregelt ist.
- **Options**: Was Apache in dem Ordner tun darf.

Aktive Seiten liegen bei Debian unter \`sites-enabled\`, vorbereitete unter \`sites-available\`.`,
                    display: 'cat /etc/apache2/sites-enabled/kantine.conf',
                    output: OUT.vhost,
                    note: 'Merk dir den DocumentRoot, den brauchst du gleich. Und sieh dir die Zeile Options an.'
                },
                {
                    id: 's8', type: 'finding', xp: 50, ref: 's7',
                    prompt: 'Welches Wort in der Zeile Options ist hier das Problem?',
                    choices: [
                        'FollowSymLinks: Damit ist die Verschlüsselung aus.',
                        'Options selbst: Die Zeile ist immer verboten.',
                        'Keins, beide sind für PHP Pflicht.',
                        'Indexes: Liegt in einem Ordner keine Startseite, zeigt Apache alle Dateien darin an.'
                    ],
                    correct: 3,
                    keywords: [['indexes', 'index', 'auflist', 'verzeichnislist', 'directory listing', 'inhaltsverzeichnis']],
                    hint: 'Was zeigt Apache, wenn jemand den Ordner uploads aufruft und dort keine index-Datei liegt?',
                    hint2: 'Das gesuchte Wort klingt nach Inhaltsverzeichnis.',
                    deepDive: `### 1. tl;dr
\`Indexes\` erlaubt Dateilisten. Unter \`/uploads/\` sieht dann jeder alle hochgeladenen Dateien.
---
> **Tux-Ansage:** Ein Inhaltsverzeichnis ist praktisch. Vor allem für Leute, die etwas suchen, das ihnen nicht gehört.
---
### 2. Deep Dive
- [ SCHLECHT ] \`Options Indexes FollowSymLinks\`
- [ GUT ] \`Options FollowSymLinks\`

Apache selbst lässt \`Indexes\` seit Version 2.4 im Standard weg. Debian schaltet es für \`/var/www\` in der mitgelieferten Konfiguration aber ein. Wer Vorlagen übernimmt, übernimmt auch das.

Von außen erkennst du eine Dateiliste an der Überschrift „Index of /…“.`,
                    finding: { level: 'BEFUND', text: '`Options Indexes` erlaubt **Dateilisten**, zum Beispiel für den Ordner `uploads`. Maßnahme: `Indexes` entfernen.' }
                },
                {
                    id: 's9', type: 'cmd', xp: 25,
                    prompt: 'Was liegt im DocumentRoot? Zeig alle Dateien mit Rechten, auch die versteckten.',
                    commands: [/^ls (?:-la|-al|-lah|-alh|-l -a|-a -l|-lA|-Al) \/var\/www\/kantine\/?$/],
                    near: [
                        { match: /^ls (?:-l |-lh )?\/var\/www\/kantine\/?$/, output: 'composer.lock  db.php  hochladen.php  index.php  login.php  suche.php  uploads', note: 'Versteckte Dateien fehlen noch. Sie beginnen mit einem Punkt, und genau die sind spannend.' },
                        { match: /^ls (?:-la|-al)$/, output: '.  ..', note: 'Das ist dein eigener Ordner. Gib den Pfad der Anwendung mit an.' }
                    ],
                    hint: 'ls mit zwei Optionen: eine für die lange Ansicht, eine für alle Dateien.',
                    hint2: 'ls -la und dahinter /var/www/kantine',
                    deepDive: `### 1. tl;dr
\`ls -la\` zeigt auch Dateien, deren Name mit einem Punkt beginnt. Diese vergisst man beim Aufräumen am liebsten.
---
> **Tux-Ansage:** Versteckt heißt nur, dass du es nicht siehst. Der Webserver sieht es.
---
### 2. Deep Dive
Drei Fragen helfen beim Lesen:

- **Was gehört hier nicht hin?** Sicherungen, Zugangsdaten, Notizen.
- **Wer darf schreiben?** Am besten nur das Konto, das die Anwendung aufspielt, hier \`deploy\`.
- **Wo darf der Webserver schreiben?** Nur dort, wo es sein muss. Hier ist das \`uploads\`, es gehört \`www-data\`.`,
                    display: 'ls -la /var/www/kantine',
                    output: OUT.ls,
                    note: 'Du erinnerst dich: Dieser Ordner ist das Schaufenster.'
                },
                {
                    id: 's10', type: 'finding', xp: 50, ref: 's9',
                    prompt: 'Welche Datei hat in diesem Ordner nichts zu suchen?',
                    choices: [
                        'Die Datei index.php, sie verrät die Startseite.',
                        'Die Datei .env, dort stehen Zugangsdaten, und Apache liefert sie als Text aus.',
                        'Die Datei suche.php, Suchen sind grundsätzlich verboten.',
                        'Der Ordner uploads, Ordner darf es hier nicht geben.'
                    ],
                    correct: 1,
                    keywords: [['.env', 'env-datei', 'env datei', 'zugangsdaten', 'umgebungsdatei']],
                    hint: 'Eine Datei beginnt mit einem Punkt.',
                    hint2: 'Darin stehen üblicherweise Datenbankname, Benutzer und Passwort.',
                    deepDive: `### 1. tl;dr
Die \`.env\` enthält Zugangsdaten und liegt im Ordner, den Apache ins Netz stellt. Dazu dürfen sie alle Konten auf dem Server lesen.
---
> **Tux-Ansage:** Den Tresorschlüssel legt man nicht ins Schaufenster. Auch nicht mit einem Punkt davor.
---
### 2. Deep Dive
PHP-Dateien führt der Server aus, der Besucher sieht nur das Ergebnis. Eine \`.env\` ist aber einfacher Text und kommt genau so beim Besucher an.

\`\`\`
[ SCHLECHT ]                    [ GUT ]
/var/www/kantine/  <- im Netz   /var/www/kantine/
  .env                            .env
  index.php                       public/   <- im Netz
                                    index.php
\`\`\`

Im guten Beispiel zeigt DocumentRoot auf \`public\`. Alles daneben ist von außen nicht mehr erreichbar.

Dazu die Rechte: 644 heißt, jeder auf dem Server liest mit. Gut ist 640 mit Eigentümer \`deploy\` und Gruppe \`www-data\`.`,
                    finding: { level: 'BEFUND', text: 'Die **.env mit Zugangsdaten** liegt im DocumentRoot und ist mit 644 für alle Konten lesbar. Maßnahme: DocumentRoot auf einen Unterordner `public` legen, Rechte auf 640.' }
                },
                {
                    id: 's11', type: 'cmd', xp: 25,
                    prompt: 'Belege es von außen: Ist https://kantine.example/.env abrufbar? Den Inhalt holst du dabei nicht.',
                    commands: [kopf(String.raw`\/\.env`)],
                    near: [{ match: /^curl (?:-s )?["']?https?:\/\/kantine\.example\/\.env/, output: '', note: 'Stopp, damit landen die Zugangsdaten auf deinem Bildschirm und in deinem Protokoll. Für den Beleg reichen die Kopfzeilen.' }],
                    hint: 'Für den Beweis genügt die erste Zeile der Antwort.',
                    hint2: 'Wieder curl -I, diesmal mit /.env am Ende.',
                    deepDive: `### 1. tl;dr
\`200 OK\` beweist: Die Datei ist für jeden abrufbar. Mehr brauchst du nicht.
---
> **Tux-Ansage:** Wer prüft, zeigt auf die offene Tür. Er räumt nicht zur Probe die Wohnung aus.
---
### 2. Deep Dive
Ein guter Beleg enthält keine Geheimnisse. Was du nicht abrufst, kann aus deinem Bericht auch nicht verloren gehen.

Bei einer sauberen Seite stünde hier **404** oder **403**.

Automatische Suchläufe klopfen das ganze Netz ständig nach \`/.env\` ab. War die Datei schon einmal erreichbar, gelten alle Passwörter darin als bekannt. Verschieben allein genügt dann nicht, sie müssen **neu vergeben** werden.`,
                    display: 'curl -I https://kantine.example/.env',
                    output: OUT.env,
                    note: '200, und 212 Bytes liegen bereit. Beleg gesichert, Inhalt nicht angefasst.'
                }
            ]
        },
        {
            id: 't3',
            title: 'PHP-Einstellungen',
            intro: 'PHP bringt viele Schalter mit. Einer davon entscheidet, was Besucher bei einem Fehler sehen.',
            steps: [
                {
                    id: 's12', type: 'cmd', xp: 25,
                    prompt: 'Such in /etc/php/8.4/apache2/php.ini nach der Einstellung display_errors.',
                    commands: [/^grep (?:-[inE]+ )*["']?\^?display_errors["']? \/etc\/php\/8\.4\/apache2\/php\.ini$/],
                    near: [{ match: /^php -i/, output: 'display_errors => Off => Off', note: 'Vorsicht, Falle: php -i zeigt die Einstellungen für die Kommandozeile. Apache hat eine eigene php.ini, und die steht in der Aufgabe.' }],
                    hint: 'grep sucht ein Wort in einer Datei. Erst das Wort, dann der Pfad.',
                    hint2: 'grep display_errors und der Pfad aus der Aufgabe.',
                    deepDive: `### 1. tl;dr
Für PHP im Webserver zählt die php.ini im Ordner \`apache2\`, nicht die für die Kommandozeile.
---
> **Tux-Ansage:** Zwei Dateien, gleicher Name, verschiedene Wahrheit. Willkommen bei PHP.
---
### 2. Deep Dive
Debian legt je Einsatzort eine eigene Datei an:

- \`/etc/php/8.4/cli/php.ini\` für die Kommandozeile
- \`/etc/php/8.4/apache2/php.ini\` für Apache
- \`/etc/php/8.4/fpm/php.ini\` für PHP-FPM

\`php -i\` im Terminal liest die erste. Wer nur dort nachsieht, bescheinigt unter Umständen die falsche Einstellung.

Zeilen mit einem Semikolon am Anfang sind Kommentare und gelten nicht.`,
                    display: 'grep display_errors /etc/php/8.4/apache2/php.ini',
                    output: OUT.fehler,
                    note: 'Die erste Zeile ist ein Kommentar. Die zweite gilt.'
                },
                {
                    id: 's13', type: 'finding', xp: 50, ref: 's12',
                    prompt: 'Was bedeutet das für die Besucher der Seite?',
                    choices: [
                        'Bei einem Fehler sehen sie die Fehlermeldung von PHP, mit Dateipfaden und Einzelheiten zur Datenbank.',
                        'Sie können keine Fotos mehr ansehen.',
                        'Die Seite repariert Fehler von selbst.',
                        'Sie bekommen Fehler per E-Mail geschickt.'
                    ],
                    correct: 0,
                    keywords: [['fehler', 'error'], ['seh', 'sieh', 'zeig', 'pfad', 'preis', 'verrat', 'verraet', 'sichtbar', 'ausgegeb', 'angezeigt', 'einzelheit', 'details']],
                    hint: 'Übersetze display_errors ins Deutsche.',
                    hint2: 'Fehler anzeigen, und zwar jedem.',
                    deepDive: `### 1. tl;dr
Fehlermeldungen gehören ins Protokoll und nicht auf die Seite.
---
> **Tux-Ansage:** Für dich ist die Fehlermeldung eine Hilfe. Für den Angreifer auch.
---
### 2. Deep Dive
Eine Meldung wie „SQL-Fehler in /var/www/kantine/suche.php, Zeile 8“ verrät Pfad, Datei und dass hier eine Datenbank hängt.

\`\`\`
[ SCHLECHT ]  display_errors = On
[ GUT ]       display_errors = Off
              log_errors = On
\`\`\`

Die mitgelieferte php.ini von Debian steht schon richtig auf Off. Hier hat es also jemand zum Testen eingeschaltet und vergessen. Fehlt die Zeile ganz, zeigt PHP Fehler übrigens an.`,
                    finding: { level: 'BEFUND', text: '`display_errors` steht auf On, **Fehlermeldungen** landen beim Besucher (Debian-Vorgabe: Off). Maßnahme: `display_errors = Off`, `log_errors = On`.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'Blick in den Code',
            intro: 'Keine Angst, die Dateien sind kurz. Frag dich bei jeder Zeile: Woher kommt dieser Wert, und wo landet er?',
            steps: [
                {
                    id: 's14', type: 'cmd', xp: 25,
                    prompt: 'Zeig den Code der Suche: /var/www/kantine/suche.php',
                    commands: [/^(?:cat|less|more) \/var\/www\/kantine\/suche\.php$/],
                    hint: 'Eine Textdatei wie jede andere.',
                    hint2: 'cat und der Pfad aus der Aufgabe.',
                    deepDive: `### 1. tl;dr
\`$_GET['name']\` kommt direkt aus der Adresszeile. Dort kann jeder alles hineinschreiben.
---
> **Tux-Ansage:** Alles, was vom Besucher kommt, ist eine Behauptung. Behandle es auch so.
---
### 2. Deep Dive
Ruft jemand \`suche.php?name=Suppe\` auf, steht in \`$name\` das Wort Suppe. Verfolge \`$name\` durch die Datei. Der Wert landet an zwei Stellen:

- in der **Ausgabe**, also in der Seite,
- in der **Abfrage** an die Datenbank.

Beide Stellen brauchen einen eigenen Schutz. Genau das sind die nächsten zwei Fragen.`,
                    display: 'cat /var/www/kantine/suche.php',
                    output: OUT.suche,
                    note: 'Verfolge die Variable $name. Sie taucht an zwei Stellen wieder auf.'
                },
                {
                    id: 's15', type: 'finding', xp: 50, ref: 's14',
                    prompt: 'Schau auf die Zeile mit $sql. Was ist daran gefährlich?',
                    choices: [
                        'SELECT ist veraltet und sollte READ heißen.',
                        'Die Abfrage ist zu kurz.',
                        'Die Eingabe wird direkt in die Abfrage geklebt, so können Besucher eigene Datenbankbefehle einschleusen.',
                        'Preise dürfen nicht in einer Datenbank stehen.'
                    ],
                    correct: 2,
                    keywords: [['sql-inj', 'sql inj', 'sqli', 'injection', 'injektion', 'einschleus', 'eingabe', 'ungeprueft', 'ungefiltert', 'prepared']],
                    hint: 'Was passiert, wenn in $name selbst ein Hochkomma steht?',
                    hint2: 'Der bekannteste Angriff auf Datenbanken, auf Englisch „Einspritzung“.',
                    deepDive: `### 1. tl;dr
Das ist eine **SQL-Injection**. Die Eingabe wird Teil des Befehls. Die Lösung heißt Prepared Statement.
---
> **Tux-Ansage:** Wer Bestellzettel ungelesen in die Küche reicht, darf sich über die Bestellung nicht wundern.
---
### 2. Deep Dive
Ein Hochkomma in der Eingabe beendet den Text zu früh. Alles danach liest die Datenbank als Befehl.

\`\`\`
[ SCHLECHT ]
$sql = "SELECT … WHERE name = '$name'";
$db->query($sql);

[ GUT ]
$abfrage = $db->prepare("SELECT … WHERE name = ?");
$abfrage->execute([$name]);
\`\`\`

Beim guten Beispiel bekommt die Datenbank zuerst den Befehl mit einer Lücke und danach den Wert. Der Wert bleibt ein Wert, egal was darin steht.

Sonderzeichen von Hand herauszufiltern reicht nicht, irgendein Zeichen vergisst man immer.`,
                    finding: { level: 'BEFUND', text: '`suche.php` klebt die Eingabe in die Abfrage: **SQL-Injection** ohne Anmeldung. Maßnahme: Prepared Statements in der ganzen Anwendung.' }
                },
                {
                    id: 's16', type: 'finding', xp: 50, ref: 's14',
                    prompt: 'Und jetzt die Zeile mit der Überschrift „Treffer für …“. Was kann dort passieren?',
                    choices: [
                        'Die Überschrift ist für Suchmaschinen zu lang.',
                        'Der Name wird falsch sortiert.',
                        'Der Server verschickt den Namen per E-Mail.',
                        'Fremdes JavaScript in der Eingabe landet in der Seite und läuft im Browser des Opfers.'
                    ],
                    correct: 3,
                    keywords: [['xss', 'cross-site', 'cross site', 'javascript', 'script', 'htmlspecialchars', 'html-code', 'html code', 'schadcode']],
                    hint: 'Was, wenn die Eingabe kein Gericht ist, sondern ein Stück HTML?',
                    hint2: 'Die Lücke hat drei Buchstaben und beginnt mit X.',
                    deepDive: `### 1. tl;dr
Das ist **Cross-Site-Scripting**, kurz XSS. Eingaben müssen vor der Ausgabe entschärft werden.
---
> **Tux-Ansage:** Erst den Browser fragen lassen, ob das Text ist. Er hält sonst alles für eine Anweisung.
---
### 2. Deep Dive
Der Angreifer schickt dem Opfer einen Link, in dem hinter \`name=\` ein Stück JavaScript steht. Klickt das Opfer, läuft es in dessen Browser, mit dessen Anmeldung.

\`\`\`
[ SCHLECHT ]
echo "<h2>Treffer für $name</h2>";

[ GUT ]
$sicher = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
echo "<h2>Treffer für $sicher</h2>";
\`\`\`

\`htmlspecialchars\` macht aus \`<\` ein \`&lt;\`. Der Browser zeigt das Zeichen dann an, statt es auszuführen.

Hier greifen zwei Befunde ineinander: Weil dem Cookie \`HttpOnly\` fehlt, könnte der fremde Code ihn auslesen.

Auch die Namen aus der Datenbank gehören entschärft. Sie hat ja auch einmal jemand eingetippt.`,
                    finding: { level: 'BEFUND', text: '`suche.php` gibt die Eingabe ungeschützt aus: **Cross-Site-Scripting**. Zusammen mit dem Cookie ohne HttpOnly lassen sich Sitzungen stehlen. Maßnahme: `htmlspecialchars` bei jeder Ausgabe.' }
                },
                {
                    id: 's17', type: 'cmd', xp: 25,
                    prompt: 'Angemeldete Gäste dürfen Fotos vom Essen hochladen. Zeig den Code dazu: /var/www/kantine/hochladen.php',
                    commands: [/^(?:cat|less|more) \/var\/www\/kantine\/hochladen\.php$/],
                    hint: 'Derselbe Weg wie bei der Suche.',
                    hint2: 'cat und der Pfad aus der Aufgabe.',
                    deepDive: `### 1. tl;dr
Beim Hochladen kommen drei Dinge vom Besucher: der Inhalt, der Dateiname und die Angabe, was für eine Datei es ist.
---
> **Tux-Ansage:** „Ist ein Foto, ehrlich!“, sagte die Datei mit der Endung php.
---
### 2. Deep Dive
Zuerst das Gute: Ohne Anmeldung geht nichts, danach kommt sofort \`exit\`. Das \`exit\` wird gern vergessen, dann läuft der Rest trotz Umleitung weiter.

Jetzt die zwei Fragen für jeden Upload:

- **Wie** wird geprüft, dass es ein Bild ist?
- **Wo** und unter **welchem Namen** landet es?`,
                    display: 'cat /var/www/kantine/hochladen.php',
                    output: OUT.hochladen,
                    note: 'Die Anmeldung wird geprüft, gut. Und die Datei?'
                },
                {
                    id: 's18', type: 'finding', xp: 50, ref: 's17',
                    prompt: 'Was kann ein angemeldeter Gast hier anrichten?',
                    choices: [
                        'Nichts, die Prüfung auf image/jpeg ist fälschungssicher.',
                        'Er kann eine PHP-Datei hochladen, sie danach aufrufen und so eigenen Code auf dem Server ausführen.',
                        'Er kann nur sehr schöne Fotos hochladen.',
                        'Er wird automatisch abgemeldet.'
                    ],
                    correct: 1,
                    keywords: [['php-datei', 'php datei', 'php-skript', 'php-code', 'php code', '.php', 'webshell', 'web-shell', 'eigenen code', 'code ausfuehr', 'beliebige datei', 'schadcode', 'schaddatei', 'schadsoftware']],
                    hint: 'Die Angabe in type schickt der Browser mit. Wer kontrolliert den Browser?',
                    hint2: 'Der Name bleibt erhalten, und der Ordner uploads liegt im Netz. Was macht Apache mit einer Datei namens menue.php?',
                    deepDive: `### 1. tl;dr
Den Typ behauptet der Browser, den Namen bestimmt der Gast, und der Ordner liegt im Netz. So wird aus einem Foto ein Programm auf dem Server.
---
> **Tux-Ansage:** Frag nicht die Datei, was sie ist. Schau hinein.
---
### 2. Deep Dive
\`\`\`
[ SCHLECHT ]
if ($bild['type'] === 'image/jpeg')
move_uploaded_file(…, 'uploads/' . $bild['name']);

[ GUT ]
$typ = mime_content_type($bild['tmp_name']);
if ($typ !== 'image/jpeg') { exit('Nur JPEG'); }
$name = bin2hex(random_bytes(16)) . '.jpg';
move_uploaded_file(…, '/var/lib/kantine/uploads/' . $name);
\`\`\`

Drei Schutzschichten, jede hilft auch allein:

- **Inhalt prüfen** statt der Behauptung glauben.
- **Eigener Name mit fester Endung.** Als \`.jpg\` führt Apache die Datei nicht als PHP aus.
- **Außerhalb des DocumentRoot** ablegen und über ein eigenes Skript ausliefern.

Dazu eine Größengrenze, sonst ist irgendwann die Platte voll.`,
                    finding: { level: 'BEFUND', text: '`hochladen.php` glaubt der Typangabe des Browsers und behält den Dateinamen. Angemeldete Gäste können so **eigenen Code auf dem Server ausführen**. Maßnahme: Inhalt prüfen, Namen selbst vergeben, außerhalb des DocumentRoot ablegen.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Datenbank und Pakete',
            intro: 'Zwei Fragen noch: Mit welchen Rechten arbeitet die Seite, und wem hat Nele fremden Code zu verdanken?',
            steps: [
                {
                    id: 's19', type: 'cmd', xp: 25,
                    prompt: 'Mit welchem Konto meldet sich die Seite an der Datenbank an? Such in /var/www/kantine/.env nur nach DB_USER, damit das Passwort nicht auf dem Bildschirm landet.',
                    commands: [/^grep (?:-[inE]+ )*["']?\^?DB_USER=?["']? \/var\/www\/kantine\/\.env$/],
                    near: [
                        { match: /^(?:cat|less|more) \/var\/www\/kantine\/\.env$/, output: '', note: 'Damit stünde auch das Passwort auf deinem Bildschirm. Such gezielt nur die eine Zeile.' },
                        { match: /^grep .*(?:DB_["']? |PASS)/i, output: '', note: 'Das würde auch das Passwort treffen. Gesucht ist nur DB_USER.' }
                    ],
                    hint: 'grep, dann das Wort, dann die Datei.',
                    hint2: 'grep DB_USER und der Pfad aus der Aufgabe.',
                    deepDive: `### 1. tl;dr
Mit \`grep\` holst du nur die Zeile, die du brauchst. Das Passwort bleibt, wo es ist.
---
> **Tux-Ansage:** Was du nicht gesehen hast, kannst du auch nicht aus Versehen verschicken.
---
### 2. Deep Dive
Dass du die Datei als normales Prüfkonto überhaupt lesen kannst, bestätigt den Befund von vorhin: 644 ist zu offen.

Auch bei eigenen Servern lohnt sich diese Gewohnheit. Ausgaben landen in Protokollen, Tickets und Bildschirmfotos.`,
                    display: 'grep DB_USER /var/www/kantine/.env',
                    output: OUT.dbUser,
                    note: 'Eine Zeile, ein Wort, und das hat es in sich.'
                },
                {
                    id: 's20', type: 'finding', xp: 50, ref: 's19',
                    prompt: 'Warum ist das ein Problem?',
                    choices: [
                        'Die Seite arbeitet als Verwalter der Datenbank und darf alles, auch in fremden Datenbanken auf demselben Server.',
                        'Der Name ist zu kurz und muss mindestens acht Zeichen haben.',
                        'Damit läuft auch Apache automatisch als root.',
                        'Es ist keins, jede Anwendung braucht dieses Konto.'
                    ],
                    correct: 0,
                    keywords: [['alle rechte', 'alles', 'zu viel', 'volle rechte', 'vollzugriff', 'verwalter', 'administrator', 'adminrecht', 'admin-recht', 'hoechste', 'eigenes konto', 'eigener benutzer', 'minimal']],
                    hint: 'root gibt es auch in MariaDB. Was darf dieses Konto?',
                    hint2: 'Denk an die SQL-Injection. Mit wessen Rechten läuft der eingeschleuste Befehl?',
                    deepDive: `### 1. tl;dr
Eine Anwendung bekommt ein eigenes Datenbankkonto, das nur ihre eigene Datenbank kennt.
---
> **Tux-Ansage:** Die Küchenhilfe braucht keinen Generalschlüssel fürs Rathaus.
---
### 2. Deep Dive
Der eingeschleuste Befehl aus \`suche.php\` läuft mit den Rechten dieses Kontos. Mit root liest er auch die Datenbanken der Nachbarn.

\`\`\`
[ SCHLECHT ]
DB_USER=root

[ GUT ]
DB_USER=kantine_app
GRANT SELECT, INSERT, UPDATE, DELETE
  ON kantine.* TO 'kantine_app'@'localhost';
\`\`\`

Das datenbankweite Recht \`FILE\` gehört nie zu einer Anwendung, damit liest und schreibt die Datenbank Dateien auf dem Server. Der \`root\` der Datenbank ist übrigens ein anderer als der von Linux.`,
                    finding: { level: 'BEFUND', text: 'Die Anwendung nutzt das **Datenbankkonto root**. Jede Lücke betrifft damit alle Datenbanken. Maßnahme: eigenes Konto, nur nötige Rechte auf die eigene Datenbank.' }
                },
                {
                    id: 's21', type: 'cmd', xp: 25,
                    prompt: 'Du stehst jetzt in /var/www/kantine. Fremde PHP-Pakete verwaltet Composer, die genauen Stände stehen in composer.lock. Lass Composer diese Stände auf bekannte Lücken prüfen.',
                    commands: [/^composer audit --locked$/, /^composer --locked audit$/],
                    near: [
                        { match: /^composer audit$/, output: 'No installed packages - skipping audit.', note: 'Fast. Ohne Zusatz prüft Composer die installierten Pakete. Gefragt sind die Stände aus composer.lock.' },
                        { match: /^composer (?:update|install|upgrade)/, output: '', note: 'Das würde etwas verändern. Du liest nur.' }
                    ],
                    hint: 'Composer hat einen eigenen Unterbefehl zum Prüfen. Er heißt so wie das, was du hier gerade machst.',
                    hint2: 'composer audit und dahinter --locked.',
                    deepDive: `### 1. tl;dr
\`composer audit --locked\` vergleicht die Paketstände aus der \`composer.lock\` mit bekannten Lücken. Ein Treffer: twig.
---
> **Tux-Ansage:** Fremder Code ist wie fremdes Essen im Kühlschrank. Ab und zu aufs Datum schauen.
---
### 2. Deep Dive
Twig baut aus Vorlagen fertige Seiten. In der gemeldeten Lücke konnten Vorlagen außerhalb des erlaubten Ordners geladen werden.

- [ SCHLECHT ] Gemeldete Lücken, oder die \`composer.lock\` fehlt ganz
- [ GUT ] \`No security vulnerability advisories found.\`

Am besten läuft der Befehl bei jedem Bauen der Anwendung automatisch mit. Für andere Sprachen gibt es das auch, etwa \`npm audit\` bei Node.js.

Der Befehl fragt dafür das Paketverzeichnis im Internet ab.`,
                    display: 'composer audit --locked',
                    output: OUT.composer,
                    note: 'Eine Lücke von 2022 in einem Projekt von heute. Die Vorlage war wohl schon etwas älter. Kommt mit in den Bericht: twig aktualisieren.'
                }
            ]
        },
        {
            id: 't6',
            title: 'Bewertung',
            intro: '13:44 Uhr. Nele hat ihren Kaffee nicht angerührt und fragt, womit sie anfangen soll.',
            steps: [
                {
                    id: 's22', type: 'finding', xp: 100,
                    prompt: 'Über welchen Befund kommt ein Fremder ohne Anmeldung und ohne jedes Fachwissen, mit einem einzigen Aufruf im Browser, an Zugangsdaten?',
                    choices: [
                        'Über den Upload der Fotos.',
                        'Über die Versionsnummer in den Kopfzeilen.',
                        'Über die veraltete Fassung von twig.',
                        'Über die abrufbare Datei .env.'
                    ],
                    correct: 3,
                    keywords: [['.env', 'env-datei', 'env datei', 'umgebungsdatei']],
                    hint: 'Eine Lücke braucht eine Anmeldung, eine braucht Können. Eine braucht nur eine Adresse.',
                    hint2: 'Du hast sie von außen mit 200 OK belegt.',
                    deepDive: `### 1. tl;dr
Die \`.env\` ist Priorität 1: eine Adresse, ein Klick, alle Zugangsdaten. SQL-Injection und Upload folgen direkt dahinter.
---
> **Tux-Ansage:** Montag live? Gern. Aber erst Dienstag, wenn die Suppe nicht mehr anbrennt.
---
### 2. Deep Dive
**Heute**

- Seite vom Netz nehmen oder auf das interne Netz beschränken.
- \`.env\` aus dem DocumentRoot holen, alle Passwörter darin neu vergeben.

**Vor dem Start**

- Prepared Statements, \`htmlspecialchars\` und den Upload umbauen.
- Eigenes Datenbankkonto statt root.
- Umleitung auf https, Schutzangaben für den Cookie, \`display_errors = Off\`.
- twig aktualisieren.

**Danach**

- \`Indexes\` und Versionsangaben abschalten.
- Vor jeder neuen Fassung schaut eine zweite Person in den Code.
---
### 3. Schaubild
\`\`\`
.env abrufbar ---------> Passwort der Datenbank --+
SQL-Injection ---------> Befehle an die Datenbank +--> root: alle Datenbanken
XSS + Cookie offen ----> fremde Anmeldung --+
                                            +--> Upload --> Code auf dem Server
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Priorität 1 ist die **öffentlich abrufbare .env**: Zugangsdaten für jeden, ohne Anmeldung. Direkt danach SQL-Injection und Upload. **Kein Start am Montag**, bevor diese drei behoben und die Passwörter neu vergeben sind.' }
                }
            ]
        }
    ]
};
