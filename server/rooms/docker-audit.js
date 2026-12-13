// Geführter Raum "Docker-Audit: Mission Webshop".
// Fiktiver Host, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
//
// Aufbau: tasks[] mit steps[] in fester Reihenfolge. Zwei Schritt-Arten:
//   cmd     – das passende Kommando eintippen. commands: RegExp-Liste, geprüft ohne führendes "sudo".
//             near: plausible, aber nicht gesuchte Kommandos mit echter Ausgabe und Hinweis.
//   finding – "Was ist hier das Problem?". Stufe leicht: choices + correct (Index),
//             mittel/schwer: Freitext, jede Gruppe in keywords braucht mindestens einen Treffer.
// finding.level: BEFUND | PRÜFEN | OK – Härtung immer als Abweichung vom Standardwert beschreiben.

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
                    display: 'sudo -l',
                    output: OUT.sudoL,
                    note: '(ALL : ALL) ALL heißt: jeder Befehl als jeder Benutzer. Mehr als genug für eine lesende Prüfung.'
                },
                {
                    id: 's2', type: 'cmd', xp: 25,
                    prompt: 'Wie prüfen wir die Docker-Version?',
                    commands: [/^docker version( --format .+)?$/i],
                    near: [
                        { match: /^docker (--version|-v)$/i, output: 'Docker version 24.0.7, build afdd53b', note: 'Das ist nur die Version des Clients. Gesucht ist auch die des Daemons, der die Container ausführt.' }
                    ],
                    hint: 'Docker hat einen Unterbefehl, der genauso heißt wie das, was du suchst. Ohne Bindestriche.',
                    display: 'sudo docker version',
                    output: OUT.version,
                    note: 'Zwei Teile, zwei Versionen: oben der Client, unten der Server (dockerd). Merk dir beide, gleich kommt die Bewertung.'
                },
                {
                    id: 's3', type: 'cmd', xp: 25,
                    prompt: 'Welche Container laufen gerade?',
                    commands: [/^docker (ps|container (ls|list|ps))( -a| --all)?$/i],
                    hint: 'Wie bei Prozessen unter Linux: zwei Buchstaben.',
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
                    prompt: 'Schau auf die Ausgabe von docker version. Was ist hier das Problem?',
                    choices: [
                        'Client und Server sprechen unterschiedliche API-Versionen, deshalb schlagen Befehle fehl.',
                        'Der Daemon läuft mit 20.10.24, einer alten Hauptversion ohne Sicherheitsupdates.',
                        'Die Community-Edition darf auf Servern nicht eingesetzt werden.',
                        'Kein Problem, der Client ist aktuell und das reicht.'
                    ],
                    correct: 1,
                    keywords: [['veralt', 'zu alt', 'alte version', 'alte haupt', 'eol', 'end of life', 'support', 'sicherheitsupdate', 'update', 'patch']],
                    hint: 'Vergleiche die Version unter „Server“ mit der unter „Client“. Welche davon führt die Container aus?',
                    finding: { level: 'BEFUND', text: 'Der Daemon läuft mit **20.10.24** und liegt damit mehrere Hauptversionen hinter dem Client. Diese Linie bekommt keine Sicherheitsupdates mehr. Maßgeblich ist immer der Server, denn er läuft als root und führt die Container aus.' }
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
                    commands: [/^(ss|netstat) (?=-\S*t)(?=-\S*l)-[tlpnua]+$/i],
                    hint: 'ss mit den Optionen für TCP, lauschend, Prozess und numerisch: vier Buchstaben.',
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
                    keywords: [['2375', 'dockerd', 'daemon', 'api'], ['2375', 'tls', 'verschlüssel', 'verschluessel', 'netz', 'tcp', 'erreichbar', 'offen', 'authentifiz', 'ungeschützt', 'ungeschuetzt']],
                    hint: 'Eine Zeile gehört nicht docker-proxy, sondern dockerd selbst.',
                    finding: { level: 'BEFUND', text: 'dockerd lauscht auf **2375**, dem Port **ohne TLS**. Wer ihn erreicht, steuert Docker ohne Anmeldung und ist damit root auf dem Host. Standard ist nur der Unix-Socket. Wenn Fernzugriff nötig ist: Port 2376 mit `--tlsverify`.' }
                },
                {
                    id: 's9', type: 'cmd', xp: 25,
                    prompt: 'Woher kommt diese Einstellung? Lies die Konfigurationsdatei des Daemons.',
                    commands: [/^(cat|less|more|head|bat|batcat|view|jq \.) \/etc\/docker\/daemon\.json$/i],
                    hint: 'Die Datei heißt daemon.json und liegt unter /etc/docker/.',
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
                    hint: 'Der Unterbefehl heißt wie „untersuchen“ auf Englisch, dahinter der Containername.',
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
                    finding: { level: 'BEFUND', text: '`CapAdd: SYS_ADMIN` gehört nicht zu den 14 Standard-Capabilities. Sie erlaubt unter anderem `mount` und ist ein bekannter Ausbruchsweg. Begründung einholen, sonst entfernen. Dazu läuft app als root (`"User": ""`).' }
                },
                {
                    id: 's15', type: 'cmd', xp: 25,
                    prompt: 'Und jetzt der Container monitor.',
                    commands: [/^docker (container )?inspect( (-f|--format)( |=)?.+)? \/?monitor$/i],
                    hint: 'Gleicher Befehl wie eben, anderer Containername.',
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
                    finding: { level: 'BEFUND', text: 'monitor vereint drei Ausbruchswege: `--privileged`, `pid=host` und den Docker-Socket. Priorität 1 im Bericht, gleichauf mit dem offenen Port 2375, über den man den Host sogar ganz ohne Container übernimmt.' }
                }
            ]
        }
    ]
};
