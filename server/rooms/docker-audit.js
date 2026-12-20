// Geführter Raum "Docker-Audit: Mission Webshop".
// Fiktiver Host, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
//
// Aufbau: tasks[] mit steps[] in fester Reihenfolge. Zwei Schritt-Arten:
//   cmd     – das passende Kommando eintippen. commands: RegExp-Liste, geprüft ohne führendes "sudo".
//             near: plausible, aber nicht gesuchte Kommandos mit echter Ausgabe und Hinweis.
//             root: Ausgabe – Kommando braucht root-Rechte. Ohne kommt nur diese Ausgabe als Fehler.
//   finding – "Was ist hier das Problem?". Stufe leicht: choices + correct (Index),
//             mittel/schwer: Freitext, jede Gruppe in keywords braucht mindestens einen Treffer.
// finding.level: BEFUND | PRÜFEN | OK – Härtung immer als Abweichung vom Standardwert beschreiben.

// Ohne root-Rechte: pruefer ist nicht in der Gruppe docker, der Socket verweigert den Zugriff.
const denied = (api) => `permission denied while trying to connect to the Docker daemon socket at unix:///var/run/docker.sock: Get "http://%2Fvar%2Frun%2Fdocker.sock/v1.24/${api}": dial unix /var/run/docker.sock: connect: permission denied`;
// Optionen von ss/netstat: t, l und p müssen vorkommen, einzeln, zusammengeschrieben oder lang
const ssOpt = (c, long) => `(?=(?: \\S+)* (?:-[a-z0-9]*${c}[a-z0-9]*|--(?:${long}))(?: |$))`;
const SS_ARGS = '(?: (?:-[a-z0-9]+|--[a-z-]+))+$';

const OUT = {
    sudoL: String.raw`Matching Defaults entries for pruefer on app-host:
    env_reset, mail_badpass,
    secure_path=/usr/local/sbin\:/usr/local/bin\:/usr/sbin\:/usr/bin\:/sbin\:/bin,
    use_pty

User pruefer may run the following commands on app-host:
    (ALL : ALL) ALL`,

    version: String.raw`Client: Docker Engine - Community
 Version:           24.0.7
 API version:       1.41 (downgraded from 1.43)
 Go version:        go1.20.10
 Git commit:        afdd53b
 Built:             Thu Oct 26 09:07:41 2023
 OS/Arch:           linux/amd64
 Context:           default

Server: Docker Engine - Community
 Engine:
  Version:          20.10.24
  API version:      1.41 (minimum version 1.12)
  Go version:       go1.19.7
  Git commit:       5d6db84
  Built:            Tue Apr  4 18:18:42 2023
  OS/Arch:          linux/amd64
  Experimental:     false
 containerd:
  Version:          1.6.20
  GitCommit:        2806fc1057397dbaeefbea0e4e17bddfbd388f38
 runc:
  Version:          1.1.5
  GitCommit:        v1.1.5-0-gf19387a
 docker-init:
  Version:          0.19.0
  GitCommit:        de40ad0`,

    eol: String.raw`eolstat · Docker Engine

ZWEIG   STATUS                 SUPPORT BIS   LETZTE VERSION
29      Voller Support         -             29.10.0
28      Kein Support           13.05.2026    28.5.2
25.0    Kein Support           04.12.2026    25.0.18
24.0    Kein Support           08.06.2024    24.0.9
20.10   Kein Support           10.12.2023    20.10.27

Kein Support: keine Updates mehr.
Gefährdung hoch, keine Patches.`,
    ps: String.raw`CONTAINER ID   IMAGE                 COMMAND                  CREATED       STATUS       PORTS                                       NAMES
3f9c2a7d1b4e   nginx:1.25-alpine     "/docker-entrypoint.…"   12 days ago   Up 12 days   80/tcp, 0.0.0.0:443->8443/tcp               web
a81e55c09d23   shop:latest           "node server.js"         12 days ago   Up 12 days   3000/tcp                                    app
c7d0b6e4f912   postgres:13           "docker-entrypoint.s…"   6 weeks ago   Up 6 weeks   0.0.0.0:5432->5432/tcp, :::5432->5432/tcp   db
5be2f8a1c3d7   agent/collector:2.1   "/usr/bin/collector …"   6 weeks ago   Up 6 weeks                                               monitor`,

    ss: String.raw`State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process
LISTEN 0      4096         0.0.0.0:5432       0.0.0.0:*     users:(("docker-proxy",pid=2214,fd=4))
LISTEN 0      4096         0.0.0.0:443        0.0.0.0:*     users:(("docker-proxy",pid=1873,fd=4))
LISTEN 0      128          0.0.0.0:22         0.0.0.0:*     users:(("sshd",pid=842,fd=3))
LISTEN 0      4096               *:2375             *:*     users:(("dockerd",pid=1187,fd=6))
LISTEN 0      4096            [::]:5432          [::]:*     users:(("docker-proxy",pid=2221,fd=4))
LISTEN 0      128             [::]:22            [::]:*     users:(("sshd",pid=842,fd=4))`,

    daemonJson: String.raw`{
  "hosts": ["unix:///var/run/docker.sock", "tcp://0.0.0.0:2375"],
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" },
  "icc": true
}`,

    group: 'docker:x:998:deploy,jenkins,johndoe',

    inspectApp: String.raw`[
    {
        "Id": "a81e55c09d23f1b7c4e0d9a2b6f3c8e1d5a7b9c0e2f4a6b8c1d3e5f7a9b0c2d4",
        "Created": "2026-11-30T08:12:44.918327551Z",
        "Path": "node",
        "Args": [
            "server.js"
        ],
        "State": {
            "Status": "running",
            "Running": true,
            "Pid": 2307,
            "StartedAt": "2026-11-30T08:12:45.402118903Z"
        },
        "Image": "sha256:7c1e9f4b2d8a6e3c0b5f9d1a4e7c2b8f6d0a3e9c5b1f7d4a2e8c6b0f3d9a5e1c",
        "Name": "/app",
        "RestartCount": 0,
        "Driver": "overlay2",
        "AppArmorProfile": "docker-default",
        "HostConfig": {
            "Binds": null,
            "NetworkMode": "bridge",
            "PortBindings": {},
            "RestartPolicy": {
                "Name": "unless-stopped",
                "MaximumRetryCount": 0
            },
            "CapAdd": [
                "SYS_ADMIN"
            ],
            "CapDrop": null,
            "IpcMode": "private",
            "PidMode": "",
            "Privileged": false,
            "PublishAllPorts": false,
            "ReadonlyRootfs": false,
            "SecurityOpt": null,
            "UsernsMode": "",
            "Memory": 0,
            "PidsLimit": null
        },
        "Mounts": [
            {
                "Type": "volume",
                "Name": "app_data",
                "Source": "/var/lib/docker/volumes/app_data/_data",
                "Destination": "/data",
                "RW": true
            }
        ],
        "Config": {
            "Hostname": "a81e55c09d23",
            "User": "",
            "ExposedPorts": {
                "3000/tcp": {}
            },
            "Image": "shop:latest",
            "WorkingDir": "/srv/app"
        }
    }
]`,

    inspectMonitor: String.raw`[
    {
        "Id": "5be2f8a1c3d7e9b0a2c4d6e8f0a1b3c5d7e9f1a3b5c7d9e0f2a4b6c8d0e1f3a5",
        "Created": "2026-10-28T14:03:19.552140876Z",
        "Path": "/usr/bin/collector",
        "Args": [
            "--interval=30s"
        ],
        "State": {
            "Status": "running",
            "Running": true,
            "Pid": 1966,
            "StartedAt": "2026-10-28T14:03:20.108734512Z"
        },
        "Image": "sha256:e4b8c2a6d0f3e7b1c5a9d2f6b0e4c8a3d7f1b5e9c2a6d0f4b8e1c5a9d3f7b2e6",
        "Name": "/monitor",
        "RestartCount": 0,
        "Driver": "overlay2",
        "AppArmorProfile": "unconfined",
        "HostConfig": {
            "Binds": [
                "/var/run/docker.sock:/var/run/docker.sock",
                "/:/host:ro"
            ],
            "NetworkMode": "host",
            "PortBindings": {},
            "RestartPolicy": {
                "Name": "always",
                "MaximumRetryCount": 0
            },
            "CapAdd": null,
            "CapDrop": null,
            "IpcMode": "private",
            "PidMode": "host",
            "Privileged": true,
            "PublishAllPorts": false,
            "ReadonlyRootfs": false,
            "SecurityOpt": [
                "label=disable"
            ],
            "UsernsMode": "",
            "Memory": 0,
            "PidsLimit": null
        },
        "Mounts": [
            {
                "Type": "bind",
                "Source": "/var/run/docker.sock",
                "Destination": "/var/run/docker.sock",
                "RW": true
            },
            {
                "Type": "bind",
                "Source": "/",
                "Destination": "/host",
                "RW": false
            }
        ],
        "Config": {
            "Hostname": "app-host",
            "User": "",
            "Image": "agent/collector:2.1",
            "WorkingDir": ""
        }
    }
]`
};

module.exports = {
    id: 'docker-audit',
    title: 'Docker-Audit: Mission Webshop',
    summary: 'Das Entwicklungsteam will am Freitag live gehen und bittet dich als Analystin oder Analyst aus dem Sicherheitsteam um einen schnellen Blick auf den Docker-Host. Zehn Minuten, ein sudo-Konto, ein Prüfbericht.',
    group: 'container',
    team: 'blue',
    nav: 'docker',
    mission: 'webshop',
    difficulty: 'Einsteiger',
    timeLimitMin: 10,
    host: 'app-host',
    user: 'pruefer',
    // ASCII-Banner für Raumliste und Einsatzbeschreibung, höchstens 60 Zeichen breit
    banner: String.raw`
██████╗  ██████╗  ██████╗██╗  ██╗███████╗██████╗
██╔══██╗██╔═══██╗██╔════╝██║ ██╔╝██╔════╝██╔══██╗
██║  ██║██║   ██║██║     █████╔╝ █████╗  ██████╔╝
██║  ██║██║   ██║██║     ██╔═██╗ ██╔══╝  ██╔══██╗
██████╔╝╚██████╔╝╚██████╗██║  ██╗███████╗██║  ██║
╚═════╝  ╚═════╝  ╚═════╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #0742               [ DRINGEND ]  ║
╠═══════════════════════════════════════════════╣
║  Von       Mira, Entwicklungsteam             ║
║  Betreff   Webshop geht Freitag live          ║
║  Host      app-host                           ║
║  Doku      „läuft“                            ║
║  Auftrag   AUDIT // MISSION WEBSHOP           ║
╚═══════════════════════════════════════════════╝`,
    // Abschluss: Badge und Schluss-Banner, gespiegelt zum Banner am Anfang
    finale: {
        badge: 'Container-Wächter',
        banner: String.raw`
██████╗  ██████╗  ██████╗██╗  ██╗███████╗██████╗
██╔══██╗██╔═══██╗██╔════╝██║ ██╔╝██╔════╝██╔══██╗
██║  ██║██║   ██║██║     █████╔╝ █████╗  ██████╔╝
██║  ██║██║   ██║██║     ██╔═██╗ ██╔══╝  ██╔══██╗
██████╔╝╚██████╔╝╚██████╗██║  ██╗███████╗██║  ██║
╚═════╝  ╚═════╝  ╚═════╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #0742               [ ERLEDIGT ]  ║
╠═══════════════════════════════════════════════╣
║  An        Mira, Entwicklungsteam             ║
║  Betreff   Prüfbericht Webshop                ║
║  Host      app-host                           ║
║  Status    Bericht übergeben                  ║
║  Auftrag   MISSION WEBSHOP // ERFÜLLT         ║
║  Badge     CONTAINER-WÄCHTER                  ║
╚═══════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Montag, 07:52 Uhr. Im Sicherheitsteam ist es noch still, da landet ein Ticket mit dem Vermerk „dringend“ in deiner Queue.',
            'Mira aus dem Entwicklungsteam schreibt: Am Freitag geht der neue Webshop live. Der Docker-Host dahinter wurde vor einem Jahr von einem externen Dienstleister eingerichtet, die Doku besteht aus einer einzigen Notiz: „läuft“. Ob das sicher ist, weiß niemand.',
            'Der Betrieb gibt dir dafür ein Prüfkonto mit sudo-Rechten frei. Die Freigabe läuft nach zehn Minuten automatisch ab. Mira wartet auf deine Einschätzung, damit das Team bis Freitag noch nachbessern kann.'
        ],
        mission: 'Verschaffe dir einen Überblick, was auf dem Host läuft, und finde die Stellen, an denen er angreifbar ist. Am Ende steht ein kurzer Prüfbericht, mit dem Mira und ihr Team arbeiten können.',
        rules: [
            'Nur lesen: nichts installieren, keine Container starten oder stoppen, kein docker exec.',
            'Jede Beobachtung wird am Standardwert von Docker gemessen. Ein Befund ist eine Abweichung zum Schlechteren.',
            'Die Schritte schalten sich der Reihe nach frei. Erst orientieren, dann bewerten.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Ankommen',
            intro: 'Du bist eingeloggt. Bevor du irgendetwas bewertest, verschaffst du dir einen Überblick: Was darfst du, was läuft hier?',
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

Für eine Prüfung ist das ein Befund für sich. Ein Prüfkonto braucht nur Leserechte. \`ALL\` ist bequem, verstößt aber gegen das Prinzip der geringsten Rechte. Schreib im Bericht dazu, mit welchen Rechten du geprüft hast.`,
                    display: 'sudo -l',
                    output: OUT.sudoL,
                    note: '(ALL : ALL) ALL heißt: jeder Befehl als jeder Benutzer. Mehr als genug für eine lesende Prüfung.'
                },
                {
                    id: 's2', type: 'cmd', xp: 25,
                    prompt: 'Wie prüfen wir die Docker-Version?',
                    commands: [/^docker version( .+)?$/i],
                    root: OUT.version.split('\n\nServer:')[0] + '\n' + denied('version'),
                    near: [
                        { match: /^docker (--version|-v)$/i, output: 'Docker version 24.0.7, build afdd53b', note: 'Das ist nur die Version des Clients. Gesucht ist auch die des Daemons, der die Container ausführt.' }
                    ],
                    hint: 'Docker hat einen Unterbefehl, der genauso heißt wie das, was du suchst. Ohne Bindestriche.',
                    hint2: 'Der Befehl ist sudo docker und dahinter das englische Wort für Version, klein geschrieben.',
                    deepDive: `### 1. tl;dr
\`docker version\` zeigt zwei Versionen: die des Clients (des Befehls \`docker\`) und die des Servers (des Daemons \`dockerd\`). Für die Sicherheit zählen beide, schwerer wiegt der Server.
---
> **Tux-Ansage:** Zwei Zahlen, zwei Programme: Wer nur eine liest, prüft das falsche.
---
### 2. Deep Dive
\`docker\` selbst ist nur ein Client. Er schickt API-Aufrufe an den Daemon, und der startet die Container. Drei Befehle sehen ähnlich aus:

- \`docker --version\` zeigt nur die Version des Clients.
- \`docker version\` zeigt Client und Server.
- \`docker info\` zeigt den Server mit seiner gesamten Konfiguration.

Nur die Server-Version gezielt auslesen:

\`\`\`
sudo docker version --format '{{.Server.Version}}'
\`\`\`

Ein Client darf neuer sein als der Server, er handelt die API-Version aus. Deshalb fällt ein veralteter Daemon im Alltag oft gar nicht auf.
---
### 3. Schaubild
\`\`\`
docker (Client) --API--> dockerd --> containerd --> runc
                         (Server)                    |
                                                Container
\`\`\``,
                    display: 'sudo docker version',
                    output: OUT.version,
                    note: 'Zwei Teile, zwei Versionen: oben der Client, unten der Server (dockerd). Merk dir beide, gleich kommt die Bewertung.'
                },
                {
                    id: 's3', type: 'cmd', xp: 25,
                    prompt: 'Welche Container laufen gerade?',
                    commands: [/^docker (ps|container (ls|list|ps))( .+)?$/i],
                    root: denied('containers/json'),
                    hint: 'Wie bei Prozessen unter Linux: zwei Buchstaben.',
                    hint2: 'sudo docker und dahinter ps, die Abkürzung für „process status“.',
                    deepDive: `### 1. tl;dr
\`docker ps\` listet die laufenden Container mit Name, Image, Status und veröffentlichten Ports. Für ein Audit ist das das Inventar.
---
> **Tux-Ansage:** Ohne Inventar ist jedes Audit ein Blindflug.
---
### 2. Deep Dive
\`docker ps\` zeigt nur laufende Container. \`docker ps -a\` zeigt auch gestoppte. Die fallen gern durchs Raster, obwohl auch sie Images, Volumes und Konfiguration mitbringen.

Nützliche Varianten:

\`\`\`
sudo docker ps -a
sudo docker ps --format 'table {{.Names}}\\t{{.Image}}\\t{{.Ports}}'
sudo docker container ls        # gleicher Befehl, neue Schreibweise
\`\`\`

Auf diese Spalten achtest du:

- **IMAGE:** Ist die Version festgelegt oder steht dort ein beweglicher Name?
- **PORTS:** Lauscht der Port auf \`0.0.0.0\` (alle Schnittstellen) oder nur auf \`127.0.0.1\`?`,
                    display: 'sudo docker ps',
                    output: OUT.ps,
                    note: 'Vier Container. Name, Image und veröffentlichte Ports sind das Inventar für alles, was folgt.'
                }
            ]
        },
        {
            id: 't2',
            title: 'Erste Befunde',
            intro: 'Der Überblick steht. Jetzt schaust du genauer hin: Was in diesen Ausgaben würde dich als Angreifer freuen?',
            steps: [
                {
                    id: 's4', type: 'finding', xp: 50, ref: 's2',
                    prompt: 'Prüfe in eolstat, ob Client- und Server-Version aus docker version noch Support haben. Was ist hier das Problem?',
                    eolstat: { path: '#ctr/docker-engine', label: 'Docker Engine', excerpt: OUT.eol },
                    choices: [
                        'Client und Server sprechen unterschiedliche API-Versionen, deshalb schlagen Befehle fehl.',
                        'Server 20.10.24 und Client 24.0.7 stammen aus Zweigen ohne Support, Sicherheitsupdates kommen keine mehr.',
                        'Die Community-Edition darf auf Servern nicht eingesetzt werden.',
                        'Kein Problem, der Client ist neuer als der Server und gleicht das aus.'
                    ],
                    correct: 1,
                    keywords: [['veralt', 'zu alt', 'alte version', 'alte haupt', 'eol', 'end of life', 'support', 'sicherheitsupdate', 'update', 'patch']],
                    hint: 'Such in eolstat die Zweige beider Versionen, 20.10 und 24.0, und lies ihren Status. Was bedeutet „Kein Support“ für neue Sicherheitslücken?',
                    hint2: 'Der Zweig 20.10 hat seit Dezember 2023 keinen Support mehr, der Zweig 24.0 seit Juni 2024. Offene Lücken bleiben in beiden offen.',
                    deepDive: `### 1. tl;dr
Beide Teile laufen mit Versionen ohne Support: der Daemon mit 20.10, der Client mit 24.0. Schwerer wiegt der Server, denn er führt die Container aus. Ein neuerer Client macht einen alten Daemon nicht sicher, und hier ist auch der Client schon veraltet.
---
> **Tux-Ansage:** Neuer Lack macht keinen rostigen Motor neu. Und hier ist auch der Lack schon abgelaufen.
---
### 2. Deep Dive
Lücken im Daemon und in der Runtime wirken sich direkt auf die Isolation aus, etwa bei Ausbrüchen über runc. Solche Fehler werden nur in gepflegten Versionen behoben.

Prüfen:

\`\`\`
docker --version                                       # Client, braucht kein root
sudo docker version --format '{{.Server.Version}}'
apt-cache policy docker-ce docker-ce-cli docker.io     # woher stammen die Pakete?
\`\`\`

Es gibt zwei Quellen für das Paket:

- **docker-ce:** kommt aus Dockers eigenem Repository und folgt dessen Support-Zeitraum.
- **docker.io:** kommt aus der Distribution. Manche Distributionen spielen Sicherheitsfixes in ältere Versionen zurück (Backport). Ob das der Fall ist, steht in den Sicherheitshinweisen der Distribution.

Empfehlung für den Bericht: Daemon und Client auf einen gepflegten Zweig heben, am besten gemeinsam aus derselben Quelle (bei docker-ce die Pakete docker-ce und docker-ce-cli). Vorher in einer Testumgebung prüfen, ob die Container damit laufen.`,
                    finding: { level: 'BEFUND', text: 'Der Daemon läuft mit **20.10.24**, der Client mit **24.0.7**. Laut eolstat haben beide Zweige keinen Support mehr (20.10 seit dem 10.12.2023, 24.0 seit dem 08.06.2024): bekannte Lücken bleiben offen, neue werden nicht mehr behoben. Schwerer wiegt der Server, denn er läuft als root und führt die Container aus.' }
                },
                {
                    id: 's5', type: 'finding', xp: 50, ref: 's3',
                    prompt: 'Schau auf die Spalte PORTS von docker ps. Was ist hier das Problem?',
                    choices: [
                        'Der Webserver web lauscht auf 443 statt auf 80.',
                        'Der Container app veröffentlicht keinen Port und ist deshalb nicht erreichbar.',
                        'Die Datenbank db ist auf allen Schnittstellen (0.0.0.0:5432) von außen erreichbar.',
                        'Der Container monitor hat keine Ports und gilt deshalb als abgestürzt.'
                    ],
                    correct: 2,
                    keywords: [['5432', 'postgres', 'datenbank', 'db'], ['0.0.0.0', 'offen', 'öffentlich', 'oeffentlich', 'außen', 'aussen', 'erreichbar', 'exponiert', 'netz', 'alle schnittstellen', 'freigegeben', 'veröffentlicht']],
                    hint: 'Welcher Dienst sollte nur intern erreichbar sein, steht hier aber mit 0.0.0.0?',
                    hint2: 'Port 5432 ist PostgreSQL. Davor steht 0.0.0.0, also jede Schnittstelle. Wer sollte die Datenbank erreichen dürfen?',
                    deepDive: `### 1. tl;dr
\`0.0.0.0:5432->5432/tcp\` macht die Datenbank auf allen Schnittstellen des Hosts erreichbar. Docker schreibt dafür eigene iptables-Regeln, an denen ufw und firewalld nicht ankommen.
---
> **Tux-Ansage:** Eine Firewall, die man umgehen kann, ist eine Dekoration.
---
### 2. Deep Dive
\`-p 5432:5432\` veröffentlicht den Port auf jeder Adresse des Hosts. Docker leitet die Pakete per DNAT um, noch bevor die INPUT-Kette greift. Deshalb sieht ufw davon nichts. Der Verkehr läuft über die Ketten \`FORWARD\` und \`DOCKER\`.

Besser, je nach Bedarf:

\`\`\`
# gar nicht veröffentlichen, die App erreicht die DB im Docker-Netz
docker network create backend
docker run --network backend --name db postgres:16

# nur lokal erreichbar
docker run -p 127.0.0.1:5432:5432 postgres:16
\`\`\`

Eigene Filterregeln gehören in die Kette \`DOCKER-USER\`. Docker lässt sie beim Neustart stehen.
---
### 3. Schaubild
\`\`\`
Netz --> PREROUTING (DNAT) --> FORWARD/DOCKER --> Container
              |
              +--x  INPUT (ufw) wird nie erreicht
\`\`\``,
                    finding: { level: 'BEFUND', text: '`0.0.0.0:5432` macht PostgreSQL auf allen Schnittstellen erreichbar. Docker schreibt dafür eigene Firewall-Regeln an ufw und firewalld vorbei. Besser: kein Port-Mapping, oder nur `127.0.0.1:5432`.' }
                },
                {
                    id: 's6', type: 'finding', xp: 50, ref: 's3',
                    prompt: 'Noch einmal docker ps, diesmal die Spalte IMAGE. Was ist hier fraglich?',
                    choices: [
                        'nginx:1.25-alpine ist zu klein für einen Webserver.',
                        'postgres:13 ist kein offizielles Image.',
                        'agent/collector:2.1 hat eine Versionsnummer, das ist unüblich.',
                        'shop:latest ist kein fester Versionsstand. Welcher Code läuft, ist nicht nachvollziehbar.'
                    ],
                    correct: 3,
                    keywords: [['latest']],
                    hint: 'Ein Tag ist eigentlich eine Versionsangabe. Bei welchem Image steht keine?',
                    hint2: 'Bei shop steht als Tag latest. Ist das eine Versionsnummer oder nur ein Name, der wandert?',
                    deepDive: `### 1. tl;dr
\`latest\` ist nur der Standard-Tag. Er zeigt auf das Image, das zuletzt so benannt wurde. Welcher Code wirklich läuft, ist damit nicht nachvollziehbar, und nach dem nächsten Pull kann es anderer sein.
---
> **Tux-Ansage:** „Latest“ heißt nicht „aktuell“, sondern „Überraschung“.
---
### 2. Deep Dive
Ein Tag ist ein veränderlicher Zeiger. Fest ist nur der Digest, also die Prüfsumme des Images.

\`\`\`
sudo docker image inspect shop:latest --format '{{index .RepoDigests 0}}'
# shop@sha256:4f1c...
\`\`\`

Ein bewegliches Tag hat drei Folgen:

- **Kein Rollback:** Die Vorversion lässt sich nicht gezielt wieder starten.
- **Kein Abgleich mit Schwachstellen-Scans:** Unklar, welcher Stand gescannt wurde.
- **Lieferkette:** Wer das Tag in der Registry überschreibt, bestimmt, was beim nächsten Start läuft.

Besser ist eine feste Version (\`shop:2.4.1\`), noch fester ist der Digest (\`shop@sha256:…\`). Updates kommen dann bewusst über einen Pull-Request und nicht nebenbei mit dem nächsten Pull.`,
                    finding: { level: 'PRÜFEN', text: '`shop:latest` ist ein beweglicher Name, kein Versionsstand. Nach dem nächsten Pull läuft womöglich anderer Code. Besser: feste Version oder Digest (`@sha256:…`).' }
                }
            ]
        },
        {
            id: 't3',
            title: 'Wie ist der Daemon erreichbar?',
            intro: 'Standard ist: Der Docker-Daemon lauscht nur auf dem lokalen Unix-Socket /var/run/docker.sock. Prüfe, ob das hier auch so ist.',
            steps: [
                {
                    id: 's7', type: 'cmd', xp: 25,
                    prompt: 'Welche TCP-Ports sind auf dem Host offen und welcher Prozess lauscht dort?',
                    commands: [new RegExp('^(ss|netstat)' + ssOpt('t', 'tcp') + ssOpt('l', 'listening') + ssOpt('p', 'processes|program') + SS_ARGS, 'i')],
                    near: [
                        { match: new RegExp('^(ss|netstat)' + ssOpt('t', 'tcp') + ssOpt('l', 'listening') + SS_ARGS, 'i'), output: OUT.ss.replace(/ +users:.*$/gm, '').replace(/ +Process$/m, ''), note: 'Die Ports stimmen, aber es fehlt, welcher Prozess lauscht. Dafür gibt es die Option -p.' }
                    ],
                    root: OUT.ss.replace(/ +users:.*$/gm, ''),
                    rootPartial: true, // ss läuft ohne root, nur die Prozess-Spalte bleibt leer
                    hint: 'ss mit den Optionen für TCP, lauschend, Prozess und numerisch: vier Buchstaben.',
                    hint2: 'sudo ss und dahinter die vier Buchstaben t, l, p und n, zusammengeschrieben nach einem Bindestrich.',
                    deepDive: `### 1. tl;dr
\`ss -tlpn\` zeigt alle lauschenden TCP-Ports mit dem Prozess, der sie hält. Die Ports stehen als Zahl, nicht als Dienstname.
---
> **Tux-Ansage:** Ports lügen nicht, man muss sie nur fragen.
---
### 2. Deep Dive
Die Optionen einzeln:

- \`-t\`: nur TCP
- \`-l\`: nur lauschende Sockets
- \`-p\`: zugehöriger Prozess (braucht root, sonst fehlt die Spalte)
- \`-n\`: Zahlen statt Namen, also \`5432\` statt \`postgresql\`

\`ss\` ersetzt das ältere \`netstat\`. Für UDP nimmst du \`-ulpn\`.

Bei Docker gibt es zwei Arten von Einträgen:

- **docker-proxy:** Das sind veröffentlichte Container-Ports. Sie gehören zu dem, was \`docker ps\` zeigt.
- **dockerd selbst:** Dann lauscht der Daemon mit seiner API im Netz. Das ist nie ein Container-Port.

\`\`\`
sudo ss -tlpn | grep -v docker-proxy
\`\`\``,
                    display: 'sudo ss -tlpn',
                    output: OUT.ss,
                    note: 'Ganz rechts steht, welcher Prozess den Port hält. docker-proxy sind veröffentlichte Container-Ports, aber eine Zeile gehört dockerd selbst.'
                },
                {
                    id: 's8', type: 'finding', xp: 75, ref: 's7',
                    prompt: 'Was ist hier das Problem?',
                    choices: [
                        'sshd lauscht auf Port 22, das ist ein Befund.',
                        'dockerd lauscht auf TCP-Port 2375, ohne TLS und für jeden im Netz erreichbar.',
                        'docker-proxy darf keine Ports öffnen.',
                        'IPv6 ist aktiv, das ist unsicher.'
                    ],
                    correct: 1,
                    keywords: [['2375', 'dockerd', 'daemon', 'api'], ['tls', 'verschlüssel', 'verschluessel', 'netz', 'tcp', 'erreichbar', 'offen', 'authentifiz', 'ungeschützt', 'ungeschuetzt']],
                    hint: 'Eine Zeile gehört nicht docker-proxy, sondern dockerd selbst.',
                    hint2: 'Die Zeile mit dockerd zeigt Port 2375. Docker nutzt 2376 mit TLS. Und 2375?',
                    deepDive: `### 1. tl;dr
dockerd lauscht auf \`0.0.0.0:2375\`, das ist die Docker-API ohne TLS und ohne Anmeldung. Wer den Port erreicht, kann Container starten und ist damit root auf dem Host.
---
> **Tux-Ansage:** Ein offener Port 2375 ist kein Befund, das ist eine Einladung.
---
### 2. Deep Dive
Im Standard lauscht dockerd nur auf dem Unix-Socket \`/var/run/docker.sock\`. Port 2375 ist die unverschlüsselte TCP-Variante, Port 2376 die mit TLS.

So einfach ist der Angriff (Beispieladresse):

\`\`\`
curl http://192.0.2.10:2375/version
docker -H tcp://192.0.2.10:2375 run -v /:/host -it alpine chroot /host
\`\`\`

Der zweite Befehl gibt eine root-Shell auf dem Host. Dafür braucht es kein Passwort und keinen Exploit.

Wenn eine Fernsteuerung wirklich nötig ist:

- **Über SSH:** \`docker -H ssh://benutzer@host ps\` oder per \`docker context\`. Das braucht keinen offenen Port.
- **Mit TLS:** auf 2376 mit \`tlsverify\` und Client-Zertifikaten. Ohne Prüfung der Client-Zertifikate schützt TLS nur die Verbindung, nicht den Zugang.`,
                    finding: { level: 'BEFUND', text: 'dockerd lauscht auf **2375**, dem Port **ohne TLS**. Wer ihn erreicht, steuert Docker ohne Anmeldung und ist damit root auf dem Host. Standard ist nur der Unix-Socket. Wenn Fernzugriff nötig ist: Port 2376 mit `--tlsverify`.' }
                },
                {
                    id: 's9', type: 'cmd', xp: 25,
                    prompt: 'Woher kommt diese Einstellung? Lies die Konfigurationsdatei des Daemons.',
                    commands: [/^(cat|less|more|head|bat|batcat|view|jq \.) \/etc\/docker\/daemon\.json$/i],
                    hint: 'Die Datei heißt daemon.json und liegt unter /etc/docker/.',
                    hint2: 'sudo cat /etc/docker/daemon.json',
                    deepDive: `### 1. tl;dr
In \`/etc/docker/daemon.json\` steht \`"hosts"\` mit \`tcp://0.0.0.0:2375\`. Das ist die Ursache des offenen Ports. Achte auch darauf, welche Härtung in der Datei fehlt.
---
> **Tux-Ansage:** Ein Befund ohne Ursache ist nur die halbe Miete.
---
### 2. Deep Dive
dockerd nimmt Einstellungen aus zwei Quellen:

- aus \`daemon.json\`
- aus den Startoptionen in der systemd-Unit

Steht dieselbe Option an beiden Stellen, startet der Daemon nicht. Ein typisches Beispiel ist \`-H fd://\` in der Unit zusammen mit \`"hosts"\` in der JSON-Datei. Deshalb prüfst du beide Quellen:

\`\`\`
sudo cat /etc/docker/daemon.json
systemctl cat docker | grep ExecStart
sudo docker info          # wirksame Einstellungen
\`\`\`

Diese Einträge lohnen einen Blick:

- **\`hosts\`:** Hier darf kein \`tcp://\` ohne TLS stehen.
- **\`tls\`, \`tlsverify\`:** sind Pflicht, sobald die API im Netz erreichbar ist.
- **\`userns-remap\`, \`no-new-privileges\`, \`icc\`:** typische Härtungen.
- **\`log-opts\`:** Ohne Größenbegrenzung können Logs die Platte füllen.`,
                    display: 'sudo cat /etc/docker/daemon.json',
                    output: OUT.daemonJson,
                    note: 'Da ist sie: tcp://0.0.0.0:2375 in "hosts". Achte auch darauf, was in der Datei fehlt.'
                },
                {
                    id: 's10', type: 'finding', xp: 50, ref: 's9',
                    prompt: 'Welche Härtung fehlt in dieser daemon.json?',
                    choices: [
                        'userns-remap: root im Container ist sonst auch root (UID 0) auf dem Host.',
                        'log-driver: ohne ihn gibt es keine Logs.',
                        'icc: muss auf true stehen, damit Container sicher sind.',
                        'Es fehlt nichts, die Datei ist vollständig.'
                    ],
                    correct: 0,
                    keywords: [['userns', 'user namespace', 'user-namespace', 'usernamespace', 'remap']],
                    hint: 'Gesucht ist die Einstellung, die root im Container auf einen unprivilegierten Benutzer auf dem Host abbildet.',
                    hint2: 'Gesucht ist ein Schlüssel mit userns im Namen. Er steht für User-Namespaces.',
                    deepDive: `### 1. tl;dr
\`userns-remap\` ist nicht gesetzt. Damit ist root im Container dieselbe UID 0 wie root auf dem Host. Bricht jemand aus dem Container aus, landet er als echter root auf dem Host.
---
> **Tux-Ansage:** Root im Container sollte draußen ein Niemand sein.
---
### 2. Deep Dive
Mit User-Namespaces bildet Docker die UIDs im Container auf einen unprivilegierten Bereich des Hosts ab. Der Bereich steht in \`/etc/subuid\` und \`/etc/subgid\`.

\`\`\`
{
  "userns-remap": "default"
}
\`\`\`

Mit \`default\` legt Docker den Benutzer \`dockremap\` an. UID 0 im Container wird dann zum Beispiel zu UID 100000 auf dem Host.

Bevor du die Einstellung empfiehlst, kläre die Nebenwirkungen:

- Bestehende Volumes und Bind-Mounts gehören danach dem falschen Benutzer.
- \`--privileged\` und \`--pid=host\` brauchen pro Container \`--userns=host\`. Genau solche Container gehören aber ohnehin auf den Prüfstand.
- Images und Container liegen danach in einem eigenen Verzeichnis. Für Docker sieht das aus wie ein Neuanfang.

Deshalb steht hier PRÜFEN und nicht BEFUND. Die Alternative ist rootless Docker: Dann läuft schon der Daemon ohne root.`,
                    finding: { level: 'PRÜFEN', text: 'Kein `userns-remap` (Standard: aus). root im Container ist damit dieselbe UID 0 wie auf dem Host. Härtung wäre `"userns-remap": "default"`, vorher aber Volumes und Images auf Verträglichkeit testen.' }
                }
            ]
        },
        {
            id: 't4',
            title: 'Wer darf Docker steuern?',
            intro: 'Der Socket /var/run/docker.sock gehört root und der Gruppe docker. Wer in dieser Gruppe ist, braucht kein sudo, um Container zu starten. Auch einen, der das ganze Host-Dateisystem einhängt.',
            steps: [
                {
                    id: 's11', type: 'cmd', xp: 25,
                    prompt: 'Wer ist Mitglied der Gruppe docker?',
                    commands: [/^getent group docker$/i, /^grep (-w )?['"]?\^?docker['":]*? \/etc\/group$/i, /^cat \/etc\/group \| grep (-w )?docker$/i],
                    hint: 'getent fragt Einträge aus den Systemdatenbanken ab, zum Beispiel aus group.',
                    hint2: 'getent, dann die Datenbank group, dann der Gruppenname docker.',
                    deepDive: `### 1. tl;dr
\`getent group docker\` zeigt die Gruppe docker mit ihrer GID und den Mitgliedern. Mitglieder dieser Gruppe dürfen den Docker-Socket ohne sudo benutzen.
---
> **Tux-Ansage:** Wer die Gruppen kennt, kennt die Hintertüren.
---
### 2. Deep Dive
\`getent\` fragt alle Quellen ab, die in \`/etc/nsswitch.conf\` stehen, also auch LDAP oder SSSD. \`cat /etc/group\` sieht nur die lokale Datei.

\`\`\`
getent group docker
docker:x:998:deploy,jenkins,johndoe
\`\`\`

Eine Falle: Die Liste am Ende enthält nur die **zusätzlichen** Mitglieder. Hat jemand die GID 998 als **primäre** Gruppe, taucht er hier nicht auf. Deshalb gehört eine Gegenprobe dazu:

\`\`\`
getent passwd | awk -F: '$4 == 998 {print $1}'
id johndoe
\`\`\``,
                    display: 'getent group docker',
                    output: OUT.group,
                    note: 'Hinter der Gruppen-ID 998 stehen die Mitglieder, durch Komma getrennt.'
                },
                {
                    id: 's12', type: 'finding', xp: 50, ref: 's11',
                    prompt: 'Was ist hier das Problem?',
                    choices: [
                        'Die Gruppen-ID 998 ist zu niedrig.',
                        'Drei Konten sind in der Gruppe docker und damit faktisch root, darunter ein Personenkonto.',
                        'Die Gruppe docker darf nur ein Mitglied haben, sonst startet der Daemon nicht.',
                        'Kein Problem, die Gruppe erlaubt nur lesenden Zugriff.'
                    ],
                    correct: 1,
                    keywords: [['root', 'admin', 'privileg', 'vollzugriff', 'voller zugriff', 'volle rechte', 'alle rechte']],
                    hint: 'Was kann man tun, wenn man Container starten darf, ohne sudo zu brauchen?',
                    hint2: 'Mitglieder der Gruppe docker dürfen Container starten. Was passiert, wenn so ein Container das Dateisystem des Hosts einhängt?',
                    deepDive: `### 1. tl;dr
Wer in der Gruppe docker ist, kann ohne Passwort root auf dem Host werden: \`docker run -v /:/host\` hängt das ganze Dateisystem ein. Die Gruppe ist im Standard leer. Jede Mitgliedschaft braucht eine Begründung.
---
> **Tux-Ansage:** Die Gruppe docker ist sudo ohne Passwort, nur mit anderem Namen.
---
### 2. Deep Dive
Der Daemon läuft als root. Wer ihm Befehle geben darf, lässt ihn also als root arbeiten:

\`\`\`
docker run --rm -it -v /:/host alpine chroot /host sh
# root-Shell auf dem Host, ohne sudo und ohne Log in auth.log
\`\`\`

Die Docker-Dokumentation nennt die Gruppe selbst „root-equivalent“.

Was im Bericht empfohlen wird:

- **Mitglieder entfernen:** \`sudo gpasswd -d johndoe docker\`
- **Für Menschen:** sudo mit Protokoll. Rootless Docker für die Entwicklung.
- **Für CI wie jenkins:** einen eigenen Build-Host oder Runner, kein Zugriff auf den produktiven Daemon.
---
### 3. Schaubild
\`\`\`
johndoe (Gruppe docker)
   |
   v
/var/run/docker.sock --> dockerd (root)
                            |
                            v
            Container mit -v /:/host --> root auf Host
\`\`\``,
                    finding: { level: 'BEFUND', text: 'deploy, jenkins und johndoe sind über die Gruppe docker **faktisch root**: `docker run -v /:/host` reicht. Standard: Die Gruppe ist leer. Jede Mitgliedschaft muss begründet sein; Personenkonten gehören nicht hinein.' }
                }
            ]
        },
        {
            id: 't5',
            title: 'Wie sind die Container gehärtet?',
            intro: 'Docker-Standard: kein --privileged, eigener PID-Namespace, 14 Standard-Capabilities, kein Docker-Socket im Container. Jede Abweichung davon siehst du mit docker inspect.',
            steps: [
                {
                    id: 's13', type: 'cmd', xp: 25,
                    prompt: 'Schau dir die Konfiguration des Containers app genauer an.',
                    commands: [/^docker (container )?inspect( (-f|--format)( |=)?.+)? \/?app$/i],
                    root: denied('containers/app/json'),
                    hint: 'Der Unterbefehl heißt wie „untersuchen“ auf Englisch, dahinter der Containername.',
                    hint2: 'sudo docker inspect und dahinter der Containername app.',
                    deepDive: `### 1. tl;dr
\`docker inspect app\` gibt die vollständige Konfiguration des Containers als JSON aus. Für die Sicherheit zählt vor allem der Block \`HostConfig\`.
---
> **Tux-Ansage:** Die Wahrheit über einen Container steht im JSON, nicht im Wiki.
---
### 2. Deep Dive
Die Ausgabe ist lang. Mit \`--format\` holst du dir gezielt einzelne Felder:

\`\`\`
sudo docker inspect -f '{{.HostConfig.CapAdd}}' app
sudo docker inspect -f '{{json .HostConfig}}' app | jq .
\`\`\`

Diese Felder prüfst du in jedem Audit:

- **\`Privileged\`:** muss \`false\` sein
- **\`CapAdd\` / \`CapDrop\`:** Rechte über den Standard hinaus
- **\`SecurityOpt\`:** zum Beispiel \`no-new-privileges\`, AppArmor, seccomp
- **\`PidMode\`, \`NetworkMode\`, \`IpcMode\`:** dürfen nicht auf \`host\` stehen
- **\`Binds\`:** welche Pfade vom Host eingehängt sind
- **\`ReadonlyRootfs\`:** ob das Dateisystem schreibgeschützt ist
- **\`Config.User\`:** leer heißt, der Container läuft als root`,
                    display: 'sudo docker inspect app',
                    output: OUT.inspectApp,
                    note: 'Spannend ist der Block HostConfig: Dort steht, mit welchen Rechten der Container läuft.'
                },
                {
                    id: 's14', type: 'finding', xp: 75, ref: 's13',
                    prompt: 'Was ist hier das Problem?',
                    choices: [
                        'RestartPolicy unless-stopped startet den Container zu oft neu.',
                        'Der Container hat die Capability SYS_ADMIN zusätzlich bekommen.',
                        'AppArmorProfile docker-default ist zu streng.',
                        'Das Volume app_data ist beschreibbar.'
                    ],
                    correct: 1,
                    keywords: [['sys_admin', 'sys admin', 'sysadmin', 'cap_sys_admin']],
                    hint: 'Schau auf CapAdd.',
                    hint2: 'In CapAdd steht SYS_ADMIN. Gehört das zu den 14 Capabilities, die Docker jedem Container mitgibt?',
                    deepDive: `### 1. tl;dr
\`SYS_ADMIN\` gehört nicht zum Standardsatz von Docker. Diese Capability erlaubt unter anderem \`mount\` und ist ein bekannter Weg, aus dem Container auszubrechen. Man nennt sie auch „das neue root“.
---
> **Tux-Ansage:** Wer SYS_ADMIN verteilt, sollte gute Gründe und ein gutes Gewissen haben.
---
### 2. Deep Dive
Capabilities teilen die Macht von root in Einzelrechte auf. Docker gibt jedem Container 14 davon, unter anderem:

- \`CHOWN\`, \`DAC_OVERRIDE\`, \`FOWNER\`, \`FSETID\`
- \`SETUID\`, \`SETGID\`, \`SETPCAP\`, \`SETFCAP\`
- \`NET_BIND_SERVICE\`, \`NET_RAW\`
- \`KILL\`, \`MKNOD\`, \`SYS_CHROOT\`, \`AUDIT_WRITE\`

\`SYS_ADMIN\` ist ein Sammelbecken aus Hunderten Rechten. Die bekanntesten sind \`mount\`, Namespaces und Operationen auf cgroups. Mit cgroup v1 und ohne AppArmor gibt es einen bekannten Ausbruch über \`release_agent\`.

Prüfen, was ein Prozess wirklich hat:

\`\`\`
grep Cap /proc/1/status     # im Container
capsh --decode=00000000a80425fb
\`\`\`

Gute Praxis: \`--cap-drop ALL\` und danach nur einzeln das wieder hinzufügen, was die Anwendung nachweislich braucht.`,
                    finding: { level: 'BEFUND', text: '`CapAdd: SYS_ADMIN` gehört nicht zu den 14 Standard-Capabilities. Sie erlaubt unter anderem `mount` und ist ein bekannter Ausbruchsweg. Begründung einholen, sonst entfernen. Dazu läuft app als root (`"User": ""`).' }
                },
                {
                    id: 's15', type: 'cmd', xp: 25,
                    prompt: 'Und jetzt der Container monitor.',
                    commands: [/^docker (container )?inspect( (-f|--format)( |=)?.+)? \/?monitor$/i],
                    root: denied('containers/monitor/json'),
                    hint: 'Gleicher Befehl wie eben, anderer Containername.',
                    hint2: 'Der Befehl ist derselbe wie eben, nur steht am Ende monitor statt app.',
                    deepDive: `### 1. tl;dr
\`docker inspect monitor\` zeigt die Konfiguration des Containers monitor. Lies \`HostConfig\` und vergleiche mit dem Standard: unprivilegiert, eigene Namespaces, keine Host-Pfade.
---
> **Tux-Ansage:** Ein Container nach dem anderen, gründlich schlägt schnell.
---
### 2. Deep Dive
Bei vielen Containern lohnt sich eine Übersicht in einer Zeile pro Container:

\`\`\`
sudo docker inspect -f \\
  '{{.Name}} priv={{.HostConfig.Privileged}} pid={{.HostConfig.PidMode}} caps={{.HostConfig.CapAdd}} binds={{.HostConfig.Binds}}' \\
  $(sudo docker ps -q)
\`\`\`

So siehst du auf einen Blick, welcher Container aus der Reihe fällt. Das gilt besonders für Container für Monitoring, Backup und CI, denn die bekommen gern „mal eben alles“.`,
                    display: 'sudo docker inspect monitor',
                    output: OUT.inspectMonitor,
                    note: 'Lies HostConfig von oben nach unten und vergleiche mit dem Standard aus der Einleitung.'
                },
                {
                    id: 's16', type: 'finding', xp: 75, ref: 's15',
                    prompt: 'Was ist hier das Problem? Nenne die schwerste Abweichung in HostConfig.',
                    choices: [
                        'NetworkMode host ist langsamer als bridge.',
                        'Der Container hat kein Speicherlimit (Memory 0).',
                        'Privileged ist true: alle Capabilities, Zugriff auf Host-Geräte, dazu PidMode host.',
                        'RestartPolicy always ist nicht erlaubt.'
                    ],
                    correct: 2,
                    keywords: [['privileg']],
                    hint: 'Ein einziges Feld schaltet fast alle Schutzmechanismen auf einmal ab.',
                    hint2: 'Das Feld heißt Privileged und steht auf true. Daneben steht noch PidMode.',
                    deepDive: `### 1. tl;dr
\`Privileged: true\` schaltet fast die ganze Isolation ab: alle Capabilities, alle Geräte, kein seccomp, kein AppArmor. Zusammen mit \`PidMode: host\` liegt der Host offen.
---
> **Tux-Ansage:** Privileged ist kein Container mehr, das ist ein Prozess mit Kostüm.
---
### 2. Deep Dive
Was \`--privileged\` bewirkt:

- Der Container hat alle Capabilities statt 14.
- Er sieht alle Geräte unter \`/dev\`, auch die Festplatten des Hosts.
- Er läuft ohne seccomp-Filter und ohne AppArmor- oder SELinux-Profil.
- \`/sys\` und \`/proc\` sind beschreibbar.

Damit ist der Ausbruch eine Sache von Sekunden:

\`\`\`
mount /dev/sda1 /mnt          # Host-Platte einhängen
nsenter -t 1 -m -u -i -n -p sh  # mit pid=host: Shell im Host
\`\`\`

PID 1 ist bei \`pid=host\` der init-Prozess des Hosts. \`nsenter\` springt in dessen Namespaces.

Für Monitoring reicht fast immer ein Bündel aus einzelnen Capabilities und schreibgeschützten Mounts wie \`/proc:/host/proc:ro\`.`,
                    finding: { level: 'BEFUND', text: 'monitor läuft mit `Privileged: true` und `PidMode: host`: alle Capabilities, Zugriff auf Host-Geräte, alle Host-Prozesse sichtbar, AppArmor aus. Das ist praktisch kein Container mehr.' }
                },
                {
                    id: 's17', type: 'finding', xp: 75, ref: 's15',
                    prompt: 'Bei monitor ist noch etwas vom Host eingehängt. Was ist daran gefährlich?',
                    choices: [
                        'Der Docker-Socket ist eingehängt: Wer den Container übernimmt, steuert den Daemon und startet beliebige Container.',
                        '/host ist schreibgeschützt eingehängt, das verhindert das Monitoring.',
                        'Bind-Mounts sind grundsätzlich verboten.',
                        'Nichts, Monitoring braucht diese Mounts.'
                    ],
                    correct: 0,
                    keywords: [['docker.sock', 'socket', 'sock']],
                    hint: 'Schau auf Binds. Welche Datei dort kennst du schon aus Aufgabe 4?',
                    hint2: 'In Binds steht /var/run/docker.sock. Wer diesen Socket hat, kann dem Daemon alles befehlen, was du mit sudo docker kannst.',
                    deepDive: `### 1. tl;dr
Wer \`/var/run/docker.sock\` eingehängt hat, steuert den Docker-Daemon. Damit kann er neue privilegierte Container starten. Auch \`:ro\` hilft nicht: Ein schreibgeschützter Mount verhindert keine Verbindung zum Socket.
---
> **Tux-Ansage:** Den Docker-Socket weiterzugeben heißt, den Generalschlüssel zu verleihen.
---
### 2. Deep Dive
Der Socket ist die vollständige Docker-API. Aus dem Container heraus genügt \`curl\`:

\`\`\`
curl --unix-socket /var/run/docker.sock http://localhost/containers/json
\`\`\`

Ab hier gilt dasselbe wie bei Port 2375 und der Gruppe docker: \`docker run -v /:/host …\` führt zu root auf dem Host.

Eine Falle: \`-v /var/run/docker.sock:/var/run/docker.sock:ro\` schützt nur die Datei vor dem Löschen. Verbinden und Befehle schicken geht trotzdem.

Bessere Wege, je nach Bedarf:

- **Agent ohne Socket:** Er liest Metriken über cgroups oder \`/proc\`.
- **Socket-Proxy mit Erlaubnisliste:** Er lässt zum Beispiel nur GET auf \`/containers\` durch.
- **Sauberer Ausweg:** Läuft monitor dauerhaft mit Socket, kommt er auf eigene Hardware oder bleibt bewusst als Risiko dokumentiert.`,
                    finding: { level: 'BEFUND', text: 'Der eingehängte `/var/run/docker.sock` gibt dem Container volle Kontrolle über den Daemon. Wer monitor übernimmt, startet beliebige privilegierte Container. Dazu ist `/` vom Host als `/host` sichtbar.' }
                }
            ]
        },
        {
            id: 't6',
            title: 'Bewertung',
            intro: '08:04 Uhr. Noch eine Minute, dann ist das Konto gesperrt. Der Betriebsleiter will nur eins wissen: Wo fangen wir an?',
            steps: [
                {
                    id: 's18', type: 'finding', xp: 100,
                    prompt: 'Über welchen Container führt der kürzeste Weg von einem übernommenen Container zu root auf dem Host?',
                    choices: ['web', 'app', 'db', 'monitor'],
                    correct: 3,
                    keywords: [['monitor']],
                    hint: 'Welcher Container hat gleich mehrere Ausbruchswege auf einmal?',
                    hint2: 'Es ist der Container, bei dem du Privileged, PidMode host und den Docker-Socket gefunden hast.',
                    deepDive: `### 1. tl;dr
monitor vereint drei Wege, aus dem Container auszubrechen: \`--privileged\`, \`pid=host\` und den Docker-Socket. Wer monitor übernimmt, ist sofort root auf dem Host. Das ist Priorität 1, gleichauf mit dem offenen Port 2375.
---
> **Tux-Ansage:** Ein guter Bericht zeigt nicht nur Löcher, sondern den kürzesten Weg hindurch.
---
### 2. Deep Dive
Für die Reihenfolge im Bericht zählen zwei Fragen:

- **Erreichbarkeit:** Wie leicht kommt ein Angreifer an den Startpunkt?
- **Wirkung:** Wie weit kommt er von dort?

So ordnen sich die Wege von diesem Host ein:

- **Port 2375:** aus dem Netz erreichbar, führt direkt zu root. Kommt ganz nach oben.
- **monitor:** Drei Wege führen von dort zu root. Jeder einzelne reicht schon.
- **app mit SYS_ADMIN:** führt zu root, wenn weitere Bedingungen dazukommen.
- **Gruppe docker:** erfordert ein Konto auf dem Host, führt dann aber direkt zu root.

Schreib zu jedem Befund die kleinste wirksame Maßnahme. Ein Port, der geschlossen ist, wiegt mehr als zehn halbfertige Härtungen.
---
### 3. Schaubild
\`\`\`
Netz --> :2375 dockerd ------------------> root auf Host
monitor --privileged / pid / socket ----> root auf Host
app --SYS_ADMIN (+ Bedingungen) --------> root auf Host
Gruppe docker --docker run -v /:/host --> root auf Host
\`\`\``,
                    finding: { level: 'BEFUND', text: 'monitor vereint drei Ausbruchswege: `--privileged`, `pid=host` und den Docker-Socket. Priorität 1 im Bericht, gleichauf mit dem offenen Port 2375, über den man den Host sogar ganz ohne Container übernimmt.' }
                }
            ]
        }
    ]
};
