// Geführter Raum "GitHub-Projekt: Mission Erstflug".
// Fiktives Konto und Projekt, alle Ausgaben sind Beispieldaten. Lösungen verlassen den Server nie.
//
// Aufbau und Schritt-Arten wie in docker-audit.js (cmd, finding).
// Kein Audit, sondern ein Bauprojekt: vom Ordner auf dem Laptop bis zur ersten veröffentlichten Version.
// finding.level: BEFUND | PRÜFEN | OK

const MAIL = '12345678+johndoe@users.noreply.github.com';

const OUT = {
    ls: String.raw`total 20
drwxr-xr-x  2 johndoe johndoe 4096 Mar 06 15:02 .
drwx------ 14 johndoe johndoe 4096 Mar 06 14:55 ..
-rw-------  1 johndoe johndoe   41 Mar 06 14:58 .env
-rw-r--r--  1 johndoe johndoe  120 Mar 06 15:02 README.md
-rwxr-xr-x  1 johndoe johndoe  187 Mar 06 14:57 serverinfo.sh`,

    init: 'Initialized empty Git repository in /home/johndoe/serverinfo/.git/',

    status1: String.raw`On branch main

No commits yet

Untracked files:
  (use "git add <file>..." to include in what will be committed)
        .env
        README.md
        serverinfo.sh

nothing added to commit but untracked files present (use "git add" to track)`,

    status2: String.raw`On branch main

No commits yet

Changes to be committed:
  (use "git rm --cached <file>..." to unstage)
        new file:   .gitignore
        new file:   README.md
        new file:   serverinfo.sh
`,

    commit1: String.raw`[main (root-commit) 4f2a9c1] Erste Fassung von serverinfo
 3 files changed, 14 insertions(+)
 create mode 100644 .gitignore
 create mode 100644 README.md
 create mode 100755 serverinfo.sh`,

    keygen: String.raw`Generating public/private ed25519 key pair.
Enter file in which to save the key (/home/johndoe/.ssh/id_ed25519):
Enter passphrase for "/home/johndoe/.ssh/id_ed25519" (empty for no passphrase):
Enter same passphrase again:
Your identification has been saved in /home/johndoe/.ssh/id_ed25519
Your public key has been saved in /home/johndoe/.ssh/id_ed25519.pub`,

    sshTest: "Hi johndoe! You've successfully authenticated, but GitHub does not provide shell access.",

    push1: String.raw`Enumerating objects: 5, done.
Counting objects: 100% (5/5), done.
Writing objects: 100% (5/5), 612 bytes | 612.00 KiB/s, done.
To github.com:johndoe/serverinfo.git
 * [new branch]      main -> main
branch 'main' set up to track 'origin/main'.`,

    diff: String.raw`diff --git a/serverinfo.sh b/serverinfo.sh
index 8c1d2f0..b7e4a93 100755
--- a/serverinfo.sh
+++ b/serverinfo.sh
@@ -4,3 +4,4 @@
 echo "Rechner:  $(hostname)"
 echo "Kernel:   $(uname -r)"
 echo "Speicher: $(free -h | awk '/^Mem/ {print $3 " von " $2}')"
+echo "Laufzeit: $(uptime -p)"`,

    commit2: String.raw`[laufzeit 91be07d] Laufzeit anzeigen
 1 file changed, 1 insertion(+)`,

    push2: String.raw`remote:
remote: Create a pull request for 'laufzeit' on GitHub by visiting:
remote:      https://github.com/johndoe/serverinfo/pull/new/laufzeit
remote:
To github.com:johndoe/serverinfo.git
 * [new branch]      laufzeit -> laufzeit
branch 'laufzeit' set up to track 'origin/laufzeit'.`,

    main: String.raw`Switched to branch 'main'
Your branch is up to date with 'origin/main'.`,

    pull: String.raw`From github.com:johndoe/serverinfo
   4f2a9c1..c03d5e8  main       -> origin/main
Updating 4f2a9c1..c03d5e8
Fast-forward
 serverinfo.sh | 1 +
 1 file changed, 1 insertion(+)`,

    pushTag: String.raw`To github.com:johndoe/serverinfo.git
 * [new tag]         v0.1.0 -> v0.1.0`
};

const NO_ADD_ENV = { match: /^git add (?:-f )?\.env$/, output: '', note: 'Genau diese Datei soll draußen bleiben. Nimm alles auf, was nicht ausgeschlossen ist.' };

module.exports = {
    id: 'github-projekt',
    title: 'GitHub-Projekt: Mission Erstflug',
    summary: 'Dein kleines Skript soll raus aus dem Ordner und rein ins Netz. Vom ersten git init über Branch und Pull Request bis zur Version 0.1.0, und ohne dass ein Geheimnis mitfliegt.',
    group: 'dienste',
    nav: 'github',
    mission: 'erstflug',
    difficulty: 'Einsteiger',
    timeLimitMin: 20,
    host: 'laptop',
    user: 'johndoe',
    // ASCII-Banner für Raumliste und Einsatzbeschreibung, höchstens 60 Zeichen breit
    banner: String.raw`
 ██████╗ ██╗████████╗██╗  ██╗██╗   ██╗██████╗
██╔════╝ ██║╚══██╔══╝██║  ██║██║   ██║██╔══██╗
██║  ███╗██║   ██║   ███████║██║   ██║██████╔╝
██║   ██║██║   ██║   ██╔══██║██║   ██║██╔══██╗
╚██████╔╝██║   ██║   ██║  ██║╚██████╔╝██████╔╝
 ╚═════╝ ╚═╝   ╚═╝   ╚═╝  ╚═╝ ╚═════╝ ╚═════╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1501                    [ NEU ]  ║
╠═══════════════════════════════════════════════╣
║  Von       Sami, Admin-Team                   ║
║  Betreff   Dein Skript, bitte teilen          ║
║  Host      laptop                             ║
║  Doku      „liegt auf meinem Desktop“         ║
║  Auftrag   PROJEKT // MISSION ERSTFLUG        ║
╚═══════════════════════════════════════════════╝`,
    // Abschluss: Badge und Schluss-Banner, gespiegelt zum Banner am Anfang
    finale: {
        badge: 'Erstflieger',
        banner: String.raw`
 ██████╗ ██╗████████╗██╗  ██╗██╗   ██╗██████╗
██╔════╝ ██║╚══██╔══╝██║  ██║██║   ██║██╔══██╗
██║  ███╗██║   ██║   ███████║██║   ██║██████╔╝
██║   ██║██║   ██║   ██╔══██║██║   ██║██╔══██╗
╚██████╔╝██║   ██║   ██║  ██║╚██████╔╝██████╔╝
 ╚═════╝ ╚═╝   ╚═╝   ╚═╝  ╚═╝ ╚═════╝ ╚═════╝

╔═══════════════════════════════════════════════╗
║  SEC-TICKET #1501               [ ERLEDIGT ]  ║
╠═══════════════════════════════════════════════╣
║  An        Sami, Admin-Team                   ║
║  Betreff   serverinfo v0.1.0 ist da           ║
║  Host      laptop                             ║
║  Status    Veröffentlicht                     ║
║  Auftrag   MISSION ERSTFLUG // ERFÜLLT        ║
║  Badge     ERSTFLIEGER                        ║
╚═══════════════════════════════════════════════╝`
    },
    briefing: {
        scene: [
            'Freitag, 15 Uhr. Du hast ein kleines Skript geschrieben: serverinfo.sh zeigt Rechnername, Kernel und Speicher. Sami aus dem Admin-Team hat es gesehen und will es auch.',
            'Bisher liegt es in einem Ordner auf deinem Laptop. Per Mail verschicken geht, aber welche Fassung ist dann in drei Wochen die richtige?',
            'Also bekommt das Skript ein Zuhause auf GitHub. Danach baust du es gleich weiter, so wie es Teams jeden Tag tun.'
        ],
        mission: 'Mach aus dem Ordner ein Git-Projekt, bring es auf GitHub, erweitere es über einen Branch mit Pull Request und veröffentliche Version 0.1.0.',
        rules: [
            'Dein GitHub-Name ist hier johndoe, das Projekt heißt serverinfo. Beides ist nur gespielt, es geht nichts ins Netz.',
            'Du stehst schon im Ordner ~/serverinfo.',
            'Was auf GitHub liegt, ist kaum zurückzuholen. Deshalb schaust du vor jedem Commit nach, was mitkommt.'
        ]
    },
    tasks: [
        {
            id: 't1',
            title: 'Git kennenlernen',
            intro: 'Git ist das Programm auf deinem Rechner, das Fassungen verwaltet. GitHub ist die Webseite, auf der du sie teilst. Zuerst sagst du Git, wer du bist.',
            steps: [
                {
                    id: 's1', type: 'cmd', xp: 25,
                    prompt: 'Trag deinen Namen "John Doe" für alle Projekte auf diesem Rechner ein.',
                    commands: [/^git config (?:set )?--global (?:set )?user\.name (["'])John Doe\1$/],
                    near: [
                        { match: /^git config user\.name /, output: '', note: 'Das gälte nur für ein einzelnes Projekt. Für alle Projekte fehlt eine Option.' },
                        { match: /^git config --global user\.name John Doe$/, output: '', note: 'Ohne Anführungszeichen sieht Git zwei Wörter statt eines Namens.' }
                    ],
                    hint: 'Der Befehl beginnt mit git config. Für alle Projekte heißt auf Englisch „global“.',
                    hint2: 'git config --global user.name und dahinter der Name in Anführungszeichen.',
                    deepDive: `### 1. tl;dr
Git schreibt zu jeder Fassung, wer sie gemacht hat. Den Namen gibst du einmal an.
---
> **Tux-Ansage:** Unterschreib deine Arbeit. Dein Ich in drei Monaten will wissen, wen es anrufen muss.
---
### 2. Deep Dive
\`--global\` speichert die Angabe in \`~/.gitconfig\` und gilt für alle deine Projekte. Ohne die Option gilt sie nur für das Projekt, in dem du gerade stehst.

Der Name ist nur ein Text, keine Anmeldung. Jeder kann dort alles eintragen.`,
                    display: 'git config --global user.name "John Doe"',
                    output: '',
                    note: 'Keine Ausgabe heißt bei Git meistens: hat geklappt.'
                },
                {
                    id: 's2', type: 'cmd', xp: 25,
                    prompt: `Jetzt die Mailadresse. GitHub stellt dir dafür eine Ersatzadresse bereit: ${MAIL}`,
                    commands: [/^git config (?:set )?--global (?:set )?user\.email (["']?)12345678\+johndoe@users\.noreply\.github\.com\1$/],
                    near: [{ match: /^git config --global user\.email /, output: '', note: 'Der Befehl passt, die Adresse nicht. Nimm die Ersatzadresse aus der Aufgabe.' }],
                    hint: 'Fast derselbe Befehl wie eben, nur user.email statt user.name.',
                    hint2: 'git config --global user.email und dahinter die Adresse.',
                    deepDive: `### 1. tl;dr
Die Ersatzadresse findest du bei GitHub in den Einstellungen unter „Emails“.
---
> **Tux-Ansage:** Zahlen, Plus, Name. Sieht aus wie ein Unfall, ist aber deine Tarnkappe.
---
### 2. Deep Dive
Dort gibt es zwei passende Schalter:

- **Keep my email addresses private**: GitHub nutzt selbst nur noch die Ersatzadresse.
- **Block command line pushes that expose my email**: GitHub lehnt Commits mit deiner echten Adresse ab.

Beide zusammen sind ein gutes Sicherheitsnetz.`,
                    display: `git config --global user.email "${MAIL}"`,
                    output: '',
                    note: 'Eingetragen. Aber warum eigentlich der Umweg?'
                },
                {
                    id: 's3', type: 'finding', xp: 50, ref: 's2',
                    prompt: 'Warum nimmst du die Ersatzadresse und nicht deine echte?',
                    choices: [
                        'Weil Git keine normalen Mailadressen annimmt.',
                        'Weil die Adresse in jedem Commit steht und bei einem öffentlichen Projekt für alle lesbar ist.',
                        'Weil das Hochladen damit schneller geht.',
                        'Weil GitHub sonst Geld verlangt.'
                    ],
                    correct: 1,
                    keywords: [['oeffentlich', 'jeder', 'alle', 'sichtbar', 'lesbar', 'spam', 'privat', 'datenschutz']],
                    hint: 'Wo landet die Adresse, sobald das Projekt im Netz steht?',
                    hint2: 'In jedem Commit. Und wer kann die lesen?',
                    deepDive: `### 1. tl;dr
Name und Mailadresse stecken fest in jedem Commit. Öffentlich ist öffentlich.
---
> **Tux-Ansage:** Mailadressen im Netz sind wie Brotkrumen im Park. Die Tauben kommen.
---
### 2. Deep Dive
Wer dein Projekt herunterlädt, bekommt die ganze Geschichte mit und sieht mit \`git log\` jede Adresse.

Nachträglich ändern lässt sich das nur, indem man die Geschichte umschreibt. Kopien bei anderen erreichst du damit nicht mehr.`,
                    finding: { level: 'OK', text: 'Commits tragen die **Ersatzadresse** von GitHub. Die echte Mailadresse bleibt privat.' }
                }
            ]
        },
        {
            id: 't2',
            title: 'Der erste Commit',
            intro: 'Ein Commit ist eine gespeicherte Fassung mit einer kurzen Beschreibung. Bevor du eine anlegst, schaust du, was im Ordner liegt.',
            steps: [
                {
                    id: 's4', type: 'cmd', xp: 25,
                    prompt: 'Zeig alle Dateien im Ordner, auch die versteckten, in der langen Ansicht.',
                    commands: [/^ls (?:-la|-al|-lah|-alh|-l -a|-a -l|-lA|-Al)(?: \.\/?)?$/],
                    near: [{ match: /^ls(?: -l)?$/, output: 'README.md  serverinfo.sh', note: 'Da fehlt noch etwas. Dateien mit einem Punkt am Anfang zeigt ls nur auf Wunsch.' }],
                    hint: 'ls mit zwei Optionen.',
                    hint2: 'l für lang, a für alle.',
                    deepDive: `### 1. tl;dr
\`ls -la\` zeigt auch die Dateien, die man beim Hochladen gern übersieht.
---
> **Tux-Ansage:** Vor dem Abflug einmal unter die Sitze schauen.
---
### 2. Deep Dive
- **serverinfo.sh**: dein Skript.
- **README.md**: die Beschreibung. GitHub zeigt sie automatisch auf der Startseite des Projekts.
- **.env**: Einstellungen, die nur für deinen Rechner gelten. Mehr dazu gleich.`,
                    display: 'ls -la',
                    output: OUT.ls,
                    note: 'Drei Dateien. In der .env liegt der Zugangsschlüssel, mit dem dein Laptop beim Monitoring der Firma nachfragt.'
                },
                {
                    id: 's5', type: 'cmd', xp: 25,
                    prompt: 'Mach aus dem Ordner ein Git-Projekt. Der erste Branch soll main heißen.',
                    commands: [/^git init (?:-b[ =]?|--initial-branch[ =])main(?: \.)?$/],
                    near: [{ match: /^git init$/, output: 'hint: Using \'master\' as the name for the initial branch.', note: 'Das klappt auch, aber der Branch hieße dann je nach Git-Version master. GitHub nimmt main. Gib den Namen gleich mit an.' }],
                    hint: 'Der Befehl heißt git init. Den Namen des Branches gibst du mit einer Option an.',
                    hint2: 'git init -b und dahinter main.',
                    deepDive: `### 1. tl;dr
\`git init\` legt einen versteckten Ordner \`.git\` an. Darin steckt ab jetzt die ganze Geschichte des Projekts.
---
> **Tux-Ansage:** Ein Befehl, und dein Ordner hat ein Gedächtnis.
---
### 2. Deep Dive
An deinen Dateien ändert sich nichts. Löschst du \`.git\`, ist die Geschichte weg, die Dateien bleiben.

Ein **Branch** ist ein Entwicklungsstrang. Der wichtigste heißt \`main\`. Damit du den Namen nicht jedes Mal angeben musst:

\`git config --global init.defaultBranch main\``,
                    display: 'git init -b main',
                    output: OUT.init,
                    note: 'Das Projekt steht. Leer ist es trotzdem noch, Git nimmt nichts von selbst auf.'
                },
                {
                    id: 's6', type: 'cmd', xp: 25,
                    prompt: 'Frag Git nach dem aktuellen Stand.',
                    commands: [/^git status$/, /^git status (?:-s|--short|-sb)$/],
                    hint: 'Das englische Wort für Stand.',
                    hint2: 'git status',
                    deepDive: `### 1. tl;dr
\`git status\` ist der wichtigste Befehl überhaupt. Er ändert nichts und sagt dir immer, wo du stehst.
---
> **Tux-Ansage:** Im Zweifel: git status. Ohne Zweifel: auch.
---
### 2. Deep Dive
Eine Datei durchläuft drei Stationen:

\`\`\`
Ordner  --git add-->  Vormerkung  --git commit-->  Geschichte
\`\`\`

**Untracked files** kennt Git noch nicht. Sie liegen nur im Ordner.`,
                    display: 'git status',
                    output: OUT.status1,
                    note: 'Git sieht drei neue Dateien. Eine davon sollte dich stutzig machen.'
                },
                {
                    id: 's7', type: 'finding', xp: 50, ref: 's6',
                    prompt: 'Welche dieser Dateien darf nicht mit auf GitHub?',
                    choices: [
                        'Die README.md, Beschreibungen sind geheim.',
                        'Das Skript serverinfo.sh, Skripte lädt man nie hoch.',
                        'Die .env, darin steht ein Zugangsschlüssel.',
                        'Keine Sorge, GitHub entfernt Geheimnisse von selbst.'
                    ],
                    correct: 2,
                    keywords: [['.env', 'env-datei', 'env datei', 'zugangsschluessel']],
                    hint: 'In welcher Datei steckt etwas, das nur dich angeht?',
                    hint2: 'Die mit dem Punkt am Anfang.',
                    deepDive: `### 1. tl;dr
Passwörter, Schlüssel und Tokens gehören nie in ein Git-Projekt. Auch nicht in ein privates.
---
> **Tux-Ansage:** Was einmal in der Geschichte steht, steht da. Git vergisst nicht, das ist ja der Witz.
---
### 2. Deep Dive
Löschst du die Datei später, steckt sie trotzdem noch in den alten Commits. Automatische Suchläufe finden veröffentlichte Schlüssel oft innerhalb von Minuten.

Üblich ist eine Datei \`.env.example\` mit denselben Namen, aber ohne echte Werte. Die darf mit und zeigt anderen, was sie eintragen müssen.`,
                    finding: { level: 'BEFUND', text: 'Die **.env mit dem Zugangsschlüssel** würde beim nächsten `git add .` mitgenommen. Maßnahme: vor dem ersten Commit in die `.gitignore` eintragen.' }
                },
                {
                    id: 's8', type: 'cmd', xp: 25,
                    prompt: 'Schließ die Datei aus: Schreib .env mit echo in eine Datei namens .gitignore.',
                    commands: [/^echo (["']?)\.env\1 ?>>? ?(?:\.\/)?\.gitignore$/],
                    near: [{ match: /^echo .*\.gitignore ?> ?\.env$/, output: '', note: 'Vorsicht, verkehrt herum. So hättest du die .env überschrieben.' }],
                    hint: 'echo gibt einen Text aus, das Zeichen > leitet ihn in eine Datei.',
                    hint2: 'echo ".env" > und dahinter der Dateiname.',
                    deepDive: `### 1. tl;dr
Was in der \`.gitignore\` steht, übersieht Git absichtlich.
---
> **Tux-Ansage:** Die Gästeliste für den Türsteher, nur andersherum.
---
### 2. Deep Dive
Jede Zeile ist ein Name oder Muster, zum Beispiel \`*.log\` oder \`backup/\`.

Ein einzelnes \`>\` legt die Datei neu an und überschreibt eine vorhandene. Mit \`>>\` hängst du eine Zeile an.

Wichtig: Die \`.gitignore\` wirkt nur auf Dateien, die Git noch nicht kennt. Deshalb kommt sie **vor** dem ersten Commit.`,
                    display: 'echo ".env" > .gitignore',
                    output: '',
                    note: 'Die .gitignore selbst kommt mit ins Projekt. So gilt die Regel für alle, die mitarbeiten.'
                },
                {
                    id: 's9', type: 'cmd', xp: 25,
                    prompt: 'Merk jetzt alle übrigen Dateien im Ordner für den Commit vor.',
                    commands: [/^git add (?:\.|\.\/|-A|--all)$/, /^git add (?:\.gitignore|README\.md|serverinfo\.sh)(?: (?:\.gitignore|README\.md|serverinfo\.sh)){2}$/],
                    near: [NO_ADD_ENV],
                    hint: 'Hinzufügen heißt auf Englisch „add“. Ein Punkt steht für den aktuellen Ordner.',
                    hint2: 'git add und dahinter ein Punkt.',
                    deepDive: `### 1. tl;dr
\`git add\` legt Dateien in die Vormerkung. Gespeichert ist damit noch nichts.
---
> **Tux-Ansage:** Erst in den Einkaufswagen, dann an die Kasse.
---
### 2. Deep Dive
Die Vormerkung gibt dir die Wahl, was in einen Commit kommt. Hast du zwei Dinge geändert, machst du daraus zwei Commits.

Der Punkt nimmt alles, was nicht in der \`.gitignore\` steht. Bequem, aber nur gut, wenn du danach kontrollierst.`,
                    display: 'git add .',
                    output: '',
                    note: 'Vorgemerkt. Vertrauen ist gut, Nachsehen ist der nächste Schritt.'
                },
                {
                    id: 's10', type: 'cmd', xp: 25,
                    prompt: 'Prüf vor dem Commit, ob wirklich nur das Richtige vorgemerkt ist.',
                    commands: [/^git status$/, /^git status (?:-s|--short|-sb)$/],
                    hint: 'Den Befehl hattest du eben schon.',
                    hint2: 'git status',
                    deepDive: `### 1. tl;dr
Ein Blick auf \`git status\` vor jedem Commit verhindert die meisten peinlichen Momente.
---
> **Tux-Ansage:** Zwei Sekunden Kontrolle schlagen zwei Stunden Schlüsseltausch.
---
### 2. Deep Dive
Unter **Changes to be committed** steht genau, was mitkommt. Hast du etwas zu viel erwischt, nimmst du es wieder heraus:

\`git restore --staged <Datei>\`

Vor dem allerersten Commit heißt der Befehl \`git rm --cached <Datei>\`, so wie Git es auch in der Ausgabe vorschlägt.`,
                    display: 'git status',
                    output: OUT.status2,
                    note: 'Drei Dateien, keine .env. So soll es sein.'
                },
                {
                    id: 's11', type: 'cmd', xp: 25,
                    prompt: 'Speichere diese Fassung als ersten Commit. Die Beschreibung gibst du gleich mit an, der Text ist dir überlassen.',
                    commands: [/^git commit (?:-m|--message)[ =]?(["']).+\1$/],
                    near: [
                        { match: /^git commit$/, output: '', note: 'Damit öffnet sich ein Texteditor. Mit einer Option gibst du die Beschreibung direkt mit.' },
                        { match: /^git commit -m [^"']/, output: '', note: 'Setz die Beschreibung in Anführungszeichen, damit Git sie als einen Text versteht.' }
                    ],
                    hint: 'Die Option für die Beschreibung ist ein einzelner Buchstabe, m wie message.',
                    hint2: 'git commit -m "Dein Text"',
                    deepDive: `### 1. tl;dr
Ein Commit hält den Stand fest, mit Zeit, Name und Beschreibung.
---
> **Tux-Ansage:** „Änderungen“ ist keine Beschreibung. „asdf“ auch nicht.
---
### 2. Deep Dive
Schreib, **was** sich ändert und bei Bedarf **warum**:

- [ SCHLECHT ] \`update\`
- [ GUT ] \`Laufzeit des Servers anzeigen\`

Die Zeichen \`4f2a9c1\` in der Ausgabe sind der Anfang der eindeutigen Nummer dieses Commits. Alle Commits zeigt \`git log --oneline\`.`,
                    display: 'git commit -m "Erste Fassung von serverinfo"',
                    output: OUT.commit1,
                    note: 'Dein erster Commit. Er liegt allerdings nur auf deinem Laptop.'
                }
            ]
        },
        {
            id: 't3',
            title: 'Ab auf GitHub',
            intro: 'GitHub muss wissen, dass du es bist. Dafür nutzt du einen SSH-Schlüssel: einen Teil behältst du, den anderen bekommt GitHub.',
            steps: [
                {
                    id: 's12', type: 'cmd', xp: 25,
                    prompt: 'Erzeuge ein Schlüsselpaar vom Typ ed25519.',
                    commands: [/^ssh-keygen -t ed25519(?: -C (["']?)[^"']+\1)?$/],
                    near: [
                        { match: /^ssh-keygen$/, output: '', note: 'Neuere Versionen nehmen ed25519 von selbst, ältere noch RSA. Gib den Typ ausdrücklich an.' },
                        { match: /^ssh-keygen -t rsa/, output: '', note: 'RSA geht auch noch, gefragt ist aber der modernere Typ ed25519.' }
                    ],
                    hint: 'Das Programm heißt ssh-keygen, der Typ kommt hinter die Option t.',
                    hint2: 'ssh-keygen -t ed25519',
                    deepDive: `### 1. tl;dr
\`ssh-keygen\` erzeugt zwei zusammengehörige Dateien: einen geheimen und einen öffentlichen Schlüssel.
---
> **Tux-Ansage:** Vergib eine Passphrase. Ein Schlüssel ohne ist ein Haustürschlüssel mit Adressanhänger.
---
### 2. Deep Dive
Die **Passphrase** verschlüsselt den geheimen Schlüssel auf der Platte. Geht der Laptop verloren, nützt die Datei dem Finder nichts. Im Alltag merkt sich der \`ssh-agent\` die Passphrase für deine Sitzung.

Hast du schon einen Schlüssel, fragt das Programm, ob es ihn überschreiben soll. Dann besser Nein sagen.`,
                    display: 'ssh-keygen -t ed25519',
                    output: OUT.keygen,
                    note: 'Zwei Dateien sind entstanden. Lies die letzten beiden Zeilen genau.'
                },
                {
                    id: 's13', type: 'finding', xp: 50, ref: 's12',
                    prompt: 'Welche der beiden Dateien trägst du bei GitHub ein?',
                    choices: [
                        'id_ed25519.pub, den öffentlichen Schlüssel.',
                        'id_ed25519, den geheimen Schlüssel.',
                        'Beide, sicher ist sicher.',
                        'Keine, die Passphrase reicht.'
                    ],
                    correct: 0,
                    keywords: [['.pub', 'oeffentlich', 'public']],
                    hint: 'Eine Datei darf jeder sehen. Ihr Name verrät es.',
                    hint2: 'pub steht für public.',
                    deepDive: `### 1. tl;dr
Nur die Datei mit \`.pub\` verlässt deinen Rechner. Die andere nie.
---
> **Tux-Ansage:** Das Schloss darfst du verteilen. Den Schlüssel nicht.
---
### 2. Deep Dive
Den Inhalt zeigt \`cat ~/.ssh/id_ed25519.pub\`. Du kopierst ihn bei GitHub nach **Settings**, **SSH and GPG keys**, **New SSH key**.

Dort legst du auch gleich das leere Projekt an: oben auf **+**, dann **New repository**, Name \`serverinfo\`. Lass README und .gitignore dabei weg, die hast du ja schon.

Schalte bei der Gelegenheit die **Zwei-Faktor-Anmeldung** für dein Konto ein.`,
                    finding: { level: 'OK', text: 'Bei GitHub liegt nur der **öffentliche Schlüssel** (`.pub`). Der geheime bleibt mit Passphrase auf dem Laptop.' }
                },
                {
                    id: 's14', type: 'cmd', xp: 25,
                    prompt: 'Der Schlüssel ist eingetragen, das leere Projekt angelegt. Teste die Anmeldung per SSH bei git@github.com. Mit der Option -T verlangst du kein Terminal.',
                    commands: [/^ssh -T git@github\.com$/, /^ssh git@github\.com -T$/],
                    near: [
                        { match: /^ssh git@github\.com$/, output: 'PTY allocation request failed on channel 0', note: 'Fast. Die Option aus der Aufgabe fehlt noch.' },
                        { match: /^ssh .*johndoe@github\.com/, output: 'johndoe@github.com: Permission denied (publickey).', note: 'Bei GitHub heißt das Konto für alle git. Wer du bist, erkennt GitHub am Schlüssel.' }
                    ],
                    hint: 'ssh, dann die Option, dann die Adresse aus der Aufgabe.',
                    hint2: 'ssh -T git@github.com',
                    deepDive: `### 1. tl;dr
Begrüßt dich GitHub mit deinem Namen, passt der Schlüssel.
---
> **Tux-Ansage:** „Does not provide shell access“ klingt nach Fehler, ist aber ein freundliches Hallo.
---
### 2. Deep Dive
Beim allerersten Mal fragt SSH, ob du dem Server vertraust, und zeigt einen Fingerabdruck. Vergleiche ihn mit dem, den GitHub in seiner Dokumentation veröffentlicht, und antworte erst dann mit yes.

So merkst du, falls sich jemand anderes als GitHub ausgibt.`,
                    display: 'ssh -T git@github.com',
                    output: OUT.sshTest,
                    note: 'GitHub kennt dich.'
                },
                {
                    id: 's15', type: 'cmd', xp: 25,
                    prompt: 'Verbinde deinen Ordner mit dem Projekt auf GitHub. Die Gegenstelle soll origin heißen, die Adresse ist git@github.com:johndoe/serverinfo.git',
                    commands: [/^git remote add origin git@github\.com:johndoe\/serverinfo(?:\.git)?$/],
                    near: [{ match: /^git remote add git@/, output: 'usage: git remote add [<options>] <name> <url>', note: 'Vor der Adresse fehlt der Name der Gegenstelle.' }],
                    hint: 'Eine Gegenstelle heißt bei Git „remote“, und du willst eine hinzufügen.',
                    hint2: 'git remote add origin und dahinter die Adresse.',
                    deepDive: `### 1. tl;dr
\`origin\` ist nur ein Spitzname für die lange Adresse.
---
> **Tux-Ansage:** Wie im Telefonbuch: Einmal eintragen, danach reicht der Name.
---
### 2. Deep Dive
Der Name \`origin\` ist Gewohnheit, keine Pflicht. Die eingetragene Adresse zeigt \`git remote -v\`.

Bei diesem Schritt passiert noch nichts im Netz.`,
                    display: 'git remote add origin git@github.com:johndoe/serverinfo.git',
                    output: '',
                    note: 'Verbunden, aber noch nichts übertragen.'
                },
                {
                    id: 's16', type: 'cmd', xp: 25,
                    prompt: 'Lade den Branch main zu origin hoch, und zwar so, dass Git sich die Verbindung für später merkt.',
                    commands: [/^git push (?:-u|--set-upstream) origin main$/],
                    near: [
                        { match: /^git push$/, output: 'fatal: The current branch main has no upstream branch.', note: 'Git weiß noch nicht, wohin. Beim ersten Mal nennst du Gegenstelle und Branch.' },
                        { match: /^git push origin main$/, output: '', note: 'Das lädt hoch, merkt sich das Ziel aber nicht. Eine kurze Option fehlt.' },
                        { match: /^git push .*(?:-f|--force)/, output: '', note: 'Mit Gewalt überschreibst du auf der Gegenseite fremde Arbeit. Das brauchst du hier nicht.' }
                    ],
                    hint: 'Schieben heißt „push“. Die Option zum Merken ist ein kleines u.',
                    hint2: 'git push -u origin main',
                    deepDive: `### 1. tl;dr
\`git push\` überträgt deine Commits. Mit \`-u\` reicht ab dem nächsten Mal \`git push\`.
---
> **Tux-Ansage:** Start frei. Ab jetzt gibt es dein Skript zweimal, und das ist gut so.
---
### 2. Deep Dive
Übertragen werden nur Commits. Was du nicht gespeichert hast, bleibt auf dem Laptop.

Die Option \`--force\` überschreibt, was auf der Gegenseite liegt. Auf \`main\` hat sie nichts verloren.`,
                    display: 'git push -u origin main',
                    output: OUT.push1,
                    note: 'Dein Projekt ist auf GitHub. Sami hat schon einen Stern dagelassen und einen Wunsch: „Zeig doch noch, wie lange die Kiste läuft.“'
                }
            ]
        },
        {
            id: 't4',
            title: 'Weiterentwickeln',
            intro: 'Neues baust du nicht direkt auf main, sondern auf einem eigenen Branch. So bleibt main immer benutzbar.',
            steps: [
                {
                    id: 's17', type: 'cmd', xp: 25,
                    prompt: 'Leg einen neuen Branch namens laufzeit an und wechsle gleich dorthin.',
                    commands: [/^git switch (?:-c|--create) laufzeit$/, /^git checkout -b laufzeit$/],
                    near: [
                        { match: /^git branch laufzeit$/, output: '', note: 'Das legt den Branch an, du stehst aber weiter auf main. Es geht beides in einem Befehl.' },
                        { match: /^git switch laufzeit$/, output: 'fatal: invalid reference: laufzeit', note: 'Den Branch gibt es noch nicht. Zum Anlegen fehlt eine Option.' }
                    ],
                    hint: 'Wechseln heißt „switch“, anlegen „create“.',
                    hint2: 'git switch -c laufzeit',
                    deepDive: `### 1. tl;dr
\`git switch -c\` legt einen Branch an und wechselt hinein. Der ältere Befehl dafür ist \`git checkout -b\`.
---
> **Tux-Ansage:** Umbauen in der Werkstatt, nicht auf der Startbahn.
---
### 2. Deep Dive
Ein Branch kostet nichts, er ist nur ein Zeiger auf einen Commit. Geht dein Versuch schief, wirfst du ihn weg, und \`main\` hat nie davon erfahren.

Gib ihm einen Namen, der sagt, worum es geht.`,
                    display: 'git switch -c laufzeit',
                    output: "Switched to a new branch 'laufzeit'",
                    note: 'Du ergänzt jetzt im Editor eine Zeile in serverinfo.sh und speicherst.'
                },
                {
                    id: 's18', type: 'cmd', xp: 25,
                    prompt: 'Was genau hast du geändert? Lass dir den Unterschied zeigen.',
                    commands: [/^git diff(?: (?:\.\/)?serverinfo\.sh)?$/],
                    near: [{ match: /^git status$/, output: 'modified:   serverinfo.sh', note: 'Das sagt dir, welche Datei sich geändert hat. Gefragt ist, was darin anders ist.' }],
                    hint: 'Unterschied heißt „difference“, Git kürzt ab.',
                    hint2: 'git diff',
                    deepDive: `### 1. tl;dr
Zeilen mit **+** sind neu, Zeilen mit **-** sind weg. Der Rest ist nur Umgebung.
---
> **Tux-Ansage:** Lies deine Änderung einmal selbst, bevor es andere tun.
---
### 2. Deep Dive
\`git diff\` zeigt, was du geändert, aber noch nicht vorgemerkt hast. Schon Vorgemerktes zeigt \`git diff --staged\`.

Hier fallen vergessene Testzeilen auf, und auch Passwörter, die nur kurz drinstehen sollten.`,
                    display: 'git diff',
                    output: OUT.diff,
                    note: 'Eine neue Zeile, sonst nichts. Passt.'
                },
                {
                    id: 's19', type: 'cmd', xp: 25,
                    prompt: 'Speichere die Änderung als Commit. Weil Git die Datei schon kennt, geht Vormerken und Beschreiben in einem Befehl.',
                    commands: [/^git commit (?:-am|-a -m|--all -m) ?(["']).+\1$/],
                    near: [
                        { match: /^git commit -m /, output: 'no changes added to commit (use "git add" and/or "git commit -a")', note: 'Es ist noch nichts vorgemerkt. Eine zusätzliche Option erledigt das gleich mit.' },
                        { match: /^git add /, output: '', note: 'Auch richtig, das wäre der Weg in zwei Schritten. Probier hier den kürzeren.' }
                    ],
                    hint: 'Zur Option m kommt ein a für „all“.',
                    hint2: 'git commit -am "Dein Text"',
                    deepDive: `### 1. tl;dr
\`-a\` merkt alle geänderten Dateien vor, die Git schon kennt.
---
> **Tux-Ansage:** Ein kleiner Schritt, ein Commit. Große Haufen will später niemand lesen.
---
### 2. Deep Dive
Ganz **neue** Dateien nimmt \`-a\` nicht mit, für sie brauchst du weiter \`git add\`. Das ist praktisch, denn so rutscht nichts Unbekanntes hinein.`,
                    display: 'git commit -am "Laufzeit anzeigen"',
                    output: OUT.commit2,
                    note: 'Gespeichert auf dem Branch laufzeit. Auf main ist alles beim Alten.'
                },
                {
                    id: 's20', type: 'cmd', xp: 25,
                    prompt: 'Lade den neuen Branch zu GitHub hoch, wieder so, dass Git sich das Ziel merkt.',
                    commands: [/^git push (?:-u|--set-upstream) origin (?:laufzeit|HEAD)$/],
                    near: [
                        { match: /^git push$/, output: 'fatal: The current branch laufzeit has no upstream branch.', note: 'Jeder neue Branch braucht beim ersten Mal die ausführliche Form.' },
                        { match: /^git push .*main$/, output: 'Everything up-to-date', note: 'Auf main gibt es nichts Neues. Du willst den anderen Branch hochladen.' }
                    ],
                    hint: 'Wie beim ersten Hochladen, nur mit anderem Branch.',
                    hint2: 'git push -u origin laufzeit',
                    deepDive: `### 1. tl;dr
Der Branch liegt jetzt auch auf GitHub, neben \`main\`.
---
> **Tux-Ansage:** GitHub reicht dir den Link zum nächsten Schritt gleich mit. Nett, oder?
---
### 2. Deep Dive
Zeilen mit \`remote:\` kommen von GitHub selbst. Der Link darin öffnet das Formular für einen **Pull Request**.`,
                    display: 'git push -u origin laufzeit',
                    output: OUT.push2,
                    note: 'In der Ausgabe steckt ein Link. Den öffnest du im Browser.'
                },
                {
                    id: 's21', type: 'finding', xp: 50, ref: 's20',
                    prompt: 'GitHub bietet dir einen Pull Request an. Wozu ist der gut?',
                    choices: [
                        'Er löscht alte Dateien vom Laptop.',
                        'Er lädt das Projekt schneller herunter.',
                        'Er macht das Projekt privat.',
                        'Er schlägt die Änderung für main vor, und andere können sie vorher ansehen und besprechen.'
                    ],
                    correct: 3,
                    keywords: [['vorschl', 'schlaeg', 'review', 'ansehen', 'anschau', 'besprech', 'gegenles', 'pruef', 'zusammenfuehr', 'merge', 'uebernehm', 'uebernomm']],
                    hint: 'Sami soll noch einen Blick darauf werfen können, bevor es auf main landet.',
                    hint2: 'Du bittest darum, dass deine Änderung übernommen wird.',
                    deepDive: `### 1. tl;dr
Ein Pull Request ist ein Vorschlag: „Bitte übernehmt meinen Branch in main.“
---
> **Tux-Ansage:** Vier Augen sehen mehr als zwei. Selbst wenn zwei davon Sami gehören.
---
### 2. Deep Dive
Auf der Seite sehen alle den Unterschied, können einzelne Zeilen kommentieren und zustimmen. Erst mit **Merge** landet die Änderung auf \`main\`. Den Branch darfst du danach löschen.

Auch allein lohnt sich das: Du liest deine Änderung noch einmal, und automatische Prüfungen können mitlaufen.

Damit niemand die Abkürzung nimmt, lässt sich \`main\` in den Einstellungen schützen. Direktes Hochladen ist dann gesperrt.
---
### 3. Schaubild
\`\`\`
main      ---o-----------------o--->
              \\               /
laufzeit       o---o---> Pull Request
\`\`\``,
                    finding: { level: 'OK', text: 'Änderungen kommen über einen **Pull Request** nach main. Sami hat ihn angesehen und zugestimmt.' }
                },
                {
                    id: 's22', type: 'cmd', xp: 25,
                    prompt: 'Sami hat zugestimmt, du hast auf Merge geklickt. Wechsle auf dem Laptop zurück zu main.',
                    commands: [/^git (?:switch|checkout) main$/],
                    near: [{ match: /^git switch -c main$/, output: "fatal: a branch named 'main' already exists", note: 'main gibt es schon, du musst ihn nicht neu anlegen.' }],
                    hint: 'Derselbe Befehl wie beim Anlegen, nur ohne die Option dafür.',
                    hint2: 'git switch main',
                    deepDive: `### 1. tl;dr
Beim Wechseln tauscht Git die Dateien im Ordner aus. Die neue Zeile ist gerade wieder verschwunden.
---
> **Tux-Ansage:** Keine Panik, sie ist nicht weg. Sie ist nur woanders.
---
### 2. Deep Dive
Der Merge ist auf GitHub passiert, dein Laptop weiß davon noch nichts.

Die Meldung „up to date with origin/main“ ist hier eine Falle: Git vergleicht nur mit dem, was es beim letzten Kontakt gesehen hat. Nachgefragt hat es nicht.`,
                    display: 'git switch main',
                    output: OUT.main,
                    note: '„Up to date“? Dein Laptop hat bei GitHub noch gar nicht nachgefragt.'
                },
                {
                    id: 's23', type: 'cmd', xp: 25,
                    prompt: 'Hol dir den neuen Stand von GitHub.',
                    commands: [/^git pull(?: --ff-only)?(?: origin main)?$/],
                    near: [
                        { match: /^git fetch/, output: '   4f2a9c1..c03d5e8  main       -> origin/main', note: 'Damit fragst du nur nach, was es Neues gibt. Übernommen ist es noch nicht.' },
                        { match: /^git clone /, output: "fatal: destination path 'serverinfo' already exists and is not an empty directory.", note: 'Klonen brauchst du nur beim ersten Mal auf einem neuen Rechner.' }
                    ],
                    hint: 'Das Gegenteil von push.',
                    hint2: 'git pull',
                    deepDive: `### 1. tl;dr
\`git pull\` holt neue Commits und baut sie in deinen Branch ein.
---
> **Tux-Ansage:** Erst ziehen, dann bauen. Wer auf altem Stand anfängt, sortiert später Konflikte.
---
### 2. Deep Dive
\`git pull\` macht zwei Dinge: \`git fetch\` fragt nach, danach wird zusammengeführt.

Damit ist der Kreislauf komplett: **Branch, ändern, Commit, Push, Pull Request, Merge, Pull.** Jede weitere Idee geht genauso.`,
                    display: 'git pull',
                    output: OUT.pull,
                    note: 'Jetzt ist die Laufzeit auch auf deinem Laptop in main.'
                }
            ]
        },
        {
            id: 't5',
            title: 'Version 0.1.0',
            intro: 'Sami möchte eine feste Fassung und kein bewegliches Ziel. Dafür gibt es Tags.',
            steps: [
                {
                    id: 's24', type: 'cmd', xp: 25,
                    prompt: 'Gib dem aktuellen Stand das Tag v0.1.0, mit einer kurzen Beschreibung. Dafür brauchst du die Optionen -a und -m.',
                    commands: [/^git tag -a v0\.1\.0 -m ?(["']).+\1$/, /^git tag -a -m ?(["']).+\1 v0\.1\.0$/, /^git tag -m ?(["']).+\1 -a v0\.1\.0$/],
                    near: [{ match: /^git tag v0\.1\.0$/, output: '', note: 'Das wäre ein einfaches Tag ohne Name und Datum. Für eine Veröffentlichung nimmst du die ausführliche Form.' }],
                    hint: 'git tag, dann -a mit dem Namen, dann -m mit dem Text.',
                    hint2: 'git tag -a v0.1.0 -m "Dein Text"',
                    deepDive: `### 1. tl;dr
Ein Tag ist ein fester Name für genau einen Stand. Ein Branch wandert weiter, ein Tag bleibt stehen.
---
> **Tux-Ansage:** Null-Punkt-eins heißt: fliegt, aber bitte anschnallen.
---
### 2. Deep Dive
Die drei Zahlen haben eine Bedeutung:

- **erste**: etwas hat sich so geändert, dass es bei anderen Anpassungen braucht
- **zweite**: etwas Neues ist dazugekommen
- **dritte**: nur Fehler behoben

Eine 0 vorn sagt: noch in Arbeit, es kann sich alles ändern.`,
                    display: 'git tag -a v0.1.0 -m "Erste Veröffentlichung"',
                    output: '',
                    note: 'Das Tag klebt. Aber erst einmal nur bei dir.'
                },
                {
                    id: 's25', type: 'cmd', xp: 25,
                    prompt: 'Lade das Tag zu origin hoch.',
                    commands: [/^git push origin (?:tag )?v0\.1\.0$/, /^git push (?:origin )?--tags$/, /^git push --follow-tags$/],
                    near: [{ match: /^git push$/, output: 'Everything up-to-date', note: 'Tags nimmt ein normales push nicht mit. Du musst es beim Namen nennen.' }],
                    hint: 'Wie bei einem Branch, nur mit dem Namen des Tags.',
                    hint2: 'git push origin v0.1.0',
                    deepDive: `### 1. tl;dr
Tags überträgst du ausdrücklich, ein einfaches \`git push\` lässt sie liegen.
---
> **Tux-Ansage:** Der Klassiker: „Bei mir ist das Tag da!“ Ja. Bei dir.
---
### 2. Deep Dive
Auf GitHub machst du daraus ein **Release**: Tag auswählen, kurz schreiben, was neu ist, fertig. Andere bekommen dann genau diese Fassung zum Herunterladen.

Gib deinem Projekt noch eine Datei \`LICENSE\`. Ohne Lizenz darf streng genommen niemand deinen Code weiterverwenden, auch wenn ihn jeder lesen kann.`,
                    display: 'git push origin v0.1.0',
                    output: OUT.pushTag,
                    note: 'serverinfo v0.1.0 ist draußen. Sami installiert schon.'
                },
                {
                    id: 's26', type: 'finding', xp: 100,
                    prompt: 'Zum Schluss der Ernstfall: Bei Samis eigenem Projekt ist die .env doch auf GitHub gelandet, vor zehn Minuten, öffentlich. Was muss zuerst passieren?',
                    choices: [
                        'Die Datei löschen und einen neuen Commit machen, dann ist alles gut.',
                        'Den Zugangsschlüssel sofort sperren und einen neuen ausstellen.',
                        'Das Projekt umbenennen, damit es keiner findet.',
                        'Abwarten, ob jemand etwas merkt.'
                    ],
                    correct: 1,
                    keywords: [['sperr', 'widerruf', 'neu ausstell', 'neuen ausstell', 'neuen schluessel', 'neuer schluessel', 'austausch', 'auszutausch', 'ungueltig', 'erneuer', 'neu vergeb', 'zurueckzieh', 'rotier', 'deaktivier']],
                    hint: 'Geh davon aus, dass ihn schon jemand kopiert hat. Was macht die Kopie wertlos?',
                    hint2: 'Nicht die Datei ist das Problem, sondern dass der Schlüssel noch passt.',
                    deepDive: `### 1. tl;dr
Erst den Schlüssel sperren, dann aufräumen. Ein gesperrter Schlüssel darf ruhig gefunden werden.
---
> **Tux-Ansage:** Wenn der Haustürschlüssel weg ist, tauschst du das Schloss. Du suchst nicht erst den Teppich ab.
---
### 2. Deep Dive
Die Reihenfolge:

1. **Sperren und neu ausstellen**, dort, wo der Schlüssel gilt.
2. **Nachsehen**, ob ihn jemand benutzt hat.
3. **Aufräumen**: Datei aus dem Projekt nehmen, in die \`.gitignore\` eintragen, bei Bedarf die Geschichte bereinigen.
4. **Bescheid sagen**, wenn es ein Schlüssel der Firma war.

Löschen allein hilft nicht, der alte Commit bleibt abrufbar. GitHub kann beim Hochladen nach bekannten Schlüsseln suchen und sie abweisen. Das heißt **Push protection**, erkennt aber nicht jede Art von Geheimnis.`,
                    finding: { level: 'BEFUND', text: 'Ein veröffentlichter Schlüssel gilt als **bekannt**. Maßnahme: zuerst sperren und neu ausstellen, danach Datei und Geschichte aufräumen.' }
                }
            ]
        }
    ]
};
