// Geführter Raum "Wazuh-Audit: Mission Nachtwache".
// Fiktiver Host, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
//
// Aufbau und Schritt-Arten wie in docker-audit.js (cmd, finding).
// Standardwerte: Wazuh-Dokumentation 4.14. In 5.x heißen Pfade und Dienste teils anders.
// finding.level: BEFUND | PRÜFEN | OK – Härtung immer als Abweichung vom Standardwert beschreiben.

const DENIED = (path) => `-bash: ${path}: Permission denied`;
const NUR_CAT = 'Das Prüfkonto darf nur cat. Mit Absicht: Aus less, more, vi oder nano lässt sich eine Shell öffnen, und mit sudo wäre das eine root-Shell.';

const OUT = {
    sudoL: String.raw`User pruefer may run the following commands on wazuh-mgr:
    (root) NOPASSWD: /var/ossec/bin/wazuh-control status
    (root) NOPASSWD: /var/ossec/bin/wazuh-control info -v
    (root) NOPASSWD: /var/ossec/bin/agent_control -l
    (root) NOPASSWD: /usr/bin/cat /var/ossec/etc/ossec.conf
    (root) NOPASSWD: /usr/bin/cat /var/ossec/etc/rules/local_rules.xml`,

    status: String.raw`wazuh-clusterd not running...
wazuh-modulesd is running...
wazuh-monitord is running...
wazuh-logcollector is running...
wazuh-remoted is running...
wazuh-syscheckd is running...
wazuh-analysisd is running...
wazuh-maild not running...
wazuh-execd is running...
wazuh-db is running...
wazuh-authd is running...
wazuh-agentlessd not running...
wazuh-integratord not running...
wazuh-dbd not running...
wazuh-csyslogd not running...
wazuh-apid is running...`,

    agents: String.raw`Wazuh agent_control. List of available agents:
   ID: 000, Name: wazuh-mgr (server), IP: 127.0.0.1, Active/Local
   ID: 001, Name: web-host, IP: any, Disconnected
   ID: 002, Name: mail-host, IP: any, Active
   ID: 003, Name: file-host, IP: any, Active
   ID: 004, Name: backup-host, IP: any, Never connected

List of agentless devices:`,

    inventar: String.raw`# Server, gepflegt von der Leitstelle
wazuh-mgr     Überwachung
web-host      Webshop, aus dem Internet erreichbar
mail-host     E-Mail
file-host     Dateiablage
backup-host   Sicherungen
db-host       Kundendatenbank`,

    conf: String.raw`<ossec_config>
  <global>
    <jsonout_output>yes</jsonout_output>
    <alerts_log>yes</alerts_log>
    <logall>no</logall>
    <logall_json>no</logall_json>
    <email_notification>no</email_notification>
    <agents_disconnection_time>15m</agents_disconnection_time>
  </global>

  <alerts>
    <log_alert_level>10</log_alert_level>
    <email_alert_level>12</email_alert_level>
  </alerts>

  <remote>
    <connection>secure</connection>
    <port>1514</port>
    <protocol>tcp</protocol>
  </remote>

  <remote>
    <connection>syslog</connection>
    <port>514</port>
    <protocol>udp</protocol>
    <allowed-ips>0.0.0.0/0</allowed-ips>
  </remote>

  <auth>
    <disabled>no</disabled>
    <port>1515</port>
    <use_password>no</use_password>
  </auth>
  ...
</ossec_config>

(gekürzt)`,

    rules: String.raw`<group name="local,syslog,sshd,">

  <!-- SSH meldet staendig, erstmal Ruhe -->
  <rule id="100100" level="0">
    <if_sid>5710,5760</if_sid>
    <description>SSH: fehlgeschlagene Anmeldung ignorieren</description>
  </rule>

</group>`,

    api: String.raw`{"data": {"token": "[ gekürzt ]"}, "error": 0}`
};

module.exports = {
    id: 'wazuh-audit',
    title: 'Wazuh-Audit: Mission Nachtwache',
    summary: 'Wazuh soll Angriffe melden, doch seit Wochen kommt kein einziger Alarm. Ist es wirklich so ruhig, oder schläft die Wache? Zwölf Minuten, ein Lesekonto, ein Prüfbericht.',
    group: 'dienste',
    team: 'blue',
    nav: 'wazuh',
    mission: 'nachtwache',
    difficulty: 'Fortgeschritten',
    timeLimitMin: 12,
    host: 'wazuh-mgr',
    user: 'pruefer',
    // ASCII-Banner für Raumliste und Einsatzbeschreibung, höchstens 60 Zeichen breit
    banner: String.raw`
██╗    ██╗ █████╗ ███████╗██╗   ██╗██╗  ██╗
██║    ██║██╔══██╗╚══███╔╝██║   ██║██║  ██║
██║ █╗ ██║███████║  ███╔╝ ██║   ██║███████║
██║███╗██║██╔══██║ ███╔╝  ██║   ██║██╔══██║
╚███╔███╔╝██║  ██║███████╗╚██████╔╝██║  ██║
 ╚══╝╚══╝ ╚═╝  ╚═╝╚══════╝ ╚═════╝ ╚═╝  ╚═╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1427               [ DRINGEND ]  ║
╠═══════════════════════════════════════════════╣
║  Von       Leyla, Leitstelle                  ║
║  Betreff   Seit Wochen kein Alarm             ║
║  Host      wazuh-mgr                          ║
║  Doku      „ist grün“                         ║
║  Auftrag   AUDIT // MISSION NACHTWACHE        ║
╚═══════════════════════════════════════════════╝`,
    // Abschluss: Badge und Schluss-Banner, gespiegelt zum Banner am Anfang
    finale: {
        badge: 'Nachtwächter',
        banner: String.raw`
██╗    ██╗ █████╗ ███████╗██╗   ██╗██╗  ██╗
██║    ██║██╔══██╗╚══███╔╝██║   ██║██║  ██║
██║ █╗ ██║███████║  ███╔╝ ██║   ██║███████║
██║███╗██║██╔══██║ ███╔╝  ██║   ██║██╔══██║
╚███╔███╔╝██║  ██║███████╗╚██████╔╝██║  ██║
 ╚══╝╚══╝ ╚═╝  ╚═╝╚══════╝ ╚═════╝ ╚═╝  ╚═╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1427               [ ERLEDIGT ]  ║
╠═══════════════════════════════════════════════╣
║  An        Leyla, Leitstelle                  ║
║  Betreff   Prüfbericht Wazuh                  ║
║  Host      wazuh-mgr                          ║
║  Status    Bericht übergeben                  ║
║  Auftrag   MISSION NACHTWACHE // ERFÜLLT      ║
║  Badge     NACHTWÄCHTER                       ║
╚═══════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Mittwoch, 22:15 Uhr. Leyla aus der Leitstelle ruft an, statt ein Ticket zu schreiben. Das ist nie ein gutes Zeichen.',
            'Seit drei Wochen meldet Wazuh nichts. Kein Fehlversuch, keine geänderte Datei, gar nichts. Das Dashboard ist grün, und genau das macht Leyla nervös: „So brav war das Internet noch nie.“',
            'Wazuh sammelt Meldungen von allen Servern ein und schlägt bei Auffälligkeiten Alarm. Auf jedem Server läuft dafür ein kleines Programm, der Agent. Die Zentrale heißt Manager. Auf ihr hast du jetzt zwölf Minuten.'
        ],
        mission: 'Finde heraus, warum es so still ist. Prüfe Dienste, Agenten, Konfiguration, Regeln und die API. Zum Schluss sagst du Leyla, was heute noch passieren muss.',
        rules: [
            'Nur lesen: keine Datei ändern, keinen Dienst neu starten, keinen Agenten anfassen.',
            'Gemessen wird am Standardwert von Wazuh 4.14. Wo schon der Standard zu schwach ist, steht das ausdrücklich dabei.',
            'Wazuh liegt unter /var/ossec. Der Ordner steht nicht im PATH, also immer den vollen Pfad angeben.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Ankommen',
            intro: 'Du bist auf dem Manager eingeloggt. Zuerst: Was darfst du, und was läuft hier überhaupt?',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Welche Befehle darf dein Prüfkonto mit root-Rechten ausführen?',
                    commands: [/^sudo (-l|--list|-ll)$/i, /^(-l|--list|-ll)$/i],
                    hint: 'sudo kann selbst auflisten, was dir erlaubt ist.',
                    hint2: 'sudo und dahinter die kurze Option für list.',
                    deepDive: `### 1. tl;dr
\`sudo -l\` zeigt, welche Befehle dein Konto als root ausführen darf. Hier sind es fünf, alle lesend und alle genau ausgeschrieben.
---
> **Tux-Ansage:** Erst die eigenen Rechte kennen, dann die Fehler der anderen suchen.
---
### 2. Deep Dive
So sieht ein gutes Prüfkonto aus:

- **Volle Pfade**, damit niemand ein eigenes Programm mit gleichem Namen unterschiebt.
- **Feste Argumente** ohne Platzhalter. Ein Stern in \`cat /var/ossec/*\` würde auch \`../../etc/shadow\` erlauben.
- **Nur cat**, kein \`less\` und kein Editor. Aus denen lässt sich eine Shell öffnen, und mit sudo wäre das eine root-Shell.

Du bist also an genau diese Schreibweise gebunden. Kopf hoch, es sind nur fünf Zeilen.`,
                    display: 'sudo -l',
                    output: OUT.sudoL,
                    note: 'Fünf Befehle, genau so ausgeschrieben. Die brauchst du gleich alle.'
                },
                {
                    id: 's2', type: 'cmd', xp: 25,
                    prompt: 'Welche Dienste von Wazuh laufen, welche nicht?',
                    commands: [/^\/var\/ossec\/bin\/wazuh-control status$/],
                    root: DENIED('/var/ossec/bin/wazuh-control'),
                    near: [
                        { match: /^wazuh-control status$/, output: 'wazuh-control: command not found', note: 'Der Befehl stimmt, nur findet ihn die Shell nicht. Nimm den vollen Pfad.' },
                        { match: /^systemctl status wazuh-manager(\.service)?$/, output: '● wazuh-manager.service - Wazuh manager\n     Active: active (running) since Mon; 5 weeks ago', note: 'Der Dienst als Ganzes läuft. Wazuh besteht aber aus vielen Teilen, und die einzelnen zeigt nur wazuh-control.' }
                    ],
                    hint: 'In der Liste deiner sudo-Rechte steht der passende Befehl. Das Programm heißt wazuh-control.',
                    hint2: 'sudo, der volle Pfad zu wazuh-control und das Wort status.',
                    deepDive: `### 1. tl;dr
\`wazuh-control status\` zeigt jeden Baustein von Wazuh einzeln. Nicht jeder, der steht, ist ein Problem.
---
> **Tux-Ansage:** Ein grünes Lämpchen für zwölf Programme ist kein Lämpchen, sondern ein Gerücht.
---
### 2. Deep Dive
Diese Bausteine müssen laufen:

- **remoted** nimmt die Meldungen der Agenten an (Port 1514).
- **authd** nimmt neue Agenten auf (Port 1515).
- **analysisd** wertet aus und erzeugt Alarme. Ohne ihn ist alles stumm.
- **apid** ist die Schnittstelle für das Dashboard (Port 55000).

Diese stehen im Standard still, bis man sie einrichtet: **clusterd** (mehrere Manager), **maild** (E-Mail), **integratord** (Weiterleitung an Chat oder Ticketsystem), **agentlessd**, **csyslogd**, **dbd**.`,
                    display: 'sudo /var/ossec/bin/wazuh-control status',
                    output: OUT.status,
                    note: 'analysisd läuft, die Auswertung arbeitet also. Sechs Bausteine stehen. Bei welchen stört das?'
                },
                {
                    id: 's3', type: 'finding', xp: 50, ref: 's2',
                    prompt: 'Nachts sitzt niemand vor dem Dashboard. Was fehlt, damit ein Alarm um drei Uhr trotzdem jemanden erreicht?',
                    choices: [
                        'wazuh-clusterd: Ohne zweiten Manager gibt es keine Alarme.',
                        'wazuh-dbd: Ohne ihn gehen alle Daten verloren.',
                        'wazuh-agentlessd: Ohne ihn starten die Agenten nicht.',
                        'Eine Benachrichtigung: maild und integratord stehen, also gehen weder E-Mails noch Chat-Meldungen raus.'
                    ],
                    correct: 3,
                    keywords: [['mail', 'benachrichtig', 'integrat', 'chat', 'nachricht', 'weiterleit', 'push', 'sms']],
                    hint: 'Ein Alarm steht im Dashboard. Wie kommt er von dort zu einem Menschen?',
                    hint2: 'Ein Baustein trägt das englische Wort für Post im Namen.',
                    deepDive: `### 1. tl;dr
Alarme entstehen, aber niemand bekommt sie. Benachrichtigungen sind im Standard **aus**.
---
> **Tux-Ansage:** Ein Rauchmelder ohne Ton ist ein sehr teurer Deckel.
---
### 2. Deep Dive
Zwei Wege führen vom Alarm zum Menschen:

- **E-Mail:** \`<email_notification>yes</email_notification>\` und dazu Mailserver, Absender und Empfänger. Ab welcher Stufe gemailt wird, regelt \`email_alert_level\`, Standard 12.
- **Integration:** Ein Block \`<integration>\` schickt Alarme an Chat, Ticketsystem oder Bereitschaftsdienst.

Wichtig ist die Dosis. Wer jede Kleinigkeit schickt, dem hört nach einer Woche niemand mehr zu. Hohe Stufen sofort melden, den Rest morgens gesammelt ansehen.

Und einmal im Monat einen Testalarm auslösen. Nur so weißt du, dass der Weg noch steht.`,
                    finding: { level: 'BEFUND', text: 'Es gibt **keinen Benachrichtigungsweg**: `email_notification` steht auf no (Standard), Integrationen fehlen. Maßnahme: hohe Alarmstufen per E-Mail oder Integration melden, Testalarm monatlich.' }
                },
                {
                    id: 's4', type: 'cmd', xp: 25,
                    prompt: 'Welche Version von Wazuh ist installiert?',
                    commands: [/^\/var\/ossec\/bin\/wazuh-control info -v$/],
                    root: DENIED('/var/ossec/bin/wazuh-control'),
                    near: [
                        { match: /^wazuh-control info/, output: 'wazuh-control: command not found', note: 'Fast. Es fehlt der volle Pfad.' },
                        { match: /^\/var\/ossec\/bin\/wazuh-control info$/, output: 'Sorry, user pruefer is not allowed to execute this command as root.', note: 'Dir ist nur die Fassung mit -v erlaubt. Schau in die Liste von sudo -l.' }
                    ],
                    hint: 'Dasselbe Programm wie eben, anderes Unterwort. Die Liste deiner sudo-Rechte hilft.',
                    hint2: 'Statt status schreibst du info und dahinter -v.',
                    deepDive: `### 1. tl;dr
\`wazuh-control info -v\` nennt die Version des Managers.
---
> **Tux-Ansage:** Auch die Wache braucht ab und zu neue Schuhe.
---
### 2. Deep Dive
Ohne Option zeigt \`info\` Version, Revision und Art der Installation auf einmal. Mit \`-v\`, \`-r\` oder \`-t\` bekommst du genau einen Wert.

Der Manager ist nur ein Teil. Zu Wazuh gehören außerdem:

- der **Indexer**, die Datenbank für die Alarme
- das **Dashboard**, die Oberfläche
- die **Agenten** auf den Servern

Manager, Indexer und Dashboard müssen zueinander passen. Agenten dürfen älter sein als der Manager, aber nicht neuer.`,
                    display: 'sudo /var/ossec/bin/wazuh-control info -v',
                    output: 'v4.9.2',
                    note: 'v4.9.2. Die letzte Reihe der 4er-Versionen ist 4.14.'
                },
                {
                    id: 's5', type: 'finding', xp: 50, ref: 's4',
                    prompt: 'Installiert ist 4.9.2, die letzte 4er-Reihe ist 4.14, und auch Version 5 gibt es schon. Wie bewertest du das?',
                    choices: [
                        'Unkritisch, auf einer Überwachung liegen keine wichtigen Daten.',
                        'Version 4.9.2 ist veraltet. Es fehlen fünf Reihen an Korrekturen, auch für Sicherheitslücken.',
                        'Man darf Wazuh nie aktualisieren, sonst sind alle Alarme weg.',
                        'Die Version ist zu neu für die Agenten.'
                    ],
                    correct: 1,
                    keywords: [['veralt', 'zu alt', 'alte version', 'update', 'nicht aktuell', 'patch', 'sicherheitsluecke', 'upgrade']],
                    hint: 'Zähl die Reihen zwischen 4.9 und 4.14.',
                    hint2: 'Der Manager darf auf allen Servern Befehle auslösen. Wie alt darf so ein Programm sein?',
                    deepDive: `### 1. tl;dr
4.9.2 liegt fünf Reihen zurück. Der Manager hat Zugriff auf alle Agenten, Lücken in ihm wiegen deshalb doppelt.
---
> **Tux-Ansage:** Wer die Wache überwältigt, hat auch ihren Schlüsselbund.
---
### 2. Deep Dive
Zwei Schritte, sauber getrennt:

1. **Jetzt:** innerhalb der 4er-Reihe auf den letzten Stand von 4.14. Reihenfolge laut Anleitung einhalten: zuerst Indexer, Manager und Dashboard, danach die Agenten.
2. **Später, als eigenes Projekt:** Version 5. Dafür ist eine Neuinstallation vorgesehen, kein einfaches Update. Pfade und einige Standardwerte ändern sich.

Vorher sichern: \`/var/ossec/etc/\` mit Konfiguration, Regeln und Agenten-Schlüsseln.`,
                    finding: { level: 'BEFUND', text: 'Wazuh **4.9.2** ist veraltet, letzte 4er-Reihe ist 4.14. Maßnahme: `/var/ossec/etc/` sichern, auf den letzten Stand von 4.14 gehen, Version 5 als eigenes Projekt planen.' }
                }
            ]
        },
        {
            id: 't2',
            title: 'Wer meldet sich?',
            intro: 'Eine Wache sieht nur, was ihr gemeldet wird. Also zählst du die Posten durch.',
            steps: [
                {
                    id: 's6', type: 'cmd', xp: 25,
                    prompt: 'Zeig alle Agenten mit ihrem Zustand an. Das Programm heißt agent_control.',
                    commands: [/^\/var\/ossec\/bin\/agent_control -l$/],
                    root: DENIED('/var/ossec/bin/agent_control'),
                    near: [
                        { match: /^agent_control/, output: 'agent_control: command not found', note: 'Auch hier fehlt der volle Pfad.' },
                        { match: /^\/var\/ossec\/bin\/agent_control -l[cn]$/, output: 'Sorry, user pruefer is not allowed to execute this command as root.', note: 'Die Option gibt es: -lc zeigt nur aktive, -ln nur getrennte Agenten. Erlaubt ist dir hier die volle Liste.' }
                    ],
                    hint: 'Es liegt im selben Ordner wie wazuh-control. Die Option steht für list.',
                    hint2: 'sudo /var/ossec/bin/agent_control und dahinter -l.',
                    deepDive: `### 1. tl;dr
\`agent_control -l\` listet alle Agenten. Der Zustand steht am Ende jeder Zeile.
---
> **Tux-Ansage:** Der wichtigste Posten ist immer der, der sich gerade nicht meldet.
---
### 2. Deep Dive
Die Zustände:

- **Active:** meldet sich regelmäßig.
- **Disconnected:** war da, meldet sich aber nicht mehr. Im Standard gilt das nach 15 Minuten ohne Lebenszeichen.
- **Never connected:** angemeldet, aber noch nie verbunden.
- **Pending:** verbindet sich gerade.

ID 000 ist immer der Manager selbst. Mit \`-ln\` siehst du nur die getrennten, mit \`-i 001\` die Einzelheiten zu einem Agenten.`,
                    display: 'sudo /var/ossec/bin/agent_control -l',
                    output: OUT.agents,
                    note: 'Vier Agenten und der Manager selbst. Nur zwei Agenten melden sich.'
                },
                {
                    id: 's7', type: 'finding', xp: 50, ref: 's6',
                    prompt: 'web-host ist Disconnected, backup-host ist Never connected. Was bedeutet das für Leyla?',
                    choices: [
                        'Beide Server sind besonders sicher, weil sie nichts melden.',
                        'Beide Server sind garantiert ausgeschaltet.',
                        'Die beiden Server werden nicht überwacht. Ein Angriff dort bliebe unbemerkt.',
                        'Die Agenten schlafen, um Strom zu sparen.'
                    ],
                    correct: 2,
                    keywords: [['nicht ueberwacht', 'keine ueberwach', 'unueberwacht', 'unbemerkt', 'blind', 'keine meldung', 'melden nicht', 'melden sich nicht', 'keine alarme', 'keine daten', 'nicht sichtbar', 'keine sicht']],
                    hint: 'Wovon erfährt der Manager, wenn ein Agent keine Verbindung hat?',
                    hint2: 'web-host steht im Internet, und Leyla sieht von ihm gerade nichts.',
                    deepDive: `### 1. tl;dr
Zwei von vier Agenten liefern nichts. Ausgerechnet der Webshop ist dabei. Keine Alarme heißt hier nicht ruhig, sondern blind.
---
> **Tux-Ansage:** Funkstille ist eine Meldung. Man muss sie nur hören wollen.
---
### 2. Deep Dive
Ein getrennter Agent hat harmlose oder böse Gründe:

- Der Server ist aus, die Firewall blockiert Port 1514, der Dienst ist abgestürzt.
- Jemand mit root-Rechten hat ihn **gestoppt**. Das ist für Angreifer oft der erste Handgriff.

Deshalb behandelst du einen verstummten Agenten auf einem Server im Internet wie einen möglichen Vorfall. Auf dem Server selbst prüfst du zuerst:

\`\`\`
systemctl status wazuh-agent
\`\`\`

Bei **Never connected** wurde die Einrichtung meist nicht zu Ende gebracht.`,
                    finding: { level: 'BEFUND', text: '**web-host** ist getrennt, **backup-host** war nie verbunden. Beide werden nicht überwacht. Maßnahme: web-host heute als möglichen Vorfall prüfen, danach beide Agenten verbinden.' }
                },
                {
                    id: 's8', type: 'cmd', xp: 25,
                    prompt: 'Die Leitstelle führt eine Liste aller Server. Sie liegt als server.txt in deinem Home-Verzeichnis, dort bist du gerade. Lies sie.',
                    commands: [/^(cat|less|more|bat) (\.\/|~\/|\/home\/pruefer\/)?server\.txt$/],
                    hint: 'Eine einfache Textdatei, kein sudo nötig.',
                    hint2: 'cat und dahinter der Dateiname.',
                    deepDive: `### 1. tl;dr
Wazuh kennt nur Server, auf denen ein Agent eingerichtet wurde. Was fehlt, siehst du erst im Vergleich mit einer zweiten Liste.
---
> **Tux-Ansage:** Frag nie den Türsteher, wen er übersehen hat.
---
### 2. Deep Dive
Der Abgleich zweier unabhängiger Listen ist einer der stärksten Prüfschritte überhaupt. Gute Quellen für die zweite Liste:

- die Inventarliste oder CMDB
- die Verwaltung der virtuellen Maschinen
- DNS-Einträge und DHCP-Vergaben

Umgekehrt lohnt sich der Blick auch: Ein Agent, der auf keiner Liste steht, gehört vielleicht zu einem vergessenen Server.`,
                    display: 'cat server.txt',
                    output: OUT.inventar,
                    note: 'Sechs Server. Leg die Liste neben die Ausgabe von agent_control.'
                },
                {
                    id: 's9', type: 'finding', xp: 50, ref: 's8',
                    prompt: 'Welcher Server steht im Inventar, taucht bei Wazuh aber gar nicht auf?',
                    choices: ['db-host', 'mail-host', 'file-host', 'backup-host'],
                    correct: 0,
                    keywords: [['db-host', 'dbhost', 'db host', 'datenbank']],
                    hint: 'Geh die Liste Zeile für Zeile durch und hake ab, was agent_control kennt.',
                    hint2: 'Es ist der Server mit den Kundendaten.',
                    deepDive: `### 1. tl;dr
Auf \`db-host\` gibt es gar keinen Agenten. Dort liegt die Kundendatenbank, und niemand hat gemerkt, dass sie fehlt.
---
> **Tux-Ansage:** Das Dashboard zeigt nie, was es nicht kennt. Es zeigt nur, dass alles grün ist.
---
### 2. Deep Dive
Ein getrennter Agent fällt wenigstens in der Liste auf. Ein fehlender fällt **nirgends** auf.

So schließt du die Lücke auf Dauer:

- Der Agent gehört in die Grundinstallation jedes Servers, am besten automatisch, zum Beispiel per Ansible.
- Ein regelmäßiger Abgleich vergleicht Inventar und Agentenliste.
- Ein neuer Server gilt erst als fertig, wenn er in Wazuh als Active erscheint.`,
                    finding: { level: 'BEFUND', text: '**db-host** mit der Kundendatenbank hat **keinen Agenten**. Maßnahme: Agent einrichten, in die Grundinstallation aufnehmen, Inventar und Agentenliste regelmäßig abgleichen.' }
                }
            ]
        },
        {
            id: 't3',
            title: 'Die Dienstanweisung',
            intro: 'Alles Wichtige steht in einer einzigen Datei: ossec.conf. Der Name stammt vom Vorgänger OSSEC.',
            steps: [
                {
                    id: 's10', type: 'cmd', xp: 25,
                    prompt: 'Lies die Hauptkonfiguration des Managers.',
                    commands: [/^(\/usr\/bin\/)?cat \/var\/ossec\/etc\/ossec\.conf$/],
                    root: 'cat: /var/ossec/etc/ossec.conf: Permission denied',
                    near: [
                        { match: /^(less|more|vi|vim|nano|view|grep .+|head|tail) \/var\/ossec\/etc\/ossec\.conf$/, output: 'Sorry, user pruefer is not allowed to execute this command as root.', note: NUR_CAT }
                    ],
                    hint: 'Der genaue Pfad steht in der Liste von sudo -l.',
                    hint2: 'sudo cat /var/ossec/etc/ und dahinter der Dateiname ossec.conf.',
                    deepDive: `### 1. tl;dr
In \`/var/ossec/etc/ossec.conf\` steht, was der Manager annimmt, was er meldet und wer sich anmelden darf.
---
> **Tux-Ansage:** Zwischen spitzen Klammern versteckt sich erstaunlich viel Leichtsinn.
---
### 2. Deep Dive
Die Blöcke für dein Audit:

- \`<global>\`: Grundeinstellungen, E-Mail, Zeit bis zum Zustand Disconnected
- \`<alerts>\`: ab welcher Stufe ein Alarm gespeichert und gemailt wird
- \`<remote>\`: von wem der Manager Meldungen annimmt
- \`<auth>\`: wie sich neue Agenten anmelden

Dieselbe Datei gibt es auf jedem Agenten, dort mit weniger Inhalt. Gruppen von Agenten steuerst du zentral über \`/var/ossec/etc/shared/<gruppe>/agent.conf\`.`,
                    display: 'sudo cat /var/ossec/etc/ossec.conf',
                    output: OUT.conf,
                    note: 'Drei Blöcke haben es in sich: alerts, der zweite remote und auth.'
                },
                {
                    id: 's11', type: 'finding', xp: 50, ref: 's10',
                    prompt: 'log_alert_level steht auf 10, der Standard ist 3. Wazuh stuft Ereignisse von 0 bis 16 ein. Was bewirkt die 10?',
                    choices: [
                        'Es werden zehn Alarme auf einmal verschickt.',
                        'Alles unter Stufe 10 wird verworfen und erscheint nie als Alarm.',
                        'Alarme werden nach zehn Tagen gelöscht.',
                        'Höchstens zehn Agenten dürfen sich verbinden.'
                    ],
                    correct: 1,
                    keywords: [['unter 10', 'unter stufe', 'unter level', 'kleiner', 'unterhalb', 'niedrig', 'verworfen', 'verschluckt', 'ausgeblendet', 'ab stufe 10', 'ab level 10', 'ab 10', 'erst ab', 'nur noch schwere', 'nur schwere', 'nur hohe']],
                    hint: 'Der Wert ist eine Schwelle. Was passiert mit allem, was darunter liegt?',
                    hint2: 'Ein verstummter Agent hat Stufe 3, eine fehlgeschlagene Anmeldung Stufe 5.',
                    deepDive: `### 1. tl;dr
Die Schwelle ist von 3 auf 10 gehoben. Alles darunter verschwindet, auch die Meldung, dass sich ein Agent abgemeldet hat.
---
> **Tux-Ansage:** Wer nur noch auf Explosionen hört, verpasst das Zischen davor.
---
### 2. Deep Dive
Damit erklärt sich ein guter Teil der Stille:

- **Stufe 3:** Agent getrennt, erfolgreiche Anmeldung
- **Stufe 5:** einzelne fehlgeschlagene Anmeldung
- **Stufe 7:** geänderte Datei bei der Integritätsprüfung
- **Stufe 10 und mehr:** gehäufte Fehlversuche, bekannte Angriffsmuster

Meist steckt eine gute Absicht dahinter: Es war zu laut. Der bessere Weg ist, die Schwelle bei **3** zu lassen und nur die **Benachrichtigung** höher anzusetzen. So stört nachts nichts, und nach einem Vorfall ist trotzdem alles da.`,
                    finding: { level: 'BEFUND', text: '`log_alert_level` steht auf **10**, Standard ist 3. Getrennte Agenten, Fehlversuche und geänderte Dateien werden nicht gemeldet. Maßnahme: zurück auf 3, stattdessen die Schwelle für Benachrichtigungen steuern.' }
                },
                {
                    id: 's12', type: 'finding', xp: 50, ref: 's10',
                    prompt: 'Der zweite remote-Block nimmt Syslog auf Port 514 an, mit allowed-ips 0.0.0.0/0. Was ist das Problem?',
                    choices: [
                        'Syslog funktioniert grundsätzlich nur mit IPv6.',
                        'Port 514 ist für Drucker reserviert.',
                        'Der Block verhindert, dass sich Agenten verbinden.',
                        'Jeder darf Meldungen einschicken, auch gefälschte. UDP prüft den Absender nicht.'
                    ],
                    correct: 3,
                    keywords: [['jeder', 'alle ip', 'alle adress', 'allen adress', 'von ueberall', 'gefaelscht', 'faelsch', 'falsche meldung', 'fluten', 'ueberflut', 'beliebig', 'ganze welt', 'ganze internet', 'ganzen internet']],
                    hint: '0.0.0.0/0 ist die größtmögliche Angabe. Welche Adressen sind damit gemeint?',
                    hint2: 'Überleg, was jemand mit erfundenen Meldungen anstellen könnte.',
                    deepDive: `### 1. tl;dr
Der Manager nimmt Syslog von **jeder** Adresse an. Fremde können falsche Meldungen einschleusen oder echte in einer Flut verstecken.
---
> **Tux-Ansage:** Ein Briefkasten ohne Klappe füllt sich. Nur nicht mit Post, die man wollte.
---
### 2. Deep Dive
Syslog über UDP kennt keine Anmeldung und keine Verschlüsselung. Die Absenderadresse lässt sich fälschen. \`allowed-ips\` ist die einzige Schranke, und hier steht sie offen.

Im Standard gibt es nur den Block mit \`secure\`, also die verschlüsselte Verbindung der Agenten. Syslog brauchst du nur für Geräte ohne Agent, zum Beispiel Switches oder Firewalls.

Gehärtet:

\`\`\`
<allowed-ips>192.0.2.10</allowed-ips>
<local_ip>192.0.2.5</local_ip>
\`\`\`

Einzelne Geräte statt ganzer Netze, und nur auf der Adresse im Verwaltungsnetz lauschen. Wird Syslog nicht gebraucht, kommt der ganze Block weg.`,
                    finding: { level: 'BEFUND', text: 'Der Syslog-Empfang auf **514/udp** erlaubt `0.0.0.0/0`. Jeder kann Meldungen einschleusen. Maßnahme: `allowed-ips` auf einzelne Geräte begrenzen oder den Block entfernen.' }
                },
                {
                    id: 's13', type: 'finding', xp: 50, ref: 's10',
                    prompt: 'Im Block auth steht use_password auf no. Das ist der Standard in 4.x. Was heißt das für Port 1515?',
                    choices: [
                        'Wer den Port erreicht, kann ohne Passwort eigene Agenten anmelden.',
                        'Agenten können sich überhaupt nicht mehr anmelden.',
                        'Das Dashboard ist ohne Kennwort erreichbar.',
                        'Die Verbindung ist unverschlüsselt.'
                    ],
                    correct: 0,
                    keywords: [['ohne', 'kein', 'jeder', 'fremd', 'falsch', 'beliebig', 'eigene'], ['agent', 'anmeld', 'registr', 'aufnehm', 'verbind']],
                    hint: 'authd nimmt neue Agenten auf. Was wird dabei hier nicht verlangt?',
                    hint2: 'Der Name der Einstellung sagt es: use_password, und dahinter nein.',
                    deepDive: `### 1. tl;dr
Neue Agenten melden sich ohne Passwort an. Der Standard ist bequem, aber jeder im Netz kann sich als Server ausgeben.
---
> **Tux-Ansage:** Wer jeden in Uniform durchlässt, sollte wenigstens fragen, wer die Uniform genäht hat.
---
### 2. Deep Dive
Mit einem fremden Agenten lässt sich die Zentrale mit falschen Daten füttern. Außerdem bekommt er die Konfiguration seiner Gruppe. Darin steht, was überwacht wird und was nicht.

Gehärtet, in dieser Reihenfolge:

1. \`<use_password>yes</use_password>\` setzen.
2. Ein eigenes Passwort in \`/var/ossec/etc/authd.pass\` ablegen, Rechte 640, Besitzer root:wazuh.
3. Port 1515 nur aus den Servernetzen erlauben.

Noch strenger geht es mit Zertifikaten für die Agenten. In Wazuh 5 ist das Passwort bereits Standard.`,
                    finding: { level: 'PRÜFEN', text: 'Neue Agenten melden sich **ohne Passwort** an (`use_password` no, Standard in 4.x). Maßnahme: auf yes stellen, Passwort in `authd.pass`, Port 1515 nur aus Servernetzen erlauben.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'Eigene Regeln',
            intro: 'Wazuh bringt Tausende Regeln mit. Eigene stehen in local_rules.xml, und dort darf man auch Regeln abschalten.',
            steps: [
                {
                    id: 's14', type: 'cmd', xp: 25,
                    prompt: 'Lies die eigenen Regeln. Die Datei heißt local_rules.xml.',
                    commands: [/^(\/usr\/bin\/)?cat \/var\/ossec\/etc\/rules\/local_rules\.xml$/],
                    root: 'cat: /var/ossec/etc/rules/local_rules.xml: Permission denied',
                    near: [
                        { match: /^(less|more|vi|vim|nano|view|grep .+|head|tail) \/var\/ossec\/etc\/rules\/local_rules\.xml$/, output: 'Sorry, user pruefer is not allowed to execute this command as root.', note: NUR_CAT }
                    ],
                    hint: 'Der volle Pfad steht wieder in deinen sudo-Rechten, letzte Zeile.',
                    hint2: 'sudo cat /var/ossec/etc/rules/ und dahinter der Dateiname.',
                    deepDive: `### 1. tl;dr
\`local_rules.xml\` enthält die Regeln, die jemand vor Ort geschrieben hat. Hier findest du, was bewusst abgeschaltet wurde.
---
> **Tux-Ansage:** Kommentare wie „erstmal“ und „vorübergehend“ haben die höchste Lebenserwartung der IT.
---
### 2. Deep Dive
So liest du eine Regel:

- \`id\`: Eigene Regeln beginnen bei 100000.
- \`level\`: Stufe von 0 bis 16. **0 heißt ignorieren.**
- \`if_sid\`: Gilt nur, wenn eine dieser Regeln schon gepasst hat.

Die mitgelieferten Regeln liegen in \`/var/ossec/ruleset/rules/\`. Dort änderst du nichts, das nächste Update würde es überschreiben.`,
                    display: 'sudo cat /var/ossec/etc/rules/local_rules.xml',
                    output: OUT.rules,
                    note: 'Eine einzige Regel, dafür mit Folgen. 5710 und 5760 sind fehlgeschlagene SSH-Anmeldungen.'
                },
                {
                    id: 's15', type: 'finding', xp: 50, ref: 's14',
                    prompt: 'Die Regel setzt fehlgeschlagene SSH-Anmeldungen auf Stufe 0. Welche Folge hat das?',
                    choices: [
                        'SSH ist danach auf allen Servern abgeschaltet.',
                        'Fehlgeschlagene Anmeldungen werden besonders schnell gemeldet.',
                        'Rateversuche auf SSH-Passwörter lösen keinen Alarm mehr aus.',
                        'Die Regel gilt nur für den Manager selbst.'
                    ],
                    correct: 2,
                    keywords: [['kein alarm', 'keinen alarm', 'keine alarm', 'keine meldung', 'nicht gemeldet', 'nicht mehr gemeldet', 'ignorier', 'stumm', 'unterdrueck', 'unbemerkt', 'brute', 'rateversuch', 'nicht erkannt', 'unsichtbar']],
                    hint: 'Stufe 0 heißt: ansehen und vergessen.',
                    hint2: 'Stell dir jemanden vor, der die ganze Nacht Passwörter an web-host ausprobiert.',
                    deepDive: `### 1. tl;dr
Stufe 0 schaltet die Meldung ab, für alle Server und alle Absender. Passwort-Raten über SSH bleibt unsichtbar.
---
> **Tux-Ansage:** Den Hund wegsperren, weil er bellt, löst das Problem mit dem Einbrecher nicht.
---
### 2. Deep Dive
Die Regel trifft auch den Alarm für **gehäufte** Fehlversuche. Der zählt nämlich genau diese einzelnen Ereignisse zusammen.

Ausnahmen sind erlaubt, aber eng. Stört zum Beispiel nur ein Überwachungsserver, nimmst du nur ihn heraus:

\`\`\`
<rule id="100100" level="0">
  <if_sid>5760</if_sid>
  <srcip>192.0.2.20</srcip>
  <description>SSH-Test der Überwachung</description>
</rule>
\`\`\`

Und an die Ursache denken: Ständige Fehlversuche aus dem Internet heißen, dass SSH offen steht. Anmeldung nur per Schlüssel und eine Firewall machen es leise, ohne dass jemand wegschaut.

Jede Ausnahme braucht einen Namen, einen Grund und ein Ablaufdatum.`,
                    finding: { level: 'BEFUND', text: 'Regel **100100** setzt fehlgeschlagene SSH-Anmeldungen auf Stufe **0**, auf allen Servern. Maßnahme: Regel entfernen oder auf einzelne Absender begrenzen, Ausnahmen begründen und befristen.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Der Dienstboteneingang',
            intro: 'Das Dashboard spricht über eine API mit dem Manager, Port 55000. Laut Handbuch gibt es dort nach der Installation das Konto wazuh mit dem Passwort wazuh.',
            steps: [
                {
                    id: 's16', type: 'cmd', xp: 25,
                    prompt: 'Prüfe, ob das Standardkonto noch gilt: eine POST-Anfrage mit curl an https://localhost:55000/security/user/authenticate, als Konto wazuh. Das Passwort soll curl abfragen, es gehört nicht in die Befehlszeile. Das Zertifikat ist selbst erstellt, curl soll es hier nicht prüfen.',
                    commands: [/^curl(?=.* (?:-[a-z]*k[a-z]*|--insecure)(?: |$))(?=.* (?:-[a-z]*u|--user) ?["']?wazuh["']?(?: |$))(?=.* (?:-[a-z]*X|--request) ?POST(?: |$))(?=.* ["']?https:\/\/(?:localhost|127\.0\.0\.1):55000\/security\/user\/authenticate(?:\?raw=true)?["']?(?: |$)).+$/],
                    near: [
                        { match: /^curl.* (?:-[a-z]*u|--user) ?["']?wazuh:/, output: 'Abgebrochen: Passwort in der Befehlszeile.', note: 'Das würde klappen, aber das Passwort steht dann im Verlauf der Shell und in der Prozessliste. Gib hinter -u nur den Namen an, curl fragt nach.' },
                        { match: /^curl(?!.* (?:-[a-z]*k|--insecure)).*55000/, output: 'curl: (60) SSL certificate problem: self-signed certificate', note: 'Gut angefangen. curl traut dem selbst erstellten Zertifikat nicht. Für diesen Test auf localhost gibt es eine Option, die die Prüfung überspringt.' },
                        { match: /^curl(?!.*POST).*55000/, output: '{"title": "Method Not Allowed", "detail": "Specified method is invalid for this resource"}', note: 'Es fehlt die Art der Anfrage. Mit -X gibst du sie vor.' }
                    ],
                    hint: 'Du brauchst drei Optionen: -k für das Zertifikat, -u für den Kontonamen, -X für die Art der Anfrage.',
                    hint2: 'curl -k -u wazuh -X POST und dahinter die Adresse aus der Aufgabe.',
                    deepDive: `### 1. tl;dr
Mit einer einzigen Anfrage siehst du, ob das Passwort aus dem Handbuch noch gilt. Kommt ein Token zurück, gilt es.
---
> **Tux-Ansage:** Das erste Passwort, das ein Angreifer probiert, steht in der Anleitung.
---
### 2. Deep Dive
Die Optionen:

- \`-k\`: Zertifikat nicht prüfen. Das geht nur in Ordnung, weil du auf \`localhost\` sprichst. Übers Netz nimmst du das nie, dort könnte jemand dazwischensitzen.
- \`-u name\`: Anmeldung. Du gibst nur den Namen an, curl fragt nach dem Passwort. Die Form \`name:passwort\` geht auch, aber dann steht das Passwort im Verlauf der Shell und in der Prozessliste.
- \`-X POST\`: Art der Anfrage.

Standardpasswörter testest du nur mit Auftrag. Den hast du hier. Die API zählt Fehlversuche mit, im Standard sperrt sie nach 50 Versuchen in fünf Minuten. Ein einzelner Versuch stört niemanden.`,
                    display: 'curl -k -u wazuh -X POST https://localhost:55000/security/user/authenticate',
                    output: `Enter host password for user 'wazuh':\n${OUT.api}`,
                    note: 'error 0 und ein Token: Die Anmeldung hat geklappt. Mit dem Passwort aus dem Handbuch.'
                },
                {
                    id: 's17', type: 'finding', xp: 50, ref: 's16',
                    prompt: 'Die API hat dir ein Token gegeben. Was schreibst du in den Bericht?',
                    choices: [
                        'Die API ist abgestürzt und muss neu gestartet werden.',
                        'Das Standardpasswort gilt noch. Jeder, der Port 55000 erreicht, bekommt vollen Zugriff auf den Manager.',
                        'Das Zertifikat ist abgelaufen.',
                        'Alles in Ordnung, die Verbindung ist ja verschlüsselt.'
                    ],
                    correct: 1,
                    keywords: [['standardpasswor', 'standard-passwor', 'standardkennwort', 'standardkonto', 'standardzugang', 'standard passwor', 'default', 'wazuh:wazuh', 'passwort nicht geaendert', 'passwort wurde nicht', 'nie geaendert', 'nicht geaendert', 'werkspasswor', 'voreingestell', 'passwort aus']],
                    hint: 'Woher kanntest du das Passwort?',
                    hint2: 'Es steht in der öffentlichen Anleitung und wurde nach der Installation nicht geändert.',
                    deepDive: `### 1. tl;dr
Das Passwort aus dem Handbuch gilt noch, und das Konto \`wazuh\` darf alles. Die API lauscht im Standard auf allen Adressen.
---
> **Tux-Ansage:** Ein Passwort, das jeder nachschlagen kann, ist eine Begrüßung.
---
### 2. Deep Dive
Es gibt ab Werk **zwei** API-Konten: \`wazuh\` und \`wazuh-wui\`. Das zweite nutzt das Dashboard. Beide brauchen neue Passwörter. Die Doku empfiehlt das dringend.

Zum Ändern gibt es das Werkzeug \`wazuh-passwords-tool.sh\`. Danach muss das neue Passwort von \`wazuh-wui\` auch in die Konfiguration des Dashboards, sonst sieht es keine Agenten mehr:

\`\`\`
/usr/share/wazuh-dashboard/data/wazuh/config/wazuh.yml
\`\`\`

Dazu die Erreichbarkeit einschränken. In \`/var/ossec/api/configuration/api.yaml\` steht \`host\` im Standard auf allen Adressen. Läuft das Dashboard auf demselben Host, reicht \`127.0.0.1\`.

Vergiss den **Indexer** nicht: Auch dort gehört das Passwort von \`admin\` geprüft.`,
                    finding: { level: 'BEFUND', text: 'Die API nimmt das **Standardpasswort** `wazuh:wazuh` an. Maßnahme: Passwörter von `wazuh` und `wazuh-wui` ändern, Dashboard nachziehen, API an die nötige Adresse binden.' }
                }
            ]
        },
        {
            id: 't6',
            title: 'Bewertung',
            intro: '22:26 Uhr. Leyla hat mitgeschrieben und fragt nach der Reihenfolge.',
            steps: [
                {
                    id: 's18', type: 'finding', xp: 100,
                    prompt: 'Über welchen Befund können Fremde die Zentrale selbst übernehmen und von dort Befehle auf allen Servern auslösen?',
                    choices: [
                        'Die Schwelle log_alert_level steht auf 10.',
                        'Auf db-host fehlt der Agent.',
                        'Das Standardpasswort der API gilt noch.',
                        'Es werden keine E-Mails verschickt.'
                    ],
                    correct: 2,
                    keywords: [['api', 'standardpasswor', 'standard-passwor', 'standardkennwort', 'standard passwor', 'standardkonto', 'standardzugang', 'default', 'wazuh:wazuh']],
                    hint: 'Die meisten Befunde machen die Wache blind. Einer macht sie zur Gefahr.',
                    hint2: 'Denk an Port 55000 und das Passwort aus dem Handbuch.',
                    deepDive: `### 1. tl;dr
Die anderen Befunde machen blind. Das Standardpasswort der API gibt die Zentrale aus der Hand. Das ist Priorität 1.
---
> **Tux-Ansage:** Eine schlafende Wache ist schlecht. Eine Wache, die für die anderen arbeitet, ist schlechter.
---
### 2. Deep Dive
Agenten laufen mit root-Rechten und können auf Anweisung der Zentrale reagieren (Active Response). Wer die API beherrscht, ändert Konfiguration und Regeln, entfernt Agenten und löst solche Reaktionen aus.

**Heute Nacht**

- Passwörter der API ändern, Port 55000 einschränken.
- web-host als möglichen Vorfall untersuchen.

**Diese Woche**

- \`log_alert_level\` zurück auf 3, Regel 100100 entfernen.
- Benachrichtigung einrichten und testen.
- db-host und backup-host anbinden.
- Syslog und Anmeldung neuer Agenten einschränken.

**Als Projekt**

- Update auf 4.14, später Version 5.
---
### 3. Schaubild
\`\`\`
web-host meldet nichts ----+
db-host ohne Agent --------+
Schwelle auf 10 -----------+--> Dashboard grün, alle beruhigt
SSH-Regel auf Stufe 0 -----+
keine Benachrichtigung ----+
\`\`\``,
                    finding: { level: 'BEFUND', text: 'Priorität 1 ist das **Standardpasswort der API**. Wer es nutzt, steuert den Manager und damit die Agenten auf allen Servern. Die Stille kam nicht von Ruhe, sondern von fünf Lücken gleichzeitig.' }
                }
            ]
        }
    ]
};
